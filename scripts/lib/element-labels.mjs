// Count-label gate for the snapshot's element cards (L1).
//
// The Principles card's action read "All 20 with sources" as a typed literal,
// one line below a tally derived from `principles.length`. The manifest grew to
// 24 and the card contradicted itself on the landing page with every check green.
//
// So a number in an action label must equal the number of items that card lists.
// It is compared to the list, not to "any tally value": a stale total could
// coincide with a sub-count (automated, by judgment) and pass.

/**
 * L1 over the snapshot's `elements`.
 * Returns a list of problem strings; empty means clean.
 */
export function checkElementLabels(elements) {
  const problems = []
  for (const { id, lists, action } of elements) {
    const listed = lists.reduce((n, list) => n + list.items.length, 0)
    for (const [count] of action.label.matchAll(/\d+/g)) {
      if (Number(count) === listed) continue
      problems.push(
        `L1: the \`${id}\` card's action says "${action.label}" but the card lists ${listed} item(s) — derive the number from the data, never type it`
      )
    }
  }
  return problems
}
