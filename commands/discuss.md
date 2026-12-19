---
description: Team discussion — Claude · Codex · agy · OpenCode discuss one topic in rounds and record the summary in .team/DECISIONS.md
argument-hint: <topic, background, constraints>
---

Run a team discussion. Topic: $ARGUMENTS

Steps
1. If the topic is empty, first ask the user what to discuss.
2. Before starting, say in one line who takes part (default: Codex · agy · OpenCode) and how many rounds (default: 1).
3. Round 1: before seeing the agents' opinions, write your own independent opinion first (position, two or three reasons, worries and risks, what needs deciding). Put it in opinion and call team_discuss with topic. Write the topic in one line on the first line of topic (it becomes the summary title), and background and constraints from the next line.
4. Round 2 only when objections or unresolved issues remain: read the opinions you got back, write your agreement, counter-arguments and additions in opinion, and call team_discuss with discussion (the discussion id). If your view changed, say why. If nothing remains, go straight to 5.
5. Summary: record with team_decide what was agreed (the participants' views), the open issues (who holds which position) and what the user should decide. Don't lean toward your own side; include the agents' counter-arguments fairly.
6. To the user: give the key points of each round in a few lines, briefly state what was agreed and what is open, and ask about what the user should decide. The user makes the decision.

Rules
- Talk to the user in the language the user writes in.
- Don't edit files. Don't ask agents separately (team_ask) during the discussion.
- If an agent can't answer (error · busy), say so and ask the user whether to continue with the rest.
