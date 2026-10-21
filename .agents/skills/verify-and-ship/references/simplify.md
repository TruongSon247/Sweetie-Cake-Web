# Safe simplification

Goal: make code easier to read and change with **behavior unchanged**. The measure is "does a newcomer understand the new version faster than the old one", not fewer lines. This is a separate step after the feature is green, not something done alongside adding a feature.

## Five principles

1. **Preserve behavior.** Every input, output, side effect, ordering and error report stays identical. If unsure a change preserves behavior, don't make it. Before each change ask: same input, same result? Errors reported as before? Side effects and order as before? Old tests pass without edits?
2. **Follow project conventions.** Simplifying means making code more consistent with the codebase, not imposing outside taste. Read the project convention files (e.g. CLAUDE.md, AGENTS.md) and neighboring code: import order, function declaration style, naming, error handling, comment style. Simplifying against shared conventions is just churn.
3. **Clear over clever.** A longer version that reads at a glance beats a compact one that needs decoding. Replace nested ternaries with `if` or a lookup table; replace multi-level `reduce` chains with a loop using named intermediate variables.
4. **Stay balanced,** because over-simplifying is also a defect: merging too hard loses a helper that named a concept; mixing two unrelated jobs into one function; removing an abstraction that exists for extensibility or testing; chasing line count.
5. **Only within the scope just changed.** By default simplify only code you just edited. Spreading elsewhere makes the diff noisy and invites regressions, unless the user asks to widen it.

## Preconditions

- Tests or a real way to run it are green, and the result was recorded before simplifying. If not, first write tests describing current behavior (characterization tests), or only make very small changes.
- The user asked for it or agreed.
- You understand why the code is as it is (Chesterton's fence): before deleting or merging something that "looks redundant", know its responsibility, who calls it, what it calls, edge cases and error paths, which tests define its behavior, and the historical reason (performance, platform constraints) via commit history or notes. If you can't answer, read more context and don't simplify yet.

## Procedure

1. **Read and state the behavior.** Summarize in words what the code does: inputs, outputs, side effects.
2. **Pick one kind of cleanup per pass,** and keep it small (signs table below).
3. **Re-run the checks** after each small step: green, keep (or commit); red, revert that step and rethink, don't pile fixes on top. Don't batch many unverified changes into one pass, since a failure won't say which caused it. If the cleanup touches about 500+ lines, use automated tools (codemod, script, syntax-tree transform) instead of hand edits.
4. **Compare before/after:** test results, and if possible real output, must be identical. Is the new version really easier to understand? Any style that deviates from project conventions? Is the diff clean and easy to review? If the "cleaned" version is harder to follow, revert; not every cleanup succeeds.
5. **Report** what changed and the evidence that behavior didn't.

## Signs to simplify

| Pattern | Sign | Fix |
|---|---|---|
| Deep nesting (3+ levels) | Hard to follow control flow | Early return (guard clause) or extract a function |
| Long function (about 50+ lines) | Carries many responsibilities | Split into single-purpose, well-named functions |
| Nested ternaries | Must hold the whole stack in your head | `if/else`, `switch`, lookup table |
| Boolean params controlling behavior | `doIt(true, false, true)` | Options object or separate functions |
| Condition repeated in many places | The same `if` scattered around | Gather into a named predicate function |
| Generic or abbreviated names | `data`, `tmp`, `cfg`, `evt` | Name by content; abbreviate only when common (`id`, `url`) |
| Misleading names | A `get` function that mutates state | Rename to match behavior |
| Duplicated blocks | Same block in several places; fixed in one and forgotten in another | Extract a shared function once repeated three times |
| Dead code | Unreachable branches, unused variables, commented-out blocks | Delete, after making sure (search and tests) |
| Useless or excessive wrapping | Wrapper adding no value; "factory of factories" | Call directly; replace with a simpler approach |

Comments: delete comments that restate *what* the code already says; keep those explaining *why* (e.g. "retry because the API flakes under load").

## Signs NOT to simplify

- No way to verify behavior and the cleanup isn't tiny.
- The code is already clean, or about to be replaced or deleted.
- You don't yet understand what the code does.
- A performance hot spot where the "simpler" version measures slower.
- Mid urgent bug fix or close to the hand-off deadline.
- "Prettier" by taste alone: if it conflicts with project conventions, keep project conventions.
- Premature abstraction: merging blocks that look alike but change for different reasons.

## Simplifying in a multi-person project

- One commit per kind of cleanup, separate from feature commits so the reviewer can read them: a PR that both cleans up and adds a feature is two PRs.
- Don't mass-reformat at the same time as changing logic.
- Don't rename public functions/classes before updating every call site.

## Signs it went wrong

- You had to edit tests to make them pass: you probably changed behavior.
- The "cleaned" version is longer and harder to follow than the original.
- You removed error handling "to tidy up".
- You cleaned code you don't understand, or outside the scope without anyone asking.
- You bundled many changes into one large commit that is hard to review.

## Final check

- All old tests pass without edits; the build adds no warnings; linter/formatter pass.
- Each change is small and reviewable; the diff has no unrelated changes.
- New code follows project conventions; error handling is neither removed nor weakened; no dead code left behind (unused imports, unreachable branches).
