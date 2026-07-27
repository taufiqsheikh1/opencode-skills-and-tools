import { tool } from "@opencode-ai/plugin"
import fs from "fs"
import path from "path"

function findDocsProject(worktree: string): { dir: string; name: string } | string {
  const docsDir = path.join(worktree, "docs")
  if (!fs.existsSync(docsDir)) return "No docs/ directory found."
  const entries = fs.readdirSync(docsDir, { withFileTypes: true })
  const projects = entries
    .filter((e) => e.isDirectory())
    .map((e) => path.join(docsDir, e.name))
    .filter((d) => fs.existsSync(path.join(d, "_quarto.yml")))

  if (projects.length === 0) return "No Quarto book projects found in docs/. Run doc-init first."
  if (projects.length > 1) {
    const names = projects.map((p) => path.basename(p)).join(", ")
    return `Multiple projects found: ${names}. Specify one with the project argument.`
  }
  return { dir: projects[0], name: path.basename(projects[0]) }
}

export default tool({
  description: "Render a Quarto document project to PDF, DOCX, and/or HTML.",
  args: {
    format: tool.schema
      .string()
      .optional()
      .describe("Output format: pdf, docx, html, or omit for all configured formats."),
    project: tool.schema
      .string()
      .optional()
      .describe("Project name (subfolder under docs/). Required if multiple exist."),
  },
  async execute(args, context) {
    let projectDir: string
    let projectName: string

    if (args.project) {
      projectDir = path.join(context.worktree, "docs", args.project)
      projectName = args.project
      if (!fs.existsSync(path.join(projectDir, "_quarto.yml"))) {
        return `No _quarto.yml found in docs/${args.project}.`
      }
    } else {
      const found = findDocsProject(context.worktree)
      if (typeof found === "string") return found
      projectDir = found.dir
      projectName = found.name
    }

    const formatFlag = args.format ? ` --to ${args.format}` : ""
    const result = await Bun.$`quarto render ${projectDir}${formatFlag} 2>&1`.text()

    const outputDir = path.join(projectDir, "_book")
    if (fs.existsSync(outputDir)) {
      const files = fs.readdirSync(outputDir).join(", ")
      return `Rendered ${projectName}:\n${files}\n\nOutput: ${outputDir}`
    }

    return result
  },
})
