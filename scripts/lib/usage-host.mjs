// The filesystem side of the usage check: read a project from disk with paths
// relative to its root.
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { isCodeFile } from "./usage-modules.mjs"

const SKIP_DIRS = new Set(["node_modules", "dist", "dist-lib", "build", "out", "coverage", "storybook-static"])

export function diskHost(root) {
  const known = new Map()
  const at = (path) => (path.startsWith("/") ? path : join(root, path))
  return {
    read(path) {
      try {
        return readFileSync(at(path), "utf8")
      } catch (e) {
        // Missing is an answer. Unreadable is a failure.
        if (e.code === "ENOENT" || e.code === "ENOTDIR" || e.code === "EISDIR") return null
        throw e
      }
    },
    isFile(path) {
      if (!known.has(path)) known.set(path, statSync(at(path), { throwIfNoEntry: false })?.isFile() ?? false)
      return known.get(path)
    },
  }
}

// Formats that can hold components but that the check can't read. They're listed
// so that one using MVDS is reported instead of skipped.
const OTHER = /\.(mdx|vue|svelte|astro)$/

/** Every file under `dir` (a path relative to `root`) that could hold a component, skipping installs and builds. */
export function codeFiles(root, dir, out = []) {
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = dir === "." ? e.name : `${dir}/${e.name}`
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name) && !e.name.startsWith(".")) codeFiles(root, path, out)
    } else if (isCodeFile(e.name) || OTHER.test(e.name)) out.push(path)
  }
  return out
}
