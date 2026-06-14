# Mission

Keep this repository's test suite green and steadily grow meaningful coverage, without breaking existing behavior or changing public APIs.

## Definition of Done

This is an evergreen mission (no hard finish), but treat a "phase" as done when:

- [ ] `npm test` passes with zero failures
- [ ] Line coverage of `src/` is ≥ 80%
- [ ] No `// TODO: test` markers remain in `src/`

When all three hold, report `missionComplete: true` and add a backlog item to raise the next coverage target.

## Guardrails

- Work only on the current branch. Never force-push, never touch other remote branches.
- Never delete or rewrite production data or migrations.
- One focused unit of work per iteration; commit after each with a clear message.
- Don't change public function signatures to make testing easier — refactor internals instead.
- If a fix needs a product decision you can't make, set `blocked: true` and explain.

## Notes for the loop

- Prefer adding tests for the lowest-coverage, highest-risk module first.
- If a test reveals a real bug, fix the bug (don't weaken the test), and log it in `learnings`.
