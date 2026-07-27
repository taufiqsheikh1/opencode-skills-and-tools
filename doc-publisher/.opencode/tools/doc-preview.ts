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
  description: "Start a live-reload HTML preview of a Quarto document project in the browser.",
  args: {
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

    const result =
      await Bun.$`quarto preview ${projectDir} --no-browser 2>&1`.text()
    const urlMatch = result.match(/https?:\/\/[^\s]+/)
    if (urlMatch) {
      return `Preview for ${projectName} started at ${urlMatch[0]}`
    }

    return `Preview for ${projectName} started.\n${result}`
  },
})
