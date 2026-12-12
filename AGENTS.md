# AGENTS.md: rules for AI in this project

## 1. About the project
Ration Desk is a web app for a Karachi welfare desk that gives free monthly food packages to families in need.
Volunteers register families, manage stock, distribute ration, and view reports. A supervisor reviews difficult cases.

## 2. Tech and folders
- Next.js (App Router) with TypeScript. Tests with Vitest.
- Use `app/` for pages and UI. Keep business rules in `lib/ration-desk.ts` and storage code separate.
- Put Vitest tests in `tests/` and each feature's spec, plan, and tasks in its own folder under `specs/`.

## 3. Commands
- Install: `npm install`
- Run the app: `npm run dev`, then open http://localhost:3000
- Run tests: `npm test`
- Check the build: `npm run build`

## 4. How we work
- Read the feature's `spec.md`, `plan.md`, and `tasks.md` before starting.
- Commit the spec first, then the plan and tasks, then tests, then implementation.
- Work on one task at a time. Report the result and stop before starting the next task.
- Flag missing or conflicting requirements. Resolve them in the spec before implementing the affected behavior.

## 5. Code rules
- Keep React, page code, browser storage, and database access out of `lib/ration-desk.ts`.
- Preserve existing function names, inputs, and return types. Follow section 10 when an explicit change card updates the contract.
- Keep each Ration Desk instance's data isolated. Do not use shared global state.
- Use clear names and keep changes focused on the current task.
- Do not install new libraries without the user's approval.

## 6. Testing rules
- Write one test per acceptance criterion and start the test name with the criterion ID.
- Write and run new tests before implementation. Verify that they fail for the expected reason.
- Cover normal cases, specified boundaries, and any state that must stay unchanged after a refusal.
- Never delete, skip, or isolate tests to make the suite pass. Use the spec to decide whether to fix the test or the code.

## 7. Git rules
- Start each feature on its own branch from up-to-date `main`. Bring changes into `main` through a pull request.
- Commit after every completed task. Get the user's approval before running any Git commit command.
- Use clear commit messages. Review the pull request diff and verify the required checks and Vercel preview before merging.

## 8. Safety and data
- Use made-up data in development, tests, demos, and screenshots.
- Never display a full CNIC on screen.
- Keep secrets in local or deployment environment settings. Never commit, print, or share secret values.
- Ask for the user's approval before running destructive or unfamiliar commands.

## 9. A task is done when
- Verify the task's “Done when” criteria and run the checks appropriate to that task. In a test-writing task, confirm that the new tests fail for the expected reason.
- Tick the completed task in `tasks.md` and report what you verified.
- Before marking a feature complete, confirm that all tests pass with `npm test` and the production build passes with `npm run build`.

## 10. Function names (do not change)
The lead's tests use these. They are written in `lib/ration-desk.ts`.
- Keep every name, input and output in `lib/ration-desk.ts`. Build the insides only.
- `lib/ration-desk.ts` holds the rules only. No React, no localStorage, no database code in it.
- If a change card adds a new input, add it to `lib/ration-desk.ts` and to this list.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
