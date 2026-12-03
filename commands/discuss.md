---
description: 팀 토론 (Team discussion) — Claude · Codex · agy · OpenCode가 같은 주제로 라운드를 돌며 의견을 나누고, 정리를 .team/DECISIONS.md에 남긴다 / The team discusses one topic in rounds and records the summary in .team/DECISIONS.md
argument-hint: <주제와 배경 · 제약 / topic, background, constraints>
---

팀 토론을 진행해 줘. 주제: $ARGUMENTS

순서
1. 주제가 비었으면 무엇을 토론할지 사용자에게 먼저 물어본다.
2. 시작하기 전에 참여자(기본 Codex · agy · OpenCode)와 라운드 수(기본 1)를 한 줄로 알린다.
3. Round 1: 팀원 의견을 보기 전에 네 독립 의견을 먼저 쓴다 (입장, 근거 두세 가지, 걱정 · 위험, 정해야 할 것). 그 의견을 opinion에 넣고 team_discuss를 topic과 함께 부른다. topic의 첫 줄에는 주제를 한 줄로 쓰고 (정리 제목이 된다), 다음 줄부터 배경 · 제약을 쓴다.
4. 반대나 풀리지 않은 쟁점이 남았을 때만 Round 2: 돌려받은 의견을 읽고 동의 · 반론 · 보완을 opinion에 써서 team_discuss를 discussion(토론 id)과 함께 부른다. 생각이 바뀌었으면 무엇 때문인지 적는다. 남은 것이 없으면 바로 5로 간다.
5. 정리: team_decide로 합의(참여자 의견) · 쟁점(누가 어떤 입장인지) · 사용자가 정할 것을 남긴다. 네 쪽으로 치우치지 않게, 팀원의 반론도 고르게 담는다.
6. 사용자에게: 라운드별 핵심을 몇 줄로, 합의와 쟁점을 짧게 알리고, 사용자가 정할 것을 물어본다. 결정은 사용자가 한다.

지킬 것
- 사용자에게 하는 말은 사용자가 쓰는 언어로 한다 (영어로 쓰면 영어로).
- 파일은 고치지 않는다. 토론 중에 팀원에게 따로 묻지(team_ask) 않는다.
- 팀원 하나가 답하지 못하면 (오류 · 바쁨) 그 사실을 알리고, 남은 참여자로 계속할지 사용자에게 묻는다.
