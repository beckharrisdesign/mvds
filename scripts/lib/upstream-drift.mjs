// Classify an upstream-currency fetch: can we see the hub, and what moved?
//
// The bug this exists for: from 2026-09-21 the hub moved its skills from
// `skills/<name>.md` to `skills/<name>/SKILL.md`. Every weekly run then got a 404
// on the first watched skill, called the whole hub "unreachable", printed a
// warning and exited 0. GitHub showed twelve green runs in a row while the copy
// fell three months behind. A file that 404s while the hub's HEAD answered is not
// an outage. It is the loudest drift there is: the file moved or was deleted.
//
// Pure function (AGENTS.md rule 3): the caller does the fetching and hands over
// the results; this only decides what they mean.

/**
 * @typedef {{ ok: true, sha: string } | { ok: false, status?: number, error: string }} HeadResult
 * @typedef {{ path: string, ok: true, text: string } | { path: string, ok: false, status?: number, error: string }} FileResult
 *
 * @param {{ head: HeadResult, files: FileResult[] }} input
 * @returns {
 *   | { state: "unreachable", reason: string }
 *   | { state: "compared", head: string, fetched: [string, string][], gone: string[] }
 * }
 *   `gone` are watched paths the hub no longer has at HEAD. They are drift, not a
 *   reason to skip.
 */
export function classifyUpstreamFetch({ head, files }) {
  if (!head.ok) {
    return { state: "unreachable", reason: `hub HEAD: ${head.error}` }
  }
  const gone = []
  const fetched = []
  for (const f of files) {
    if (f.ok) fetched.push([f.path, f.text])
    else if (f.status === 404) gone.push(f.path)
    else return { state: "unreachable", reason: `${f.path}: ${f.error}` }
  }
  return { state: "compared", head: head.sha, fetched, gone }
}

/**
 * What the scheduled run should do with an unreachable hub. PR-time stays
 * warn-only, since someone else's repo must never block an MVDS merge. The weekly
 * job is the only thing that looks, so there it must turn red: a skip that exits 0
 * on a schedule is a gate nobody will ever see fail.
 *
 * @param {{ state: string }} result
 * @param {{ failUnreachable: boolean }} opts
 */
export function exitCodeFor(result, { failUnreachable }) {
  return result.state === "unreachable" && failUnreachable ? 1 : 0
}
