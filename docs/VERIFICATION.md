# How we enforce

We don’t ask anyone to memorize a style guide and hope for the best. The same
expectations — tokens, spacing, stories, contrast — show up at a few natural
points in the work. Miss one, and a later check usually catches it.

**Primary surface:** this tour ships in Storybook under **Intro → How we
enforce** (alongside Start here, Design principles, and Get started). This
markdown file is the agent-readable twin — same story, greppable in the repo.

The rules themselves live in [`AGENTS.md`](../AGENTS.md). This page is only
about *when* those checks run.

---

## While planning

Before UI gets written, we write down what “good” means so people and agents
share one picture. The house rules spell out spacing, tokens, and layout
primitives. Design principles live as structured records — what each rule is
about, where it applies, how to fix a miss — so the system can check the
mechanical ones later and leave the judgment calls (like the usability
heuristics we adopted) to humans and agents who still have to decide. Color,
type, and spacing all start in one token file
([`src/index.css`](../src/index.css)). If a brand or product change isn’t
planned there, it isn’t something the repo can hold you to afterward.

---

## While coding

While the work is still on your machine, we try to catch drift early. When an
agent edits a source file, a guard re-scans that file against the golden rules;
when someone touches the token layer, contrast is checked right away (and
you’re reminded that the Figma mirror is now stale). Before you call a change
done, you run the same ship gate CI will run: build and typecheck, token
contrast in light and dark, the principle scan, and every Storybook story in
real Chromium — again in both themes, with accessibility checks. A small git
hook also keeps commits off `main` so the work rides a branch and a PR.

Ordinary linting is still there for JavaScript hygiene; it is not how we
enforce the design-system rules.

```bash
npm run build
npm run check:contrast
npm run check:principles
npm run check:figma
npm test
```

**Component usage is checked where components meet.** Each component's manifest
sits beside it and says how it may be used: what it goes inside, what it needs
inside it, which props and values it takes. `check:principles` follows every use
through imports, wrappers, spreads and stories, and answers with one of three
words, all of which fail:

| It says | It means |
|---|---|
| `violation` | the use breaks a rule |
| `unproven` | the code decides at runtime, so the rule can't be checked |
| `unresolved` | an import or file couldn't be followed |

The reason and the fix come from the manifest, so they arrive while the file is
open. The edit hook reads the whole project to judge one file, because a wrapper
can be broken by an edit to the page that uses it. Apps run the same check
against the rules in their installed version: see
[CONSUMING.md](./CONSUMING.md#check-how-components-are-used).

**The checks are themselves checked.** Each system-level check lives as a pure
function in [`scripts/lib/`](../scripts/lib) with a co-located `*.test.mjs`, and
`npm test` runs those first — they need no browser, so a broken check reports in
a second rather than after Chromium boots. The rule (AGENTS.md) is that a new
check arrives with a case that fails without it: delete the check and a test goes
red. It exists because every one of these checks was written *after* the bug it
catches had already shipped green, and because a proof that asserts only on an
exit code cannot tell a reported error from a crash — one of ours scored exactly
that as a pass.

---

## While testing

Once the branch is on GitHub, the repo runs that spine again — and adds checks
that only make sense remotely. Every pull request must build the app and the
publishable library, re-check contrast and principles, confirm the Figma
component manifest still matches the code, and run the full Storybook suite in
Chromium with accessibility. Separate jobs walk the path a newcomer actually
takes (install the package into the starter with no special auth and prove the
CSS came out right) and ping the public Figma share so a revoked link can’t
quietly rot. Chromatic takes visual snapshots for human review; those diffs
inform the conversation but don’t block the merge on their own.

One job reports rather than gates: our OpenSpec process layer — the schema, its
templates, and nine agent skills — is copied from experiment-hub, and a currency
check re-fetches the originals to say what changed upstream since we copied
them. It warns and never fails, because it describes another repo over the
network, which is no reason an MVDS pull request can’t merge.

That warning is the weaker half. A PR annotation only appears in a week someone
opens a pull request, which is how a month of upstream improvements went
unnoticed once already — so a scheduled run does the same check weekly and
opens an issue with the diff, closing it once the copy is current again. See
[`.upstream/`](../.upstream/README.md).

**CI clones shallow, and a gate has to survive that.** Every checkout in the main
CI workflow leaves `fetch-depth` at its default, so those jobs get a **depth-1
clone with no history**; only the Chromatic workflow asks for `fetch-depth: 0`,
because baselines and TurboSnap need the full graph to compare against. So a check
that wants to ask git a question cannot assume it can. The sync-stamp gate splits
along exactly that line: the SHA's *shape* is a pure string test and a hard error
everywhere, while *resolvability* — does this commit exist? — is attempted only
where the clone has the history to answer and skipped silently otherwise. A gate
that fails in CI for environmental reasons is worse than no gate: it gets muted,
and then it protects nothing.

When we say a principle is “enforced,” we mean the static scan over source —
patterns and required story files. Storybook in the browser is the other half:
does it look and behave right, with real contrast in the DOM? They catch
different kinds of mistakes.

---

## Out in the world

Shipping is when strangers meet the package. A version tag publishes to npm;
the tag has to match the package version, and packing the release rebuilds the
library so the registry never gets a stale build. After it’s out, CI keeps
exercising the documented install against what’s actually on npm — so we notice
when the two-step “install and wire CSS” path stops working for a real app.

Preview deploys are deliberate too. Vercel's Git auto-deploy is off
(`git.deploymentEnabled: false` in `vercel.json`), because even a skipped
deployment counts toward the Hobby plan's daily limit and the OpenSpec loop
pushes a commit per artifact. [`deploy-site.yml`](../.github/workflows/deploy-site.yml)
deploys instead: a preview when a non-draft PR changes something the site is
built from (`openspec/`, `docs/`, `rules/`, `skills/`, agent config and root
markdown are filtered out), production on a merge to `main`. Keeping a PR a
draft is how you say “not yet”; marking it ready is the first test deploy. It
stays green without doing anything until the three Vercel secrets are set.

The Figma Core file stays a one-way mirror, updated when someone asks, not on
every commit. The share check only proves the public URL still opens.

---

## One spine, four moments

| Moment | What you’re trusting |
| --- | --- |
| While planning | Rules and tokens written down as data |
| While coding | Edit guards + the local ship gate |
| While testing | CI + Storybook in Chromium (+ Chromatic for eyes) |
| Out in the world | Publish integrity + the stranger’s install path |

Nothing here invents a second policy. Later gates re-apply earlier ones, then
add the checks that only work once the code has left your laptop.
