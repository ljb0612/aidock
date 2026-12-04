**English** | [한국어](README.ko.md)

# AiDock

A multi-AI team plugin for the Claude Code desktop app. Claude leads, and **Codex, agy (Antigravity) and OpenCode** work as its teammates. Every AI runs on its own CLI login. Codex and agy can switch to an API key for a session if you want.

![AiDock team panel with Settings ▾ open: the three teammate cards with role, model, permission and usage, each with a Direct question button](assets/en/panel.png)

> **Windows only, Claude desktop app only.** Made for people who pay for several AI subscriptions.
>
> AiDock is in Korean or English, following your Windows regional format.

## Why AiDock

- **Teammates remember the conversation.** AiDock doesn't start a fresh CLI for every question. It keeps a live conversation with Codex, agy and OpenCode for each working session, so you can follow up and hand off work without explaining everything again. The conversation carries on after a teammate rests and restarts, after an engine update, and after a reboot.
- **You stay in control of every change.** Teammates ask before they edit files or run commands (approval cards), and any finished task can be reverted in one step. Who did what is kept in the project's `.team/` folder as a work log and meeting notes.
- **Every way of working, in one panel.** Discussions (rounds of opinions), relays (each teammate picks up the last result), pipelines (plan → design → build → check), roles, and per-teammate usage, all in a side panel of the Claude desktop app.

## Architecture

![AiDock architecture: Claude and the AiDock panel in the Claude desktop app connect to one AiDock engine on your PC; the engine runs the Codex, agy and OpenCode CLIs and keeps records on the PC, and each CLI talks to its own AI service with its own sign-in](assets/en/architecture.png)

- One AiDock engine runs per Windows user. Every open Claude session and its panel connect to it inside this PC (`127.0.0.1`).
- The engine starts each teammate's own CLI (`codex app-server`, `agy acp`, `opencode acp`) and keeps one conversation per working session.
- Each CLI talks to its own AI service with its own sign-in (or an API key). Meeting notes, revert snapshots and settings stay on your PC ([Privacy](#privacy)).

## Requirements

- Windows 10 / 11 (x64). Tested on Windows 11.
- The [Claude desktop app](https://claude.ai/download) (Code tab) and the Claude Code CLI (`claude`, used by the install commands)
- A Claude plan that includes Claude Code (Pro, Max, Team and so on)
- [Node.js](https://nodejs.org/) 24 or later (`node` on PATH)
- [Git for Windows](https://git-scm.com/download/win) (used to revert teammate tasks; the project does not need to be a git repository)
- The CLIs you want as teammates (any subset works), each installed from its **official installer (.exe)** and signed in once:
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
- When a session opens in a project where AiDock is on, the engine starts the teammate programs. If you use AiDock in only some projects, keep it on only there.

## Updates

- Automatic: in Claude Code, open `/plugin` → Marketplaces → `aidock` and turn on auto-update. It is off by default for marketplaces other than the official one.
- Manual: run `claude plugin marketplace update aidock`, then `claude plugin update aidock@aidock`. If you installed it for one project, run the second command in that project's folder with `--scope local` added.
- New-version notice: so that you hear about a new version even without auto-update, AiDock checks the latest version in its public GitHub repository once a day when you open a session. If a new version is out, it shows a notification once and leaves *AiDock new version x.y.z* after *Settings ▾* in the panel's header row (hover over it to see how to update). You get the new version in one of the two ways above. With Engine updates set to Off in the panel's Settings ▾, there is no check.
- A new version applies from the next session you open.

## Uninstall

```powershell
claude plugin uninstall aidock@aidock
claude plugin marketplace remove aidock
```

- If you installed it for one project, run the first command in that project's folder with `--scope local` added.
- Uninstalling leaves the files AiDock made. To remove them, close the Claude desktop app, wait about 5 minutes for the engine to stop on its own, then delete:
  - `%USERPROFILE%\.aidock\`: settings and engine state
  - `%LOCALAPPDATA%\AiDock\`: engine log, revert snapshots and the settings of agy on an API key. When started from the desktop app it is `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\AiDock\`.
  - `.team/` in each project: meeting notes, discussion outcomes, roles and session history

## How to use

The full guide is in the **[manual](docs/manual.md)**. A short summary:

A new session shows every teammate card on one screen (the picture at the top). **Tab view** in the header row splits the panel into an *All* tab and one tab per teammate, and **Single view** brings the cards back. The view you pick lasts for that session only. A card's own **Settings** button folds its role, model and permission into one line.

<table>
  <tr>
    <td><img src="assets/en/tab-all.png" alt="Tab view: the All tab" width="380"></td>
    <td><img src="assets/en/tab-codex.png" alt="Tab view: the Codex tab" width="380"></td>
  </tr>
  <tr>
    <td><img src="assets/en/tab-agy.png" alt="Tab view: the agy tab" width="380"></td>
    <td><img src="assets/en/tab-opencode.png" alt="Tab view: the OpenCode tab" width="380"></td>
  </tr>
</table>

- **Connect teammates:** they connect when a session opens. Turn off a teammate you don't need on its panel card (its program shuts down too).
- **Ask Claude in plain words:** "Have Codex review this function", "Ask OpenCode to write the tests". Claude asks or assigns the work.
- **Direct question:** use a card's direct-question box to ask or assign without going through Claude.
- **Approve and revert:** when a teammate wants to edit files or run a command, an approval card appears in the panel. A finished task can be reverted.
- **Discuss, pipeline, relay:** `/aidock:discuss <topic>`, `/aidock:pipeline <feature>`. Ask Claude for a relay in plain words.
- **Roles and auto-delegate:** set a role per teammate in the panel (Design · build, Research · UI, Test · tidy-up, and more). With auto-delegate on, Claude hands work to the teammate whose role fits (in that session only; a new session starts with it off).
- **Usage:** click a teammate's usage ring to re-read and show its usage.
- **Commands:** reopen a closed panel with `/team`. `/team-theme` recolours the Claude desktop app with an AiDock theme: `/team-theme` alone lists the themes and shows the current one, `/team-theme eye-comfort` (or another name) picks one, and `/team-theme off` goes back to the app's own look. There is no theme until you pick one. Picking or turning it off carries over to the other open sessions, and the one you pick is used in later sessions too ([manual 9](docs/manual.md#9-settings)).
- **Subscription or API key:** teammates start on the account each CLI is signed in to (your subscription). For Codex and agy, turning on the *API* button in the card's header row moves that teammate to an API key for this session only (turn it off to go back to the subscription). Put the key in a Windows user environment variable (`OPENAI_API_KEY` for Codex, `GEMINI_API_KEY` for agy), then turn it on in a new session (no need to restart the app). Charges go to that API account. If Codex itself is signed in with an API key (the same sign-in as the Codex app), it bills per use even with *API* off ([manual, 3](docs/manual.md#3-teammate-cards)).
- **Records:** meeting notes in `.team/minutes/`, discussion outcomes in `.team/DECISIONS.md`, roles in `.team/roles.json`.

## Settings

Open **Settings ▾** at the end of the panel's header row. Each setting is one value per user, for every project.

![Settings ▾ opened: Engine updates (Automatic, Notify, Off, Update now) and Auto sleep (On, Off)](assets/en/settings.png)

- **Engine updates: Automatic / Notify / Off.** How the teammates' CLIs (Codex, agy, OpenCode) are updated. The default is **Notify**.
  - Notify: when a teammate starts, AiDock only checks for a new version. If there is one, it shows a notification once and leaves 'New version x.y.z' on the teammate's card. Nothing is installed.
  - Automatic: right before starting a teammate, AiDock checks for a new version, installs it and deletes old versions no longer in use (skipped if the last check was less than 10 minutes ago).
  - Off: no checks, no installs.
  - Update now: in any mode, checks, installs and deletes old versions right away.
  - For OpenCode, an update replaces the `opencode.exe` on your PATH with the official GitHub release. AiDock starts agy with agy's own auto-update turned off.
  - New versions of AiDock itself: with Notify or Automatic, AiDock only checks and tells you; with Off, it doesn't check ([Updates](#updates)).
- **Auto sleep: On / Off.** The default is **On**. A teammate program unused for 15 minutes is shut down to free memory. The next question starts it again on its own and carries on the conversation.

## Good to know

- **Language:** when a session opens, the panel follows the Regional format in Windows Settings (Time & language → Language & region): Korean for a Korean region, English for any other. There is no switch in the panel. Messages from the engine, Windows notifications, what Claude and the teammates are told, and the headings of record files (meeting notes, `DECISIONS.md`) follow it too. Only the engine log stays in Korean.
- **Memory:** with all three teammates running, AiDock uses about 1 GB including the engine. After 15 idle minutes the teammate programs shut down and it drops to about 0.25 GB. A sleeping teammate wakes in 1 to 3 seconds on the next question (measured on Windows 11).
- **API keys:** on an API key, the card shows the tokens used in this session, split into input, answer and cache, instead of the usage ring (no cost is calculated). A free-tier Gemini API key has very small limits (5 requests a minute for flash models), too small to work as a teammate.
- **Carrying on a conversation:** agy and OpenCode reopen their previous session. Codex gets the recent questions and answers (up to 6 pairs) in a new conversation.
- **A teammate is missing from the panel:** its `.exe` wasn't found on PATH. Install the official build, then press Reconnect in the panel.
- **Port:** the engine listens on `127.0.0.1:47390`. It accepts connections only from this PC, and only with a token made from a key in your user folder. If another program uses that port, change it with the user environment variable `AIDOCK_PORT` ([manual, 11. Troubleshooting](docs/manual.md#11-troubleshooting)).
- **Engine log:** `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\AiDock\daemon\main.log` when started from the desktop app, otherwise `%LOCALAPPDATA%\AiDock\daemon\main.log`.

## Privacy

AiDock has no server of its own and collects nothing.

- **What AiDock itself sends out:** only the engine update checks and downloads for the teammate CLIs, and the check for a new AiDock version. The teammate CLI requests go to each CLI's official release source: OpenAI and GitHub for Codex, Google's update server for agy, GitHub for OpenCode. The AiDock check reads one version file from AiDock's public GitHub repository once a day. They carry no project or personal data. With Engine updates set to Off, and Update now not pressed, AiDock itself makes no network requests.
- **What you send to teammates:** questions and files go to that AI's service through its own CLI and sign-in, under that service's terms and privacy policy. The same holds for Claude. A teammate switched to an API key sends straight to the OpenAI API or Gemini API with that key, under that API account's terms and charges.
- **What stays on your PC:** the engine accepts connections only from this PC (`127.0.0.1`). Meeting notes, session history and panel logs are kept in the project's `.team/` folder, settings, keys and the engine's state (such as the project folders of open sessions) in `%USERPROFILE%\.aidock\`, and the engine log, the settings and history of agy on an API key (`AiDock\agy-api-home`) and revert snapshots (`AiDock\shadow`) under `%LOCALAPPDATA%`. A snapshot is a copy of the project files taken right before each teammate task, and snapshots are not removed automatically (files ignored by `.gitignore`, `node_modules`, `.team/minutes` and `.team/logs` are left out). An approval card's Windows notification (showing the command or file path) stays in the notification center until the card ends.
- AiDock doesn't read or store your sign-in credentials. Each CLI keeps its own login. API keys stay in your Windows user environment variables. The AiDock engine passes a key only to the teammate CLI that runs on it, and never writes it to its state, logs or records.

## Support

AiDock was made for use inside a team. Issues and feature requests are not guaranteed a response.

## License

[MIT](LICENSE). Licenses of the open-source packages bundled in the engine are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
