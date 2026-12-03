// AiDock이 세션에 두는 값 ($.state)의 계약 (plugin.json "types").
// redraw: 다시 그리기 번호. 패널 · 띠 · 내 줄 · 도는 작업 줄이 그릴 때 읽고, 패널이 새 상태를 받으면 쓴다
// (plugin/hooks/register.tsx REDRAW). 값 자체에는 뜻이 없다: 바뀌었다는 것만 쓴다.
// 세션마다인 패널 값 (2026-11-30 · 12-01부터): 패널의 버튼이 쓰고, 세션을 열 때 (플러그인을 다시 불러올 때도) 읽는다. 없으면 처음 값.
// - autoDelegate: 이 세션의 자동 분담 켜짐 (register.tsx DELEGATE). 처음은 꺼짐
// - takeover: 사용자가 직접 켠 Takeover (register.tsx TAKEOVER). 처음은 꺼짐
// - layout: 단독 · 탭 보기 (register.tsx LAYOUT). 처음은 단독
declare module 'claude-code' {
  interface PluginState {
    aidock: { redraw: number; autoDelegate: boolean; takeover: boolean; layout: 'single' | 'tabs' }
  }
}
