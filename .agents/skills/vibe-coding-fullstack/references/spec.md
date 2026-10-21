# Short spec before coding

Purpose: agree on "what to build" in minutes to avoid rewriting thousands of lines later. Skip for small tasks (fix a function, change a button).

## Procedure

1. Read the request; separate what is clear from what is missing.
2. Ask at most 3 questions on things that change the architecture: who uses it, login needed, where data is stored, target platform. For smaller things pick a default and list it under "Assumptions".
3. Write the spec using the template below, within one page. Long specs go unread and stale fast.
4. Stop and wait for user approval if there is a big hard-to-reverse decision (framework, DB type, auth model, payments). Small decisions: continue and state them.

## Spec template

```
# Project / feature name

## Goal
One or two sentences: what problem it solves for whom.

## Users and main flows
1. User ... -> system ... -> result ...
(3-6 flows, one line each)

## Scope
- Do: ...
- Not now (later): ...

## Data
Main entities and relations (User 1-n Order, ...). List only; schema detail comes in the DB design step.

## UI / API
List of screens or endpoints, name and purpose only.

## Edge cases
- Empty data, wrong format, duplicates
- Offline, DB error, expired login session
- Two people editing the same record at once

## Acceptance criteria
- [ ] When ..., then ...  (verifiable by running it)

## Planned folder structure
Folder tree, 1-2 levels, following the framework's conventions.

## Assumptions and open questions
- Assumption: ...
- Needs confirmation: ...
```

## Notes

- `verify-and-ship` uses the acceptance criteria for the final check, so write them verifiably.
- If the project exists, "Folder structure" must match the current one; do not propose restructuring unless asked.
