**English** | [한국어](manual.ko.md) · [← README](../README.md)

# AiDock manual

AiDock has two parts: a **team panel** beside the Claude Code desktop app, and **team tools** that Claude uses to hand work to teammates. This manual walks through the panel and explains how to work with the team.

> When a session opens, the panel follows your Windows regional format: Korean for a Korean region, English for any other ([README, Good to know](../README.md#good-to-know)). This manual uses the English names. Only the engine log stays in Korean.

Contents
1. [Getting started](#1-getting-started)
2. [The panel at a glance](#2-the-panel-at-a-glance)
3. [Teammate cards](#3-teammate-cards)
4. [Handing out work](#4-handing-out-work)
5. [Approvals and revert](#5-approvals-and-revert)
6. [Ways of working together: discuss, relay, pipeline](#6-ways-of-working-together-discuss-relay-pipeline)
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
4. Teammates connect when the session opens. A card that reads *Idle* is ready.

> A teammate whose CLI isn't found on PATH doesn't appear in the panel ([11. Troubleshooting](#11-troubleshooting)).

## 2. The panel at a glance

![Single view with Settings ▾ open: the header row, Engine updates and Auto sleep, the three teammate cards with their settings rows open, and recent questions and tasks](../assets/en/panel.png)

| Area | What it does |
|---|---|
| **Header row** | *Takeover on*, *Reconnect* for all teammates, *Tab view* / *Single view*, *Auto-delegate on*, *Settings ▾*. When a new AiDock version is out, *AiDock new version x.y.z* at the end (section 9, Engine updates) |
| **Handed-off line** | A dimmed line under the header row: what this session handed to teammates (questions, tasks, discussions), the teammate limits used since and API tokens. It shows once something has been handed off ([8](#8-usage-and-takeover)) |
| **Views** | A new session opens in **Single view**: every teammate card on one screen, with recent questions and tasks below. *Tab view* in the header row splits the panel into tabs, and *Single view* brings the cards back. The view you pick lasts for that session only |
| **Tabs** (Tab view) | An *All* tab plus one tab per teammate. *All* shows one row per teammate; click a name to open its tab, and turn it on or off at the right end of the row |
| **Teammate card** | One teammate's status, model, current work and direct question ([3](#3-teammate-cards)) |
| **Question and task records** | What you sent, the answers, changed files and approval cards |
| **Band above the input box** | A short team status while the panel is hidden |

Status words: **Idle**, **Starting**, **Thinking**, **Answering**, **Awaiting approval**, **Error**. The status dot blinks while a teammate works. If a teammate's CLI isn't signed in, a red **● Sign-in needed** shows instead of the status, with how to sign in again ([11](#11-troubleshooting)).

## 3. Teammate cards

![The Codex card in Tab view with its settings rows (role, model, permission) open](../assets/en/tab-codex.png)

- **First row:** name, status, role and usage ring. A teammate with a newer CLI release shows *New version x.y.z*. If the last update check or install failed, it shows *Update check failed: …* or *Update failed: …* until the next one succeeds.
- **API (Codex and agy):** an on/off button just before *Settings* at the right of the first row. On, it is filled with the teammate's color; off, it is gray. Hover over it to see a tip like *On: the API key (OPENAI_API_KEY), billed per use · Off: your subscription*.
  - **Off** (the default): the teammate runs on the account its CLI is signed in to (your subscription). Codex uses the same sign-in as the Codex app and `codex login`. If that sign-in uses an API key, Codex bills per use even with *API* off. To use the subscription, sign in again with your ChatGPT account (`codex login`).
  - **On:** the teammate runs on an API key, and charges go to that API account. Put the key in a Windows user environment variable (`OPENAI_API_KEY` for Codex, `GEMINI_API_KEY` for agy). Then open a new session and turn it on there (no need to restart the app). Without a key it doesn't turn on and a notification says so (the tip also says *No key, so it cannot be turned on*). With a wrong key, questions end with *The API key was refused* ([11](#11-troubleshooting)).
    ```powershell
    [Environment]::SetEnvironmentVariable('OPENAI_API_KEY', '<API key>', 'User')
    ```
  - When it is on, the usage ring's place shows the tokens used on the API in this session, split as *API · input a · answer b · cache c*. Without a split it shows the total (*API · N tokens*), and *API · pay per use* until anything is known. No cost is calculated.
  - It is per session, and a new session always starts with it off (subscription). Only the panel can turn it on or off; Claude doesn't. It doesn't switch while the teammate is answering or working.
  - After turning it on or off, the next question starts a new conversation (the engine passes in the earlier questions and answers). When it is on, the chosen model, thinking level and fast mode aren't used (the two accounts list different models). Choices made while it is on aren't kept for the project, and turning it off brings back the ones this session used on the subscription.
  - agy on an API key runs apart from your usual agy, with its own settings and history folder, so it never touches your usual agy's Google sign-in.
  - A free-tier Gemini API key has very small limits (5 requests a minute for flash models).
- **Settings rows:**
  - **Role:** what this teammate takes on ([7](#7-roles-and-auto-delegate)).
  - **Model and thinking level:** picked from the list the teammate's CLI reports. If the list is empty, press *Connect to get the model list*.
  - **Fast mode (Codex):** the lightning button `⚡ Fast` at the end of the model and thinking-level row. Dimmed means off; filled with the teammate's color means on. Each press turns it on or off from the next question. On, answers come faster but use more of your usage.
    - It shows only for models that have a fast tier, and its name is whatever Codex reports. With the settings rows folded, the summary line shows `⚡ Fast` while it is on.
    - Until you press it, Codex's own setting (`service_tier` in `config.toml`) applies. Once pressed, the choice stays with this project, and new sessions start with it.
  - **Permission:** whether the teammate asks before editing files. The choices differ per teammate. OpenCode always asks before shell commands, whatever this is set to ([5](#5-approvals-and-revert)).
  - The model, thinking level, fast mode and permission you pick stay with this project, and new sessions start with them. A session already open keeps its own choices when another session changes them, and gets them back when it reattaches after an app restart or an engine update.
  - The *Settings* button at the right end of the first row folds the settings rows into a one-line summary and back.
- **Buttons:**
  - **Direct question:** ask or assign work to this teammate without going through Claude ([4](#4-handing-out-work)).
  - **Stop:** stops the current work.
  - **Off / On:** takes the teammate out of this session. It finishes its current work, then its program shuts down and frees memory. On/off is per session.

## 4. Handing out work

### Ask Claude in plain words
This is the usual way. Claude, as the lead, decides whether to ask or to assign, then checks the result and wraps it up.

- "Have Codex review this function"
- "Ask agy to research the current way to use this library"
- "Ask OpenCode to write tests for `utils.ts`"

Claude has two team tools:
- **Question:** read-only. The teammate answers without changing files.
- **Task:** the teammate may edit files or run commands. An approval card appears before it does ([5](#5-approvals-and-revert)).

### Direct question
Press **Direct question** on a card to open an input box inside the card.
1. Pick the kind: **Question, read-only** or **Task, edits files**.
2. Type and press Enter to send. Shift+Enter starts a new line.
3. The result shows under the box and in the records. *Close question* closes the box.

### Reading answers
- Long answers show only the beginning. **More** loads the rest.
- **Show full question** shows what was sent. **Show thinking** shows the teammate's thinking (the last 3,000 characters).
- Full texts are also kept in the meeting notes ([10](#10-record-files)).
- Earlier questions and tasks fold under **▶ Earlier runs (n)**. *More (n left)* shows more; *Fold* closes it.

## 5. Approvals and revert

### Approval cards
When a teammate wants to edit a file or run a command during a task, an **approval card** appears in the panel. It shows what will happen (command, files, folder). For each new card, the panel opens and a toast pops up.

1. Press one of the choices the teammate offers (for example *Allow* or *Reject*).
2. When *Send '…'?* appears, press **Send**. Pressed the wrong one? Press **Back**.

An approval card left unanswered is canceled after 10 minutes.

OpenCode asks with a card before every shell command, even when its permission is *Auto edits*. If you reject it, OpenCode stops that task there.

**Windows notifications:** so you notice while looking at another session, a Windows notification also appears when an approval card arrives.
- The first one shows briefly and stays in the notification center.
- 2 minutes before the card runs out, it turns into a notification that stays on screen until you press *Dismiss*.
- When the card ends (answered, timed out, or the task ended), the notification is removed from the notification center too.
- The notification shows the Claude app's name and icon. Turning Claude off under Notifications in Windows Settings turns these off as well.
- The notification shows the command or file path awaiting approval.

### Revert
Each finished task lists its changed files and has a **Revert task #n** button.

1. Press it and confirm with **Send revert**. The files go back to how they were before that task.
2. After a revert, **Cancel revert** undoes it (the last one only).

- Files changed later by someone else, or files whose author is uncertain, are left alone.
- Revert is hidden while a task is running.

## 6. Ways of working together: discuss, relay, pipeline

| Mode | What happens | How to start |
|---|---|---|
| **Discuss** | Claude and the teammates give their views on one topic. One round by default; one more round only if objections or open issues remain. The outcome is written to `.team/DECISIONS.md` | `/aidock:discuss <topic, background, constraints>` or "Hold a team discussion on this" |
| **Relay** | Each teammate picks up the previous one's result and builds on it | "Relay it: agy researches, then Codex designs from that" |
| **Pipeline** | One small feature from start to finish: Plan (agy) → Design (Claude) → Build (Codex) → Check (review + tests). After each stage, Claude asks in the chat whether to go on | `/aidock:pipeline <feature, constraints>` |

- While a flow runs, its card in the panel shows rounds, turns, stages and each teammate's answer. Discussion views appear as each teammate answers.
- During Takeover ([8](#8-usage-and-takeover)) the pipeline continues from the panel: *Approve <stage>* moves to the next stage, and *Hand over to <teammate>* passes a stage owned by Claude or by a teammate out of quota to another teammate.

## 7. Roles and auto-delegate

- **Roles:** pick one per teammate under *Role* on the card (for example *Design · build*, *Research · UI*, *Test · tidy-up*, *Analysis*, *Ideas*). Roles are saved per project in `.team/roles.json`. Claude picks the teammate whose role fits, and has a teammate other than the one who built it do the review.
- **Auto-delegate:** with *Auto-delegate on* in the header row (it then reads *Auto-delegate: on*), Claude hands work to the fitting teammate on its own. When off, it delegates only when you ask. The switch applies **to that session only**: every new session starts with it off, and it stays on in that session after reloading plugins (`/reload-plugins`).
  - Even when it is on, Claude opens a discussion only for decisions where designs split, changes that are hard to undo, or large edits.
- **Teammate report:** whether auto-delegate is on or off, AiDock tells Claude to start any answer that uses teammate results with three lines.
  - The three lines are ① who did what ② one sentence a teammate objected to or flagged (*no objections* if none) ③ what Claude chose and why.
  - Before handing off a task, Claude first writes one line in the chat, *Goal: … / Done when: …*, and puts the same line at the top of the task.
  - A turn that only asked the *Ideas* teammate follows that role's opinion-and-judgment layout instead of the three lines.

## 8. Usage and Takeover

- **Usage ring:** hover over the ring on a card's first row for a short summary; click it to re-read usage and open a popup with each window (5-hour and/or weekly, depending on the teammate), the amount used and the reset time. Click outside the popup to close it. A teammate on an API key shows the tokens used in this session, split into input, answer and cache, instead of the ring ([3](#3-teammate-cards)).
- **Handed-off line:** the dimmed line under the header row shows how much this session handed to teammates, how much of each teammate's weekly limit has been used since (for example *Codex weekly +3%*), and API tokens.
  - Limits are account-wide, so use from other sessions and projects is mixed in (*includes other sessions*).
  - *(past a reset)* is added when the limit reset in between.
- **Limit notices:** a notification pops up once when a teammate or Claude passes 90% of a window.
- **Takeover:** when Claude's limit runs out, Takeover turns on and you keep working with teammates through *Direct question* on the cards. It turns off when the limit resets. You can also switch it with *Takeover on / off* in the header row.

## 9. Settings

Press **Settings ▾** in the header row to open it. Each setting is one row: its name, then its buttons (the chosen value is filled in). Hover over a button to see what it does. Each setting is one value per user, for every project.

![Settings ▾ opened: Engine updates and Auto sleep](../assets/en/settings.png)

### Engine updates: Automatic / Notify / Off
How the teammates' CLIs (Codex, agy, OpenCode) are updated. For updating AiDock itself, see [Updates in the README](../README.md#updates).

| Mode | What it does |
|---|---|
| **Notify**, the default | When a teammate program starts, AiDock only checks for a new version. If there is one, it shows a notification once and leaves *New version x.y.z* on the card. Nothing is installed |
| **Automatic** | Right before starting a teammate, checks for a new version, installs it and deletes old versions no longer in use. Skipped if the last check was less than 10 minutes ago |
| **Off** | No checks, no installs |

- **Update now**, at the end of the same row: in any mode, checks and installs the Codex, agy and OpenCode CLIs right away and deletes old versions.
- For OpenCode, an update replaces the `opencode.exe` on your PATH with the official GitHub release.
- AiDock starts agy with agy's own auto-update turned off. agy started outside AiDock is not affected.
- **New-version notice for AiDock:** with Notify or Automatic, AiDock also checks the latest version of AiDock itself in its public GitHub repository once a day when you open a session. If a new version is out, it shows a notification once and leaves *AiDock new version x.y.z* after *Settings ▾* in the header row. Hover over it to see the two ways to update and that the update applies from the next new session. AiDock does not install itself: see [Updates in the README](../README.md#updates) for how to get it. With Off, this check is skipped too.

### Auto sleep: On / Off
- The default is **on**. A teammate program unused for 15 minutes is shut down to free memory.
- The card doesn't mark a sleeping teammate, since there is nothing for you to do. The next question starts it again on its own: about 1 second for Codex and OpenCode, about 3 seconds for agy.
- It carries on the conversation: agy and OpenCode reopen their previous session; Codex gets the recent questions and answers (up to 6 pairs).
- A teammate with a running task, a pending approval, or a part in a running flow is never rested.

### Colour theme: `/team-theme`
You pick it with a command, not in the settings. It changes the background, text and accent colours of the Claude desktop app. There is no theme at first (the app's own look).

| Command | What it does |
|---|---|
| `/team-theme` (or `/team-theme list`) | Shows the current theme and the themes you can pick |
| `/team-theme <name>` | Applies that theme. The other open sessions follow within a few seconds, and the theme you pick is remembered, so later sessions open with it |
| `/team-theme off` | Removes the theme and goes back to the app's own look. The other open sessions go back too |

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

Kept in the project's `.team/` folder.

| File | Contents |
|---|---|
| `.team/minutes/<date>-<time>.md` | Meeting notes with the full questions and answers |
| `.team/DECISIONS.md` | Discussion outcomes |
| `.team/roles.json` | The role picked for each teammate |
| `.team/history/` | Session history, the ids used to carry conversations on, and each session's teammate settings and on/off state (we suggest leaving it out of git) |
| `.team/logs/` | Panel input log, for troubleshooting |

## 11. Troubleshooting

| Symptom | What to do |
|---|---|
| A teammate is missing from the panel | Its `.exe` wasn't found on PATH. This happens when a CLI was installed only through npm (a `.cmd` shim). Install the official build and press *Reconnect* |
| A red *● Sign-in needed* | That teammate's CLI is signed out. Sign in from a terminal, then press *Reconnect*: `codex login` for Codex, `opencode auth login` for OpenCode, and for agy start `agy` and sign in. A teammate on an API key never shows it |
| Status is *Error* | Press *Reconnect*. If it persists, start that CLI in a terminal and check that it is still signed in |
| The model list is empty | Press *Connect to get the model list* on the card, or *Connect all* |
| Pressing *API* shows *No API key, so nothing changed* | Check that the key is in the Windows user environment variable (`OPENAI_API_KEY` for Codex, `GEMINI_API_KEY` for agy). After adding it, open a new session and choose it again ([3](#3-teammate-cards)) |
| Questions end with *The API key was refused* | Check and fix the key in that environment variable, then open a new session and turn *API* on again. Sessions already open keep the old key |
| An approval press did nothing | Check that you also pressed **Send** at *Send '…'?* |
| The panel isn't showing | Press *Open panel* in the band above the input box, or type `/team`. Right after installing, open a new session |
| A notice like *aidock: its prompt.compose hook was skipped …* | The Claude app shows it on company (Team or Enterprise) accounts and on PCs whose settings a company manages. It can appear once per session (and once more, as *session.compact*, when the conversation is summarized), but AiDock keeps working as usual. Nothing to do |
| No switch to the new version | See [Updates in the README](../README.md#updates). A new version applies from the next session you open |
| The panel stays on *Retrying the AiDock engine connection: …* | The engine uses `127.0.0.1:47390`, an address reachable only from this PC. If another program uses that port, AiDock can't connect. See **Changing the port** below |

**Changing the port:** in PowerShell, set the user environment variable `AIDOCK_PORT` to a port nothing else uses (for example 47391). Then quit the Claude desktop app completely and start it again.

```powershell
[Environment]::SetEnvironmentVariable('AIDOCK_PORT', '47391', 'User')
```

The engine accepts connections only from this PC (`127.0.0.1`), and only with a token made from a key in your user folder. For the same reason, no Windows Firewall prompt appears (checked on Windows 11).

**Engine log:** `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\AiDock\daemon\main.log` when started from the desktop app, otherwise `%LOCALAPPDATA%\AiDock\daemon\main.log`. When you report a problem, attach the end of this file with personal details such as account emails removed.
