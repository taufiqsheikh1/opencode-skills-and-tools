import { tool } from "@opencode-ai/plugin"
import fs from "fs"
import path from "path"

async function isTermux(): Promise<boolean> {
  const result = await Bun.$`echo "$PREFIX"`.quiet().text().catch(() => "")
  return result.trim().length > 0 && result.trim().includes("termux")
}

async function isQuartoInstalled(): Promise<boolean> {
  const result = await Bun.$`which quarto`.quiet().text().catch(() => "")
  return result.trim().length > 0
}

async function getArch(): Promise<string> {
  const arch = (await Bun.$`uname -m`.text()).trim()
  if (arch === "aarch64") return "arm64"
  return "amd64"
}

async function getLatestQuartoVersion(): Promise<string> {
  try {
    const resp = await fetch(
      "https://api.github.com/repos/quarto-dev/quarto-cli/releases/latest",
      { headers: { Accept: "application/vnd.github.v3+json" } },
    )
    if (resp.ok) {
      const data = await resp.json()
      return data.tag_name.replace(/^v/, "")
    }
  } catch {}
  return "1.5.57"
}

async function installQuarto(context: { worktree: string }): Promise<string> {
  const steps: string[] = []
  const termux = await isTermux()
  const prefix = termux
    ? process.env.PREFIX || "/data/data/com.termux/files/usr"
    : "/usr/local"
  const arch = await getArch()
  const version = await getLatestQuartoVersion()
  const url = `https://github.com/quarto-dev/quarto-cli/releases/download/v${version}/quarto-${version}-linux-${arch}.tar.gz`

  const tmpFile = `/tmp/quarto-${version}-linux-${arch}.tar.gz`
  const installDir = termux
    ? `${prefix}/opt/quarto-${version}`
    : `/opt/quarto-${version}`
  const binDir = termux ? `${prefix}/bin` : "/usr/local/bin"

  steps.push(`downloading Quarto ${version} (${arch})`)

  const resp = await fetch(url)
  if (!resp.ok) {
    return `Failed to download Quarto from ${url} (HTTP ${resp.status})`
  }
  const buffer = await resp.arrayBuffer()
  await Bun.write(tmpFile, Buffer.from(buffer))

  if (termux) {
    await Bun.$`mkdir -p ${installDir} && tar -xzf ${tmpFile} -C ${installDir} --strip-components=1 && ln -sf ${installDir}/bin/quarto ${binDir}/quarto`
  } else {
    const sudo = await Bun.$`which sudo`.quiet().text().catch(() => "")
    if (sudo.trim()) {
      await Bun.$`sudo mkdir -p ${installDir} && sudo tar -xzf ${tmpFile} -C ${installDir} --strip-components=1 && sudo ln -sf ${installDir}/bin/quarto ${binDir}/quarto`
    } else {
      await Bun.$`mkdir -p ${installDir} && tar -xzf ${tmpFile} -C ${installDir} --strip-components=1 && ln -sf ${installDir}/bin/quarto ${binDir}/quarto`
    }
  }

  steps.push(`installed to ${installDir}`)
  await Bun.$`rm -f ${tmpFile}`

  return steps.join(" → ")
}

async function installTinyTeX(): Promise<string> {
  await Bun.$`yes "" | quarto install tinytex 2>/dev/null || quarto install tinytex --no-prompt 2>/dev/null || true`
  const verified = await Bun.$`which pdflatex`.quiet().text().catch(() => "")
  if (verified.trim()) return "TinyTeX installed"
  return "TinyTeX install attempted (verify with 'which pdflatex')"
}

function scaffoldProject(
  projectDir: string,
  projectName: string,
  formats: string[],
): void {
  const chaptersDir = path.join(projectDir, "chapters")
  const stylesDir = path.join(projectDir, "styles")
  const imagesDir = path.join(projectDir, "images")

  fs.mkdirSync(chaptersDir, { recursive: true })
  fs.mkdirSync(stylesDir, { recursive: true })
  fs.mkdirSync(imagesDir, { recursive: true })

  const formatConfig: string[] = []
  for (const fmt of formats) {
    const f = fmt.trim().toLowerCase()
    if (f === "html") {
      formatConfig.push(`  html:
    theme: cosmo
    toc: true`)
    } else if (f === "pdf") {
      formatConfig.push(`  pdf:
    toc: true`)
    } else if (f === "docx") {
      formatConfig.push(`  docx:
    toc: true`)
    }
  }

  const quartoYml = `project:
  type: book

book:
  title: "${projectName}"
  author: ""
  date: ""
  chapters:
    - index.qmd
    - chapters/01-introduction.qmd

bibliography: references.bib

format:
${formatConfig.join("\n")}
`

  const indexQmd = `---
title: "${projectName}"
author: ""
date: ""
abstract: |
  Write a brief abstract or description here.
---

This is the preface or introduction to the document.

{{< pagebreak >}}
`

  const chapterQmd = `---
title: "Introduction"
---

Write your content here.

## Section

Content for this section.

### Subsection

More detailed content.

> [!NOTE]
> Use callouts like this for notes, warnings, and tips.

See @sec-crossref for an example of cross-references.

## Cross-references {#sec-crossref}

Use \`@sec-label\`, \`@fig-label\`, \`@tbl-label\` for cross-references.
`

  const refsBib = `@book{example,
  title = {Example Reference},
  author = {Author, First},
  year = {2026},
  publisher = {Publisher}
}
`

  const customScss = `/* Custom theme overrides for HTML output */
/* See https://quarto.org/docs/output-formats/html-themes.html */

/* .navbar { background: #2c3e50; } */
`

  fs.writeFileSync(path.join(projectDir, "_quarto.yml"), quartoYml)
  fs.writeFileSync(path.join(projectDir, "index.qmd"), indexQmd)
  fs.writeFileSync(path.join(chaptersDir, "01-introduction.qmd"), chapterQmd)
  fs.writeFileSync(path.join(projectDir, "references.bib"), refsBib)
  fs.writeFileSync(path.join(stylesDir, "custom.scss"), customScss)
  fs.writeFileSync(path.join(imagesDir, ".gitkeep"), "")
}

export default tool({
  description:
    "Install Quarto and TinyTeX if needed, then scaffold a new document project under docs/<projectName>/.",
  args: {
    projectName: tool.schema
      .string()
      .describe("Name of the document project (folder will be docs/<name>/)."),
    formats: tool.schema
      .string()
      .default("pdf,docx,html")
      .describe("Comma-separated output formats: pdf, docx, html"),
  },
  async execute(args, context) {
    const { projectName, formats } = args
    const formatList = formats.split(",").map((s) => s.trim().toLowerCase())
    const projectDir = path.join(context.worktree, "docs", projectName)
    const steps: string[] = []

    if (fs.existsSync(projectDir)) {
      return `Project docs/${projectName} already exists.`
    }

    const quartoPresent = await isQuartoInstalled()
    if (!quartoPresent) {
      const result = await installQuarto(context)
      if (result.startsWith("Failed")) return result
      steps.push(`Quarto: ${result}`)

      if (formatList.includes("pdf")) {
        const texResult = await installTinyTeX()
        steps.push(`LaTeX: ${texResult}`)
      }
    } else {
      steps.push("Quarto already installed")
    }

    scaffoldProject(projectDir, projectName, formatList)
    steps.push(`scaffolded docs/${projectName}/`)

    if (!quartoPresent) {
      steps.push("Restart your terminal or run 'hash -r' to pick up the new quarto command")
    }

    return steps.join("\n")
  },
})
