# Cite search

Search through your BibTeX references and quickly insert citations into any app.

## Features

- Search by title, author, journal, or citation key
- Insert `@citekey` directly into the active text field (Pandoc/Quarto/R Markdown format)
- Copy `\cite{citekey}` for LaTeX documents
- Entries sorted alphabetically by author
- Journal/book title shown in the tag badge for articles and proceedings
- LaTeX-to-Unicode conversion for accented characters (via `@retorquere/bibtex-parser`)
- Parsed results cached for fast subsequent launches

## Setup

Configure the **BibTeX File Path** preference with the path to your `.bib` file (e.g. exported by Better BibTeX for Zotero).

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| Enter | Insert `@citekey` into active app |
| Cmd+C | Copy `@citekey` to clipboard |
| Cmd+L | Insert `\cite{citekey}` into active app |
| Cmd+Shift+C | Copy full entry as JSON |
