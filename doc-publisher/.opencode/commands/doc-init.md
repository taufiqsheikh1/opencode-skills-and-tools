---
description: Scaffold a new document project with Quarto (installs Quarto/TinyTeX if missing).
---

First, ask the user what kind of document they want to create (manual, guide, report, book, spec, etc.) and what output formats they need (PDF, DOCX, HTML). If the user already provided a project name in the command argument ($ARGUMENTS), use it. Otherwise ask for one.

Then use the `doc-init` tool with the project name and chosen formats to install Quarto (if needed), install TinyTeX for PDF support (if needed and PDF requested), and scaffold the project folder under docs/<name>/.
