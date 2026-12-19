---
description: Pipeline — builds one small feature end to end through Plan (agy) → Design (Claude) → Build (Codex) → Verify (review + tests)
argument-hint: <feature, constraints>
---

Build one feature with the pipeline. Task: $ARGUMENTS

Steps
1. If the task is empty, first ask the user what to build.
2. Before starting, confirm these with the user in one short message:
   - One line 'Goal: … / Done when: …' (put the same line at the top of the task in step 3).
   - Verify command: pick it from the project (the test script in package.json, node --test, etc.). If there is none or you aren't sure, ask the user.
   - Owners: by default Plan agy · Design Claude · Build Codex · review by the side that didn't build it (agy if Codex built it, otherwise Codex). If agents have roles, Plan goes to the Research & UI agent and Design · Build go to the Design & build agent. OpenCode (the team's local LLM, no limit) can be an owner too.
   - After Plan and Design, get the user's approval before moving on (default).
   - The agents' permission defaults to Ask me: edits inside the working folder go ahead without asking, and commands ask through approval cards in the team panel. Change it only when the user wants.
3. team_pipeline start (task: the task and constraints, verify: the verify command) → team_pipeline run.
4. At each stage, follow the note at the end of the result:
   - Agent stages (Plan · Build): wait until run finishes. Don't edit the same files meanwhile.
   - Claude stage (Design): read .team/PRD.md, write .team/DESIGN.md · .team/TASKS.md yourself, then done (a one- or two-line summary in note).
   - Waiting for approval: show the user the output briefly and ask. If the user approves, approve; if the user gives fixes, redo (fixes in feedback). Claude doesn't approve on the user's behalf.
   - Verify: when run comes back with the review, run the verify command yourself and call verified (passed: whether it passed, log: the end of the output).
   - If Verify fails and it goes back to Build, run it again with run. If it stops after the retry limit, report the failure as it is.
5. When done, tell the user: what was built, the changed files (folder changes in the task result), the verify command result, the review verdict, and how to revert (team_revert, only if the user wants).

Rules
- Talk to the user in the language the user writes in.
- Approvals, permissions and reverts are the user's call. Claude doesn't decide them.
- If an agent can't answer (error · busy), say so and ask the user whether to retry or stop.
- When a command approval card appears, tell the user to press it in the team panel.
