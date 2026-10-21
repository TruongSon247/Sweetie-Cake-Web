# Testing

## Contents
1. Choosing test types
2. Unit tests
3. Integration tests
4. E2E tests
5. UAT scenarios (table template)
6. Edge data to try
7. Rules for good tests

## 1. Choosing test types

| Type | Checks | Cost | Use for |
|---|---|---|---|
| Unit | one isolated function/class | low, fast | business logic, calculations, string handling, formatting |
| Integration | several parts together (route + DB, service + repository) | medium | data flow, queries, APIs |
| End-to-end (e2e) | whole system as a user | high, slow | the few most critical flows |
| UAT | end user/customer confirms | manual | acceptance, project submission |

Prefer many unit tests, a moderate number of integration tests, few but solid e2e tests.

## 2. Unit tests

- One behavior per test; name states the expectation ("returns error when quantity is negative").
- Arrange - Act - Assert.
- Try valid data and edge values (section 6).
- Isolate external dependencies (DB, network, time) with mocks when needed, but not so much that the test checks nothing real.

## 3. Integration tests

- Use a dedicated test DB (in-memory SQLite, container, or separate schema); never real data.
- Example flow: submit form -> controller -> save to DB -> read back -> result matches.
- Check error paths too: bad data returns the right error code and saves nothing; no permission means rejection.
- Each test cleans up its own data or runs in a rolled-back transaction.

## 4. E2E tests

- Cover only vital flows: sign-up/login, the main value-creating flow, payment if any.
- Use durable selectors (role, label, `data-testid`), not fragile CSS classes.
- Wait on conditions (element appears), never fixed `sleep`.
- Web apps: Playwright (a runnable sample script is in `references/web-testing.md`) or Cypress; mobile: Detox/Maestro/Espresso/XCUITest by platform.
- Save screenshots and logs on failure to find the cause.

## 5. UAT scenarios (table template)

| ID | Feature | Precondition | Steps | Input | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|---|
| UAT-01 | Successful login | Account `an@example.com` exists | 1. Open login page 2. Enter email, password 3. Click "Sign in" | valid email, correct password | Lands on home page, username shown | | |
| UAT-02 | Login with wrong password | As above | As above | wrong password | Error message shown, not logged in, entered data kept | | |
| UAT-03 | Add to cart | Logged in, product in stock | Open product, set quantity 2, click "Add to cart" | quantity 2 | Cart shows 2 items, total correct | | |

Write scenarios from real business flows, one goal each, including failure scenarios. Fill "Actual" and "Pass/Fail" only after really running.

## 6. Edge data to try

- Empty, `null`, whitespace only.
- 0, negative, very large, decimal where integer needed.
- Very long strings, special characters, Unicode (Vietnamese diacritics, emoji), quotes and HTML characters.
- Duplicates, missing required fields, wrong data types.
- Dates: time zones, month end, leap years.
- Two simultaneous operations on one record; double submit.
- No permission, expired session.

## 7. Rules for good tests

- A test must be able to **fail** when code is wrong; verify by briefly breaking the code and seeing it go red.
- No dependence on run order or data from other tests.
- Test observable behavior, not internal implementation details.
- When a real bug is found, write a regression test before fixing.
- Tests must be stable: same result on repeated runs; a flaky test needs its cause found, not "retry until it passes".
