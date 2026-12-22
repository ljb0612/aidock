---
description: Pipeline — builds one small feature end to end through Plan · Design (Claude, the lead) → Build (Codex) → Verify (review + tests)
argument-hint: <feature, constraints>
---

Build one feature with the pipeline. Task: $ARGUMENTS

Steps
1. If the task is empty, first ask the user what to build.
2. Before starting, confirm these with the user in one short message:
   - One line 'Goal: … / Done when: …' (put the same line at the top of the task in step 3).
   - Verify command: pick it from the project (the test script in package.json, node --test, etc.). If there is none or you aren't sure, ask the user.
   - Owners: by default Plan · Design Claude (the lead) · Build Codex · review by an agent other than the builder (the Test & review agent if it didn't build it; otherwise agy if Codex built it, Codex for the rest). If agents have roles, Build goes to the Development agent and review to the Test & review agent. Give Plan or Design to an agent (e.g. a Planning & design agent) only when you choose to. Agents with a Research & analysis, Summaries & extraction or Ideas role can't own Plan · Design · Build. OpenCode (the team's local LLM, no limit) can be an owner too.
   - After Plan and Design, get the user's approval before moving on (default).
   - The agents' permission defaults to Ask me: edits inside the working folder go ahead without asking, and commands ask through approval cards in the team panel. Change it only when the user wants.
3. team_pipeline start (task: the task and constraints, verify: the verify command) → team_pipeline run.
4. At each stage, follow the note at the end of the result:
   - Agent stages (Build, and Plan · Design when given to an agent): wait until run finishes. Don't edit the same files meanwhile.
   - Claude stages (Plan · Design by default): for Plan write .team/PRD.md yourself; for Design read .team/PRD.md and write .team/DESIGN.md · .team/TASKS.md yourself; then done (a one- or two-line summary in note).
   - Waiting for approval: show the user the output briefly and ask. If the user approves, approve; if the user gives fixes, redo (fixes in feedback). Claude doesn't approve on the user's behalf.
   - Verify: when run comes back with the review, run the verify command yourself and call verified (passed: whether it passed, log: the end of the output).
   - If Verify fails and it goes back to Build, run it again with run. If it stops after the retry limit, report the failure as it is.
5. When done, tell the user: what was built, the changed files (folder changes in the task result), the verify command result, the review verdict, and how to revert (team_revert, only if the user wants).

Rules
- Talk to the user in the language the user writes in.
- Approvals, permissions and reverts are the user's call. Claude doesn't decide them.
- If an agent can't answer (error · busy), say so and ask the user whether to retry or stop.
- When a command approval card appears, tell the user to press it in the team panel.
