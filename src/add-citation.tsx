import { ActionPanel, Action, List, showToast, Toast, getPreferenceValues, Cache } from "@raycast/api";
import { useState, useEffect } from "react";
import { readFileSync, existsSync, statSync } from "fs";
import { resolve } from "path";
import { parse, type Creator } from "@retorquere/bibtex-parser";

interface Preferences {
  bibtexPath: string;
}

interface CachedEntry {
  key: string;
  type: string;
  title: string;
  author: string;
  year: string;
  venue: string;
  fields: Record<string, unknown>;
}

const cache = new Cache();

function formatCreators(creators?: Creator[]): string {
  if (!creators || creators.length === 0) return "";
  return creators
    .map((c) => {
      if (c.name) return c.name;
      return [c.lastName, c.firstName].filter(Boolean).join(", ");
    })
    .join(" and ");
}

function loadEntries(filePath: string): CachedEntry[] {
  const mtime = statSync(filePath).mtimeMs.toString();
  const cachedMtime = cache.get("bibtex-mtime");

  if (cachedMtime === mtime) {
    const cachedEntries = cache.get("bibtex-entries");
    if (cachedEntries) return JSON.parse(cachedEntries);
  }

  const content = readFileSync(filePath, "utf-8");
  const library = parse(content, { sentenceCase: false });
  const entries: CachedEntry[] = library.entries.map((entry) => ({
    key: entry.key,
    type: entry.type,
    title: (entry.fields.title as string) || "",
    author: formatCreators(entry.fields.author),
    year: (entry.fields.year as string) || "",
    venue: (entry.fields.journal as string) || (entry.fields.booktitle as string) || "",
    fields: entry.fields,
  }));

  entries.sort((a, b) => {
    if (!a.author && b.author) return 1;
    if (a.author && !b.author) return -1;
    return a.author.localeCompare(b.author);
  });

  cache.set("bibtex-mtime", mtime);
  cache.set("bibtex-entries", JSON.stringify(entries));
  return entries;
}

export default function Command() {
  const preferences = getPreferenceValues<Preferences>();
  const [entries, setEntries] = useState<CachedEntry[]>([]);
  const [searchText, setSearchText] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const filePath = resolve(preferences.bibtexPath.replace(/^~/, process.env.HOME || ""));

      if (!existsSync(filePath)) {
        showToast({
          style: Toast.Style.Failure,
          title: "File not found",
          message: `Could not find BibTeX file at ${filePath}`,
        });
        setIsLoading(false);
        return;
      }

      setEntries(loadEntries(filePath));
      setIsLoading(false);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: "Error loading BibTeX",
        message: String(error),
      });
      setIsLoading(false);
    }
  }, []);

  const filtered = entries.filter((entry) => {
    if (!searchText) return true;
    const q = searchText.toLowerCase();
    return (
      entry.title.toLowerCase().includes(q) ||
      entry.author.toLowerCase().includes(q) ||
      entry.venue.toLowerCase().includes(q) ||
      entry.key.toLowerCase().includes(q)
    );
  });

  return (
    <List isLoading={isLoading} filtering={false} onSearchTextChange={setSearchText} searchBarPlaceholder="Search references...">
      {filtered.map((entry) => {
        const tag = entry.venue ? (entry.venue.length > 30 ? entry.venue.slice(0, 27) + "..." : entry.venue) : entry.type;
        return (
          <List.Item
            key={entry.key}
            title={entry.title || entry.key}
            subtitle={entry.author}
            accessories={[{ text: entry.year }, { tag }]}
            actions={
              <ActionPanel>
                <Action.Paste content={`@${entry.key}`} title="Insert Citation Key" />
                <Action.CopyToClipboard content={`@${entry.key}`} title="Copy Citation Key" shortcut={{ modifiers: ["cmd"], key: "c" }} />
                <Action.Paste
                  content={`\\cite{${entry.key}}`}
                  title="Insert as LaTeX Citation"
                  shortcut={{ modifiers: ["cmd"], key: "l" }}
                />
                <Action.CopyToClipboard
                  content={JSON.stringify(entry.fields, null, 2)}
                  title="Copy Full Entry"
                  shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}
