# Challenge before committing (doubt-driven)

Why: whoever writes a solution usually believes it is right and misses its very weaknesses. In long sessions, silent assumptions turn into "facts" nobody notices. One deliberate round of doubt, best from a view not swayed by the author's reasoning and aimed at refuting rather than approving, catches errors while fixing is still cheap.

This is not the final review. Final review is a verdict on finished work; doubt is a stance during the work, applied to each non-trivial decision.

## When to use

A decision is non-trivial when it has at least one sign:

- Adds or changes branching logic.
- Crosses a module or service boundary.
- Asserts a property that types or the compiler cannot check (thread safety, idempotency, ordering, invariants).
- Right or wrong depends on context a later reader cannot see.
- Consequences are hard to undo (real deployment, data migration, public API change).

Examples: choosing architecture, data model, auth/permission model; migrations, deleting or transforming real data; code about money, payments, personal data; a bug fix whose root cause is uncertain; a technical conclusion ("this is safe", "this scales") about to be given to the user as fact.

Not for mechanical operations (rename, format, move files), work where the user specified each step, reading or summarizing code, a one-line change obviously correct, pure tool operations (run tests, list files), or when the user asks for speed over verification. Doubting every keystroke produces nothing.

## Process

1. **Write down what is being asserted (CLAIM),** two or three lines, with why it matters. If it cannot be stated concisely, you have a feeling, not a decision yet.
2. **Isolate the product and the contract.** The challenger needs the *product* (diff, function, 3-5 sentence proposal) and the *contract* (constraints it must satisfy), not your thought journey. Keep the unit small enough to read in one pass; if it is a 500-line change, split it first. Leave out your reasoning: give conclusions and you only get agreement back.
3. **Hand to an independent challenger** (another agent, another person, or a fresh session if the environment allows). Give only the product and contract, **not the CLAIM**, since it would tilt them toward agreeing. The prompt must aim to refute, e.g.: "Find what is wrong in this product. Assume the author is overconfident. Look for unstated assumptions, unhandled edge cases, hidden dependencies or shared state, ways to violate the contract, existing conventions that may break, behavior on unusual input. Do not confirm, do not summarize: either state the flaw, or say clearly you looked closely and found none." If nobody is available, self-challenge in reverse: rewrite the product and contract as a fresh prompt, detached from earlier reasoning, then look for where it breaks; and note this is the weaker version (the author still carries their own context).
4. **Treat results as data, not a verdict.** You still decide. Re-read the product against each finding before classifying; accepting all is as wrong as ignoring all. Classify in priority order (stop at the first match):
   1. **Contract unclear:** the challenger misunderstood because your contract was missing or ambiguous. Fix the contract first, reclassify next round.
   2. **Correct and needs fixing:** fix the product, then repeat.
   3. **Correct but acceptable:** fix cost exceeds the risk. State the tradeoff so the user sees it.
   4. **Noise:** the alleged flaw is actually fine given context the challenger lacks. Note it, skip it, and ask: would adding that context to the contract avoid the false alarm?
5. **Verify with evidence, not argument.** Run commands, write a deliberately failing test, read official docs, try edge data. An unverified doubt is only an opinion. For a behavior claim, a failing test written first is itself the challenge step.
6. **Stop at the right time.** Stop when a new round returns only trivia or already-considered points, or after three rounds, or when the user says to finalize. If substantive issues remain after three rounds, the product may not be ready: tell the user with options, do not keep looping alone. If three rounds were "clearly not enough" because the product is too big, return to step 2 and split it, do not raise the limit.

## Record template

```
Claim: ...
How it could be wrong: ...
Verified by: <command/test/docs> -> <real result>
Classification: contract unclear / needs fix (fixed) / accepted (tradeoff: ...) / noise
Conclusion: correct / fixed / remaining risk (state it)
```

## Using an external model or tool for cross-checking (optional)

Another model may see blind spots the working model does not, but costs extra time and is prone to tool errors. Safety rules:

- Run an external tool only when the user clearly agrees to that specific run; each run needs its own permission. In non-interactive sessions (scheduled, automated), skip it and state that it was skipped.
- Check the tool is installed and runnable first; confirm syntax with the user since each tool differs.
- Pass only the product, contract and challenge prompt; not the CLAIM or session context. Write the prompt to a file and pass it via stdin, do not put content in command-line arguments since quotes or `$(...)` in code may truncate or run unintended commands. Prefer read-only mode so code in the product cannot affect the machine.
- If the tool fails or is missing: tell the user, do not silently fall back to single-view doubt.

## Signs of doing it wrong

- Challenging a rename or formatting.
- Prompting the challenger "is this good?" instead of "find the flaws".
- Accepting all comments without re-reading the product, or dropping all because "they lack context".
- **Doubt for show:** after two or more rounds the challenger raises substantive issues but none is classified "needs fix": you are confirming, not doubting. Stop and tell the user.
- Re-running a fresh session on an unchanged product (same result; that is stalling).
- Challenging only after committing; by then it is just final review.
- Leaving the contract out of the challenger's input, or giving them the CLAIM.
- Using an external tool without permission, or silently skipping the cross-check without saying so.
- Running inside a subagent that cannot communicate yet pretending to have an independent challenge: tell the user this is a weakened self-challenge.

## Notes

- Doubt targets the solution, not an excuse to delay. End with a clear decision.
- Do not use the original reasoning as evidence for itself.
- Doubt does not replace testing: if in doubt, write a test or try it.
- Doubt (soundness of reasoning) differs from checking docs (correctness of facts about an API): whether an API exists is `references/docs-first.md`; whether using it fits the contract is doubt.
