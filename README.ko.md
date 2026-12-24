[English](README.md) | **한국어**

# AiDock

Claude Code 데스크톱 앱에서 Claude가 팀장이 되어 **Codex · agy(Antigravity) · OpenCode**와 함께 일하는 멀티 AI 팀 플러그인입니다. 모든 AI는 각자 로그인한 CLI로 돕니다. Codex · agy는 원하면 세션마다 API 키로 바꿔 쓸 수 있습니다.

![AiDock 팀 패널: 팀원 셋의 카드에서 역할 · 모델 · 권한 · 사용량을 보고, 바로 질문합니다](assets/panel.png)

<sub>화면 사진은 0.0.112 때 것입니다. 0.0.115부터 'Ask'는 'Ask directly'로 바뀌어 설정 줄 오른쪽 끝에, 'Off'는 'Settings' 옆에 있고, 역할 이름도 새것입니다.</sub>

> **Windows 전용 · Claude 데스크톱 앱 전용**입니다. AI 구독을 여러 개 쓰는 사람을 위해 만들었습니다.
>
> AiDock의 메뉴 · 알림 같은 화면 글은 영어입니다. AI가 쓰는 답과 토론만 대화 언어를 따릅니다.

## 무엇이 다른가

- **팀원이 대화를 기억합니다.** 물을 때마다 CLI를 새로 띄우지 않습니다. 작업 세션마다 Codex · agy · OpenCode와의 대화를 살려 두어, 앞에서 한 이야기에 이어서 묻고 맡길 수 있습니다. 쉬느라 프로그램이 내려갔다 다시 켜져도, 엔진이 바뀌거나 PC를 다시 켜도 앞 대화를 이어 갑니다.
- **고치는 것은 내가 쥐고 있습니다.** 팀원은 명령이나 폴더 밖 파일처럼 위험할 수 있는 일을 하기 전에 승인 카드로 묻습니다 (팀원마다 'Ask me' · 'Auto-review' · 'Full access' 가운데 고릅니다). 끝난 작업은 한 번에 되돌릴 수 있습니다. 누가 무엇을 했는지는 프로젝트의 `.team/`에 작업 기록과 회의록으로 남습니다.
- **일하는 방식을 패널 하나에서.** 토론(여럿이 라운드를 돌며 의견 내기), 릴레이(앞 사람의 결과를 이어받기), 파이프라인(기획 → 설계 → 구현 → 검증), 역할, 팀원별 사용량을 Claude 데스크톱 앱 옆 패널에서 보고 다룹니다.

## 구조

![AiDock 구조: Claude 데스크톱 앱의 Claude와 AiDock 패널이 이 PC의 AiDock 엔진 하나에 붙고, 엔진이 Codex · agy · OpenCode CLI를 띄우고 기록을 이 PC에 남기며, 각 CLI는 자기 로그인으로 AI 서비스에 요청합니다](assets/ko/architecture.png)

- AiDock 엔진은 Windows 사용자마다 하나만 돕니다. 열려 있는 Claude 세션과 패널이 모두 이 PC 안에서 (`127.0.0.1`) 이 엔진에 붙습니다.
- 엔진이 팀원마다 그 팀원의 CLI를 띄우고 (`codex app-server` · `agy acp` · `opencode acp`), 작업 세션마다 대화를 하나씩 이어 갑니다.
- 각 CLI는 자기 로그인 (또는 API 키)으로 자기 AI 서비스에 보냅니다. 회의록 · 되돌리기 스냅샷 · 설정은 이 PC에 남습니다 ([개인 정보](#개인-정보)).

## 필요한 것

- Windows 10 / 11 (x64). Windows 11에서 확인했습니다.
- [Claude 데스크톱 앱](https://claude.ai/download) (Code 탭)과 Claude Code CLI(`claude`, 설치 명령에 씁니다)
- Claude Code를 쓸 수 있는 Claude 요금제 (Pro · Max · Team 등)
- [Node.js](https://nodejs.org/) 24 이상 (`node`가 PATH에 있어야 합니다)
- [Git for Windows](https://git-scm.com/download/win) (팀원 작업을 되돌릴 때 씁니다. 프로젝트가 git 저장소일 필요는 없습니다)
- 팀원으로 쓸 CLI: 가진 것만 있어도 됩니다. 각자 **공식 설치본(.exe)**으로 깔고 한 번 로그인해 둡니다.
  - [Codex](https://github.com/openai/codex) · agy (Antigravity CLI) · [OpenCode](https://github.com/anomalyco/opencode)
  - npm으로 깔아 `.cmd`만 있는 CLI는 설치되지 않은 것으로 보고 패널에서 숨깁니다.

## 설치

```powershell
claude plugin marketplace add ljb0612/aidock
```

그다음 두 방식 중 하나로 설치합니다.

- **한 프로젝트에만 설치:** 그 프로젝트 폴더에서 아래 명령을 실행합니다. 설치하면 그 프로젝트에서 바로 켜집니다.
  ```powershell
  claude plugin install aidock@aidock --scope local
  ```
- **모든 프로젝트에 설치 (전역):** 아래 명령을 실행합니다. 설치한 뒤 프로젝트마다 끄고 켤 수 있습니다. 끌 프로젝트 폴더에서 `claude plugin disable aidock@aidock --scope local`을 실행하고, 다시 켤 때는 `disable` 대신 `enable`을 씁니다.
  ```powershell
  claude plugin install aidock@aidock
  ```

- 설치한 뒤 Claude 데스크톱 앱에서 새 세션을 열면 오른쪽에 팀 패널이 보입니다. 끄고 켠 것도 새로 여는 세션부터 적용됩니다.
- AiDock이 켜진 프로젝트에서는 세션을 열면 엔진이 팀원 프로그램을 띄웁니다. 몇 프로젝트에서만 쓴다면 그 프로젝트에서만 켜 두기를 권합니다.

## 업데이트

- 자동으로 받기: Claude Code에서 `/plugin` → Marketplaces → `aidock`에서 자동 업데이트를 켭니다. 공식 마켓플레이스가 아니면 처음에는 꺼져 있습니다.
- 손으로 받기: `claude plugin marketplace update aidock`을 실행한 뒤 `claude plugin update aidock@aidock`을 실행합니다. 한 프로젝트에만 설치했다면 두 번째 명령은 그 프로젝트 폴더에서 `--scope local`을 붙여 실행합니다.
- 새 버전 알림: 자동으로 받기를 켜지 않았어도 알 수 있게, AiDock이 세션을 열 때 하루에 한 번 GitHub의 AiDock 공개 저장소에서 최신 버전을 확인합니다. 새 버전이 나왔으면 알림을 한 번 띄우고, 패널 머리 줄의 'Settings ▾' 뒤에 'AiDock x.y.z available'을 남깁니다 (마우스를 올리면 받는 법이 나옵니다). 받는 것은 위의 두 방법으로 합니다. 패널 'Settings ▾'의 'CLI updates'를 'Off'로 두면 확인하지 않습니다.
- 새 버전은 새로 여는 세션부터 적용됩니다.

## 제거

```powershell
claude plugin uninstall aidock@aidock
claude plugin marketplace remove aidock
```

- 한 프로젝트에만 설치했다면 첫 명령은 그 프로젝트 폴더에서 `--scope local`을 붙여 실행합니다.
- 제거해도 AiDock이 만든 파일은 남습니다. 필요 없으면 Claude 데스크톱 앱을 끄고, 2분쯤 지나 엔진이 스스로 끝난 뒤 지웁니다.
  - `%USERPROFILE%\.aidock\`: 설정 · 엔진 상태
  - `%LOCALAPPDATA%\AiDock\`: 엔진 로그 · 되돌리기 스냅샷 · API 키로 바꾼 agy의 설정. 데스크톱 앱에서 켰다면 `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\AiDock\`입니다.
  - 프로젝트마다 `.team/`: 회의록 · 토론 정리 · 역할 · 대화 기록

## 쓰는 법

자세한 사용법은 **[사용 설명서](docs/manual.ko.md)**에 있습니다. 아래는 짧은 요약입니다.

새 세션의 패널은 팀원 카드를 한 화면에 모두 보여 줍니다 (맨 위 그림). 머리 줄의 'Tab view'를 누르면 'All'과 팀원마다 탭으로 나눠 보고, 'Single view'로 돌아옵니다. 고른 보기는 그 세션에만 남습니다. 카드의 'Settings'를 누르면 Role · Model · Permission 세 줄을 한 줄로 접습니다.

<table>
  <tr>
    <td><img src="assets/tab-all.png" alt="Tab view: All 탭" width="380"></td>
    <td><img src="assets/tab-codex.png" alt="Tab view: Codex 탭" width="380"></td>
  </tr>
  <tr>
    <td><img src="assets/tab-agy.png" alt="Tab view: agy 탭" width="380"></td>
    <td><img src="assets/tab-opencode.png" alt="Tab view: OpenCode 탭" width="380"></td>
  </tr>
</table>

- **팀원 연결:** 세션을 열면 팀원이 자동으로 연결됩니다. 쓰지 않을 팀원은 패널 카드에서 끄면 됩니다 (끄면 그 팀원의 프로그램도 내려갑니다).
- **Claude에게 말로 맡기기:** "Codex에게 이 함수 리뷰 받아 줘", "OpenCode에게 테스트를 써 달라고 해"처럼 말하면 Claude가 질문하거나 작업을 맡깁니다.
- **직접 질문 (Ask directly):** 팀원 카드의 'Ask directly'로 Claude를 거치지 않고 바로 묻거나 맡깁니다.
- **승인 · 되돌리기:** 팀원이 권한에 따라 물어야 하는 일 (명령 · 폴더 밖 파일 등)을 하려 하면 패널에 승인 카드가 뜹니다. 끝난 작업은 되돌릴 수 있습니다 (아주 큰 폴더에서는 안 될 수 있습니다). OpenCode가 작업 중에 파일을 지우려 하면 AiDock이 거절합니다 ([설명서 5](docs/manual.ko.md#5-승인과-되돌리기)).
- **토론 · 파이프라인 · 릴레이:** `/aidock:discuss <주제>`, `/aidock:pipeline <만들 기능>`. 릴레이는 Claude에게 말로 시킵니다.
- **역할 · 자동 분담:** 패널에서 팀원마다 역할(Development, Research & analysis, Test & review 등)을 정합니다 (그 대화에만, 새 대화는 마지막으로 고른 역할). 자동 분담을 켜면 Claude가 역할에 맞는 팀원에게 스스로 맡깁니다 (켠 세션에만, 새 세션은 꺼짐. Claude가 만든 새 세션은 만든 세션의 팀 설정을 따름).
- **사용량:** 팀원 카드의 사용량 고리를 누르면 사용량을 새로 읽어 보여 줍니다.
- **명령:** 패널을 닫았으면 `/team`으로 다시 엽니다. `/team-theme`은 Claude 데스크톱 앱의 색을 AiDock 테마로 바꿉니다. `/team-theme`만 치면 테마 목록과 지금 테마가 나오고, `/team-theme eye-comfort`처럼 이름으로 고르며 (한글 이름도 됩니다), `/team-theme off`로 앱 원래 모습 ('App default')으로 돌아갑니다. 처음에는 테마가 없고, 고르거나 끄면 열려 있는 다른 세션도 따라 바뀌며, 고른 테마는 다음 세션에도 씁니다 ([설명서 9](docs/manual.ko.md#9-설정)).
- **구독 · API 키:** 팀원은 처음에 각 CLI에 로그인한 계정(구독)으로 돕니다. Codex · agy는 카드 머리줄의 'API' 단추를 켜면 이 세션에서만 API 키로 돕니다 (끄면 다시 구독, 앱을 다시 켜도 같은 세션은 그대로). 키는 Windows 사용자 환경 변수(Codex `OPENAI_API_KEY`, agy `GEMINI_API_KEY`)에 넣고 지금 세션에서 켭니다 (새 세션을 열거나 앱을 다시 켤 필요는 없습니다). 요금은 그 API 계정으로 나갑니다. Codex 자체가 API 키로 로그인돼 있으면 (Codex 앱과 같은 로그인) 'API'를 꺼도 쓴 만큼 요금이 나갑니다 ([설명서 3](docs/manual.ko.md#3-팀원-카드)).
- **기록:** 회의록 `.team/minutes/`, 토론 결론 `.team/DECISIONS.md`, 새 대화가 시작할 역할 `.team/roles.json`.

## 설정

패널 머리 줄의 **'Settings ▾'**에서 바꿉니다. 사용자마다 한 값이고 모든 프로젝트에 적용됩니다.

![Settings ▾를 연 모습: CLI updates (Auto · Notify · Off · Update now)와 Auto sleep (On · Off)](assets/settings.png)

- **CLI updates (엔진 업데이트): Auto / Notify / Off.** 팀원 CLI(Codex · agy · OpenCode)를 새 버전으로 올리는 방식입니다. 처음 값은 **Notify**입니다.
  - Notify (알림): 팀원을 켤 때 새 버전이 있는지만 확인합니다. 새 버전이 있으면 알림을 한 번 띄우고 팀원 카드에 'New version x.y.z'를 남깁니다. 설치는 하지 않습니다.
  - Auto (자동): 팀원을 켜기 직전에 새 버전을 확인해 설치하고, 쓰지 않는 옛 버전을 지웁니다 (마지막 확인에서 10분이 안 지났으면 건너뜁니다).
  - Off (끔): 확인도 설치도 하지 않습니다.
  - 'Update now': 어느 방식이든 누르면 그때 확인 · 설치하고 옛 버전을 지웁니다.
  - OpenCode는 PATH에 있는 `opencode.exe`를 GitHub 공식 릴리스로 바꿉니다. AiDock이 띄우는 agy는 agy 자신의 자동 업데이트를 끄고 띄웁니다.
  - AiDock 자체의 새 버전: Notify · Auto면 확인해 알리기만 하고, Off면 확인하지 않습니다 ([업데이트](#업데이트)).
- **Auto sleep (자동 절전): On / Off.** 처음 값은 **On**입니다. 15분 동안 쓰지 않은 팀원 프로그램을 내려 메모리를 돌려줍니다. 다음 질문 때 저절로 다시 켜져 앞 대화를 이어 갑니다.

## 알아 둘 것

- **언어:** 메뉴 · 상태 · 알림 · 오류, Claude와 팀원에게 가는 안내 같은 AiDock 자체의 글은 Windows 언어와 상관없이 영어 하나입니다. Claude와 팀원의 답, 토론처럼 AI가 쓰는 글만 대화에서 쓰는 언어를 따릅니다.
- **메모리:** 팀원 셋이 떠 있으면 엔진과 합쳐 1GB 안팎을 씁니다. 15분 쉬어 팀원 프로그램이 내려가면 약 0.25GB가 됩니다. 쉰 팀원은 다음 질문 때 1~3초 만에 다시 켜집니다 (Windows 11에서 잰 값).
- **API 키:** API를 켜면 사용량 고리 대신 이 세션에서 쓴 토큰이 입력 · 답 · 캐시로 나뉘어 보입니다 (돈은 셈하지 않습니다). Gemini API의 무료 단계 키는 한도가 아주 작아 (flash 모델 분당 5번) 팀원으로 쓰기 어렵습니다.
- **앞 대화 이어 가기:** agy · OpenCode는 앞 세션을 그대로 다시 엽니다. Codex는 최근 질문 · 답(최대 6쌍)을 새 대화에 넣어 이어 갑니다.
- **팀원이 패널에 안 보이면:** PATH에서 그 CLI의 `.exe`를 찾지 못한 것입니다. 공식 설치본을 깐 뒤 패널의 'Reconnect'를 누릅니다.
- **포트:** 엔진은 `127.0.0.1:47390`에서 받습니다. 이 PC 안에서만 받고, 내 사용자 폴더의 키로 만든 토큰이 있어야 붙습니다. 다른 프로그램이 이 포트를 쓰면 사용자 환경 변수 `AIDOCK_PORT`로 바꿉니다 ([설명서 11. 문제 해결](docs/manual.ko.md#11-문제-해결)).
- **엔진 로그:** `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Local\AiDock\daemon\main.log` (데스크톱 앱에서 켰을 때). 그 밖에는 `%LOCALAPPDATA%\AiDock\daemon\main.log`.
- **프로젝트 지침:** 팀원은 각자 자기 CLI가 읽는 지침 파일을 따릅니다. Codex · agy · OpenCode는 프로젝트 폴더의 `AGENTS.md`를 읽습니다. Claude와 팀원 셋이 같은 지침을 읽게 하려면 지침을 `AGENTS.md`에 쓰고, `CLAUDE.md`에는 `@AGENTS.md` 한 줄만 둡니다 (Claude Code가 그 줄로 `AGENTS.md`를 불러와 읽습니다). AiDock은 지침 파일을 고치거나 팀원에게 따로 넣어 주지 않습니다.

## 개인 정보

AiDock은 따로 서버를 두지 않고, 아무것도 모으지 않습니다.

- **AiDock이 스스로 밖으로 보내는 것:** 팀원 CLI의 업데이트 확인과 내려받기, 그리고 AiDock 새 버전 확인뿐입니다. 팀원 CLI는 각 CLI의 공식 배포처로 갑니다: Codex는 OpenAI와 GitHub, agy는 Google의 업데이트 서버, OpenCode는 GitHub. AiDock 새 버전 확인은 하루에 한 번 GitHub의 AiDock 공개 저장소에서 버전 파일 하나를 읽습니다. 프로젝트나 개인 정보는 담지 않습니다. 'CLI updates'를 'Off'로 두고 'Update now'를 누르지 않으면, AiDock 스스로는 네트워크를 쓰지 않습니다.
- **팀원에게 보내는 것:** 질문과 파일은 그 AI의 CLI와 로그인으로 그 서비스에 갑니다. 그 서비스의 약관과 개인정보 처리방침을 따릅니다. Claude도 마찬가지입니다. API 키로 바꾼 팀원은 그 CLI가 키로 OpenAI API · Gemini API에 바로 보내고, 그 API 계정의 약관과 요금을 따릅니다.
- **이 PC에 남는 것:** 엔진은 이 PC 안(`127.0.0.1`)에서만 받습니다. 회의록 · 대화 기록 · 패널 기록은 프로젝트의 `.team/`에, 설정 · 키와 엔진 상태 (세션이 연 프로젝트 폴더 경로 등)는 `%USERPROFILE%\.aidock\`에, 엔진 로그, API 키로 바꾼 agy의 설정 · 기록 (`AiDock\agy-api-home`), 되돌리기용 스냅샷 (`AiDock\shadow`)은 `%LOCALAPPDATA%` 아래에 남습니다. 스냅샷은 팀원 작업마다 그 직전의 프로젝트 파일을 담아 두는 사본이고, 저절로 지워지지 않습니다 (`.gitignore`로 뺀 파일, `node_modules`, `.team/minutes` · `.team/logs`는 담지 않습니다). 승인 카드의 Windows 알림 (명령 · 파일 경로가 보임)은 카드가 끝날 때까지 알림 센터에 있습니다.
- 로그인 정보는 AiDock이 읽거나 저장하지 않습니다. 로그인은 CLI마다 따로 갖고 있습니다. API 키는 사용자가 Windows 사용자 환경 변수에 둡니다. AiDock 엔진은 그 키를 그 키로 도는 팀원 CLI에만 넘기고, 상태 · 로그 · 기록 어디에도 남기지 않습니다.

## 지원

팀 안에서 쓰려고 만든 도구입니다. 이슈 대응이나 새 기능은 약속하지 않습니다.

## 라이선스

[MIT](LICENSE). 엔진에 든 오픈소스의 라이선스는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)에 있습니다.
