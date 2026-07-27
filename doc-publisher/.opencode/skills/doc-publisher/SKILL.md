---
name: doc-publisher
description: Scaffold, write, and build long-form documents (manuals, guides, books, reports) as PDF/DOCX/HTML using Quarto. Ask the user what kind of document they need first.
---

# Doc Publisher

Creates project documents using Quarto book format. Content is written in `.qmd` files (Markdown + YAML frontmatter), then rendered to PDF, DOCX, and/or HTML.

## When to use

Use this when the user wants to create any kind of document — manual, guide, book, report, specification, reference, thesis, proposal, or any long-form content to be published as PDF/DOCX/HTML.

**Always start by asking the user:**
1. What kind of document are they creating? (manual, guide, report, book, spec, etc.)
2. What output formats do they need? (PDF, DOCX, HTML)
3. What should the document be called (project name)?
4. Any specific requirements (chapters, styling, etc.)

## Tools

| Tool | Description |
|---|---|
| `doc-init` | Install Quarto/TinyTeX if missing, scaffold docs/ folder with book structure |
| `doc-build` | Render the document to PDF/DOCX/HTML |
| `doc-preview` | Start live-reload HTML preview in browser |

## Document structure

Scaffolded by `doc-init` inside `<project-root>/docs/<name>/`:

```
docs/<name>/
├── _quarto.yml          # Project config (title, formats, theme, TOC)
├── index.qmd             # Title page / preface / first chapter
├── chapters/
│   └── 01-<chapter>.qmd
├── styles/
│   ├── custom.scss       # HTML theme overrides
│   └── reference.docx    # Word style template
├── images/
└── references.bib        # Bibliography
```

## Writing `.qmd` files

Each `.qmd` file starts with YAML frontmatter:

```yaml
---
title: "Chapter Title"
---
```

Then regular markdown with these Quarto extensions:

- **Cross-references**: `@sec-label`, `@fig-label`, `@tbl-label`, `@eq-label`
- **Callouts**: `::: {.callout-note}` / `{.callout-warning}` / `{.callout-important}` / `{.callout-tip}`
- **Code blocks**: ` ```{python} ` with optional caption `{#fig-myfig}`
- **Citations**: `[@key]` with `references.bib`
- **Math**: `$equation$` or `$$display$$`
- **Diagrams**: Mermaid ` ```{mermaid} `
- **Tables**: standard markdown tables, or ` ![](table.png) ` with caption
- **Page breaks**: `{{< pagebreak >}}`
- **Subfigures**: `![Caption](img.png){#fig-label}`

## Configuring output (`_quarto.yml`)

Example from the scaffold:

```yaml
project:
  type: book

book:
  title: "Document Title"
  author: "Author"
  chapters:
    - index.qmd
    - chapters/01-introduction.qmd

bibliography: references.bib

format:
  html:
    theme: cosmo
  pdf:
    toc: true
  docx:
    toc: true
```

- Add more chapters under `book:` > `chapters:`
- Change HTML theme via `html:` > `theme:` (cosmo, flatly, journal, sandstone, vapor, yeti, etc.)
- For DOCX styling, create a reference docx: create a `.docx`, style it in Word, save as `styles/reference.docx`, then add `docx:` > `reference-doc: styles/reference.docx`

## Workflow

1. Ask user what they want to create, and gather requirements
2. Run `doc-init` with project name → installs Quarto if needed, scaffolds folder
3. Write or edit `.qmd` chapter files with content
4. Run `doc-preview` to see live HTML rendering
5. Run `doc-build` with desired format (pdf/docx/html) to produce final output
6. Output files go to `docs/<name>/_book/`
