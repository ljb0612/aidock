**English** | [한국어](manual.ko.md) · [← README](../README.md)

# AiDock manual

AiDock has two parts: a **team panel** beside the Claude Code desktop app, and **team tools** that Claude uses to hand work to agents. This manual walks through the panel and explains how to work with the team.

> AiDock's menus, status, notifications and errors are in English. Only what the AIs write (Claude's and the agents' answers, discussions) follows the language of your conversation ([README, Good to know](../README.md#good-to-know)).

Contents
1. [Getting started](#1-getting-started)
2. [The panel at a glance](#2-the-panel-at-a-glance)
3. [Agent cards](#3-agent-cards)
4. [Handing out work](#4-handing-out-work)
5. [Approvals and revert](#5-approvals-and-revert)
6. [Ways of working together: discussion, relay, pipeline](#6-ways-of-working-together-discussion-relay-pipeline)
7. [Roles and auto-delegate](#7-roles-and-auto-delegate)
8. [Usage and Takeover](#8-usage-and-takeover)
9. [Settings](#9-settings)
10. [Record files](#10-record-files)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Getting started

1. Finish *Requirements* and *Install* in the [README](../README.md).
2. Open a **new session** on your project folder in the Claude desktop app.
3. The **AiDock panel** opens on the right. If it's closed, press *Open panel* in the band above the input box, or type `/team`.
4. Agents connect when the session opens. A card that reads *Idle* is ready.

> An agent whose CLI isn't found on PATH doesn't appear in the panel ([11. Troubleshooting](#11-troubleshooting)).

> **Project instructions:** each agent follows the instruction file its own CLI reads. Codex, agy and OpenCode read `AGENTS.md` in the project folder. To have Claude and all three agents read the same instructions, write them in `AGENTS.md` and put a single `@AGENTS.md` line in `CLAUDE.md` (Claude Code then imports `AGENTS.md` and reads it). AiDock doesn't edit instruction files or pass them to agents itself.

## 2. The panel at a glance

![Single view: the header row, the three agent cards with their settings rows open, and recent questions and tasks](../assets/panel.png)

<sub>The pictures in this manual show version 0.0.112. Since 0.0.115, *Ask* is called *Ask directly* and sits at the right end of the settings rows, *Off* is next to *Settings*, and the role names are new. The text describes the current version.</sub>

| Area | What it does |
|---|---|
| **Header row** | *Takeover on*, *Reconnect* for all agents, *Tab view* / *Single view*, *Auto-delegate on*, *Settings ▾*. When a new AiDock version is out, *AiDock x.y.z available* at the end (section 9, CLI updates). After 10 minutes without use, *IDLE · 14:05* appears at the end (when the panel last heard from the engine, with the date if not today): meanwhile the panel doesn't talk to the engine, so the cards don't update. Pressing it, sending a message, clicking the panel or returning to the session wakes it and fetches the latest at once. It stays awake while an agent is working or an approval card is open |
| **Handed-off line** | A dimmed line under the header row: what this session handed to agents (questions, tasks, discussions), the agent limits used since and API tokens. It shows once something has been handed off ([8](#8-usage-and-takeover)) |
| **Views** | A new session opens in **Single view**: every agent card on one screen, with recent questions and tasks below. *Tab view* in the header row splits the panel into tabs, and *Single view* brings the cards back. The view you pick lasts for that session only |
| **Tabs** (Tab view) | An *All* tab plus one tab per agent. *All* shows one row per agent; click a name to open its tab, and turn it on or off at the right end of the row |
| **Agent card** | One agent's status, model, current work and *Ask directly* box ([3](#3-agent-cards)) |
| **Question and task records** | What you sent, the answers, changed files and approval cards |
| **Band above the input box** | A short team status while the panel is hidden |

Status words: **Idle**, **Starting**, **Thinking**, **Answering**, **Waiting for approval**, **Error**. The status dot blinks while an agent works. If an agent's CLI isn't signed in, a red **● Sign-in needed** shows instead of the status, with how to sign in again ([11](#11-troubleshooting)).

## 3. Agent cards

![The Codex card in Tab view with its settings rows (role, model, permission) open](../assets/tab-codex.png)

- **First row:** name, status, role and usage ring. An agent with a newer CLI release shows *New version x.y.z*. If the last update check or install failed, it shows *Update check failed: …* or *Update failed: …* (the … gives the reason) until the next one succeeds.
- **API (Codex and agy):** an on/off button just before *Settings* at the right of the first row. On, it is filled with the agent's color; off, it is gray. Hover over it to see a tip like *On: API key (OPENAI_API_KEY), pay per use · Off: subscription*.
  - **Off** (the default): the agent runs on the account its CLI is signed in to (your subscription). Codex uses the same sign-in as the Codex app and `codex login`. If that sign-in uses an API key, Codex bills per use even with *API* off. To use the subscription, sign in again with your ChatGPT account (`codex login`). When it is signed in with an API key, the card's header row shows a yellow *API key sign-in · pay per use* (hover over it for the reason and how to switch back to the subscription).
  - **On:** the agent runs on an API key, and charges go to that API account. Put the key in a Windows user environment variable (`OPENAI_API_KEY` for Codex, `GEMINI_API_KEY` for agy). Then press *API* in the current session (no need to open a new session or restart the app). Without a key it doesn't turn on and a notification says *Couldn't change: No API key: put the key in the Windows environment variable …, then choose it again* (the tip also says *No API key found: set the Windows environment variable …, then click again*). With a wrong key, questions end with *The API key was refused* ([11](#11-troubleshooting)).
    ```powershell
    [Environment]::SetEnvironmentVariable('OPENAI_API_KEY', '<API key>', 'User')
    ```
  - When it is on, the usage ring's place shows the tokens used on the API in this session, split as *API · in a · out b · cache c*. Without a split it shows the total (*API · N tokens*), and *API · pay per use* until anything is known. No cost is calculated.
  - It is per session, and a new session starts with it off (subscription); a new session Claude creates follows the session that created it (see *What a new session starts with* below). After restarting the app, reopening the same session brings back the *API* you turned on, with the model, thinking level and fast mode chosen on it (if the key is missing or the agent is busy then, it stays on the subscription and a notice says so). Only the panel can turn it on or off; Claude doesn't. It doesn't switch while the agent is answering or working.
  - After turning it on or off, the next question starts a new conversation (the engine passes in the earlier questions and answers). When it is on, the chosen model, thinking level and fast mode aren't used (the two accounts list different models). Choices made while it is on are kept for this conversation only: turning it off and on again in the same conversation brings them back. They aren't kept for the project, so a new conversation starts with that account's defaults. Turning it off brings back the ones this conversation used on the subscription.
  - agy on an API key runs apart from your usual agy, with its own settings and history folder, so it never touches your usual agy's Google sign-in.
  - A free-tier Gemini API key has very small limits (5 requests a minute for flash models).
- **Settings rows:**
  - **Role:** what this agent takes on ([7](#7-roles-and-auto-delegate)).
  - **Model and thinking level:** picked from the list the agent's CLI reports. If the list is empty, press *Connect to get the model list*.
  - **Fast mode (Codex):** the lightning button `⚡ Fast` at the end of the model and thinking-level row. Dimmed means off; filled with the agent's color means on. Each press turns it on or off from the next question. On, answers come faster but use more of your usage.
    - It shows only for models that have a fast tier, and its name is whatever Codex reports. With the settings rows collapsed, the summary line shows `⚡ Fast` while it is on.
    - Until you press it, Codex's own setting (`service_tier` in `config.toml`) applies. Once pressed, the choice stays with this project, and new sessions start with it.
  - **Permission:** what the agent asks you about during a task ([5](#5-approvals-and-revert)). Codex and agy choose from three levels, OpenCode from *Ask me* and *Full access*. A change applies from the next task.
    - **Ask me** (the default): adding and changing files inside the folder doesn't ask, while riskier things such as commands or files outside the folder ask with an approval card. Codex doesn't ask for commands that work inside its sandbox, only for what the sandbox blocks, such as writing outside the folder or going online. agy doesn't ask for commands that only read.
    - **Auto-review** (Codex and agy): an AI on the agent's side decides for you, so nothing asks. For Codex its auto-review decides, and the record shows *Codex auto-review*. agy runs in its own auto mode.
    - **Full access:** nothing asks and everything is allowed (the record shows *full access*). The one exception is OpenCode deleting files, which is refused even then ([5](#deleting-files-with-opencode)). Codex then runs without its sandbox, outside the folder and online too. Choose it only for folders you trust.
  - The model, thinking level, fast mode and permission you pick stay with this project, and new sessions start with them. A session already open keeps its own choices when another session changes them, and gets them back when it reattaches after an app restart or an engine update.
  - **What a new session starts with:** when Claude creates a new session in this project (worktree sessions included), the new session starts with the creating session's team settings: each agent's model, thinking level, fast mode, permission, *API* (with the choices made on it), on/off and role, plus Auto-delegate. A worktree session you create yourself in the app follows the session used most recently in the same repository, and a notice says which one (if it's the wrong one, change it in the panel). A session where you already changed a setting, or a reopened conversation, doesn't follow.
    - Before it creates one, tell Claude something like "create it with OpenCode off": that setting goes only into the next session it creates, and the current session stays as it is. Meanwhile a line with that setting and *Clear* shows at the top of the panel; it goes away if no session is created within 10 minutes.
    - A worktree session copies the main folder's roles and starting values once, when it is first opened, and is separate after that (roles changed in the worktree don't spread to the main folder).
  - The *Settings* button at the right of the first row collapses the settings rows into a one-line summary and back.
- **Buttons:**
  - **Ask directly:** at the right end of the settings rows (or of the one-line summary when they are collapsed). Asks or assigns work to this agent without going through Claude ([4](#4-handing-out-work)).
  - **Stop:** appears to the left of *Ask directly* while the agent works, and stops the current work.
  - **Off / On:** at the right end of the first row, after *Settings*. Takes the agent out of this session. It finishes its current work, then its program shuts down and frees memory. On/off is per session.

## 4. Handing out work

### Ask Claude in plain words
This is the usual way. Claude, as the lead, decides whether to ask or to assign, then checks the result and wraps it up.

- "Have Codex review this function"
- "Ask agy to research the current way to use this library"
- "Ask OpenCode to write tests for `utils.ts`"

Claude has two team tools:
- **Question:** read-only. The agent answers without changing files. Whatever its permission, reading files is allowed even outside the folder, and agy may also run commands that only read, such as search, listing, viewing files and git or svn queries. Commands that change files, or that AiDock doesn't recognize, are refused (the same goes for agents' answers in discussions and relays).
- **Task:** the agent may edit files or run commands. Depending on its permission, it asks with an approval card before anything risky ([5](#5-approvals-and-revert)). Other sessions in the same folder can give agents file tasks at the same time. Within one session it's one at a time: while one runs, the panel shows a *File task running: …* band and that session takes no other file task.

### Ask directly
Press **Ask directly ▾** on a card to open an input box inside the card.
1. Pick the type: **Question (read-only)** or **Task (edits files)**.
2. Type and press Enter to send. Shift+Enter starts a new line.
3. The result shows under the box and in the records. Press **Ask directly ▴** to close the box.

### Commands of the agent's CLI
A message that starts with one of the agent CLI's own commands runs as that command. For example, `/compact` shortens Codex's conversation so far. It works both in the *Ask directly* box and when you ask Claude ("run /compact on Codex").
- Codex takes `/compact` and your Codex skills (`/<skill name>`). agy and OpenCode take the commands their CLI reports. To see the list, ask Claude for that agent's commands.
- Commands for things AiDock manages (such as `/model` and `/clear`) and commands that keep running after the answer (such as `/loop` and `/goal`) aren't sent, and the reason is shown.
- The agent's permission applies as usual.

### Reading answers
- Long answers show only the beginning. **More** loads the rest.
- **Show full question** shows what was sent. **Show thinking** shows the agent's thinking (the last 3,000 characters).
- Full texts are also kept in the log ([10](#10-record-files)).
- Earlier questions and tasks fold under **▶ Earlier runs (n)**. *More (n left)* shows more; *Collapse* closes it.

## 5. Approvals and revert

### Approval cards
When an agent wants to do something it must ask about during a task (a command, a file outside the folder and so on, depending on its permission, [3](#3-agent-cards)), an **approval card** appears in the panel. It shows what will happen (command, files, folder). For each new card, the panel opens and a toast pops up.

1. Press one of the choices the agent offers (for example *Allow* or *Deny*).
2. When *Send '…'?* appears, press **Send**. Pressed the wrong one? Press **Back**.

An approval card left unanswered is canceled after 10 minutes.

With *Ask me*, OpenCode also asks with a card before every shell command (with *Full access* it doesn't). If you deny it, OpenCode stops that task there.

agy runs commands that only read (`git status`, `git diff`, searching, viewing files and so on) without asking. Less certain ones, such as commands run through cmd or git run after moving to another folder, still ask with a card.

**Windows notifications:** so you notice while looking at another session, a Windows notification also appears when an approval card arrives.
- The first one shows briefly and stays in the notification center.
- 2 minutes before the card runs out, it turns into a notification that stays on screen until you press *Dismiss*.
- When the card ends (answered, timed out, or the task ended), the notification is removed from the notification center too.
- The notification shows the Claude app's name and icon. Turning Claude off under Notifications in Windows Settings turns these off as well.
- The notification shows the command or file path awaiting approval.

### Deleting files with OpenCode
OpenCode can't delete files during a task, not even with *Full access*. AiDock refuses commands that delete (`rm`, `del`, `Remove-Item`, `git clean` and so on), scripts whose code deletes, and commands it can't check (such as `Invoke-Expression`), and records each refusal as *AiDock rule*.

- **After a refusal:** OpenCode carries on with the rest of the task without deleting, and lists the files to delete at the end of its answer. Delete them yourself or ask Claude to.
- **Exception:** it may delete files it created itself with its write tool in the same task.
- **Better not to ask it to delete:** being refused and trying again takes time. Instead of "delete it and make it again", say "make it in a new folder".
- **What this can't stop:** another program deleting files while it runs (a build or a test, for example), and moving or overwriting files. Protect important folders with version control such as Git.

**If you pressed *Always allow* before:** up to 0.0.115, OpenCode's cards had an *Always allow* button, and OpenCode saves that choice for the project. The OpenCode that AiDock starts doesn't use these saved choices, so the rule against deleting still applies, and with *Ask me* the commands you had always allowed ask again. The saved choices aren't removed, so OpenCode you run on your own works as before.

**If the approval record says *… ran without asking AiDock*:** OpenCode ran that edit or command without asking AiDock. Neither the rule against deleting nor the permission applied to it, so check the changed files. This can happen with an OpenCode version where the setting that turns off saved choices doesn't work (it works in 2.6.7). In that case, list the saved choices with the first line below, in PowerShell in the project folder. If there are any, remove them one by one with the second line, using each `id`.

```powershell
opencode api permission.saved.list --standalone
opencode api permission.saved.remove --standalone --param id=psv_...
```

### Revert
Each finished task lists its changed files and has a **Revert task #n** button.

1. Press it and confirm with **Confirm revert**. The files go back to how they were before that task.
2. After a revert, **Undo revert** undoes it (the last one only).

- Files changed later by someone else, or files whose author is uncertain, are left alone.
- Revert is hidden while a task is running.
- If a task from another session in the same folder ran at the same time, files both tasks changed are left out of the revert, and a notice says they changed the same file. While that other task is still running, revert waits until it ends.
- Revert works from snapshots of the folder taken before and after the task. If a snapshot can't be made, because the folder is very large (more than 2 minutes to save) or a file is locked, the task still runs but can't be reverted, and *Couldn't check the folder changes: …* appears.
- Files left out by `.gitignore`, `node_modules` and other Git repositories inside the folder aren't in the snapshots, so they aren't reverted.

## 6. Ways of working together: discussion, relay, pipeline

| Mode | What happens | How to start |
|---|---|---|
| **Discussion** | Claude and the agents give their views on one topic. One round by default; one more round only if objections or open issues remain. The outcome is written to `.team/DECISIONS.md` | `/aidock:discuss <topic, background, constraints>` or "Hold a team discussion on this" |
| **Relay** | Each agent picks up the previous one's result and builds on it | "Relay it: agy researches, then Codex designs from that" |
| **Pipeline** | One small feature from start to finish: Plan and Design (Claude) → Build (Codex) → Verify (review + tests). If agents have roles, Build goes to the *Development* agent and the review to the *Test & review* agent. After each stage, Claude asks in the chat whether to go on | `/aidock:pipeline <feature, constraints>` |

- While a flow runs, its card in the panel shows rounds, turns, stages and each agent's answer. Discussion views appear as each agent answers.
- During Takeover ([8](#8-usage-and-takeover)) the pipeline continues from the panel: *Approve <stage>* moves to the next stage, and *Hand over to <agent>* passes a stage owned by Claude or by an agent out of quota to another agent (an agent whose role takes questions only is offered just for the review).

## 7. Roles and auto-delegate

- **Roles:** pick one per agent under *Role* on the card (the list is below). A role you pick applies to that session (conversation) only, and reopening the same conversation brings it back. A new conversation starts with the roles picked last (`.team/roles.json`). Claude picks the agent whose role fits, and has an agent other than the one who built it do the review.
  - *Planning & design*: drafts a plan or design when Claude hands one over (otherwise Claude does both itself). Writes no code.
  - *Development*: writes and fixes code, with basic tests and the docs that go with it.
  - *Research & analysis* (questions only): reads sources, code and data, and reports findings with evidence.
  - *UI/UX design*: designs and builds screens, user flows and wording.
  - *Test & review*: reviews and checks work others made, and adds missing tests.
  - *Summaries & extraction* (questions only): summarizes the files or text it is given and pulls out facts and figures.
  - *Ideas* (questions only): challenges Claude's answer or offers other ideas.
  - An agent with a *questions only* role changes no files, so tasks from Claude and the pipeline are refused. You can still give it a task yourself with *Ask directly*.
- **Auto-delegate:** with *Auto-delegate on* in the header row (it then reads *Auto-delegate: on*), Claude hands work to the fitting agent on its own. When off, it delegates only when you ask. The switch applies **to that session only**: every new session starts with it off (a new session Claude creates follows the session that created it, [3](#3-agent-cards)), and it stays on in that session after reloading plugins (`/reload-plugins`). After restarting the app, reopening that session finds it still on.
  - Even when it is on, Claude opens a discussion only for decisions where designs split, changes that are hard to undo, or large edits.
- **Agent report:** whether auto-delegate is on or off, AiDock tells Claude to start any answer that uses agent results with three lines.
  - The three lines are ① who did what ② one sentence an agent objected to or flagged (*no objections* if none) ③ what Claude chose and why.
  - Before handing off a task, Claude first writes one line in the chat, *Goal: … / Done when: …*, and puts the same line at the top of the task.
  - A turn that only asked the *Ideas* agent follows that role's opinion, judgment and final-summary layout instead of the three lines: the opinion it got, shortened; what Claude takes and doesn't, with the reason; and last, under *── Final summary ──*, the final answer with the opinions worked in, in a few lines (or one line saying the first answer stands, if none were taken).

## 8. Usage and Takeover

- **Usage ring:** hover over the ring on a card's first row for a short summary; click it to re-read usage and open a popup with each window (5-hour and/or weekly, depending on the agent), the amount used and the reset time. Click outside the popup to close it. An agent on an API key shows the tokens used in this session, split into input, output and cache, instead of the ring ([3](#3-agent-cards)).
- **Handed-off line:** the dimmed line under the header row shows how much this session handed to agents, how much of each agent's weekly limit has been used since (for example *Codex weekly +3%*), and API tokens.
  - Limits are account-wide, so use from other sessions and projects is mixed in (*includes other sessions*).
  - *(includes a reset)* is added when the limit reset in between.
- **Limit notices:** a notification pops up once when an agent or Claude passes 90% of a window.
- **Takeover:** when Claude's limit runs out, Takeover turns on and you keep working with agents through *Ask directly* on the cards. It turns off when the limit resets. You can also switch it with *Takeover on / off* in the header row.

## 9. Settings

Press **Settings ▾** in the header row to open it. Each setting is one row: its name, then its buttons (the chosen value is filled in). Hover over a button to see what it does. Each setting is one value per user, for every project.

![Settings ▾ opened: CLI updates and Auto sleep](../assets/settings.png)

### CLI updates: Auto / Notify / Off
How the agent CLIs (Codex, agy, OpenCode) are updated. For updating AiDock itself, see [Updates in the README](../README.md#updates).

| Mode | What it does |
|---|---|
| **Notify**, the default | When an agent CLI starts, AiDock only checks for a new version. If there is one, it shows a notification once and leaves *New version x.y.z* on the card. Nothing is installed |
| **Auto** | Right before starting an agent, checks for a new version, installs it and deletes old versions no longer in use. Skipped if the last check was less than 10 minutes ago. If Codex has started installing a new version, it waits for the install to finish and starts the new version (the first answer can take that much longer) |
| **Off** | No checks, no installs |

- **Update now**, at the end of the same row: in any mode, checks and installs the Codex, agy and OpenCode CLIs right away and deletes old versions.
- For OpenCode, an update replaces the `opencode.exe` on your PATH with the official GitHub release.
- AiDock starts agy with agy's own auto-update turned off. agy started outside AiDock is not affected.
- **New-version notice for AiDock:** with Notify or Auto, AiDock also checks the latest version of AiDock itself in its public GitHub repository once a day when you open a session. If a new version is out, it shows a notification once and leaves *AiDock x.y.z available* after *Settings ▾* in the header row. Hover over it to see the two ways to update and that the update applies from the next new session. AiDock does not install itself: see [Updates in the README](../README.md#updates) for how to get it. With Off, this check is skipped too.

### Auto sleep: On / Off
- The default is **on**. An agent CLI unused for 15 minutes is shut down to free memory.
- The card doesn't mark a sleeping agent, since there is nothing for you to do. The next question starts it again on its own: about 1 second for Codex and OpenCode, about 3 seconds for agy.
- It carries on the conversation: agy and OpenCode reopen their previous session; Codex gets the recent questions and answers (up to 6 pairs).
- An agent with a running task, a pending approval, or a part in a running flow is never rested.

### Color theme: `/team-theme`
You pick it with a command, not in the settings. It changes the background, text and accent colors of the Claude desktop app. There is no theme at first (*App default*).

| Command | What it does |
|---|---|
| `/team-theme` (or `/team-theme list`) | Shows the current theme and the themes you can pick |
| `/team-theme <name>` | Applies that theme. The other open sessions follow within a few seconds, and the theme you pick is remembered, so later sessions open with it |
| `/team-theme off` | Removes the theme and goes back to the app default. The other open sessions go back too |

| Theme | Brightness | Names for the command (any of them) |
|---|---|---|
| Eye Comfort | Light | `eye-comfort` · `eyecomfort` |
| Paper | Light | `paper` |
| Urban Sage | Light | `urban-sage` · `urbansage` |
| Clean Minimal | Light | `clean-minimal` · `cleanminimal` |
| Obsidian Dark | Dark | `obsidian-dark` · `obsidiandark` |
| Warm Latte | Light | `warm-latte` · `warmlatte` |

- Spaces and capitals in the name don't matter (`Obsidian Dark` works too).
- `/team-theme off` removes the app's whole theme, so a theme another plugin applied is removed too.

## 10. Record files

Kept in the project's `.team/` folder. A worktree session in the Claude app keeps everything in the worktree folder's own `.team/`; its roles and agent settings are copied once from the main folder when it is first opened and kept in `.team/history/`.

| File | Contents |
|---|---|
| `.team/minutes/<date>-<time>.md` | Log with the full questions and answers |
| `.team/DECISIONS.md` | Discussion outcomes |
| `.team/roles.json` | The roles a new conversation starts with (the ones picked last) |
| `.team/history/` | Session history, the ids used to carry conversations on, and each session's agent settings, roles and on/off state (we suggest leaving it out of git) |
| `.team/logs/` | Panel input log, for troubleshooting |

## 11. Troubleshooting

| Symptom | What to do |
|---|---|
| An agent is missing from the panel | Its `.exe` wasn't found on PATH. This happens when a CLI was installed only through npm (a `.cmd` shim). Install the official build and press *Reconnect* |
| A red *● Sign-in needed* | That agent's CLI is signed out. Sign in from a terminal, then press *Reconnect*: `codex login` for Codex, `opencode auth login` for OpenCode, and for agy start `agy` and sign in. An agent on an API key never shows it |
| Status is *Error* | Press *Reconnect*. If it persists, start that CLI in a terminal and check that it is still signed in |
| The model list is empty | Press *Connect to get the model list* on the card, or *Connect all to get the model lists* at the top |
| Pressing *API* shows *Couldn't change: No API key: …* | Check that the key is in the Windows user environment variable (`OPENAI_API_KEY` for Codex, `GEMINI_API_KEY` for agy). After adding it, press *API* again in the current session (no need to open a new session, [3](#3-agent-cards)) |
| Questions end with *The API key was refused* | Check and fix the key in that environment variable, then turn *API* off and on again in the current session (the key is re-read when you turn it on) |
| An approval press did nothing | Check that you also pressed **Send** at *Send '…'?* |
| The panel isn't showing | Press *Open panel* in the band above the input box, or type `/team`. Right after installing, open a new session |
| *IDLE · time* at the end of the header row and the cards don't change | The panel is resting after 10 minutes without use ([2](#2-the-panel-at-a-glance)). Press *IDLE* or send a message to wake it and fetch the latest. A session shown alongside another in split view stays as it is, even when the other session starts work, until you wake it |
| A notice like *aidock: its prompt.compose hook was skipped …* | The Claude app shows it on company (Team or Enterprise) accounts and on PCs whose settings a company manages. It can appear once per session (and once more, as *session.compact*, when the conversation is summarized), but AiDock keeps working as usual. Nothing to do |
| No switch to the new version | See [Updates in the README](../README.md#updates). A new version applies from the next session you open |
| The panel stays on *Retrying the AiDock engine connection: …* | The engine uses `127.0.0.1:47390`, an address reachable only from this PC. If another program uses that port, AiDock can't connect. See **Changing the port** below |
| That message ends with *Dynamic Client Registration rejected (HTTP 404)* | Windows may not be able to start `node`, which AiDock uses to connect. Run `cmd /c node -v` in a terminal. If it fails, install [Node.js](https://nodejs.org/). If Node.js is already installed, your PATH may be too long: `cmd` can't use a PATH over 8,191 characters (system and user together), so remove entries you no longer need. Then quit the Claude desktop app completely and start it again. If `node` runs fine, use `/reload-plugins` or open a new session |

**Changing the port:** in PowerShell, set the user environment variable `AIDOCK_PORT` to a port nothing else uses (for example 47391). Then quit the Claude desktop app completely and start it again.

```powershell
[Environment]::SetEnvironmentVariable('AIDOCK_PORT', '47391', 'User')
```

The engine accepts connections only from this PC (`127.0.0.1`), and only with a token made from a key in your user folder. For the same reason, no Windows Firewall prompt appears (checked on Windows 11).

**Engine log:** `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\AiDock\daemon\main.log` when started from the desktop app, otherwise `%LOCALAPPDATA%\AiDock\daemon\main.log`. When you report a problem, attach the end of this file with personal details such as account emails removed.
