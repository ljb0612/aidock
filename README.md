**English** | [한국어](README.ko.md)

# AiDock

A multi-AI team plugin for the Claude Code desktop app. Claude leads, and **Codex, agy (Antigravity) and OpenCode** work as its agents. Every AI runs on its own CLI login. Codex and agy can switch to an API key for a session if you want.

![AiDock team panel: the three agent cards with role, model, permission and usage, each with an Ask button](assets/panel.png)

<sub>The screenshots show version 0.0.112. Since 0.0.115, *Ask* is called *Ask directly* and sits at the right end of the settings rows, *Off* is next to *Settings*, and the role names are new.</sub>

> **Windows only, Claude desktop app only.** Made for people who pay for several AI subscriptions.
>
> AiDock's menus and messages are in English. What the AIs write follows the language of your conversation.

## Why AiDock

- **Agents remember the conversation.** AiDock doesn't start a fresh CLI for every question. It keeps a live conversation with Codex, agy and OpenCode for each working session, so you can follow up and hand off work without explaining everything again. The conversation carries on after an agent rests and restarts, after an engine update, and after a reboot.
- **You stay in control of every change.** Agents ask before anything risky, such as commands or files outside the folder (approval cards; for each agent you choose *Ask me*, *Auto-review* or *Full access*), and any finished task can be reverted in one step. Who did what is kept in the project's `.team/` folder as a log.
- **Every way of working, in one panel.** Discussions (rounds of opinions), relays (each agent picks up the last result), pipelines (plan → design → build → verify), roles, and per-agent usage, all in a side panel of the Claude desktop app.

## Architecture

![AiDock architecture: Claude and the AiDock panel in the Claude desktop app connect to one AiDock engine on your PC; the engine runs the Codex, agy and OpenCode CLIs and keeps records on the PC, and each CLI talks to its own AI service with its own sign-in](assets/en/architecture.png)

- One AiDock engine runs per Windows user. Every open Claude session and its panel connect to it inside this PC (`127.0.0.1`).
- The engine starts each agent's own CLI (`codex app-server`, `agy acp`, `opencode acp`) and keeps one conversation per working session.
- Each CLI talks to its own AI service with its own sign-in (or an API key). Logs, revert snapshots and settings stay on your PC ([Privacy](#privacy)).

## Requirements

- Windows 10 / 11 (x64). Tested on Windows 11.
- The [Claude desktop app](https://claude.ai/download) (Code tab) and the Claude Code CLI (`claude`, used by the install commands)
- A Claude plan that includes Claude Code (Pro, Max, Team and so on)
- [Node.js](https://nodejs.org/) 24 or later (`node` on PATH)
- [Git for Windows](https://git-scm.com/download/win) (used to revert agent tasks; the project does not need to be a git repository)
- The CLIs you want as agents (any subset works), each installed from its **official installer (.exe)** and signed in once:
  - [Codex](https://github.com/openai/codex), agy (Antigravity CLI), [OpenCode](https://github.com/anomalyco/opencode)
  - A CLI installed only through npm (a `.cmd` shim) counts as not installed and is hidden from the panel.

## Install

```powershell
claude plugin marketplace add ljb0612/aidock
```

Then install it in one of two ways:

- **One project only:** run the command below in that project's folder. AiDock is on in that project right away.
  ```powershell
  claude plugin install aidock@aidock --scope local
  ```
- **Every project:** run the command below. Afterwards you can turn it off and on per project: in that project's folder, run `claude plugin disable aidock@aidock --scope local` to turn it off, and the same with `enable` to turn it back on.
  ```powershell
  claude plugin install aidock@aidock
  ```

- Open a new session in the Claude desktop app and the team panel appears on the right. Turning AiDock off or on also applies from the next session you open.
- When a session opens in a project where AiDock is on, the engine starts the agent CLIs. If you use AiDock in only some projects, keep it on only there.

## Updates

- Automatic: in Claude Code, open `/plugin` → Marketplaces → `aidock` and turn on auto-update. It is off by default for marketplaces other than the official one.
- Manual: run `claude plugin marketplace update aidock`, then `claude plugin update aidock@aidock`. If you installed it for one project, run the second command in that project's folder with `--scope local` added.
- New-version notice: so that you hear about a new version even without auto-update, AiDock checks the latest version in its public GitHub repository once a day when you open a session. If a new version is out, it shows a notification once and leaves *AiDock x.y.z available* after *Settings ▾* in the panel's header row (hover over it to see how to update). You get the new version in one of the two ways above. With CLI updates set to Off in the panel's Settings ▾, there is no check.
- A new version applies from the next session you open.

## Uninstall

```powershell
claude plugin uninstall aidock@aidock
claude plugin marketplace remove aidock
```

- If you installed it for one project, run the first command in that project's folder with `--scope local` added.
- Uninstalling leaves the files AiDock made. To remove them, close the Claude desktop app, wait about 2 minutes for the engine to stop on its own, then delete:
  - `%USERPROFILE%\.aidock\`: settings and engine state
  - `%LOCALAPPDATA%\AiDock\`: engine log, revert snapshots and the settings of agy on an API key. When started from the desktop app it is `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\AiDock\`.
  - `.team/` in each project: logs, discussion outcomes, roles and session history

## How to use

The full guide is in the **[manual](docs/manual.md)**. A short summary:

A new session shows every agent card on one screen (the picture at the top). **Tab view** in the header row splits the panel into an *All* tab and one tab per agent, and **Single view** brings the cards back. The view you pick lasts for that session only. A card's own **Settings** button collapses its role, model and permission into one line.

<table>
  <tr>
    <td><img src="assets/tab-all.png" alt="Tab view: the All tab" width="380"></td>
    <td><img src="assets/tab-codex.png" alt="Tab view: the Codex tab" width="380"></td>
  </tr>
  <tr>
    <td><img src="assets/tab-agy.png" alt="Tab view: the agy tab" width="380"></td>
    <td><img src="assets/tab-opencode.png" alt="Tab view: the OpenCode tab" width="380"></td>
  </tr>
</table>

- **Connect agents:** they connect when a session opens. Turn off an agent you don't need on its panel card (its program shuts down too).
- **Ask Claude in plain words:** "Have Codex review this function", "Ask OpenCode to write the tests". Claude asks or assigns the work.
- **Ask directly:** press *Ask directly* on a card to ask or assign without going through Claude.
- **Approve and revert:** when an agent wants to do something its permission says to ask about (commands, files outside the folder and so on), an approval card appears in the panel. A finished task can be reverted (this may not work in a very large folder). If OpenCode tries to delete files during a task, AiDock refuses ([manual, 5](docs/manual.md#5-approvals-and-revert)).
- **Discussion, pipeline, relay:** `/aidock:discuss <topic>`, `/aidock:pipeline <feature>`. Ask Claude for a relay in plain words.
- **Roles and auto-delegate:** set a role per agent in the panel (Development, Research & analysis, Test & review, and more); it applies to that conversation, and a new conversation starts with the roles picked last. With auto-delegate on, Claude hands work to the agent whose role fits (in that session only; a new session starts with it off, and one Claude creates follows the creating session's team settings).
- **Usage:** click an agent's usage ring to re-read and show its usage.
- **Commands:** reopen a closed panel with `/team`. `/team-theme` recolors the Claude desktop app with an AiDock theme: `/team-theme` alone lists the themes and shows the current one, `/team-theme eye-comfort` (or another name) picks one, and `/team-theme off` goes back to the app default. There is no theme until you pick one. Picking or turning it off carries over to the other open sessions, and the one you pick is used in later sessions too ([manual 9](docs/manual.md#9-settings)).
- **Subscription or API key:** agents start on the account each CLI is signed in to (your subscription). For Codex and agy, turning on the *API* button in the card's header row moves that agent to an API key for this session only (turn it off to go back to the subscription; after restarting the app, the same session keeps it). Put the key in a Windows user environment variable (`OPENAI_API_KEY` for Codex, `GEMINI_API_KEY` for agy), then turn it on in the current session (no need to open a new session or restart the app). Charges go to that API account. If Codex itself is signed in with an API key (the same sign-in as the Codex app), it bills per use even with *API* off ([manual, 3](docs/manual.md#3-agent-cards)).
- **Records:** the log in `.team/minutes/`, discussion outcomes in `.team/DECISIONS.md`, the roles a new conversation starts with in `.team/roles.json`.

## Settings

Open **Settings ▾** at the end of the panel's header row. Each setting is one value per user, for every project.

![Settings ▾ opened: CLI updates (Auto, Notify, Off, Update now) and Auto sleep (On, Off)](assets/settings.png)

- **CLI updates: Auto / Notify / Off.** How the agent CLIs (Codex, agy, OpenCode) are updated. The default is **Notify**.
  - Notify: when an agent starts, AiDock only checks for a new version. If there is one, it shows a notification once and leaves 'New version x.y.z' on the agent's card. Nothing is installed.
  - Auto: right before starting an agent, AiDock checks for a new version, installs it and deletes old versions no longer in use (skipped if the last check was less than 10 minutes ago).
  - Off: no checks, no installs.
  - Update now: in any mode, checks, installs and deletes old versions right away.
  - For OpenCode, an update replaces the `opencode.exe` on your PATH with the official GitHub release. AiDock starts agy with agy's own auto-update turned off.
  - New versions of AiDock itself: with Notify or Auto, AiDock only checks and tells you; with Off, it doesn't check ([Updates](#updates)).
- **Auto sleep: On / Off.** The default is **On**. An agent CLI unused for 15 minutes is shut down to free memory. The next question starts it again on its own and carries on the conversation.

## Good to know

- **Language:** AiDock's own text is in English only, whatever your Windows language: menus, status, notifications, errors, and what Claude and the agents are told. Only what the AIs write (Claude's and the agents' answers, discussions) follows the language you use in the conversation.
- **Memory:** with all three agents running, AiDock uses about 1 GB including the engine. After 15 idle minutes the agent CLIs shut down and it drops to about 0.25 GB. A sleeping agent wakes in 1 to 3 seconds on the next question (measured on Windows 11).
- **API keys:** on an API key, the card shows the tokens used in this session, split into input, output and cache, instead of the usage ring (no cost is calculated). A free-tier Gemini API key has very small limits (5 requests a minute for flash models), too small to work as an agent.
- **Carrying on a conversation:** agy and OpenCode reopen their previous session. Codex gets the recent questions and answers (up to 6 pairs) in a new conversation.
- **An agent is missing from the panel:** its `.exe` wasn't found on PATH. Install the official build, then press Reconnect in the panel.
- **Port:** the engine listens on `127.0.0.1:47390`. It accepts connections only from this PC, and only with a token made from a key in your user folder. If another program uses that port, change it with the user environment variable `AIDOCK_PORT` ([manual, 11. Troubleshooting](docs/manual.md#11-troubleshooting)).
- **Engine log:** `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\AiDock\daemon\main.log` when started from the desktop app, otherwise `%LOCALAPPDATA%\AiDock\daemon\main.log`.
- **Project instructions:** each agent follows the instruction file its own CLI reads. Codex, agy and OpenCode read `AGENTS.md` in the project folder. To have Claude and all three agents read the same instructions, write them in `AGENTS.md` and put a single `@AGENTS.md` line in `CLAUDE.md` (Claude Code then imports `AGENTS.md` and reads it). AiDock doesn't edit instruction files or pass them to agents itself.

## Privacy

AiDock has no server of its own and collects nothing.

- **What AiDock itself sends out:** only the update checks and downloads for the agent CLIs, and the check for a new AiDock version. The agent CLI requests go to each CLI's official release source: OpenAI and GitHub for Codex, Google's update server for agy, GitHub for OpenCode. The AiDock check reads one version file from AiDock's public GitHub repository once a day. They carry no project or personal data. With CLI updates set to Off, and Update now not pressed, AiDock itself makes no network requests.
- **What you send to agents:** questions and files go to that AI's service through its own CLI and sign-in, under that service's terms and privacy policy. The same holds for Claude. An agent switched to an API key sends straight to the OpenAI API or Gemini API with that key, under that API account's terms and charges.
- **What stays on your PC:** the engine accepts connections only from this PC (`127.0.0.1`). The log, session history and panel input logs are kept in the project's `.team/` folder, settings, keys and the engine's state (such as the project folders of open sessions) in `%USERPROFILE%\.aidock\`, and the engine log, the settings and history of agy on an API key (`AiDock\agy-api-home`) and revert snapshots (`AiDock\shadow`) under `%LOCALAPPDATA%`. A snapshot is a copy of the project files taken right before each agent task, and snapshots are not removed automatically (files ignored by `.gitignore`, `node_modules`, `.team/minutes` and `.team/logs` are left out). An approval card's Windows notification (showing the command or file path) stays in the notification center until the card ends.
- AiDock doesn't read or store your sign-in credentials. Each CLI keeps its own login. API keys stay in your Windows user environment variables. The AiDock engine passes a key only to the agent CLI that runs on it, and never writes it to its state, logs or records.

## Support

AiDock was made for use inside a team. Issues and feature requests are not guaranteed a response.

## License

[MIT](LICENSE). Licenses of the open-source packages bundled in the engine are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
