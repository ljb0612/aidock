import{answerSummary,codePaths,countText,drawable,pathParts,previewOf,questionLine,questionSummary}from"./readable.ts";import{blockingProblems,CONDUCTOR_THEMES,findTheme,lookOf,popupBackground}from"./themes.ts";import{currentLang,detectLang,inLang,parseLang,setLang,tr,trEngine,trKnown,trRecord,trWindow}from"./text.ts";const PANE="aidock-team";const TITLE="AiDock";const REDRAW={plugin:"aidock",key:"redraw"};const REDRAW_GRACE_MS=3e3;const REDRAW_RETRY_TICKS=1e3;let redrawSeq=Date.now();let redrawByState=true;let redrawWritten;let redrawDrawn;let redrawBehindSince;let redrawFallbackTicks=0;const stopRedrawByState=()=>{redrawByState=false;redrawFallbackTicks=0;redrawBehindSince=void 0};const redraw=$=>{if(redrawByState){try{redrawWritten=++redrawSeq;void $.state.set(REDRAW,redrawWritten).catch(()=>$.ui.invalidate("ui.render"));return}catch{stopRedrawByState()}}$.ui.invalidate("ui.render")};const watchRedraw=async $=>{if(!redrawByState)return void 0;try{return(await $.state.get(REDRAW)).value}catch{stopRedrawByState();return void 0}};const checkRedraw=async $=>{if(!redrawByState){if(++redrawFallbackTicks<REDRAW_RETRY_TICKS)return;redrawByState=true;redrawWritten=void 0;redrawBehindSince=void 0;$.ui.invalidate("ui.render");return}if(!paneShown||redrawWritten===void 0||redrawDrawn===redrawWritten){redrawBehindSince=void 0;return}const now=await $.clock.now();if(redrawBehindSince===void 0){redrawBehindSince=now;return}if(now-redrawBehindSince<REDRAW_GRACE_MS||redrawDrawn===redrawWritten)return;stopRedrawByState();trace(`다시 그리기: 값을 써도 패널이 ${REDRAW_GRACE_MS/1e3}초 안에 그려지지 않아 invalidate로 그림`);$.ui.invalidate("ui.render")};const SERVER_KEY="team";const WAIT_MS=1e4;const RETRY_MS=2e3;const BIND_WAIT_MS=2e3;const SENDING_MAX_MS=3e3;const SHIFT_GUARD_MS=2500;const REVERT_MIN_MS=700;const REVERT_WINDOW_MS=3e4;const COLORS={codex:"#10A37F",agy:"#4285F4",opencode:"#8B5CF6",claude:"#D97757"};const APPROVAL_COLOR="#D4A017";const statusOf=(label,color)=>({get label(){return tr(label)},color});const STATUS={idle:statusOf("대기","gray"),starting:statusOf("여는 중","#D4A017"),thinking:statusOf("생각 중","#4285F4"),answering:statusOf("답하는 중","#2E9E5B"),waiting:statusOf("승인 대기",APPROVAL_COLOR),error:statusOf("오류","red")};const SIGN_IN_STATUS=statusOf("로그인 필요","red");const shownStatus=member=>member.signIn!==void 0&&!BLINKING.has(member.status)?SIGN_IN_STATUS:STATUS[member.status];const statusMark=status=>status==="idle"?"●":`● ${STATUS[status].label}`;const BLINKING=new Set(["starting","thinking","answering","waiting"]);export const tightDots=text=>text.replace(/\s*·\s*/g,"·");export const cellWidth=text=>{let cells=0;for(const char of text){const code=char.codePointAt(0)??0;const wide=code>=4352&&code<=4447||code>=11904&&code<=42191||code>=44032&&code<=55203||code>=63744&&code<=64255||code>=65072&&code<=65103||code>=65280&&code<=65376||code>=65504&&code<=65510;cells+=wide?2:1}return cells};const STOP=trRecord({end_turn:"완료",cancelled:"멈춤",max_tokens:"길이 한도",max_turn_requests:"요청 한도",refusal:"거절"});const CHANGE=trRecord({add:"추가",delete:"삭제",update:"수정"});const PIPELINE_STATUS=trRecord({ready:"다음 단계 실행을 기다림",running:"팀원이 작업하는 중",claude:"Claude 차례",approval:"사용자 승인 대기",verify:"검증 명령 결과 대기",done:"끝남",failed:"검증 실패 (한도 넘음)",stopped:"멈춤"});const BY=trRecord({user:"사용자",timeout:"시간 초과",closed:"닫힘",auto:"편집 자동"});const FROM=trRecord({claude:"Claude",panel:"나",chat:"나 (대화창)",pipeline:"파이프라인",discussion:"토론",relay:"릴레이"});const BUBBLE="#8080801F";const colorOf=id=>COLORS[id]??COLORS.claude??"#D97757";let server;let snap;let historyStartedAt;let historyNeedsBind=false;let historyReadSeq=0;let historyNow=0;const pastOpenThoughts=new Set;const openCommands=new Set;const pastSections=new Map;let since=-1;let inFlight=false;let retryAt=0;let lastError="";let pollFailures=0;const shownError=()=>lastError!==""&&pollFailures!==1?lastError:"";const pendingConnect=new Set;const SCROLL_TRACE_FILE=".team/logs/pane-scroll.log";const SCROLL_TRACE_MAX=2e3;const SCROLL_TRACE_NEAR_MS=15e3;let lastWheelAt=0;const scrollTrace=[];let scrollTraceOn=false;let scrollTraceDirty=false;let scrollTraceWriting=false;let lastDrawAt=0;const traceTime=at=>{const d=new Date(at);const pad=(n,width=2)=>String(n).padStart(width,"0");return`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(),3)}`};const trace=line=>{if(!scrollTraceOn)return;scrollTrace.push(`${traceTime(Date.now())} ${line}`);if(scrollTrace.length>SCROLL_TRACE_MAX)scrollTrace.splice(0,scrollTrace.length-SCROLL_TRACE_MAX);scrollTraceDirty=true};const traceNearWheel=line=>{if(Date.now()-lastWheelAt<=SCROLL_TRACE_NEAR_MS)trace(line)};export const traceFileOf=root=>`${root.replace(/[\\/]+$/,"")}/${SCROLL_TRACE_FILE}`;const flushTrace=async $=>{if(!scrollTraceDirty||scrollTraceWriting)return;scrollTraceDirty=false;scrollTraceWriting=true;try{await $.fs.write(traceFileOf(await $.session.root()),`${scrollTrace.join("\n")}
`)}catch{}finally{scrollTraceWriting=false}};const sendingApproval=new Map;let pressSeq=0;let cardIds="";let cardsChangedAt=Number.NEGATIVE_INFINITY;const seenApprovals=new Set;let armedRevert;let sendingRevert=false;let claudeWindows=[];const TAKEOVER={plugin:"aidock",key:"takeover"};let awayManual=false;let lastAway;const shownNotices=new Set;const warnedWindows=new Set;let directOpenFor;const directKinds=new Map;let directCount=0;const directDrafts=new Map;const directRows=text=>Math.min(10,Math.max(2,(text??"").split("\n").length));const closedSettings=new Set;const FAST_GLYPH="⚡︎";const segmentFrame=desktop=>desktop?{borderStyle:"single",borderColor:HOVER_JOIN,padding:0}:{};const IDLE_CHIP="#8080802E";let usageOpenFor;const USAGE_BACKDROP="usage-backdrop";const USAGE_GUARD="usage-guard";let usageOpenedAt=0;const USAGE_FOCUS_GRACE_MS=500;const usageReading=new Set;const usageReadErrors=new Map;let paneShown=false;let composeRan=false;let rolesTold;const DELEGATE={plugin:"aidock",key:"autoDelegate"};const OLD_DELEGATE_KEY="aidock.autoDelegate";let autoDelegate=false;let delegateTold;const CONTEXT_DROP=.7;let contextPeak=0;let contextRenewed=false;let contextReading=false;const observeContext=tokens=>{if(tokens===void 0){if(contextPeak>0)contextRenewed=true;contextPeak=0}else if(tokens<contextPeak*CONTEXT_DROP){contextRenewed=true;contextPeak=tokens}else contextPeak=Math.max(contextPeak,tokens)};const LAYOUT={plugin:"aidock",key:"layout"};const OLD_LAYOUT_KEY="aidock.layout";let layout="single";const UPDATE_MODES=["auto","notify","off"];const UPDATE_TEXT={get settings(){return tr("설정")},get title(){return tr("엔진 업데이트")},mode:trRecord({auto:"자동",notify:"알림",off:"끔"}),detail:trRecord({auto:"팀원 프로그램을 켜기 직전에 새 버전을 확인해 설치하고, 쓰지 않는 옛 버전을 지웁니다",notify:"팀원 프로그램을 켤 때 새 버전이 있는지만 보고 알립니다. 설치는 '지금 업데이트'로",off:"새 버전을 확인하지도 설치하지도 않습니다"}),get updateNow(){return tr("지금 업데이트")},get updateNowNote(){return tr("방식과 상관없이 Codex · agy · OpenCode CLI를 지금 확인해 설치하고, 쓰지 않는 옛 버전을 지웁니다")},cardNewVersion:version=>tr("새 버전 {0}",version),cardFailed:failure=>`${tr(failure.kind==="install"?"업데이트 못 함":"업데이트 확인 못 함")}: ${clip(failure.message.replace(/\s+/g," ").trim(),40)}`,get modeFailed(){return tr("업데이트 방식을 바꾸지 못함")},get updateNowFailed(){return tr("업데이트를 시작하지 못함")}};const REST_TEXT={get title(){return tr("자동 절전")},get on(){return tr("켬")},get off(){return tr("끔")},detailOn:minutes=>tr("{0}분 동안 쓰지 않은 팀원 프로그램을 내려 메모리를 줄입니다. 다음 질문 때 다시 켜고 앞 대화를 이어 붙입니다",minutes),get detailOff(){return tr("팀원 프로그램을 켜 둔 채로 둡니다")},get failed(){return tr("자동 절전을 바꾸지 못함")}};const OLD_LANG_KEY="aidock.lang";let panelSettingsOpen=false;let tabView="all";const openThoughts=new Set;const openAnswers=new Set;const openQuestions=new Set;let redoCount=0;let armedVerify;const detailKey=ask=>`${ask.askId}@${ask.startedAt}`;const details=new Map;const detailLoading=new Set;const detailFailed=new Map;const detailAt=new Map;const DETAIL_REFRESH_MS=5e3;const DETAIL_KEEP=40;const prefetched=new Set;const textOf=result=>drawable(result.content.filter(block=>block.type==="text").map(block=>block.text??"").join(""));const clip=(text,max)=>text.length>max?`${text.slice(0,max)}…`:text;export const clipTail=(text,max)=>text.length>max?`…${text.slice(text.length-max)}`:text;const errorText=error=>drawable(error instanceof Error?error.message:String(error));const drawableReviver=(_key,value)=>typeof value==="string"?drawable(value):value;const parseEngineJson=raw=>{try{return JSON.parse(raw,drawableReviver)}catch(error){if(/exceeds maximum allowed tokens/i.test(raw)){throw new Error(tr("엔진이 보낸 상태가 Claude Code의 MCP 결과 한도를 넘어 받지 못했습니다. 엔진을 0.0.39 이상으로 올리면 줄여서 보냅니다"))}throw new Error(tr("엔진 답을 읽지 못했습니다: {0} ({1})",clip(raw.replace(/\s+/g," "),120),errorText(error)))}};const isFinished=ask=>ask.ms!==void 0||ask.error!==void 0||ask.stopReason!==void 0;const loadDetail=async($,ask,options={})=>{const key=detailKey(ask);if(detailLoading.has(key))return;const known=details.get(key);const enough=known!==void 0&&(known.done||!isFinished(ask))&&(!options.commands||known.commands!==void 0);if(enough&&!options.refresh&&!detailFailed.has(key))return;detailLoading.add(key);detailFailed.delete(key);redraw($);try{const detail=parseEngineJson(await callTool($,"team_panel",{action:"detail",ask:ask.askId,...options.commands||known?.commands?{commands:true}:{}}));if(detail.startedAt!==void 0&&detail.startedAt!==ask.startedAt){throw new Error(tr("그 번호의 질문이 바뀌었습니다 (엔진이 다시 시작됨). 전문은 회의록에 있습니다"))}details.delete(key);details.set(key,detail);detailAt.set(key,Date.now());for(const old of details.keys()){if(details.size<=DETAIL_KEEP)break;details.delete(old);detailAt.delete(old)}}catch(error){detailFailed.set(key,errorText(error))}finally{detailLoading.delete(key)}redraw($)};const keepDetailFresh=($,ask)=>{const key=detailKey(ask);const known=details.get(key);if(detailLoading.has(key)||detailFailed.has(key))return;if(!known){if(clippedField(ask,"reply")||clippedField(ask,"question")||clippedField(ask,"thought")){void Promise.resolve().then(()=>loadDetail($,ask))}return}if(known.done)return;const finished=isFinished(ask);const knownLength=known.truncated?.reply??known.reply.length;const grown=Date.now()-(detailAt.get(key)??0)>=DETAIL_REFRESH_MS&&(ask.replyLength??ask.reply.length)>knownLength;if(finished||grown)void Promise.resolve().then(()=>loadDetail($,ask,{refresh:true}))};const detailOf=ask=>details.get(detailKey(ask));const detailNote=(ask,field)=>{const key=detailKey(ask);const failed=detailFailed.get(key);if(failed!==void 0)return tr("전문을 받지 못함: {0} (접었다 다시 펼치면 다시 받음)",clip(failed,160));const known=detailOf(ask);if(detailLoading.has(key)&&(known===void 0||field==="commands"&&known.commands===void 0))return tr("전문을 받는 중…");const cut=known?.truncated?.[field];if(cut===void 0)return void 0;if(field==="commands")return tr("앞 {0}개만 (모두 {1}개, 전부는 회의록에)",countText(known?.commands?.length??0),countText(cut));return tr(field==="thought"?"여기에는 끝부분만 (원래 {0}자, 전문은 회의록에)":"여기에는 앞부분만 (원래 {0}자, 전문은 회의록에)",countText(cut))};const isBusy=member=>member.status==="starting"||member.status==="thinking"||member.status==="answering"||member.status==="waiting";const isConnected=member=>(member.models?.length??0)>0;const labelOf=id=>snap?.members.find(item=>item.id===id)?.label??id;const handoffText=handoff=>{if(!handoff)return void 0;const{asks,tasks,discussions,usage}=handoff;const total=asks+tasks+discussions;if(total<1)return void 0;const limits=[];const tokens=[];for(const item of usage){if(item.window!==void 0&&item.percent!==void 0){const reset=item.reset?` ${tr("(리셋 넘김)")}`:"";limits.push(`${labelOf(item.member)} ${trWindow(item.window).toLowerCase()} +${item.percent}%${reset}`)}if(item.tokens!==void 0)tokens.push(`${labelOf(item.member)} ${item.tokens.toLocaleString("en-US")}`)}const parts=[tr("넘긴 일 {0}건 (질문 {1} · 작업 {2} · 토론 {3})",total,asks,tasks,discussions)];if(limits.length>0)parts.push(`${tr("쓴 한도 {0}",limits.join(" · "))} ${tr("(다른 세션 포함)")}`);if(tokens.length>0)parts.push(tr("API 토큰 {0}",tokens.join(" · ")));return parts.join(" · ")};const withCurrentChoice=(choices,current)=>current===void 0||choices.some(choice=>choice.value===current)?choices:[{value:current,label:tr("{0} (지금)",current)},...choices];const engineChoices=choices=>(choices??[]).map(choice=>({...choice,label:trEngine(choice.label)}));const fallbackLabel=card=>{const label=(card.choices.find(choice=>choice.kind==="reject")??card.choices.find(choice=>choice.kind==="cancel"))?.label;return label!==void 0?trEngine(label):tr("취소")};const connect=async $=>{const connected=await $.mcp.connect(SERVER_KEY);if(!connected.isConnected){const failed=connected;throw new Error(tr("AiDock 엔진에 연결하지 못함:{0} {1}",failed.reason??"",failed.message??"").trim())}return connected.server};const refreshHistoryStartedAt=async $=>{const seq=++historyReadSeq;let startedAt;try{const usage=await $.session.usage();if(usage!==null&&typeof usage==="object"&&"startedAt"in usage){const value=usage.startedAt;if(typeof value==="number"&&Number.isFinite(value))startedAt=value}}catch{}if(seq===historyReadSeq){if(historyStartedAt!==startedAt){historyNeedsBind=startedAt!==void 0;pastSections.clear();pastOpenThoughts.clear();for(const key of openQuestions)if(key.startsWith("past-"))openQuestions.delete(key);for(const key of openAnswers)if(key.startsWith("past-"))openAnswers.delete(key)}historyStartedAt=startedAt}};const pastTimestamp=at=>{const date=new Date(at);const today=new Date(historyNow);if(Number.isNaN(date.getTime()))return tr("시각 미상");const pad=value=>String(value).padStart(2,"0");const day=date.getFullYear()===today.getFullYear()&&date.getMonth()===today.getMonth()&&date.getDate()===today.getDate()?tr("오늘"):`${pad(date.getMonth()+1)}-${pad(date.getDate())}`;return`${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`};const callTool=async($,tool,args)=>{server??=await connect($);const startedAt=tool==="team_panel"?historyStartedAt:void 0;const lang=tool==="team_panel"&&snap?.canLang===true?currentLang():void 0;const result=await $.mcp.call(server,tool,{...args,...startedAt!==void 0?{startedAt}:{},...lang!==void 0?{lang}:{}});const text=textOf(result);if(result.isError)throw new Error(text);if(startedAt!==void 0&&historyStartedAt===startedAt)historyNeedsBind=false;return text};const THEME_KEY="aidock.theme";let appliedTheme;const themeList=()=>CONDUCTOR_THEMES.map(theme=>`${theme.id} (${trKnown(theme.label)})`).join(", ");const applyTheme=async($,theme)=>{const{look,problems}=lookOf(theme);const blocking=blockingProblems(problems);const label=trKnown(theme.label);if(blocking.length>0)return{text:tr("'{0}' 테마는 데스크톱이 그리지 않는 색이 있어 입히지 않았습니다: {1}",label,clip(blocking[0]??"",200)),blocked:true};const result=await $.theme.set(look);return{text:result.isDrawn?tr("'{0}' 테마를 입혔습니다. 열려 있는 다른 세션 · 다음 세션에도 씁니다. 끄려면 /team-theme 끄기",label):tr("'{0}' 테마를 정했지만 지금 그리는 화면이 없습니다 ({1}). 데스크톱 앱에서 보입니다",label,String(result.reason)),blocked:false}};const storeGet=async($,key)=>{try{return await $.store.get(key)}catch{return void 0}};const storeSet=async($,key,value)=>{try{if(value===void 0)await $.store.delete(key);else await $.store.set(key,value)}catch{}};const themeCommand=async($,args)=>{const word=args.trim();const current=await storeGet($,THEME_KEY);const now=typeof current==="string"?trKnown(findTheme(current)?.label??current):tr("앱 원래 모습");if(!word||word==="목록"||word==="list"){return tr("AiDock 테마 (지금: {0})\n고를 수 있는 것: {1}\n/team-theme 이름으로 고르고 (한글 이름도 됨: 눈보호 · 종이 · 옵시디언 · 라떼 …), /team-theme 끄기로 앱 원래 모습으로 돌아갑니다.",now,themeList())}if(["끄기","꺼","off","clear","none"].includes(word.toLowerCase())){await $.theme.clear();appliedTheme=void 0;themeFollowed=void 0;await storeSet($,THEME_KEY,void 0);return tr("테마를 껐습니다. 열려 있는 다른 세션도 앱 원래 모습으로 돌아갑니다.")}const theme=findTheme(word);if(!theme)return tr("'{0}' 테마가 없습니다. 고를 수 있는 것: {1}",word,themeList());const result=await applyTheme($,theme);if(!result.blocked){appliedTheme=theme;themeFollowed=theme.id;await storeSet($,THEME_KEY,theme.id)}return result.text};const followTheme=async $=>{let saved;try{saved=await $.store.get(THEME_KEY)}catch{return}const id=typeof saved==="string"?saved:void 0;if(id===themeFollowed)return;themeFollowed=id;if(id===void 0){if(appliedTheme===void 0)return;try{await $.theme.clear()}catch{}appliedTheme=void 0}else{const theme=findTheme(id);if(!theme)return;try{if((await applyTheme($,theme)).blocked)return}catch{return}appliedTheme=theme}redraw($)};const THEME_FOLLOW_MS=2e3;let themeFollowed;let themeCheckedAt=0;const directChats=[];let directChatCount=0;const DIRECT_LOST_MS=18e4;const PLUGIN_NAME="aidock";const USER_ORIGINS=new Set(["composer","sdk","bridge"]);const HOST_BLOCK=/<system-reminder>[\s\S]*?<\/system-reminder>/g;const MENTION=/^\s*@(codex|코덱스|agy|에이지와이|opencode|오픈코드)(에게|한테|께|야|아)?(?=[\s,:：]|$)[\s,:：]*([\s\S]*)$/i;const MENTION_MEMBER={codex:"codex",코덱스:"codex",agy:"agy",에이지와이:"agy",opencode:"opencode",오픈코드:"opencode"};export const parseMention=text=>{const match=MENTION.exec(text.replace(HOST_BLOCK,""));const member=match?MENTION_MEMBER[(match[1]??"").toLowerCase()]:void 0;const question=(match?.[3]??"").trim();return member&&question?{member,question}:void 0};const directAsk=chat=>{if(chat.done)return chat.done;const match=chat.match;let ask;if(match){ask=snap?.asks.find(item=>item.askId===match.askId&&item.startedAt===match.startedAt)}else{const taken=new Set(directChats.flatMap(other=>other!==chat&&other.match?[detailKey(other.match)]:[]));ask=(snap?.asks??[]).filter(item=>item.member===chat.member&&(item.kind??"ask")===chat.kind&&sameQuestion(item,chat)&&item.startedAt>=chat.sentAt-2e3&&!taken.has(detailKey(item))).sort((a,b)=>Math.abs(a.startedAt-chat.sentAt)-Math.abs(b.startedAt-chat.sentAt))[0];if(ask)chat.match={askId:ask.askId,startedAt:ask.startedAt}}if(ask&&(ask.stopReason||ask.error))chat.done=ask;return ask};const FOLDER_STATE=trRecord({added:"추가",modified:"수정",deleted:"삭제"});const folderLabel=change=>`${FOLDER_STATE[change.state]}${change.uncertain?` · ${tr("출처 미확인")}`:""}`;export const nestedLine=ask=>{const names=ask?.nestedRepos??[];const count=ask?.nestedRepoCount??names.length;if(count===0)return"";const shown=names.length>0?` (${names.map(name=>drawable(name)).join(", ")}${count>names.length?` ${tr("외 {0}개",count-names.length)}`:""})`:"";return tr("하위 Git 저장소 {0}개{1} 안의 변경은 여기 없음 · 되돌리기도 그 안은 그대로",count,shown)};export const rolesContext=()=>{if(composeRan)return void 0;const note=snap?.rolesNote??(rolesTold?inLang("AiDock 팀 역할: 사용자가 모두 지웠다 (없음). 팀원에게는 지금처럼 판단해서 맡긴다.","AiDock team roles: the user cleared them all (none). Assign work to members by your own judgment, as before."):void 0);if(note===void 0||note===rolesTold)return void 0;rolesTold=note;return note};const DEFAULT_SPLIT=()=>inLang("설계 · 개발은 codex, 조사 · UI는 agy, 테스트 · 정리 · 가벼운 질문은 opencode (팀의 로컬 LLM, 한도 없음)","design · build to codex, research · UI to agy, tests · tidy-up · light questions to opencode (the team's local LLM, no limit)");const REVIEW_SPLIT=()=>inLang("- 리뷰: 만든 쪽이 아닌 다른 쪽에 맡긴다 (Codex가 만들면 agy, 그 밖에는 Codex). 다른 회사 모델이라 다른 실수를 잡는다.","- Review: give it to a member other than the one who made the work (agy if Codex made it, otherwise Codex). A different company's model catches different mistakes.");export const delegateNote=hasRoles2=>(currentLang()==="en"?["AiDock auto-delegate (the user turned it on in the panel): when you get work from the user, first split it and assign it to team members. Claude does the planning, splitting, checking and finishing. The goal is to save Claude usage.","- What to hand off: building, fixing and writing tests with team_assign (file-changing tasks go to one member at a time); finding files, reading code, research and reviews with team_ask (you may ask several members at once).","- Open a discussion (team_discuss) only for decisions where designs diverge, changes that are hard to undo, or large edits. One round by default; one more round only when objections or open disputes remain.",hasRoles2?`- To whom: as set in 'AiDock team roles'. Work no role covers: ${DEFAULT_SPLIT()}.`:`- To whom: ${DEFAULT_SPLIT()}.`,...hasRoles2?[]:[REVIEW_SPLIT()],"- When you hand off: after the goal · done-when line at the top (see AiDock member report below), state the task, the files to change and what not to do, and ask for a summary of what changed and what was checked in five lines at the end of the answer. Check every result that comes back (read the changed files, run tests if needed).","- What Claude does itself: asking the user and deciding, planning and splitting, checking results, fixing what members got wrong (yourself, without sending it back), and very small jobs that are faster than handing off.","- If the member for a job has used up its limit, is busy, or its tool fails, give the job to another member; if none can, Claude does it. Tell the user you did so.","- Do not hand off work the user told you to do yourself."]:["AiDock 자동 분담 (사용자가 패널에서 켬): 사용자의 일을 받으면 먼저 팀원에게 나눠 맡긴다. Claude는 기획 · 나누기 · 확인 · 마무리를 맡는다. 목적은 Claude 사용량을 아끼는 것이다.","- 맡길 일: 구현 · 수정 · 테스트 작성은 team_assign (파일을 고치는 작업은 한 번에 한 팀원), 파일 찾기 · 코드 읽기 · 조사 · 리뷰는 team_ask (여러 팀원에게 동시에 물어도 된다).","- 토론 (team_discuss)은 설계가 갈리는 결정 · 되돌리기 어려운 변경 · 큰 수정에만 연다. 기본 1라운드, 반대나 풀리지 않은 쟁점이 남을 때만 한 라운드 더.",hasRoles2?`- 누구에게: 'AiDock 팀 역할'에 정한 대로. 역할에 없는 일은 ${DEFAULT_SPLIT()}.`:`- 누구에게: ${DEFAULT_SPLIT()}.`,...hasRoles2?[]:[REVIEW_SPLIT()],"- 맡길 때: 맨 위 목표 · 끝나는 조건 줄 (아래 AiDock 팀원 보고) 다음에 할 일 · 고칠 파일 · 하지 말 것을 적고, 답 끝에 바꾼 것과 확인한 것을 다섯 줄 안으로 정리해 달라고 쓴다. 돌아온 결과는 모두 확인한다 (바뀐 파일을 읽고, 필요하면 시험을 돌린다).","- Claude가 직접 하는 것: 사용자에게 묻고 정하기, 계획 · 나누기, 결과 확인, 팀원 결과의 틀린 데 고치기 (되돌려 보내지 않고 직접), 맡기는 것보다 빠른 아주 작은 일.","- 맡을 팀원이 한도를 다 썼거나 바쁘거나 도구가 오류를 내면 다른 팀원에게 맡기고, 모두 안 되면 Claude가 한다. 그렇게 했다고 사용자에게 알린다.","- 사용자가 직접 하라고 한 일은 맡기지 않는다."]).join("\n");export const DELEGATE_OFF_NOTE="AiDock 자동 분담 꺼짐 (사용자가 패널에서 정함): 팀원(team_ask · team_assign · 토론 · 릴레이 · 파이프라인)에게는 사용자가 시킬 때만 맡긴다. 시키지 않은 일은 Claude가 직접 한다. AiDock 팀 역할과 리뷰 규칙은 사용자가 팀원에게 시켰을 때 누구에게 · 어떻게 맡길지에만 쓴다.";const hasRoles=()=>/^AiDock (?:팀 역할|team roles)/.test(snap?.rolesNote??"");export const IDEA_EXCEPTION="예외: 아이디어 역할 팀원에게 반박 · 아이디어를 묻는 것은 자동 분담과 상관없이 역할 덩어리의 아이디어 역할 지시대로 한다 (사용자가 역할로 맡긴 일).";const hasIdea=()=>snap?.members.some(member=>member.role==="idea"&&!member.power)===true;export const REPORT_NOTE="AiDock 팀원 보고 (자동 분담과 상관없이):\n- 작업 (team_assign · 파이프라인)을 맡기기 전에 대화창에 '목표: … / 끝나는 조건: …' 한 줄을 먼저 쓰고, 같은 줄을 작업 글 맨 위에 둔다.\n- 팀원 결과 (질문 · 작업 · 토론 · 릴레이 · 파이프라인)를 쓴 턴의 답은 맨 위 세 줄로 시작한다: ① 누가 무엇을 했나 ② 반대: 팀원이 반대하거나 지적한 것 한 문장 (원문 그대로 · 근거 파일:줄), 없으면 '반대 0건' ③ Claude가 고른 것과 까닭 한 줄. 아이디어 역할 팀원에게만 물은 턴은 그 역할의 '의견 · Claude 판단' 틀이 세 줄을 대신한다.";export const RECORDS_NOTE="AiDock 지난 기록: 팀원과 주고받은 질문 · 답 · 작업 · 토론의 원문은 .team/minutes/*.md (엔진 세션마다 한 파일, 날짜순, 오래된 것은 정리됨)에, 토론 정리는 .team/DECISIONS.md에 있다. 대화 맥락에 없는 앞 결정 · 결과가 필요하면 Grep으로 낱말을 찾아 그 부분만 읽는다 (통째로 읽지 않는다).";const DELEGATE_OFF_NOTE_EN="AiDock auto-delegate off (the user set this in the panel): hand work to team members (team_ask · team_assign · discussion · relay · pipeline) only when the user tells you to. Do work the user did not hand off yourself. Use the AiDock team roles and the review rule only to decide who gets the work, and how, when the user tells you to hand it off.";const IDEA_EXCEPTION_EN="Exception: asking the member with the idea role for counter-arguments and ideas follows the idea-role instruction in the roles block, whatever the auto-delegate switch says (the user gave that job through the role).";const REPORT_NOTE_EN="AiDock member report (whatever the auto-delegate switch says):\n- Before handing off a task (team_assign · pipeline), first write one line in the chat, 'Goal: … / Done when: …', and put the same line at the top of the task text.\n- In a turn that used member results (questions · tasks · discussions · relays · pipelines), start the answer with three lines: ① who did what ② objections: one sentence a member objected to or flagged (quoted as written, with its evidence file:line), or 'no objections' if none ③ what Claude chose and why, in one line. In a turn that only asked the ideas-role member, that role's 'opinion · Claude's judgment' layout replaces the three lines.";const RECORDS_NOTE_EN="AiDock past records: the full text of questions, answers, tasks and discussions with team members is in .team/minutes/*.md (one file per engine session, by date, old ones are cleaned up); discussion summaries are in .team/DECISIONS.md. If you need an earlier decision or result that is not in the conversation, Grep for a word and read only that part (do not read whole files).";const delegateInstruction=()=>{const off=inLang(DELEGATE_OFF_NOTE,DELEGATE_OFF_NOTE_EN);const idea=inLang(IDEA_EXCEPTION,IDEA_EXCEPTION_EN);const report=inLang(REPORT_NOTE,REPORT_NOTE_EN);return`${autoDelegate?delegateNote(hasRoles()):hasIdea()?`${off} ${idea}`:off}
${report}
${inLang(RECORDS_NOTE,RECORDS_NOTE_EN)}`};export const delegateContext=()=>{if(composeRan)return void 0;const note=delegateInstruction();if(note===delegateTold)return void 0;delegateTold=note;return note};const readContext=async $=>{try{observeContext((await $.session.usage()).context.tokens)}catch{}};const watchingContext=()=>!composeRan&&(rolesTold!==void 0||delegateTold!==void 0);const directAnswer=ask=>{const text=fullOf(ask,"reply").trim();if(text===""&&!clippedField(ask,"reply"))return inLang("(빈 답)","(empty answer)");if(text.length>1200||!cutNow(ask,"reply"))return clip(text,1200);const length=countText(lengthOf(ask,"reply"));return`${text} … ${inLang(`(답 ${length}자, 전문은 회의록 .team/minutes에)`,`(answer ${length} chars, full text in the minutes .team/minutes)`)}`};export const directContext=now=>{const pending=directChats.filter(chat=>!chat.told);if(pending.length===0)return void 0;const lines=pending.map(chat=>{const ask=directAsk(chat);const lost=!chat.error&&!ask&&now-chat.sentAt>DIRECT_LOST_MS;const answer=chat.error?inLang(`(보내지 못함: ${clip(chat.error,300)})`,`(not sent: ${clip(chat.error,300)})`):lost?inLang("(답을 찾지 못함: 패널 · 회의록을 보세요)","(answer not found: see the panel and the minutes)"):!ask?inLang("(답을 기다리는 중)","(waiting for the answer)"):ask.error?inLang(`(답 못 함: ${clip(ask.error,300)})`,`(no answer: ${clip(ask.error,300)})`):ask.stopReason?directAnswer(ask):inLang("(하는 중: 끝나면 다음에 알림)","(in progress: reported next time when done)");if(chat.error||lost||ask?.error||ask?.stopReason)chat.told=true;const where=chat.via==="chat"?inLang(`대화창 @${chat.member}`,`chat @${chat.member}`):inLang("패널 1:1","panel 1:1");const what=chat.kind==="assign"?inLang("작업","task"):inLang("질문","question");const folder=ask?.stopReason||ask?.error?ask.folderChanges??[]:[];const more=folder.length-10;const files=folder.length>0?`
  ${inLang("바뀐 파일","Changed files")}: ${folder.slice(0,10).map(change=>`${change.path} (${FOLDER_STATE[change.state]})`).join(", ")}${more>0?inLang(` 외 ${more}개`,` and ${more} more`):""}`:"";return`- ${labelOf(chat.member)} ${what} (${where}): ${clip(chat.text,300)}
  ${inLang("답","Answer")}: ${answer}${files}`});return`${inLang("[AiDock] 사용자가 Claude를 거치지 않고 팀원과 직접 나눈 질문 · 작업입니다 (대화창 @이름 · 패널 1:1, Claude에게는 보이지 않던 것, 참고용):","[AiDock] Questions and tasks the user exchanged with team members directly, without going through Claude (chat @name · panel 1:1; you did not see them; for reference):")}
${lines.join("\n")}`};const WARN_PERCENT=90;const shortTime=at=>{const date=new Date(at);const pad=value=>String(value).padStart(2,"0");return`${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`};const exhaustedNow=(limits,now)=>Boolean(limits?.exhausted&&(limits.exhausted.until===void 0||limits.exhausted.until>now));const windowsText=windows=>windows.map(window=>`${tr("{0} {1}% 씀",trWindow(window.name),window.usedPercent)}${window.resetsAt?` (${tr("리셋 {0}",shortTime(window.resetsAt))})`:""}`).join(" · ");const limitsLine=(limits,now)=>{if(limits.unlimited)return tr("제한 없음 ({0})",trEngine(String(limits.source)));const exhausted=exhaustedNow(limits,now)&&limits.exhausted?`${tr("소진: {0}",trEngine(limits.exhausted.reason))}${limits.exhausted.until?` · ${tr("리셋 {0}",shortTime(limits.exhausted.until))}`:""}`:"";return[exhausted,windowsText(limits.windows)||(exhausted?"":tr("창 정보 없음")),limits.error?tr("읽기 실패: {0}",clip(limits.error,80)):""].filter(Boolean).join(" · ")};const limitsColor=(limits,now)=>exhaustedNow(limits,now)?"red":limits.windows.some(window=>window.usedPercent>=WARN_PERCENT)?APPROVAL_COLOR:void 0;export const bandSummary=(connected,cards,busy,claudeAway2,delegating=false)=>{if(!connected)return tr("엔진에 연결하는 중");const parts=[cards>0?tr("승인 대기 {0}건",cards):"",busy.length>0?tr("{0} 일하는 중",busy.join(" · ")):"",claudeAway2?tr("Takeover 중"):""].filter(Boolean);const base=parts.length>0?parts.join(" · "):tr("모두 대기");return delegating?`${base} · ${tr("자동 분담 켜짐")}`:base};const RING_WARN=70;const ringColor=percent=>percent>=WARN_PERCENT?"#E5534B":percent>=RING_WARN?APPROVAL_COLOR:"#3FB950";export const isResetPassed=(window,now)=>window.resetsAt!==void 0&&window.resetsAt<=now;export const shownPercent=(window,now)=>now!==void 0&&isResetPassed(window,now)?0:window.usedPercent;export const topWindow=(windows,now)=>windows.reduce((top,window)=>top===void 0||shownPercent(window,now)>shownPercent(top,now)?window:top,void 0);const escapeXml=text=>text.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[char]??char);const windowRank=name=>name.includes("5시간")?0:name.includes("주간")?1:2;export const sortWindows=windows=>[...windows].sort((a,b)=>windowRank(a.name)-windowRank(b.name));export const windowsShort=(windows,now)=>sortWindows(windows).map(window=>now!==void 0&&isResetPassed(window,now)?tr("{0} 리셋됨",trWindow(window.name)):`${trWindow(window.name)} ${window.usedPercent}%`).join(" · ");export const agoText=ms=>{if(ms<2*6e4)return"";const minutes=Math.floor(ms/6e4);if(minutes<60)return tr("{0}분 전",minutes);const hours=Math.floor(minutes/60);return hours<24?tr("{0}시간 전",hours):tr("{0}일 전",Math.floor(hours/24))};export const accountEmail=account=>typeof account?.email==="string"?account.email.trim():"";export const accountLine=account=>accountEmail(account)!==""?tr("계정 {0}",accountEmail(account)):"";export const shownWindows=(memberId,windows)=>{if(memberId!=="codex")return[...windows];const weekly=windows.filter(window=>window.name.includes("주간"));return weekly.length>0?weekly:[...windows]};export const usageTitle=(who,windows,note,readAt,account,now)=>`${tr("{0} 사용량",who)}${accountLine(account)?`
${accountLine(account)}`:""}
${sortWindows(windows).map(window=>now!==void 0&&isResetPassed(window,now)?tr("{0} 리셋됨 (다시 읽기 전)",trWindow(window.name)):`${tr("{0} {1}% 씀",trWindow(window.name),window.usedPercent)}${window.resetsAt?` · ${tr("리셋 {0}",shortTime(window.resetsAt))}`:""}`).join("\n")}${note?`
(${note})`:""}${readAt!==void 0?`
${tr("읽은 시각 {0}",shortTime(readAt))}`:""}`;export const ringSvg=(percent,title)=>{const used=Math.max(0,Math.min(100,percent));const length=2*Math.PI*7;return`<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><title>${escapeXml(title)}</title><circle cx="9" cy="9" r="7" fill="none" stroke="#8B949E" stroke-opacity="0.35" stroke-width="2.5"/><circle cx="9" cy="9" r="7" fill="none" stroke="${ringColor(used)}" stroke-width="2.5" stroke-dasharray="${(length*used/100).toFixed(2)} ${length.toFixed(2)}" transform="rotate(-90 9 9)"/></svg>`};export const FAST_PX=16;export const fastSvg=(on,color,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${FAST_PX}" height="${FAST_PX}" viewBox="0 0 24 24"><title>${escapeXml(title)}</title><path d="M13.5 2 4 13.5h7L10 22l9.5-11.5h-7L13.5 2z" stroke-linejoin="round" stroke-width="2" `+(on?`fill="${escapeXml(color)}" stroke="${escapeXml(color)}"/>`:'fill="none" stroke="#8B949E"/>')+"</svg>";const OFF_LABEL="꺼짐";const DIGEST_LINE=120;const CARD_BG="userMessageBackgroundHover";export const BAR_WIDTH=1e3;export const POPUP_WIDTH=46;const popupLook=()=>({borderStyle:"round",borderColor:"promptBorder",backgroundColor:popupBackground(appliedTheme)??CARD_BG});const TIP_WIDTH=28;const SETTING_TIP_WIDTH=44;const VERSION_TIP_SCOPE="aidock-version-tip";const API_TIP_WIDTH=34;const HOVER_JOIN="#00000000";export const RING_PRESS_LABEL="⠀";export const pressCover=cells=>RING_PRESS_LABEL.repeat(Math.max(1,cells));const WEEKDAYS=["일","월","화","수","목","금","토"];export const resetPhrase=(at,now)=>{if(at<=now)return tr("초기화됨 (다시 읽기 전)");const date=new Date(at);const hours=date.getHours();const clock=`${hours%12===0?12:hours%12}:${String(date.getMinutes()).padStart(2,"0")}`;const time=tr(hours<12?"오전 {0}":"오후 {0}",clock);return tr("{0}에 초기화",`${date.toDateString()===new Date(now).toDateString()?"":`(${tr(WEEKDAYS[date.getDay()]??"일")}) `}${time}`)};export const tipLine=(window,now)=>isResetPassed(window,now)?tr("{0} 리셋됨 (다시 읽기 전)",trWindow(window.name)):`${trWindow(window.name)} ${window.usedPercent}%`+(window.resetsAt===void 0?"":` · ${tr("{0} 리셋",resetClock(window.resetsAt,now))}`);const resetClock=(at,now)=>{const full=shortTime(at);return full.slice(0,5)===shortTime(now).slice(0,5)?full.slice(6):full};export const usedText=usedPercent=>`${Math.round(usedPercent*10)/10}%`;export const barSvg=usedPercent=>{const used=Math.max(0,Math.min(100,usedPercent));const fill=BAR_WIDTH*used/100;return`<svg xmlns="http://www.w3.org/2000/svg" width="${BAR_WIDTH}" height="6" viewBox="0 0 ${BAR_WIDTH} 6" preserveAspectRatio="none"><rect width="${BAR_WIDTH}" height="6" rx="9" ry="3" fill="#8B949E" fill-opacity="0.3"/>`+(fill>0?`<rect width="${fill.toFixed(1)}" height="6" rx="9" ry="3" fill="${ringColor(used)}"/>`:"")+"</svg>"};export const BLINK_DOT_PX=12;export const blinkDotSvg=(color,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${BLINK_DOT_PX}" height="${BLINK_DOT_PX}" viewBox="0 0 ${BLINK_DOT_PX} ${BLINK_DOT_PX}"><title>${escapeXml(title)}</title><circle cx="${BLINK_DOT_PX/2}" cy="${BLINK_DOT_PX/2}" r="${BLINK_DOT_PX/2}" fill="${escapeXml(color)}"><animate attributeName="opacity" values="1;0.25;1" dur="1.2s" repeatCount="indefinite"/></circle></svg>`;const CLAUDE_WINDOW={five_hour:"5시간",seven_day:"7일",spend_limit:"지출 한도"};const claudeWindowsOf=rateLimits=>rateLimits.map(limit=>{const reset=limit.resetsAt?Date.parse(limit.resetsAt):Number.NaN;return{name:CLAUDE_WINDOW[limit.kind]??limit.kind,usedPercent:limit.percentUsed,...Number.isFinite(reset)?{resetsAt:reset}:{}}});const claudeAway=now=>{const full=claudeWindows.filter(window=>window.usedPercent>=100&&(window.resetsAt===void 0||window.resetsAt>now));if(full.length>0){const until=Math.max(...full.map(window=>window.resetsAt??0));return{away:true,reason:"limit",...until>0?{until}:{}}}return awayManual?{away:true,reason:"manual"}:{away:false}};const updateClaudeWindows=async($,windows)=>{claudeWindows=windows;for(const window of windows){if(window.usedPercent<WARN_PERCENT||window.usedPercent>=100)continue;const key=`claude:${window.name}:${window.resetsAt??""}`;if(warnedWindows.has(key))continue;warnedWindows.add(key);$.ui.toast(`${tr("Claude {0} 한도를 {1}% 썼습니다",trWindow(window.name),window.usedPercent)}${window.resetsAt?` (${tr("리셋 {0}",shortTime(window.resetsAt))})`:""}`)}await reportClaude($)};const reportClaude=async $=>{const state=claudeAway(await $.clock.now());if(lastAway!==void 0&&lastAway!==state.away){$.ui.toast(state.away?state.reason==="limit"?tr("Claude 한도를 다 써서 Takeover로 바꿉니다{0}. 팀원 카드의 '직접 질문'으로 이어 가세요",state.until?` (${tr("리셋 {0}",shortTime(state.until))})`:""):tr("Takeover를 켰습니다. 팀원 카드의 '직접 질문'으로 이어 가세요"):tr("Takeover를 끕니다. Claude와 다시 함께합니다"))}lastAway=state.away;redraw($);try{await callTool($,"team_panel",{action:"claude",...state,windows:claudeWindows})}catch{}};const announceLimits=($,next,now)=>{for(const notice of next.notices??(next.notice?[next.notice]:[])){const key=`${notice.id}@${notice.at}`;if(shownNotices.has(key))continue;shownNotices.add(key);if(now-notice.at<15e3)$.ui.toast(clip(notice.text,200))}for(const key of shownNotices){if(shownNotices.size<=50)break;shownNotices.delete(key)}for(const member of next.members){for(const window of member.limits?.windows??[]){if(window.usedPercent<WARN_PERCENT)continue;const key=`${member.id}:${window.name}:${window.resetsAt??""}`;if(warnedWindows.has(key))continue;warnedWindows.add(key);$.ui.toast(`${tr("{0} {1} 한도를 {2}% 썼습니다",member.label,trWindow(window.name),window.usedPercent)}${window.resetsAt?` (${tr("리셋 {0}",shortTime(window.resetsAt))})`:""}`)}}};const announceApprovals=($,next)=>{for(const card of next.approvals??[]){if(seenApprovals.has(card.id))continue;seenApprovals.add(card.id);void $.ui.open({id:PANE,title:TITLE});$.ui.toast(tr("{0}가 승인을 기다립니다: {1}",labelOf(card.member),trEngine(card.title)))}};const prefetchDirect=$=>{for(const chat of directChats.slice(-10)){if(chat.error)continue;const ask=directAsk(chat);if(!ask||!isFinished(ask)||!clippedField(ask,"reply")||prefetched.has(detailKey(ask)))continue;prefetched.add(detailKey(ask));void loadDetail($,ask)}};const visibleSnapshot=next=>next.members.some(member=>member.notInstalled)?{...next,members:next.members.filter(member=>!member.notInstalled)}:next;const pollOnce=async $=>{if(inFlight)return;if(await $.clock.now()<retryAt)return;inFlight=true;try{const next=visibleSnapshot(parseEngineJson(await callTool($,"team_panel",{action:"wait",since,timeoutMs:WAIT_MS})));historyNow=await $.clock.now();const changed=next.version!==since||lastError!=="";snap=next;since=next.version;lastError="";pollFailures=0;const ids=(next.approvals??[]).map(card=>card.id).join(",");if(ids!==cardIds){cardIds=ids;cardsChangedAt=await $.clock.now()}let released=false;for(const[id,sending]of sendingApproval){if(!sending.returned)continue;sendingApproval.delete(id);released=true}if(changed){announceApprovals($,next);announceLimits($,next,await $.clock.now());if(Boolean(next.claude?.away)!==claudeAway(await $.clock.now()).away)void reportClaude($)}if(changed)traceNearWheel(`새 상태 v${next.version}`);if(changed)prefetchDirect($);if(changed||released)redraw($)}catch(error){lastError=errorText(error);pollFailures++;server=void 0;retryAt=await $.clock.now()+RETRY_MS;redraw($)}finally{inFlight=false}};let paneFocused=false;const dismissUsage=$=>{if(usageOpenFor===void 0)return;usageOpenFor=void 0;redraw($)};const refreshPaneShown=async $=>{let shown=false;let focused=false;try{const panes=await $.ui.panes();const pane=Array.isArray(panes)?panes.find(item=>item.id===PANE):void 0;shown=pane!==void 0&&pane.isPlaced&&pane.isShown;focused=pane?.isFocused===true}catch{}if(paneFocused&&!focused||paneShown&&!shown)dismissUsage($);paneFocused=focused;if(shown===paneShown)return;paneShown=shown;redrawBehindSince=void 0;redraw($)};const tick=async $=>{void pollOnce($);void refreshPaneShown($);void flushTrace($);void checkRedraw($).catch(()=>void 0);void(async()=>{const at=await $.clock.now();if(at-themeCheckedAt<THEME_FOLLOW_MS)return;themeCheckedAt=at;await followTheme($)})().catch(()=>void 0);if(watchingContext()&&!contextReading){contextReading=true;void readContext($).finally(()=>{contextReading=false})}if(snap?.members.some(isBusy)||(snap?.approvals?.length??0)>0||snap?.lock!==void 0||armedRevert!==void 0||armedVerify!==void 0||lastClockText!==""){const now=await $.clock.now();let expired=false;if(armedRevert!==void 0&&now-armedRevert.at>REVERT_WINDOW_MS){armedRevert=void 0;expired=true}if(armedVerify!==void 0&&now-armedVerify.at>REVERT_WINDOW_MS){armedVerify=void 0;expired=true}const shown=clockText(now);if(expired||shown!==lastClockText){lastClockText=shown;redraw($)}}if(paneShown&&snap?.members.some(member=>(member.limits?.windows.length??0)>0)){const minute=Math.floor(await $.clock.now()/6e4);if(minute!==lastUsageMinute){const first=lastUsageMinute===void 0;lastUsageMinute=minute;if(!first)redraw($)}}};let lastUsageMinute;const refusedAfterShift=async($,seq,label)=>{const now=await $.clock.now();if(now-cardsChangedAt>=SHIFT_GUARD_MS)return false;$.ui.toast(tr("'{0}' 누름(#{1})은 받지 않았습니다. 승인 카드가 방금 생기거나 사라져 버튼 자리가 바뀌었을 수 있습니다. 화면을 확인하고 다시 눌러 주세요",label,seq));return true};const cancel=async($,member,seq)=>{try{$.ui.toast(await callTool($,"team_panel",{action:"cancel",member,seq}))}catch(error){$.ui.toast(tr("멈추지 못함: {0}",errorText(error)))}};const connectMember=async($,member,seq)=>{if(pendingConnect.has(member)){$.ui.toast(tr("'{0}' 연결 누름(#{1})은 받지 않았습니다. 이미 연결하는 중입니다",labelOf(member),seq));return}pendingConnect.add(member);redraw($);try{$.ui.toast(await callTool($,"team_panel",{action:"connect",member,seq}))}catch(error){$.ui.toast(tr("연결하지 못함: {0}",clip(errorText(error),200)))}finally{pendingConnect.delete(member);redraw($)}};const connectAll=async($,members)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,tr("모두 연결")))return;for(const member of members)void connectMember($,member,seq)};const connectOne=async($,member)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,tr("{0} 연결",labelOf(member))))return;await connectMember($,member,seq)};const stopMember=async($,member)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,tr("{0} 멈춤",labelOf(member))))return;await cancel($,member,seq)};const armRevert=async($,kind,work)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,kind==="revert"?tr("작업 #{0} 되돌리기",work):tr("되돌리기 취소")))return;armedRevert={kind,work,at:await $.clock.now()};redraw($)};const disarmRevert=$=>{armedRevert=void 0;redraw($)};const sendRevert=async $=>{const seq=++pressSeq;const armed=armedRevert;if(!armed||sendingRevert)return;const now=await $.clock.now();if(now-armed.at<REVERT_MIN_MS){$.ui.toast(tr("'되돌리기 보내기' 누름(#{0})은 받지 않았습니다. 고른 바로 뒤라 다시 한 번 눌러 주세요",seq));return}if(now-armed.at>REVERT_WINDOW_MS){disarmRevert($);$.ui.toast(tr("되돌리기를 고른 지 30초가 지나 풀렸습니다. 다시 골라 주세요"));return}if(await refusedAfterShift($,seq,tr("되돌리기 보내기")))return;armedRevert=void 0;sendingRevert=true;redraw($);try{const args=armed.kind==="revert"?{action:"revert",work:armed.work,seq}:{action:"undo",seq};$.ui.toast(clip((await callTool($,"team_panel",args)).split("\n")[0]??"",200))}catch(error){$.ui.toast(tr(armed.kind==="revert"?"되돌리지 못함: {0}":"되돌리기를 취소하지 못함: {0}",clip(errorText(error),200)))}finally{sendingRevert=false;redraw($)}};const setPower=async($,member,on)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,tr(on?"{0} 켜기":"{0} 끄기",labelOf(member))))return;await configure($,member,{enabled:on},seq)};const switchAccount=($,member,mode)=>{const billing=member.billing;if(!billing||billing.mode===mode)return;if(mode==="api"&&!billing.hasKey){$.ui.toast(tr("API 키가 없어 바꾸지 않았습니다: Windows 환경 변수 {0}에 키를 넣은 뒤 새 세션에서 고르세요",billing.keyName));return}void configure($,member.id,{billing:mode},++pressSeq)};const configure=async($,member,change,seq)=>{try{$.ui.toast(await callTool($,"team_panel",{action:"configure",member,...change,seq}))}catch(error){$.ui.toast(tr("바꾸지 못함: {0}",clip(errorText(error),200)))}};const ORIGINAL={question:"questionLength",reply:"replyLength",thought:"thoughtLength"};const stateText=(ask,field)=>field==="thought"?ask.thought??"":ask[field];const clippedField=(ask,field)=>(ask[ORIGINAL[field]]??0)>stateText(ask,field).length;const fullOf=(ask,field)=>{const state=stateText(ask,field);const detail=detailOf(ask)?.[field];return detail!==void 0&&detail.length>=state.length?detail:state};const lengthOf=(ask,field)=>Math.max(fullOf(ask,field).length,ask[ORIGINAL[field]]??0);const cutNow=(ask,field)=>fullOf(ask,field).length<lengthOf(ask,field);const lineOf=(ask,field,max)=>{const flat=ask[field].replace(/\s+/g," ").trim();if(flat==="")return clippedField(ask,field)?tr("({0}자)",countText(lengthOf(ask,field))):"";return flat.length>max||clippedField(ask,field)?`${flat.slice(0,max)}…`:flat};const sameQuestion=(shown,chat)=>shown.question===chat.text||shown.questionLength!==void 0&&shown.questionLength===chat.length&&shown.question!==""&&chat.text.startsWith(shown.question);const toggleThought=($,askId,ask)=>{if(openThoughts.has(askId))openThoughts.delete(askId);else{openThoughts.add(askId);if(ask&&clippedField(ask,"thought"))void loadDetail($,ask)}redraw($)};const toggleOpen=($,set,key,ask,field)=>{if(set.has(key))set.delete(key);else{set.add(key);if(ask&&field&&clippedField(ask,field))void loadDetail($,ask)}redraw($)};const isPanelButton=key=>!(key.startsWith("model-")||key.startsWith("effort-")||key.startsWith("permission-")||key.startsWith("role-")||key.startsWith("direct-kind-")||key.startsWith("direct-input-")||key.startsWith("pipe-redo-"));const toggleAway=async($,on)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,tr(on?"Takeover 켜기":"Takeover 끄기")))return;awayManual=on;try{await $.state.set(TAKEOVER,on)}catch{}await reportClaude($)};const setLayout=async($,next)=>{layout=next;redraw($);try{await $.state.set(LAYOUT,next)}catch{}};const setAutoDelegate=async($,on)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,tr(on?"자동 분담 켜기":"자동 분담 끄기")))return;autoDelegate=on;redraw($);$.ui.toast(on?tr("자동 분담을 켰습니다 (이 세션만). 다음 요청부터 Claude가 구현 · 조사를 팀원에게 먼저 맡깁니다 (누구에게는 역할대로)"):tr("자동 분담을 껐습니다. 팀원에게는 시킬 때만 맡깁니다"));try{await $.state.set(DELEGATE,on)}catch{}};const showTab=($,view)=>{tabView=view;redraw($)};const togglePanelSettings=$=>{panelSettingsOpen=!panelSettingsOpen;redraw($)};const setUpdateMode=async($,mode)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,UPDATE_TEXT.mode[mode]))return;try{$.ui.toast(clip(await callTool($,"team_panel",{action:"update-mode",updateMode:mode,seq}),200))}catch(error){$.ui.toast(`${UPDATE_TEXT.modeFailed}: ${clip(errorText(error),200)}`)}};const setRest=async($,enabled)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,enabled?REST_TEXT.on:REST_TEXT.off))return;try{$.ui.toast(clip(await callTool($,"team_panel",{action:"rest-setting",restEnabled:enabled,seq}),200))}catch(error){$.ui.toast(`${REST_TEXT.failed}: ${clip(errorText(error),200)}`)}};const updateNow=async $=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,UPDATE_TEXT.updateNow))return;try{$.ui.toast(await callTool($,"team_panel",{action:"update-now",seq}))}catch(error){$.ui.toast(`${UPDATE_TEXT.updateNowFailed}: ${clip(errorText(error),200)}`)}};const reconnectAll=async $=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,tr("다시 연결")))return;try{$.ui.toast(await callTool($,"team_panel",{action:"reconnect",seq}))}catch(error){$.ui.toast(tr("다시 연결하지 못함: {0}",errorText(error)))}};const toggleDirect=($,member)=>{directOpenFor=member;directDrafts.clear();redraw($)};const toggleSettings=($,member)=>{if(!closedSettings.delete(member))closedSettings.add(member);redraw($)};const pressUsage=async($,member)=>{if(usageOpenFor===member){usageOpenFor=void 0;redraw($);return}usageOpenFor=member;usageOpenedAt=await $.clock.now();usageReadErrors.delete(member);if(usageReading.has(member)||pendingConnect.has(member)){redraw($);return}usageReading.add(member);redraw($);try{await callTool($,"team_panel",{action:"connect",member,seq:++pressSeq})}catch(error){usageReadErrors.set(member,clip(errorText(error),200))}finally{usageReading.delete(member);redraw($)}};const closeUsage=$=>{usageOpenFor=void 0;redraw($)};const lastPanelChat=member=>directChats.findLast(chat=>chat.member===member&&chat.via==="panel");const sendDirect=async($,member,words)=>{if(!words.trim())return;const seq=++pressSeq;try{const sentAt=await $.clock.now();const kind=directKinds.get(member)??"ask";$.ui.toast(await callTool($,"team_panel",{action:kind,member,text:words,seq}));directChats.push({id:`panel-${sentAt.toString(36)}-${++directChatCount}`,member,kind,via:"panel",text:drawable(words),length:words.length,sentAt,told:false});directCount+=1;directDrafts.delete(member)}catch(error){$.ui.toast(tr("보내지 못함: {0}",clip(errorText(error),200)))}redraw($)};const pipeAction=async($,op,extra,label)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,label))return;try{const result=await callTool($,"team_panel",{action:"pipeline",op,...extra,seq});$.ui.toast(clip(result.split("\n").filter(Boolean).at(-1)??result,200));if(op==="redo")redoCount+=1}catch(error){$.ui.toast(`${label}: ${clip(errorText(error),200)}`)}redraw($)};const armVerify=async $=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,tr("검증 명령 돌리기")))return;armedVerify={at:await $.clock.now()};redraw($)};const disarmVerify=$=>{armedVerify=void 0;redraw($)};const sendVerify=async $=>{const armed=armedVerify;if(!armed)return;const now=await $.clock.now();if(now-armed.at<REVERT_MIN_MS){$.ui.toast(tr("'검증 명령 보내기' 누름(#{0})은 받지 않았습니다. 고른 바로 뒤라 다시 한 번 눌러 주세요",++pressSeq));return}armedVerify=void 0;if(now-armed.at>REVERT_WINDOW_MS){$.ui.toast(tr("검증 명령을 고른 지 30초가 지나 풀렸습니다. 다시 골라 주세요"));redraw($);return}await pipeAction($,"verify",{},tr("검증 명령 돌리기"))};const PANE_ROTATION={plan:["agy","codex","opencode"],design:["agy","codex","opencode"],build:["codex","agy","opencode"],verify:["codex","agy","opencode"]};const paneRotation=(stageId,owner,now)=>(PANE_ROTATION[stageId]??[]).filter(id=>{const member=snap?.members.find(item=>item.id===id);return id!==owner&&member!==void 0&&!exhaustedNow(member.limits,now)});const isSending=(cardId,now)=>{const sending=sendingApproval.get(cardId);return sending!==void 0&&now<sending.until};const stepLabel=(card,step)=>step.action==="approve"?trEngine(card.choices.find(choice=>choice.id===step.choice)?.label??step.choice):step.action==="confirm"?tr("보내기"):tr("돌아가기");const sendApproval=async($,card,step)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,stepLabel(card,step)))return;const now=await $.clock.now();if(isSending(card.id,now)){$.ui.toast(tr("승인: '{0}' 누름(#{1})은 받지 않았습니다. 앞 누름을 보내는 중입니다. 카드가 바뀐 뒤 다시 눌러 주세요",stepLabel(card,step),seq));return}sendingApproval.set(card.id,{returned:false,until:now+SENDING_MAX_MS});redraw($);try{const reply=await callTool($,"team_panel",{...step,approval:card.id,seq});const sending=sendingApproval.get(card.id);if(sending)sending.returned=true;$.ui.toast(reply)}catch(error){sendingApproval.delete(card.id);$.ui.toast(tr("승인: {0}",clip(errorText(error),200)))}finally{redraw($)}};const leftText=ms=>{const left=Math.max(0,Math.ceil(ms/1e3));return left>=60?tr("{0}분 {1}초",Math.floor(left/60),left%60):tr("{0}초",left)};export const elapsedText=ms=>{const s=Math.max(0,Math.floor(ms/1e3));if(s<60)return tr("{0}초",s);const m=Math.floor(s/60);if(s<600)return tr("{0}분 {1}초",m,Math.floor(s%60/5)*5);if(m<60)return tr("{0}분",m);return tr("{0}시간 {1}분",Math.floor(m/60),m%60)};const clockText=now=>{const parts=[...(snap?.members??[]).map(member=>member.current?elapsedText(now-member.current.startedAt):""),...(snap?.approvals??[]).map(card=>`${leftText(card.expiresAt-now)}${card.armed?`/${leftText(card.armed.until-now)}`:""}`),snap?.lock?elapsedText(now-snap.lock.startedAt):""];return parts.some(part=>part!=="")?parts.join("|"):""};let lastClockText="";const teamToolKind=tool=>{if(!tool.includes("aidock"))return void 0;if(tool.endsWith("__team_ask"))return"ask";if(tool.endsWith("__team_assign"))return"assign";return void 0};const teamModeTool=tool=>{if(!tool.includes("aidock"))return void 0;if(tool.endsWith("__team_discuss"))return"discuss";if(tool.endsWith("__team_decide"))return"decide";if(tool.endsWith("__team_relay"))return"relay";if(tool.endsWith("__team_pipeline"))return"pipeline";if(tool.endsWith("__team_revert"))return"revert";return void 0};const PIPELINE_ACTION=trRecord({start:"파이프라인 시작",run:"파이프라인 · 단계 실행",done:"파이프라인 · Claude 단계 끝",approve:"파이프라인 · 승인",redo:"파이프라인 · 다시 하기",verified:"파이프라인 · 검증 결과",status:"파이프라인 상태",stop:"파이프라인 멈춤"});const speakerLabel=id=>id==="claude"?"Claude":labelOf(id);const strings=value=>Array.isArray(value)?value.map(item=>String(item).trim()).filter(Boolean):[];const TOPIC_LABEL=/^\s*(?:\*\*)?\s*(?:주제|topic)\s*(?:\*\*)?\s*[:：]\s*(?:\*\*)?\s*/i;const topicText=topic=>topic.trim().replace(TOPIC_LABEL,"").trim();const topicLine=topic=>topicText(topic).split(/\r?\n/).map(line=>line.trim()).find(Boolean)??"";const handoffOf=turn=>{if(turn.speaker==="claude")return"";if(turn.error)return` · ${tr("답 못 함")}`;if(turn.marker?.kind==="done")return" · DONE";if(turn.marker?.kind==="next")return` · → ${turn.marker.to?speakerLabel(turn.marker.to):`@${turn.marker.raw}`}`;return` · ${tr("표시 없음")}`};const outputText=output=>{if(typeof output==="string")return drawable(output);if(Array.isArray(output)){return drawable(output.map(block=>block&&typeof block==="object"&&"text"in block?String(block.text):"").join(""))}if(output&&typeof output==="object"&&"content"in output)return outputText(output.content);return""};const DELEGATING_TOOL=/team_(?:ask|assign|discuss|pipeline|relay)$/;const TEAM_TOOL=/(?:^|__)team_/;const IGNORED_TURN_TOOLS=new Set(["ToolSearch","AskUserQuestion","TaskCreate","TaskUpdate","TaskList","TaskGet"]);export const lastTurnTools=rows=>{let own=0;let team=0;const counts=new Map;for(let i=rows.length-1;i>=0;i--){const row=rows[i];if(!row)continue;if(row.role==="user"&&!row.toolResults?.length&&row.text?.trim())break;if(row.role!=="assistant")continue;for(const{tool}of row.toolUses??[]){if(tool.startsWith("mcp__ccd_")||IGNORED_TURN_TOOLS.has(tool))continue;if(DELEGATING_TOOL.test(tool)){team++;continue}if(TEAM_TOOL.test(tool))continue;own++;counts.set(tool,(counts.get(tool)??0)+1)}}const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,4);return{own,team,top}};export const delegateReminder=(look,hasFullNote=false)=>{const lines=[];if(!hasFullNote){lines.push(inLang("AiDock 자동 분담 켜짐: 이 글의 일도 먼저 팀원에게 나눠 맡긴다 (구현 · 수정은 team_assign, 조사 · 코드 읽기 · 웹 확인은 team_ask, 역할대로). Claude는 묻기 · 계획 · 확인 · 한두 줄 고치기, 그리고 사용자가 직접 하라고 한 일만 한다.","AiDock auto-delegate on: split the work in this message too and hand it to team members first (building · fixing with team_assign, research · reading code · web checks with team_ask, by role). Claude only asks, plans, checks, fixes a line or two, and does what the user told it to do itself."))}if(look&&look.team===0&&look.own>=8){const top=look.top.map(([name,count])=>`${name} ${count}`).join(" · ");lines.push(inLang(`지난 턴: Claude가 도구를 직접 ${look.own}번 썼고 (${top}) 팀원에게 맡긴 것은 없다. 확인 · 마무리가 아니었다면 이번에는 맡길 수 있는 부분을 먼저 맡긴다.`,`Last turn: Claude used tools itself ${look.own} times (${top}) and handed nothing to members. Unless that was checking or finishing, hand off the parts that can be handed off first this time.`))}return lines.join("\n")};export const register=on=>{on("session.start",async($,e,next)=>{await refreshHistoryStartedAt($);let forced;try{forced=await $.env.get("AIDOCK_LANG")}catch{forced=void 0}setLang(parseLang(forced)??detectLang());try{await $.command.register({name:"team",description:tr("AiDock 패널 열기")});await $.command.register({name:"team-theme",description:tr("AiDock 색 테마: 이름 · 끄기 · 목록")})}catch(error){lastError=tr("명령 등록 실패: {0}",errorText(error))}try{const[savedLayout,savedTakeover,savedDelegate]=await Promise.all([$.state.get(LAYOUT),$.state.get(TAKEOVER),$.state.get(DELEGATE)]);layout=savedLayout.value==="tabs"?"tabs":"single";awayManual=savedTakeover.value===true;autoDelegate=savedDelegate.value===true}catch{}for(const key of[OLD_LAYOUT_KEY,OLD_DELEGATE_KEY,OLD_LANG_KEY])if(await storeGet($,key)!==void 0)await storeSet($,key,void 0);const savedTheme=await storeGet($,THEME_KEY);themeFollowed=typeof savedTheme==="string"?savedTheme:void 0;const theme=typeof savedTheme==="string"?findTheme(savedTheme):void 0;if(theme){try{if(!(await applyTheme($,theme)).blocked)appliedTheme=theme}catch{}}void $.ui.open({id:PANE,title:TITLE});$.clock.every(300,()=>void tick($));try{const usage=await $.session.usage();await updateClaudeWindows($,claudeWindowsOf(usage.rateLimits??[]))}catch{}return next(e)});on("session.measure",async($,e,next)=>{await updateClaudeWindows($,claudeWindowsOf(e.rateLimits??[]));if(!composeRan)observeContext(e.context?.tokens);return next(e)});on("ui.press",async($,e,next)=>{if(usageOpenFor!==void 0&&e.element!==`ring-${usageOpenFor}`&&e.element!==`usage-close-${usageOpenFor}`)dismissUsage($);return next(e)});on("ui.select",async($,e,next)=>{dismissUsage($);return next(e)});on("ui.input",async($,e,next)=>{dismissUsage($);return next(e)});on("ui.message",async($,e,next)=>{if(e.element!==USAGE_BACKDROP&&e.element!==USAGE_GUARD)return next(e);const down=typeof e.data==="object"&&e.data!==null&&e.data.down===true;if(down&&e.element===USAGE_BACKDROP)dismissUsage($);return{}});on("ui.focus",{requestId:PANE},async($,e,next)=>{const open=usageOpenFor;if(open!==void 0&&e.origin.kind==="person"&&e.element!==`ring-${open}`&&e.element!==`usage-close-${open}`){const early=e.element===void 0&&await $.clock.now()-usageOpenedAt<USAGE_FOCUS_GRACE_MS;if(!early)dismissUsage($)}if(e.element!==void 0&&isPanelButton(e.element)){trace(`초점 ${e.origin.kind} → ${e.element}: 막음`);return{deny:"AiDock 패널의 버튼은 클릭으로만 누릅니다 (Enter로 눌리지 않게)"}}const result=await next(e);trace(`초점 ${e.origin.kind} → ${e.element??"(엔진 자리)"}${result.deny!==void 0?`: 거절 (${result.deny})`:": 옮김"}`);return result});on("ui.scroll",{component:"Pane",requestId:PANE},async($,e,next)=>{if(e.origin.kind==="person")scrollTraceOn=true;const started=Date.now();lastWheelAt=started;const result=await next(e);const who=e.origin.kind==="person"?"사람":`플러그인 ${e.origin.name}`;const pointer=e.pointer!==void 0?` · 포인터 ${e.pointer.row}줄`:"";const denied=result.deny!==void 0?` · 거절 (${result.deny})`:"";trace(`휠 ${who} by ${e.by} → ${e.offset} · 내용 ${e.contentRows}줄 · 창 ${e.bodyRows}줄 (끝 ${Math.max(0,e.contentRows-e.bodyRows)})${pointer}${denied} · ${Date.now()-started}ms`);return result});on("command.run",{command:"team"},async $=>{const opened=await $.ui.open({id:PANE,title:TITLE});return{text:opened.isPlaced?tr("AiDock 패널을 열었습니다."):tr("AiDock 패널이 아직 그려지지 않았습니다.")}});on("command.run",{command:"team-theme"},async($,e)=>({text:await themeCommand($,e.args)}));on("ui.render",{component:"AbovePrompt"},async($,e,next)=>{await watchRedraw($);if(e.props.hasSurvey||paneShown)return next(e);const{Box,Text,Button}=$.ui.resolve(e);const cards=snap?.approvals?.length??0;const busy=snap?.members.filter(isBusy)??[];const summary=bandSummary(snap!==void 0,cards,busy.map(member=>member.label),claudeAway(await $.clock.now()).away,autoDelegate);return<Box flexDirection="row"columnGap={1}alignItems="center">
        <Text bold>AiDock</Text>
        <Text color={cards>0?APPROVAL_COLOR:void 0}dimColor={cards===0}>
          {summary}
        </Text>
        <Button key="band-open-team"label={tr("패널 열기")}onPress={()=>void $.ui.open({id:PANE,title:TITLE})}/>
      </Box>});on("prompt.compose",async($,e,next)=>{composeRan=true;const composed=await next(e);const note=snap?.rolesNote;const added=[...note?[{id:"aidock:roles",text:note,scope:"session"}]:[],{id:"aidock:delegate",text:delegateInstruction(),scope:"session"}];return{sections:[...composed.sections,...added]}});on("session.compact",async($,e,next)=>{const result=await next(e);if(e.agentId===void 0&&!("skip"in result&&result.skip!==void 0)){rolesTold=void 0;delegateTold=void 0}return result});on("prompt.submit",async($,e,next)=>{await refreshHistoryStartedAt($);if(historyNeedsBind&&historyStartedAt!==void 0){try{await Promise.race([callTool($,"team_panel",{action:"state"}),$.clock.sleep(BIND_WAIT_MS)])}catch{}}const mention=USER_ORIGINS.has(e.origin.kind)&&!e.command&&!e.isMeta?parseMention(e.text):void 0;const now=await $.clock.now();if(!mention){const plain=!e.command&&!e.isMeta;if(plain&&!composeRan){await readContext($);if(contextRenewed){contextRenewed=false;rolesTold=void 0;delegateTold=void 0}}let look;if(plain&&autoDelegate){try{look=lastTurnTools(await $.session.messages())}catch{}}const delegateExtra=()=>{const fullNote=delegateContext();if(!autoDelegate)return fullNote;const reminder=delegateReminder(look,fullNote!==void 0);if(!reminder)return fullNote;return fullNote?`${fullNote}
${reminder}`:reminder};const extra=[directContext(now),plain?rolesContext():void 0,plain?delegateExtra():void 0].filter(item=>item!==void 0);return extra.length>0?next({...e,context:[...e.context??[],...extra]}):next(e)}const chat={id:`direct-${now.toString(36)}-${++directChatCount}`,member:mention.member,kind:"ask",via:"chat",text:drawable(mention.question),length:mention.question.length,sentAt:now,told:false};directChats.push(chat);let sent="";try{sent=await callTool($,"team_panel",{action:"ask",member:mention.member,text:mention.question,via:"chat",seq:++pressSeq})}catch(error){chat.error=errorText(error)}const placed=await $.ui.place({id:chat.id});redraw($);const where=placed.isPlaced?"":tr(" · 대화창에 줄을 그리지 못함 ({0}), 답은 패널에 나옵니다",String(placed.reason));return{drop:chat.error?tr("{0}에게 보내지 못함: {1}",labelOf(mention.member),clip(chat.error,200)):`${clip(sent,120)||tr("{0}에게 보냈습니다",labelOf(mention.member))}${where}`}});on("ui.render",{component:"Placed"},async($,e,next)=>{if(e.props.plugin!==PLUGIN_NAME||!e.props.id.startsWith("direct-"))return next(e);await watchRedraw($);const{Box,Text,Markdown}=$.ui.resolve(e);const chat=directChats.find(item=>item.id===e.props.id);if(!chat)return<Text dimColor>{tr("(팀원과 바로 나눈 대화: 다시 불러와 여기 내용이 없음 · 회의록 .team/minutes에 있음)")}</Text>;const ask=directAsk(chat);const member=snap?.members.find(item=>item.id===chat.member);const live=member?.current&&sameQuestion(member.current,chat)?member.current.text:"";const reply=(ask?fullOf(ask,"reply"):"")||live;const state=chat.error?tr("보내지 못함"):!ask?tr("보내는 중…"):ask.error?tr("답 못 함"):ask.stopReason?tr("{0}초",((ask.ms??0)/1e3).toFixed(1)):tr("답하는 중…");const color=COLORS[chat.member]??COLORS.claude;return<Box flexDirection="column"borderStyle="round"borderColor={color}paddingX={1}>
        <Box flexDirection="row"columnGap={1}flexWrap="wrap">
          <Text bold color={color}>
            {labelOf(chat.member)}
          </Text>
          <Text dimColor>{tr("· 대화창에서 바로 (읽기 전용) · {0}",state)}</Text>
        </Box>
        <Text dimColor>
          {tr("나.")} {clip(chat.text,300)}
        </Text>
        {chat.error!==void 0&&<Text color="red">{clip(chat.error,300)}</Text>}
        {chat.error===void 0&&ask?.error!==void 0&&<Text color="red">{clip(ask.error,300)}</Text>}
        {chat.error===void 0&&ask?.error===void 0&&(reply?<Markdown text={clip(reply,4e3)}/>:<Text dimColor>…</Text>)}
      </Box>});on("ui.render",{component:"ToolUse"},async($,e,next)=>{const mode=teamModeTool(e.props.tool);if(!mode||e.props.isExpanded===true)return next(e);const{Box,Text,Markdown}=$.ui.resolve(e);const input=e.props.input??{};const text=key=>typeof input[key]==="string"?drawable(input[key]):"";const output=outputText(e.props.output).trim();const action=text("action");const work=typeof input.work==="number"?input.work:void 0;const title=mode==="discuss"?text("discussion")?tr("토론 {0} · 다음 라운드",text("discussion")):tr("토론 시작"):mode==="decide"?tr("토론 {0} 정리",text("discussion")):mode==="pipeline"?PIPELINE_ACTION[action]??tr("파이프라인"):mode==="revert"?work!==void 0?tr("작업 #{0} 되돌리기",work):tr("되돌리기 취소"):text("relay")?tr("릴레이 {0} 이어 가기",text("relay")):tr("릴레이 시작");const state=e.props.isRunning?mode==="decide"||mode==="revert"||mode==="pipeline"&&action!=="run"?tr("처리 중…"):mode==="pipeline"?tr("팀원 작업 · 리뷰를 기다리는 중…"):tr("팀원 답을 기다리는 중…"):e.props.isInterrupted?tr("중단됨"):e.props.isErrored?tr("오류"):mode==="decide"?tr("남김"):mode==="relay"||mode==="pipeline"?tr("돌아옴"):mode==="revert"?tr("끝"):tr("라운드 끝");const lists=mode==="decide"?[["합의",strings(input.agreements)],["쟁점",strings(input.disputes)],["사용자가 정할 것",strings(input.forUser)]]:[];return<Box flexDirection="column"borderStyle="round"borderColor={COLORS.claude}paddingX={1}>
        <Box flexDirection="row"columnGap={1}flexWrap="wrap">
          <Text bold color={COLORS.claude}>
            {title}
          </Text>
          <Text dimColor>· {state}</Text>
        </Box>
        {mode==="discuss"&&topicText(text("topic"))!==""&&<Text dimColor>
            {tr("주제.")} {clip(topicText(text("topic")),300)}
          </Text>}
        {mode==="discuss"&&<Text dimColor>
            {tr("Claude 의견.")} {clip(text("opinion"),400)}
          </Text>}
        {mode==="relay"&&text("task")!==""&&<Text dimColor>
            {tr("할 일.")} {clip(text("task"),300)}
          </Text>}
        {mode==="relay"&&text("note")!==""&&<Text dimColor>
            {tr("Claude 메모.")} {clip(text("note"),300)}
          </Text>}
        {mode==="pipeline"&&text("task")!==""&&<Text dimColor>
            {tr("할 일.")} {clip(text("task"),300)}
          </Text>}
        {mode==="pipeline"&&text("verify")!==""&&<Text dimColor>
            {tr("검증 명령.")} {clip(text("verify"),200)}
          </Text>}
        {mode==="pipeline"&&text("note")!==""&&<Text dimColor>
            {tr("Claude 메모.")} {clip(text("note"),300)}
          </Text>}
        {mode==="pipeline"&&text("feedback")!==""&&<Text dimColor>
            {tr("고칠 점.")} {clip(text("feedback"),300)}
          </Text>}
        {mode==="pipeline"&&typeof input.passed==="boolean"&&<Text dimColor>
            {tr("검증 명령 결과.")} {tr(input.passed?"통과":"실패")}
          </Text>}
        {lists.map(([name,items])=><Text key={`decide-${name}`}dimColor>
            {tr(name)}. {items.length>0?clip(items.join(" / "),400):tr("없음")}
          </Text>)}
        {output!==""&&mode!=="decide"&&!e.props.isErrored&&<Markdown text={clip(output,4e3)}/>}
        {output!==""&&(mode==="decide"||e.props.isErrored)&&<Text color={e.props.isErrored?"red":void 0}>{clip(output,600)}</Text>}
      </Box>});on("ui.render",{component:"ToolUse"},async($,e,next)=>{const kind=teamToolKind(e.props.tool);if(!kind||e.props.isExpanded===true)return next(e);if(snap===void 0||e.props.isRunning&&kind==="assign")await watchRedraw($);const{Box,Text,Markdown}=$.ui.resolve(e);const input=e.props.input??{};const member=String(input.member??"?");const label=labelOf(member);const color=COLORS[member]??"claude";const answer=outputText(e.props.output).trim();const split=answer.indexOf("\n\n");const meta=split>=0?answer.slice(0,split):"";const body=split>=0?answer.slice(split+2):answer;const waiting=(snap?.approvals??[]).filter(card=>card.member===member).length;const state=e.props.isRunning?kind==="assign"?waiting>0?tr("승인 대기 {0}건 (AiDock 패널)",waiting):tr("작업하는 중…"):tr("답을 기다리는 중…"):e.props.isInterrupted?tr("중단됨"):e.props.isErrored?tr("오류"):kind==="assign"?tr("작업 끝"):tr("답함");const prompt=drawable(String((kind==="assign"?input.task:input.question)??""));return<Box flexDirection="column"borderStyle="round"borderColor={color}paddingX={1}>
        <Box flexDirection="row"columnGap={1}flexWrap="wrap">
          <Text bold color={color}>
            {label}
          </Text>
          <Text dimColor>
            · {tr(kind==="assign"?"Claude의 작업":"Claude의 질문")} · {state}
          </Text>
        </Box>
        <Text dimColor>
          {kind==="assign"?tr("작업"):"Q"}. {clip(prompt,300)}
        </Text>
        {meta!==""&&<Text dimColor>{meta}</Text>}
        {body!==""&&kind==="assign"&&!e.props.isErrored&&<Markdown text={clip(body,3e3)}/>}
        {body!==""&&(kind==="ask"||e.props.isErrored)&&<Text color={e.props.isErrored?"red":void 0}>{clip(body,1200)}</Text>}
      </Box>});on("ui.render",{component:"ToolResult"},async($,e,next)=>{if(!teamToolKind(e.props.tool)&&!teamModeTool(e.props.tool)||e.props.isExpanded===true)return next(e);const{Box}=$.ui.resolve(e);return<Box/>});on("ui.render",{component:"Pane",requestId:PANE},async($,e)=>{const seen=await watchRedraw($);if(seen!==void 0&&seen!==redrawDrawn){redrawDrawn=seen;redrawBehindSince=void 0}const drawStarted=Date.now();const traced=tree=>{traceNearWheel(`그림 자리 ${e.props.scroll.offset} · 창 ${e.props.scroll.bodyRows}줄 · ${Date.now()-drawStarted}ms · 앞 그림 뒤 ${lastDrawAt===0?"-":`${drawStarted-lastDrawAt}ms`}`);lastDrawAt=drawStarted;return tree};const elements=$.ui.resolve(e);const{Box,Text,Button,Select,Input,Markdown}=elements;const Svg=e.surface!=="terminal"&&"Svg"in elements?elements.Svg:void 0;const Client=Svg!==void 0&&"Client"in elements?elements.Client:void 0;const usageBackdrop=Client!==void 0&&usageOpenFor!==void 0?<Box position="absolute"top={0}bottom={0}left={0}right={0}>
          <Client key={USAGE_BACKDROP}module="./usage-backdrop.tsx"width="100%"height="100%"/>
        </Box>:void 0;const pressBox=(box,press,content)=>{if(Svg===void 0){return<Box{...box}>
            <Button key={press.key}plain onPress={press.onPress}>
              {content}
            </Button>
          </Box>}const[left,right]=press.spread??[0,0];return<Box{...box}>
          {content}
          <Box position="absolute"top={0}bottom={0}left={left>0?-left:0}right={right>0?-right:0}overflow="hidden">
            <Box flexShrink={0}>
              <Button key={press.key}label={pressCover(press.cells+left+right+3)}plain onPress={press.onPress}/>
            </Box>
          </Box>
        </Box>};const statusDot=(memberStatus,elapsed)=>{const status=STATUS[memberStatus];if(Svg===void 0||!BLINKING.has(memberStatus)){return<Text color={status.color}>
            {statusMark(memberStatus)}
            {elapsed}
          </Text>}return<Box flexDirection="row"columnGap={1}alignItems="center">
          <Svg source={blinkDotSvg(status.color,status.label)}alt={status.label}width={BLINK_DOT_PX}height={BLINK_DOT_PX}isInteractive/>
          <Text color={status.color}>
            {status.label}
            {elapsed}
          </Text>
        </Box>};const dotOnly=member=>{const status=shownStatus(member);if(Svg===void 0||!BLINKING.has(member.status))return<Text color={status.color}>●</Text>;return<Svg source={blinkDotSvg(status.color,status.label)}alt={status.label}width={BLINK_DOT_PX}height={BLINK_DOT_PX}/>};const statusScope=id=>`aidock-status-tip-${id}`;const statusTip=(id,text,left)=>Svg===void 0?void 0:<Box position="absolute"top={0}left={left}display="none"hover={{display:"flex",scope:statusScope(id)}}minWidth={cellWidth(text)+2}paddingX="sm"{...popupLook()}>
          <Text>{text}</Text>
        </Box>;const now=await $.clock.now();const usageTip=(windows,age,place)=>{if(Svg===void 0)return void 0;return<Box{...place}display="none"hover={{display:"flex"}}flexDirection="column"minWidth={TIP_WIDTH}paddingX="sm"{...popupLook()}>
          {sortWindows(windows).map(window=><Text>{tipLine(window,now)}</Text>)}
          {age!==""&&<Text size="footnote"dimColor>
              {tr("{0} 값 · 누르면 새로 읽기",age)}
            </Text>}
        </Box>};const usageDetail=(member,place)=>{const windows=shownWindows(member.id,member.limits?.windows??[]);const email=accountEmail(member.account);const note=member.limits?.note!==void 0?trEngine(member.limits.note):void 0;const reading=usageReading.has(member.id)||pendingConnect.has(member.id);const failed=usageReadErrors.get(member.id);const failure=!reading&&failed!==void 0?tr("읽기 오류: {0}",failed):"";const guard=Client!==void 0&&place!==void 0?<Box position="absolute"top={0}bottom={0}left={0}right={0}>
            <Client key={USAGE_GUARD}module="./usage-backdrop.tsx"width="100%"height="100%"/>
          </Box>:void 0;const close=<Button key={`usage-close-${member.id}`}label={tr("닫기")}plain dimColor onPress={()=>closeUsage($)}/>;return<Box key={`usage-card-${member.id}`}{...place??{alignSelf:"flex-start"}}flexDirection="column"rowGap="sm"width={POPUP_WIDTH}paddingX="md"paddingTop="sm"paddingBottom="md"{...popupLook()}>
          {guard}
          <Box flexDirection="row"justifyContent="space-between"alignItems="center"columnGap={2}>
            {email!==""?<Text dimColor>{email}</Text>:<Box/>}
            {}
            {guard!==void 0?<Box>
                {close}
                <Box position="absolute"top={0}left={0}/>
              </Box>:close}
          </Box>
          {sortWindows(windows).map(window=><Box flexDirection="column"rowGap="xs">
              <Box flexDirection="row"justifyContent="space-between"columnGap={2}>
                <Text>{tr("{0} 사용량",trWindow(window.name))}</Text>
                <Box flexDirection="row"columnGap={1}>
                  {window.resetsAt!==void 0&&<Text dimColor>{resetPhrase(window.resetsAt,now)}</Text>}
                  {}
                  {!isResetPassed(window,now)&&<Text color={window.usedPercent>=RING_WARN?ringColor(window.usedPercent):void 0}>{usedText(window.usedPercent)}</Text>}
                </Box>
              </Box>
              {Svg!==void 0&&<Svg source={barSvg(shownPercent(window,now))}alt={tr("{0} 사용량 {1}",trWindow(window.name),isResetPassed(window,now)?tr("초기화됨"):usedText(window.usedPercent))}height={6}/>}
            </Box>)}
          {windows.length===0&&!reading&&<Text dimColor>{tr("사용량을 아직 읽지 못했습니다")}</Text>}
          {note!==void 0&&note!==""&&<Text size="footnote"dimColor>{note}</Text>}
          {failure!==""&&<Text size="footnote"color="red">
              {failure}
            </Text>}
        </Box>};const usageBadge=(member,shift,tipRight)=>{const key=member.id;const windows=shownWindows(member.id,member.limits?.windows??[]);const checkedAt=member.limits?.checkedAt;const top=topWindow(windows,now);if(top===void 0)return void 0;const topPercent=shownPercent(top,now);const age=checkedAt!==void 0?agoText(now-checkedAt):"";const title=usageTitle(member.label,windows,member.limits?.note!==void 0?trEngine(member.limits.note):void 0,age?checkedAt:void 0,member.account,now);const press=()=>pressUsage($,key);return<Box key={`usage-${key}`}flexDirection="row"columnGap={1}alignItems="center">
          {Svg!==void 0?<Svg source={ringSvg(topPercent,title)}alt={title}width={18}height={18}/>:<Button key={`ring-${key}`}plain onPress={press}>
              <Text color={ringColor(topPercent)}>◔</Text>
            </Button>}
          <Text color={topPercent>=RING_WARN?ringColor(topPercent):void 0}dimColor={topPercent<RING_WARN}>
            {windowsShort(windows,now)}
            {age?` · ${age}`:""}
          </Text>
          {Svg!==void 0&&<Box position="absolute"top={0}left={0}>
              <Button key={`ring-${key}`}label={RING_PRESS_LABEL}plain onPress={press}/>
            </Box>}
          {}
          {Svg!==void 0&&(usageOpenFor===key?usageDetail(member,{position:"absolute",top:1,left:-Math.max(0,shift)}):usageTip(windows,age,tipRight?{position:"absolute",top:1,right:0}:{position:"absolute",top:1,left:0}))}
        </Box>};const notConnected=snap?.members.filter(member=>!member.power&&!isConnected(member)&&!isBusy(member))??[];const claude=claudeAway(now);if(e.props.placement==="widget"){if(!snap)return<Text dimColor>{tr("AiDock · {0}",tr(lastError?"엔진 연결을 다시 시도하는 중":"연결하는 중…"))}</Text>;const busy=snap.members.filter(isBusy);const cards2=snap.approvals?.length??0;const p=snap.pipeline;const pipelineText=p&&!["done","failed","stopped"].includes(p.status)?`${tr("파이프라인")} · ${trEngine(p.stages.find(item=>item.id===p.current)?.title??p.current)} · ${PIPELINE_STATUS[p.status]}`:void 0;return<Box flexDirection="column">
          {cards2>0&&<Text bold color={APPROVAL_COLOR}>
              {tr("승인 대기 {0}건 · 패널을 펼쳐 고르세요",cards2)}
            </Text>}
          {busy.length===0&&<Text dimColor>{tr("AiDock · {0}",tr("모두 대기"))}</Text>}
          {busy.map(member=><Box flexDirection="row"columnGap={1}>
              <Text bold color={COLORS[member.id]??COLORS.claude}>
                {member.label}
              </Text>
              <Text color={STATUS[member.status].color}>
                {STATUS[member.status].label}
                {member.current?` ${elapsedText(now-member.current.startedAt)}`:""}
              </Text>
            </Box>)}
          {pipelineText!==void 0&&<Text dimColor>{pipelineText}</Text>}
          {claude.away&&<Text color={APPROVAL_COLOR}>{tr("Takeover 중")}</Text>}
        </Box>}const choiceBox=(key,label)=><Box key={key}paddingX={Svg!==void 0?"md":1}{...Svg!==void 0?{paddingY:"xs"}:{}}backgroundColor={COLORS.claude??"#D97757"}>
        <Text bold color="white">
          {label}
        </Text>
      </Box>;const tipScope=id=>`aidock-setting-tip-${id}`;const tipTarget=(id,item)=>Svg===void 0?item:<Box hover={{backgroundColor:HOVER_JOIN,scope:tipScope(id)}}>{item}</Box>;const settingTip=(id,text,place)=><Box position="absolute"{...place}left={0}display="none"hover={{display:"flex",scope:tipScope(id)}}minWidth={Math.min(SETTING_TIP_WIDTH,Math.ceil(cellWidth(text)*.85)+2)}paddingX="sm"{...popupLook()}>
        <Text>{text}</Text>
      </Box>;const settingRow=(key,label,labelWidth,controls)=><Box key={key}flexDirection="row"columnGap={1}alignItems="flex-start">
        <Box minWidth={labelWidth}{...Svg!==void 0?{paddingY:"xs"}:{}}>
          <Text bold>{label}</Text>
        </Box>
        <Box flexDirection="column"rowGap="xs"alignItems="flex-start">
          {controls}
        </Box>
      </Box>;const restSettings=(rest,labelWidth)=>settingRow("rest-settings",REST_TEXT.title,labelWidth,<Box key="rest-choices"flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
          {tipTarget("rest-on",rest.enabled?choiceBox("rest-box-on",REST_TEXT.on):<Button key="rest-on"label={REST_TEXT.on}onPress={()=>void setRest($,true)}/>)}
          {tipTarget("rest-off",rest.enabled?<Button key="rest-off"label={REST_TEXT.off}onPress={()=>void setRest($,false)}/>:choiceBox("rest-box-off",REST_TEXT.off))}
        </Box>);const panelSettings=(updates,rest)=>{const labelCells=Math.max(0,...[updates!==void 0?UPDATE_TEXT.title:"",rest!==void 0?REST_TEXT.title:""].map(cellWidth));const labelWidth=Svg!==void 0?Math.ceil(labelCells*.95)+1:labelCells+1;const below={top:2};const restPlace=updates!==void 0?{bottom:2}:below;return<Box key="panel-settings-box"flexDirection="column"alignItems="flex-start"rowGap={1}borderStyle="round"borderColor="gray"paddingX={1}{...Svg!==void 0?{paddingY:"xs"}:{}}>
          {updates!==void 0&&updateSettings(updates.mode,labelWidth)}
          {rest!==void 0&&restSettings(rest,labelWidth)}
          {}
          {Svg!==void 0&&updates!==void 0&&[...UPDATE_MODES.map(choice=>settingTip(`update-${choice}`,UPDATE_TEXT.detail[choice],below)),settingTip("update-now",UPDATE_TEXT.updateNowNote,below)]}
          {Svg!==void 0&&rest!==void 0&&[settingTip("rest-on",REST_TEXT.detailOn(rest.minutes),restPlace),settingTip("rest-off",REST_TEXT.detailOff,restPlace)]}
        </Box>};const updateSettings=(mode,labelWidth)=>settingRow("update-settings",UPDATE_TEXT.title,labelWidth,<Box key="update-modes"flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
          {UPDATE_MODES.map(choice=>tipTarget(`update-${choice}`,choice===mode?choiceBox(`update-mode-box-${choice}`,UPDATE_TEXT.mode[choice]):<Button key={`update-mode-${choice}`}label={UPDATE_TEXT.mode[choice]}onPress={()=>void setUpdateMode($,choice)}/>))}
          <Box key="update-now-gap"marginLeft={1}>
            {tipTarget("update-now",<Button key="update-now"label={UPDATE_TEXT.updateNow}onPress={()=>void updateNow($)}/>)}
          </Box>
        </Box>);const handoffSummary=handoffText(snap?.handoff);const header=<Box flexDirection="column">
        {}
        {claude.away&&<Text color={APPROVAL_COLOR}>
            {tr("Takeover 중 ({0}) · 팀원 카드의 '직접 질문'으로 이어 갑니다",claude.reason==="limit"?`${tr("Claude 한도")}${claude.until?` · ${tr("리셋 {0}",shortTime(claude.until))}`:""}`:tr("직접 켬"))}
          </Text>}
        {}
        <Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
          {claude.reason!=="limit"&&<Button key={awayManual?"away-off":"away-on"}label={tr(awayManual?"Takeover 끄기":"Takeover 켜기")}onPress={()=>void toggleAway($,!awayManual)}/>}
          {snap!==void 0&&<Button key="reconnect-all"label={tr("다시 연결")}onPress={()=>void reconnectAll($)}/>}
          {}
          {snap!==void 0&&<Button key={layout==="tabs"?"layout-single":"layout-tabs"}label={tr(layout==="tabs"?"단독 보기":"탭 보기")}onPress={()=>void setLayout($,layout==="tabs"?"single":"tabs")}/>}
          {}
          {}
          {autoDelegate?pressBox({key:"delegate-box",paddingX:Svg!==void 0?"md":1,backgroundColor:COLORS.claude??"#D97757"},{key:"delegate-off",cells:cellWidth(tr("자동 분담 켜짐"))+4,onPress:()=>void setAutoDelegate($,false)},<Text bold color="white">
                {tr("자동 분담 켜짐")}
              </Text>):<Button key="delegate-on"label={tr("자동 분담 켜기")}onPress={()=>void setAutoDelegate($,true)}/>}
          {}
          {(snap?.updates!==void 0||snap?.rest!==void 0)&&<Button key="panel-settings"label={`${UPDATE_TEXT.settings} ${panelSettingsOpen?"▴":"▾"}`}onPress={()=>togglePanelSettings($)}/>}
          {}
          {snap?.aidockUpdate!==void 0&&(Svg===void 0?<Text size="footnote"color={APPROVAL_COLOR}>
                {tr("AiDock 새 버전 {0}",snap.aidockUpdate.latest)}
              </Text>:<Box key="aidock-version"hover={{backgroundColor:HOVER_JOIN,scope:VERSION_TIP_SCOPE}}>
                <Text size="footnote"color={APPROVAL_COLOR}>
                  {tr("AiDock 새 버전 {0}",snap.aidockUpdate.latest)}
                </Text>
              </Box>)}
        </Box>
        {handoffSummary!==void 0&&<Text dimColor>{handoffSummary}</Text>}
        {panelSettingsOpen&&(snap?.updates!==void 0||snap?.rest!==void 0)&&panelSettings(snap?.updates,snap?.rest)}
        {notConnected.length>0&&<Button key="connect-all"label={tr("모두 연결해 모델 목록 받기")}onPress={()=>{void connectAll($,notConnected.map(member=>member.id))}}/>}
      </Box>;const versionTip=Svg!==void 0&&snap?.aidockUpdate!==void 0?<Box position="absolute"top={claude.away?3:2}left={0}display="none"hover={{display:"flex",scope:VERSION_TIP_SCOPE}}flexDirection="column"minWidth={SETTING_TIP_WIDTH}paddingX="sm"{...popupLook()}>
          <Text>{tr("자동: /plugin → Marketplaces → aidock에서 자동 업데이트 켜기")}</Text>
          <Text>{tr("손으로: claude plugin marketplace update aidock, 그다음 claude plugin update aidock@aidock")}</Text>
          <Text size="footnote"dimColor>
            {tr("새로 여는 세션부터 적용됩니다 · README '업데이트'")}
          </Text>
        </Box>:void 0;if(!snap){return<Box flexDirection="column"rowGap={1}>
          {header}
          <Text dimColor>{lastError?tr("AiDock 엔진 연결을 다시 시도합니다: {0}",clip(lastError,300)):tr("AiDock 엔진에 연결하는 중…")}</Text>
        </Box>}const approvalCard=card=>{const sending=isSending(card.id,now);const armed=card.armed;const armedChoice=armed?card.choices.find(choice=>choice.id===armed.choiceId):void 0;const twoStep=card.choices.some(choice=>choice.kind==="allow"||choice.kind==="allowSession");return<Box flexDirection="column"borderStyle="round"borderColor={APPROVAL_COLOR}paddingX={1}>
          <Text bold color={APPROVAL_COLOR}>
            {tr("승인 요청 · {0} · {1}",labelOf(card.member),trEngine(card.title))}
          </Text>
          {(card.files??[]).map(file=><Box flexDirection="column">
              <Text>
                {file.path} ({CHANGE[file.change]} +{file.added} −{file.removed})
              </Text>
              {file.preview!==""&&<Text dimColor>{clip(file.preview,600)}</Text>}
            </Box>)}
          {card.command!==void 0&&<Text>{clip(card.command,600)}</Text>}
          {card.cwd!==void 0&&<Text dimColor>{tr("폴더: {0}",card.cwd)}</Text>}
          {card.reason!==void 0&&<Text dimColor>{tr("이유: {0}",clip(card.reason,400))}</Text>}
          <Text dimColor>{tr("{0} 안에 답이 없으면 '{1}'로 답합니다",leftText(card.expiresAt-now),fallbackLabel(card))}</Text>
          {}
          {armed===void 0&&<Box flexDirection="row"columnGap={1}flexWrap="wrap">
              {card.choices.map(choice=><Button key={`approval-${card.id}-choice-${choice.id}`}label={trEngine(choice.label)}onPress={()=>void sendApproval($,card,{action:"approve",choice:choice.id})}/>)}
            </Box>}
          {armed!==void 0&&<Box flexDirection="row"columnGap={1}flexWrap="wrap">
              {}
              <Button key={`approval-${card.id}-back-${armed.at}`}label={tr("돌아가기")}onPress={()=>void sendApproval($,card,{action:"disarm"})}/>
              {}
              <Button key={`approval-${card.id}-send-${armed.at}`}label={tr("보내기: {0}",armedChoice?trEngine(armedChoice.label):armed.choiceId)}onPress={()=>void sendApproval($,card,{action:"confirm"})}/>
            </Box>}
          {}
          {sending&&<Text dimColor>{tr("보내는 중… (엔진의 새 상태를 기다림)")}</Text>}
          {!sending&&armed!==void 0&&<Text bold>
              {tr("'{0}'을(를) 보낼까요? '보내기'를 눌러야 팀원에게 갑니다 ({1} 안에)",armedChoice?trEngine(armedChoice.label):armed.choiceId,leftText(armed.until-now))}
            </Text>}
          {!sending&&armed===void 0&&twoStep&&<Text dimColor>{tr("허용 쪽은 고른 뒤 '보내기'를 한 번 더 눌러야 팀원에게 갑니다")}</Text>}
        </Box>};const memberBox=(member,framed=true)=>{const color=COLORS[member.id]??"claude";const elapsed=member.current?` · ${elapsedText(now-member.current.startedAt)}`:"";const connecting=pendingConnect.has(member.id)||member.status==="starting";const models=withCurrentChoice(member.models??[],member.model);const efforts=withCurrentChoice(member.efforts??[],member.effort);const limitWindows=member.limits?.windows??[];const cards2=(snap?.approvals??[]).filter(card=>card.member===member.id);const directOpen=directOpenFor===member.id;const chat=directOpen?lastPanelChat(member.id):void 0;const chatAsk=chat?directAsk(chat):void 0;const shownBelow=chatAsk!==void 0&&member.current?.askId===chatAsk.askId;const liveAsk=member.current?snap?.asks.find(item=>item.askId===member.current?.askId):void 0;if(liveAsk!==void 0&&openQuestions.has(`live-${liveAsk.askId}`))keepDetailFresh($,liveAsk);const directKind=directKinds.get(member.id)??"ask";const settingsOpen=!closedSettings.has(member.id);const roleText=member.role!==void 0&&member.role!=="none"?member.roles?.find(choice=>choice.value===member.role)?.label:void 0;const roleLabel=roleText!==void 0?trEngine(roleText):void 0;const chosenLabel=(choices,value)=>choices.find(choice=>choice.value===(value??choices[0]?.value))?.label??value;const summaryText=[isConnected(member)?chosenLabel(member.models??[],member.model):void 0,isConnected(member)?chosenLabel(member.efforts??[],member.effort):void 0,isConnected(member)&&member.fast?.on===true?"⚡":void 0,chosenLabel(engineChoices(member.permissions),member.permission)].filter(part=>part!==void 0).join(" · ");const connectControl=connecting?<Text dimColor>{tr("연결하는 중…")}</Text>:<Button key={`connect-${member.id}`}label={tr("연결해 모델 목록 받기")}onPress={()=>void connectOne($,member.id)}/>;if(member.power==="off"){return<Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center"{...framed?{borderStyle:"round",borderColor:"gray",paddingX:1}:{}}>
            <Text bold dimColor>
              {member.label}
            </Text>
            <Text dimColor>{tr("● 꺼짐 · 맡기지 않고 연결하지 않음")}</Text>
            <Button key={`power-on-${member.id}`}label={tr("켜기")}onPress={()=>void setPower($,member.id,true)}/>
          </Box>}const cardHeader=<Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
          <Text bold color={color}>
            {member.label}
          </Text>
          {}
          {member.signIn!==void 0&&!isBusy(member)?<Text color={SIGN_IN_STATUS.color}>{tr("● 로그인 필요")}</Text>:statusDot(member.status,elapsed)}
          {}
          {member.billing?.mode==="api"?<Text size="footnote"color={APPROVAL_COLOR}>
              {member.billing.parts!==void 0?tr("API · 입력 {0} · 답 {1} · 캐시 {2}",countText(member.billing.parts.input),countText(member.billing.parts.output),countText(member.billing.parts.cached)):member.billing.tokens!==void 0?tr("API · {0} 토큰",countText(member.billing.tokens)):tr("API · 쓴 만큼 요금")}
            </Text>:usageBadge(member,cellWidth(member.label)+3,false)}
          {}
          {member.newVersion!==void 0&&<Text size="footnote"color={APPROVAL_COLOR}>
              {UPDATE_TEXT.cardNewVersion(member.newVersion)}
            </Text>}
          {}
          {member.updateError!==void 0&&<Text size="footnote"dimColor>
              {UPDATE_TEXT.cardFailed(member.updateError)}
            </Text>}
          {}
          <Box flexGrow={1}/>
          {}
          {member.billing!==void 0&&(()=>{const billing=member.billing;const apiOn=billing.mode==="api";const label=tr("API#account");const tip=tr("켜면 API 키 ({0})로 쓴 만큼 요금 · 끄면 구독",billing.keyName);return<Box key={`api-switch-${member.id}`}>
                  <Box flexDirection="row"overflow="hidden"{...segmentFrame(Svg!==void 0)}>
                    {pressBox({key:`api-switch-box-${member.id}`,paddingX:Svg!==void 0?"md":1,backgroundColor:apiOn?color:IDLE_CHIP},{key:apiOn?`api-off-${member.id}`:`api-on-${member.id}`,cells:cellWidth(label)+4,onPress:()=>switchAccount($,member,apiOn?"subscription":"api")},apiOn?<Text bold color="white">
                          {label}
                        </Text>:<Text bold dimColor>
                          {label}
                        </Text>)}
                  </Box>
                  {Svg!==void 0&&<Box position="absolute"top={1}right={0}display="none"hover={{display:"flex"}}flexDirection="column"minWidth={Math.min(API_TIP_WIDTH,Math.ceil(cellWidth(tip)*.85)+2)}paddingX="sm"{...popupLook()}>
                      <Text>{tip}</Text>
                      {!billing.hasKey&&<Text size="footnote"dimColor>
                          {tr("키가 없어 켤 수 없음: Windows 환경 변수 {0}",billing.keyName)}
                        </Text>}
                    </Box>}
                </Box>})()}
          <Button key={`settings-${member.id}`}label={tr(settingsOpen?"설정 ▴":"설정 ▾")}dimColor onPress={()=>toggleSettings($,member.id)}/>
        </Box>;return<Box flexDirection="column-reverse"{...framed?{borderStyle:"round",borderColor:color,paddingX:1}:{}}>
          <Box flexDirection="column">
            {}
            {usageOpenFor===member.id&&Svg===void 0&&usageDetail(member)}
            {}
            {!settingsOpen&&<Box key={`summary-${member.id}`}flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
                {roleLabel!==void 0&&<Text color={colorOf(member.id)}size="footnote">
                    {tightDots(roleLabel)}
                  </Text>}
                {summaryText!==""&&<Text dimColor size="footnote">
                    {roleLabel!==void 0?"· ":""}
                    {summaryText}
                  </Text>}
                {!isConnected(member)&&connectControl}
              </Box>}
            {settingsOpen&&<Box flexDirection="column"alignItems="flex-start">
                {(member.roles??[]).length>0&&<Select key={`role-${member.id}`}label={tr("역할 ")}options={engineChoices(member.roles)}value={member.role??"none"}onSelect={value=>void configure($,member.id,{role:value},++pressSeq)}/>}
                {isConnected(member)?<Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
                    <Select key={`model-${member.id}`}label={tr("모델 ")}options={models}value={member.model??models[0]?.value}onSelect={value=>void configure($,member.id,{model:value},++pressSeq)}/>
                    {efforts.length>0&&<Select key={`effort-${member.id}`}options={efforts}value={member.effort??efforts[0]?.value}onSelect={value=>void configure($,member.id,{effort:value},++pressSeq)}/>}
                    {}
                    {member.fast!==void 0&&(Svg!==void 0?pressBox({key:`fast-box-${member.id}`,paddingX:"xs"},{key:member.fast.on?`fast-off-${member.id}`:`fast-on-${member.id}`,cells:2,onPress:()=>void configure($,member.id,{fast:member.fast?.on!==true},++pressSeq)},<Svg source={fastSvg(member.fast.on,color,`${member.fast.label}${member.fast.note?` (${member.fast.note})`:""}`)}alt={member.fast.label}width={FAST_PX}height={FAST_PX}/>):<Button key={member.fast.on?`fast-off-${member.id}`:`fast-on-${member.id}`}plain onPress={()=>void configure($,member.id,{fast:member.fast?.on!==true},++pressSeq)}>
                          {member.fast.on?<Text color={color}>{FAST_GLYPH}</Text>:<Text dimColor>{FAST_GLYPH}</Text>}
                        </Button>)}
                  </Box>:connectControl}
                {(member.permissions??[]).length>0&&<Select key={`permission-${member.id}`}label={tr("권한 ")}options={engineChoices(member.permissions)}value={member.permission??member.permissions?.[0]?.value}onSelect={value=>void configure($,member.id,{permission:value},++pressSeq)}/>}
              </Box>}
            {}
            <Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
              {}
              {member.power===void 0&&(directOpen?<Button key={`direct-close-${member.id}`}label={tr("질문 닫기")}onPress={()=>toggleDirect($,void 0)}/>:<Button key={`direct-open-${member.id}`}label={tr("직접 질문")}onPress={()=>toggleDirect($,member.id)}/>)}
              {member.current!==void 0&&<Button key={`cancel-${member.id}`}label={tr("멈춤#button")}onPress={()=>void stopMember($,member.id)}/>}
              {(member.power!==void 0||snap?.canPower===true)&&<Box flexGrow={1}/>}
              {member.power===void 0?snap?.canPower===true&&<Button key={`power-off-${member.id}`}label={tr("끄기")}dimColor onPress={()=>void setPower($,member.id,false)}/>:<Button key={`power-on-${member.id}`}label={tr("켜기")}onPress={()=>void setPower($,member.id,true)}/>}
            </Box>
            {member.power==="stopping"&&<Text color={APPROVAL_COLOR}>{tr("끄는 중 · 지금 하는 일이 끝나면 꺼집니다 (새 일은 받지 않음). 바로 멈추려면 멈춤")}</Text>}
            {}
            {directOpen&&<Box key={`direct-${member.id}`}flexDirection="column"rowGap={1}>
                <Select key={`direct-kind-${member.id}`}label={tr("종류 ")}options={[{value:"ask",label:tr("질문 (읽기 전용)")},{value:"assign",label:tr("작업 (파일 고침)")}]}value={directKind}onSelect={value=>{directKinds.set(member.id,value==="assign"?"assign":"ask");redraw($)}}/>
                {}
                <Box flexDirection="column"alignItems="stretch"width="100%">
                  <Input key={`direct-input-${member.id}-${directCount}`}placeholder={tr("{0}에게 보낼 말 (Enter 보내기 · Shift+Enter 줄바꿈)",member.label)}submitLabel={tr("보내기")}rows={directRows(directDrafts.get(member.id))}onInput={value=>{const before=directRows(directDrafts.get(member.id));directDrafts.set(member.id,value);if(directRows(value)!==before)redraw($)}}onSubmit={value=>void sendDirect($,member.id,value)}/>
                </Box>
                {chat!==void 0&&directResult(chat,chatAsk)}
              </Box>}
            {}
            {member.limits!==void 0&&!member.limits.unlimited&&(exhaustedNow(member.limits,now)||member.limits.error!==void 0||limitWindows.length===0)&&<Text color={limitsColor(member.limits,now)}dimColor={limitsColor(member.limits,now)===void 0}>
                {tr("한도: {0}",limitsLine(member.limits,now))}
              </Text>}
            {}
            {member.current!==void 0&&!shownBelow&&questionBubble(`live-${member.current.askId}`,member.id,member.current.kind,member.current.from,liveAsk?.question??member.current.question,liveAsk)}
            {cards2.length>0&&<Text color={APPROVAL_COLOR}>{tr("승인 대기 {0}건 (패널 맨 위 카드)",cards2.length)}</Text>}
            {member.activity!==void 0&&<Text size="footnote"dimColor>
                {tr("지금:")} {monoPaths(clip(drawable(trEngine(member.activity)),200))}
              </Text>}
            {member.current?.thought!==void 0&&member.current.thought!==""&&<Text size="footnote"dimColor>
                {tr("생각: {0}",clipTail(drawable(member.current.thought).replace(/\s+/g," "),300))}
              </Text>}
            {member.current!==void 0&&!shownBelow&&member.current.text.trim()!==""&&<Markdown text={`${codePaths(previewOf(member.current.text.trim()).shown)} …`}/>}
            {}
            {(member.signIn??member.detail)!==void 0&&<Text color={member.signIn!==void 0||member.status==="error"?"red":APPROVAL_COLOR}>{clip(member.signIn??member.detail??"",300)}</Text>}
          </Box>
          {cardHeader}
        </Box>};const monoPaths=text=>pathParts(text).map(part=>part.path?<Text mono>{part.text}</Text>:part.text);const questionBubble=(key,member,kind,from,question,ask)=>{const isWork=kind==="assign";const cut=ask!==void 0&&clippedField(ask,"question");const line=questionLine(question);const long=line.long||cut;const isOpen=long&&openQuestions.has(key);const full=isOpen&&ask?fullOf(ask,"question"):question;const note=isOpen&&ask&&cut?detailNote(ask,"question"):void 0;return<Box alignSelf="flex-start"flexDirection="column"backgroundColor={BUBBLE}borderStyle="round"borderColor={BUBBLE}paddingX="sm"paddingY="xs">
          <Text size="caption"{...isWork?{color:APPROVAL_COLOR}:{dimColor:true}}>
            {tr(isWork?"작업":"질문")}
            {from?` · ${FROM[from]??from}`:""} → {labelOf(member)}
          </Text>
          {isOpen?<Markdown text={codePaths(full.trim())}/>:<Text>{monoPaths(line.long||!cut?line.text:`${line.text}…`)}</Text>}
          {note!==void 0&&<Text size="caption"dimColor>
              {note}
            </Text>}
          {long&&pressBox({key:`question-box-${key}`,alignSelf:"flex-start"},{key:`question-${key}`,cells:cellWidth(tr("질문 전체 보기")),onPress:()=>toggleOpen($,openQuestions,key,ask,"question"),spread:[1,1]},<Text size="caption"dimColor>
                {tr(isOpen?"질문 접기":"질문 전체 보기")}
              </Text>)}
        </Box>};const answerHead=(member,parts,tone,settings="")=><Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
        <Text color={colorOf(member)}>●</Text>
        <Text bold color={colorOf(member)}>
          {labelOf(member)}
        </Text>
        <Text size="footnote"{...tone==="error"?{color:"red"}:tone==="working"?{color:STATUS.answering.color}:{dimColor:true}}>
          {parts.filter(Boolean).join(" · ")}
        </Text>
        {settings!==""&&<Text size="caption"dimColor>
            {settings}
          </Text>}
      </Box>;const answerBody=(key,reply,running,ask)=>{const open=openAnswers.has(key);const cut=ask!==void 0&&clippedField(ask,"reply");const full=(open&&ask?fullOf(ask,"reply"):reply).trim();const note=open&&ask&&cut?detailNote(ask,"reply"):void 0;const noteLine=note!==void 0&&<Text size="caption"dimColor>
          {note}
        </Text>;if(full===""){if(cut&&ask)return<Text dimColor>{tr("(답 {0}자: 더 보기를 누르면 받음)",countText(lengthOf(ask,"reply")))}</Text>;return<Text dimColor>{running?"…":tr("(빈 답: 팀원이 아무 글도 보내지 않음)")}</Text>}const preview=previewOf(full);const text=open||preview.hidden===0?full:preview.shown;const more=!open&&cut&&preview.hidden===0&&!running?" …":"";const body=<Markdown text={`${codePaths(text)}${running||open&&ask!==void 0&&cutNow(ask,"reply")?" …":more}`}/>;return noteLine?<Box flexDirection="column">
          {body}
          {noteLine}
        </Box>:body};const moreButton=(key,reply,member,ask)=>{const shown=reply.trim();const preview=previewOf(shown);const hidden=ask!==void 0&&clippedField(ask,"reply")?Math.max(preview.hidden,lengthOf(ask,"reply")-(shown.length-preview.hidden)):preview.hidden;if(hidden<=0)return void 0;const text=openAnswers.has(key)?tr("답 접기"):tr("더 보기 · {0}자 더",countText(hidden));return pressBox({key:`more-box-${key}`,alignSelf:"flex-start"},{key:`more-${key}`,cells:cellWidth(text),onPress:()=>toggleOpen($,openAnswers,key,ask,"reply"),spread:[1,1]},<Text size="footnote"color={colorOf(member)}>
          {text}
        </Text>)};const fileList=(files,max)=>[...files.slice(0,max).flatMap((file,index)=>[index>0?", ":"",<Text mono>{drawable(file.path)}</Text>,` (${file.label})`]),files.length>max?` ${tr("외 {0}개",files.length-max)}`:""];const toolFailureSummary=(failures,prefix="")=>{const count=failures?.reduce((sum,failure)=>sum+failure.count,0)??0;if(count===0)return void 0;return<Text size="footnote"color={APPROVAL_COLOR}dimColor={false}>
          {prefix}
          {tr("도구 실패 {0}회",count)}
        </Text>};const toolFailureDetails=failures=>{if(!failures?.length)return void 0;const shown=failures.slice(0,3);const remaining=failures.length-shown.length;return<Box flexDirection="column">
          {shown.map(({tool,error,count},index)=><Text key={`tool-failure-${index}`}size="footnote"dimColor>
              · {tool}{count>1?` ×${count}`:""}: {clip(error,120)}
            </Text>)}
          {remaining>0&&<Text size="footnote"dimColor>{tr("외 {0}종 (결과 · 회의록에 모두 있음)",remaining)}</Text>}
        </Box>};const directResult=(chat,ask)=>{const state=chat.error?tr("보내지 못함"):!ask?tr("보내는 중"):ask.error?tr("오류"):ask.stopReason?tr("끝 · {0}",tr("{0}초",((ask.ms??0)/1e3).toFixed(1))):tr("답하는 중");const running=ask!==void 0&&ask.error===void 0&&ask.stopReason===void 0;const folder=ask?.folderChanges??[];const key=`direct-${chat.id}`;if(ask!==void 0&&openAnswers.has(key))keepDetailFresh($,ask);return<Box key={`direct-result-${chat.id}`}flexDirection="column"rowGap="sm">
          {questionBubble(key,chat.member,chat.kind,chat.via,chat.text)}
          {answerHead(chat.member,[state],chat.error!==void 0||ask?.error!==void 0?"error":running?"working":"done")}
          {chat.error!==void 0&&<Text color="red">{clip(chat.error,300)}</Text>}
          {ask?.error!==void 0&&<Text color="red">{clip(ask.error,300)}</Text>}
          {ask!==void 0&&ask.error===void 0&&answerBody(key,ask.reply,running,ask)}
          {ask!==void 0&&ask.error===void 0&&moreButton(key,ask.reply,chat.member,ask)}
          {chat.kind==="assign"&&folder.length>0&&<Text size="footnote"dimColor>
              {tr("바뀐 파일:")} {fileList(folder.map(change=>({path:change.path,label:folderLabel(change)})),10)}
            </Text>}
          {chat.kind==="assign"&&ask?.stopReason!==void 0&&nestedLine(ask)!==""&&<Text size="footnote"dimColor>
              {nestedLine(ask)}
            </Text>}
          {toolFailureSummary(ask?.failures)}
          {toolFailureDetails(ask?.failures)}
        </Box>};const askBox=ask=>{const running=ask.error===void 0&&ask.stopReason===void 0;const state=ask.error?tr("오류"):ask.stopReason?STOP[ask.stopReason]??ask.stopReason:tr("답하는 중");const seconds=ask.ms!==void 0?tr("{0}초",(ask.ms/1e3).toFixed(1)):"";const settings=[ask.model,ask.effort].filter(Boolean).join(" · ");const isWork=ask.kind==="assign";const hasWorkSummary=isWork&&ask.stopReason!==void 0;const key=`ask-${ask.askId}`;const files=ask.folderChanges?ask.folderChanges.map(change=>({path:change.path,label:folderLabel(change)})):(ask.changes??[]).map(change=>({path:change.path,label:CHANGE[change.change]}));const approvals=(ask.approvals??[]).map(item=>`${item.decision}(${BY[item.by]})`).join(", ")||tr("없음");const thoughtLength=ask.stopReason!==void 0?lengthOf(ask,"thought"):0;const thoughtOpen=thoughtLength>0&&openThoughts.has(ask.askId);const thought=thoughtOpen?fullOf(ask,"thought"):"";if(openAnswers.has(key)||openQuestions.has(key)||thoughtOpen)keepDetailFresh($,ask);const more=ask.error===void 0?moreButton(key,ask.reply,ask.member,ask):void 0;const armed=armedRevert!==void 0&&armedRevert.work===ask.askId&&now-armedRevert.at<=REVERT_WINDOW_MS?armedRevert:void 0;const confirmRow=(kind,at,question)=><Box flexDirection="column">
          <Text color={APPROVAL_COLOR}>{question}</Text>
          <Box flexDirection="row"columnGap={1}flexWrap="wrap">
            <Button key={`${kind}-${ask.askId}-send-${at}`}label={tr("보내기")}onPress={()=>void sendRevert($)}/>
            <Button key={`${kind}-${ask.askId}-back-${at}`}label={tr("돌아가기")}onPress={()=>disarmRevert($)}/>
          </Box>
        </Box>;const revertRow=!isWork||snap?.lock!==void 0||sendingRevert?void 0:ask.revertedAt!==void 0?snap?.undoable?.work===ask.askId?armed?.kind==="undo"?confirmRow("undo",armed.at,tr("되돌리기를 취소할까요? (되돌린 파일만 되돌리기 직전으로. 그 뒤에 다시 바뀐 파일은 그대로)")):<Button key={`undo-${ask.askId}`}label={tr("되돌리기 취소")}onPress={()=>void armRevert($,"undo",ask.askId)}/>:void 0:ask.checkpoint!==void 0?armed?.kind==="revert"?confirmRow("revert",armed.at,tr("작업 #{0}이 바꾼 파일을 되돌릴까요? 그 뒤에 다시 바뀐 파일과 출처 미확인 파일은 그대로 둡니다.{1}",ask.askId,nestedLine(ask)!==""?tr(" 하위 Git 저장소 안의 변경도 그대로입니다."):"")):<Button key={`revert-${ask.askId}`}label={tr("작업 #{0} 되돌리기",ask.askId)}onPress={()=>void armRevert($,"revert",ask.askId)}/>:void 0;return<Box flexDirection="column"rowGap="sm">
          {questionBubble(key,ask.member,ask.kind,ask.from,ask.question,ask)}
          {answerHead(ask.member,[seconds,state],ask.error!==void 0?"error":running?"working":"done",settings)}
          {ask.error!==void 0&&<Text color="red">{clip(ask.error,300)}</Text>}
          {ask.error===void 0&&answerBody(key,ask.reply,running,ask)}
          {hasWorkSummary&&<Text size="footnote"dimColor>
              {files.length===0?tr("바뀐 파일 없음"):tr("바뀐 파일 {0}: ",files.length)}
              {fileList(files,6)}
              {tr(" · 명령 {0} · 승인 {1}",ask.commandCount??ask.commands?.length??0,approvals)}
              {toolFailureSummary(ask.failures," · ")}
            </Text>}
          {hasWorkSummary&&nestedLine(ask)!==""&&<Text size="footnote"dimColor>
              {nestedLine(ask)}
            </Text>}
          {!hasWorkSummary&&toolFailureSummary(ask.failures)}
          {toolFailureDetails(ask.failures)}
          {ask.revertedAt!==void 0&&<Text color={APPROVAL_COLOR}>
              {ask.revertCounts?tr("되돌림 · 이 작업이 바꾼 파일 {0}개{1}",ask.revertCounts.applied,ask.revertCounts.skipped>0?tr(" (건너뜀 {0}개, 까닭은 결과에)",ask.revertCounts.skipped):""):tr("되돌림 · 이 작업 전 상태로 돌아갔습니다")}
            </Text>}
          {(more!==void 0||thoughtLength>0)&&<Box flexDirection="row"columnGap="md"flexWrap="wrap">
              {more}
              {thoughtLength>0&&pressBox({key:`thought-box-${ask.askId}`,alignSelf:"flex-start"},{key:`thought-${ask.askId}`,cells:cellWidth(tr("생각 보기 · {0}자",countText(thoughtLength))),onPress:()=>toggleThought($,ask.askId,ask),spread:[1,1]},<Text size="footnote"dimColor>
                    {thoughtOpen?tr("생각 접기"):tr("생각 보기 · {0}자",countText(thoughtLength))}
                  </Text>)}
            </Box>}
          {thoughtOpen&&<Box paddingLeft="sm"flexDirection="column">
              {thought!==""&&<Markdown dimColor text={codePaths(thought)}/>}
              {clippedField(ask,"thought")&&detailNote(ask,"thought")!==void 0&&<Text size="caption"dimColor>
                  {detailNote(ask,"thought")}
                </Text>}
            </Box>}
          {revertRow}
        </Box>};const discussionBox=d=>{const round=d.rounds.at(-1);const roundText=round?`Round ${round.index}/${Math.max(d.plannedRounds,round.index)}`:tr("시작 전");const state=tr(d.status==="running"?"팀원 답을 기다리는 중":d.status==="decided"?"정리됨":round?"다음 라운드나 정리를 기다림":"시작함");const waitingFor=d.status==="running"&&round?d.members.filter(id=>!round.opinions.some(item=>item.speaker===id)):[];const forUser=(d.decision?.forUser??[]).map(item=>item.trim()).filter(Boolean);return<Box key={`discussion-${d.id}`}flexDirection="column"borderStyle="round"borderColor={COLORS.claude}paddingX={1}>
          <Box flexDirection="row"columnGap={1}flexWrap="wrap">
            <Text bold color={COLORS.claude}>
              {tr("토론 {0}",d.id)}
            </Text>
            <Text dimColor>
              · {roundText} · {state}
            </Text>
          </Box>
          <Text dimColor>
            {tr("주제.")} {clip(topicLine(d.topic),160)}
          </Text>
          {(round?.opinions??[]).map(opinion=><Box key={`discussion-${d.id}-${round?.index}-${opinion.speaker}`}flexDirection="column">
              <Text bold color={COLORS[opinion.speaker]}>
                {opinion.label}
                {opinion.ms!==void 0&&opinion.speaker!=="claude"?` · ${tr("{0}초",(opinion.ms/1e3).toFixed(1))}`:""}
                {opinion.error?` · ${tr("답 못 함")}`:""}
              </Text>
              {}
              {opinion.error?<Text color="red">{clip(opinion.error,200)}</Text>:<Text>{answerSummary(opinion.text,DIGEST_LINE)||tr("(빈 답)")}</Text>}
            </Box>)}
          {waitingFor.map(id=><Text key={`discussion-${d.id}-waiting-${id}`}dimColor>
              {tr("{0} · 답을 기다리는 중…",labelOf(id))}
            </Text>)}
          {d.decision!==void 0&&<Text bold>
              {tr("정리 → {0}",d.decision.file)} · {tr("합의 {0}",d.decision.agreements.filter(item=>item.trim()).length)} · {tr("쟁점#count")}{" "}
              {d.decision.disputes.filter(item=>item.trim()).length}
            </Text>}
          {forUser.map((item,index)=><Text key={`discussion-${d.id}-for-user-${index}`}color={APPROVAL_COLOR}>
              {tr("정할 것.")} {clip(item,160)}
            </Text>)}
        </Box>};const relayBox=r=>{const state=r.status==="running"?tr("차례 {0} 도는 중",r.turns.length+1):r.status==="done"?tr("끝 (DONE)"):r.turns.length===0?tr("시작함"):tr("멈춤 · {0}",r.stop?.detail??"");const recent=r.turns.slice(-3);return<Box key={`relay-${r.id}`}flexDirection="column"borderStyle="round"borderColor={COLORS.claude}paddingX={1}>
          <Box flexDirection="row"columnGap={1}flexWrap="wrap">
            <Text bold color={COLORS.claude}>
              {tr("릴레이 {0}",r.id)}
            </Text>
            <Text dimColor>· {clip(state,160)}</Text>
          </Box>
          <Text dimColor>
            {tr("할 일.")} {clip(r.task,160)}
          </Text>
          {r.order!==void 0&&<Text dimColor>{tr("정한 차례: {0}",r.order.map(speakerLabel).join(" → "))}</Text>}
          {r.turns.length>recent.length&&<Text dimColor>{tr("… 앞 차례 {0}개",r.turns.length-recent.length)}</Text>}
          {recent.map(turn=><Box key={`relay-${r.id}-${turn.index}`}flexDirection="column">
              <Text bold color={COLORS[turn.speaker]}>
                {tr("차례 {0} · {1}",turn.index,turn.speaker==="claude"?tr("Claude (메모)"):turn.label)}
                {handoffOf(turn)}
              </Text>
              {}
              {turn.error?<Text color="red">{clip(turn.error,200)}</Text>:<Text>{answerSummary(turn.text,DIGEST_LINE)||tr("(빈 답)")}</Text>}
            </Box>)}
        </Box>};const pipelineBox=p=>{const active=!["done","failed","stopped"].includes(p.status);const bar=p.stages.map(stage2=>`${trEngine(stage2.title)}${stage2.status==="done"?" ✓":stage2.id===p.current&&active?" ●":""}`).join(" → ");const stage=p.stages.find(item=>item.id===p.current);const waiting=claude.away?p.status==="approval"?tr(" · 아래에서 승인하거나 고칠 점을 주세요"):p.status==="verify"?tr(" · 아래에서 검증 명령을 돌리세요"):"":p.status==="approval"?tr(" · Claude가 대화창에서 승인을 묻습니다"):p.status==="verify"?tr(" · Claude가 검증 명령을 돌립니다 ({0})",String(p.verify)):"";const verdict=p.review===void 0?"":p.review.verdict==="pass"?"PASS":p.review.verdict==="fail"?`FAIL${p.review.reason?` — ${clip(p.review.reason,120)}`:""}`:tr("판정 없음");return<Box key={`pipeline-${p.id}`}flexDirection="column"borderStyle="round"borderColor={COLORS.claude}paddingX={1}>
          <Box flexDirection="row"columnGap={1}flexWrap="wrap">
            <Text bold color={COLORS.claude}>
              {tr("파이프라인 {0}",p.id)}
            </Text>
            <Text dimColor>· {PIPELINE_STATUS[p.status]}</Text>
          </Box>
          <Text dimColor>
            {tr("할 일.")} {clip(p.task.split(/\r?\n/)[0]??"",160)}
          </Text>
          <Text>{bar}</Text>
          {active&&stage!==void 0&&<Text dimColor>
              {tr("지금: {0}",`${trEngine(stage.title)} · ${speakerLabel(stage.owner)}`)}
              {stage.attempts>1?` · ${tr("{0}번째",stage.attempts)}`:""}
              {waiting}
            </Text>}
          {p.review!==void 0&&<Text color={p.review.verdict==="pass"?"#2E9E5B":APPROVAL_COLOR}>{tr("리뷰 {0}차: {1}",p.review.attempt,verdict)}</Text>}
          {p.lastVerify!==void 0&&<Text color={p.lastVerify.passed?"#2E9E5B":"red"}>{tr("검증 명령: {0}",tr(p.lastVerify.passed?"통과":"실패"))}</Text>}
          {p.retries>0&&<Text color={APPROVAL_COLOR}>{tr("검증 실패 뒤 다시 {0}/{1}",p.retries,p.maxRetries)}</Text>}
          {p.error!==void 0&&<Text color="red">{clip(p.error,200)}</Text>}
          {claude.away&&active&&pipelineControls(p)}
        </Box>};const pipelineControls=p=>{const stage=p.stages.find(item=>item.id===p.current);if(!stage)return null;const ownerOut=stage.owner==="claude"||exhaustedNow(snap?.members.find(member=>member.id===stage.owner)?.limits,now);const rotateButtons=(p.status==="ready"||p.status==="claude")&&ownerOut?paneRotation(stage.id,stage.owner,now).map(id=><Button key={`pipe-rotate-${id}`}label={tr("{0}에게 교대",labelOf(id))}onPress={()=>void pipeAction($,"rotate",{to:id},tr("{0}에게 교대",labelOf(id)))}/>):[];const armed=armedVerify!==void 0&&now-armedVerify.at<=REVERT_WINDOW_MS?armedVerify:void 0;return<Box flexDirection="column">
          {ownerOut&&(p.status==="ready"||p.status==="claude")&&<Text color={APPROVAL_COLOR}>
              {tr("{0} 담당 ({1})이 지금 일할 수 없습니다. 같은 역할을 넘길 팀원을 고르세요{2}",trEngine(stage.title),speakerLabel(stage.owner),rotateButtons.length===0?tr(" (넘겨받을 팀원이 없음)"):"")}
            </Text>}
          {rotateButtons.length>0&&<Box flexDirection="row"columnGap={1}flexWrap="wrap">
              {rotateButtons}
            </Box>}
          {p.status==="ready"&&!ownerOut&&<Button key="pipe-run"label={tr("다음 단계 돌리기 ({0} · {1})",trEngine(stage.title),speakerLabel(stage.owner))}onPress={()=>void pipeAction($,"run",{},tr("다음 단계 돌리기"))}/>}
          {p.status==="approval"&&<Box flexDirection="column">
              <Button key="pipe-approve"label={tr("{0} 승인",trEngine(stage.title))}onPress={()=>void pipeAction($,"approve",{},tr("{0} 승인",trEngine(stage.title)))}/>
              <Input key={`pipe-redo-${redoCount}`}placeholder={tr("고칠 점을 쓰고 Enter (다시 하기)")}submitLabel={tr("다시 하기")}onSubmit={value=>{if(value.trim())void pipeAction($,"redo",{text:value},tr("다시 하기"))}}/>
            </Box>}
          {p.status==="verify"&&(armed?<Box flexDirection="column">
                <Text color={APPROVAL_COLOR}>{tr("이 명령을 이 폴더에서 돌릴까요? {0}",String(p.verify))}</Text>
                <Box flexDirection="row"columnGap={1}flexWrap="wrap">
                  <Button key={`pipe-verify-send-${armed.at}`}label={tr("보내기")}onPress={()=>void sendVerify($)}/>
                  <Button key={`pipe-verify-back-${armed.at}`}label={tr("돌아가기")}onPress={()=>disarmVerify($)}/>
                </Box>
              </Box>:<Button key="pipe-verify"label={tr("검증 명령 돌리기: {0}",clip(String(p.verify),60))}onPress={()=>void armVerify($)}/>)}
        </Box>};const lock=snap.lock;const cards=snap.approvals??[];const lockLine=lock!==void 0&&<Text color={APPROVAL_COLOR}>{tr("파일 작업 중: {0} · {1} (끝날 때까지 다른 작업은 받지 않음)",labelOf(lock.member),elapsedText(now-lock.startedAt))}</Text>;const elsewhere=snap.elsewhere??[];const elsewhereLine=elsewhere.length>0&&<Text color={APPROVAL_COLOR}>
        {tr("이 폴더를 {0}에서도 열었습니다. 엔진이 따로라 서로의 파일 작업 · 되돌리기를 모릅니다 (같은 파일을 동시에 고치지 마세요)",elsewhere.join(" · "))}
      </Text>;const pastAsks=snap?.past??[];const historyError=snap?.history?.error;const historyWarning=historyError?<Text dimColor>{tr("내역을 저장하지 못했습니다: {0}",clip(historyError.replace(/\s+/g," ").trim(),300))}</Text>:void 0;const togglePastRead=(values,key,ask,field)=>{if(values.has(key))values.delete(key);else{values.add(key);if(ask&&field==="commands")void loadDetail($,ask,{commands:true});else if(ask&&field&&field!=="commands"&&clippedField(ask,field))void loadDetail($,ask)}redraw($)};const shortText=(text,max,cut)=>text.length>max?`${text.slice(0,max)}…`:cut?`${text}…`:text;const pastAskBox=ask=>{const key=`past-${ask.askId}`;const questionOpen=openQuestions.has(key);const answerOpen=openAnswers.has(key);const thoughtOpen=pastOpenThoughts.has(key);const commandsOpen=openCommands.has(key);const questionLimit=300;const questionCut=clippedField(ask,"question");const replyCut=clippedField(ask,"reply");const thoughtCut=clippedField(ask,"thought");const reply=ask.reply.trim();const thoughtLength=lengthOf(ask,"thought");const thought=thoughtOpen?fullOf(ask,"thought"):"";const commandCount=ask.commandCount??ask.commands?.length??0;const commands=ask.commands?.map(command=>command.command)??detailOf(ask)?.commands;const note=(field,shown)=>{const line=shown?detailNote(ask,field):void 0;return line!==void 0?<Text size="caption"dimColor>{line}</Text>:void 0};const duration=ask.ms===void 0?tr("소요 시간 미기록"):tr("{0}초",(ask.ms/1e3).toFixed(1));const files=ask.folderChanges!==void 0?ask.folderChanges.map(file=>`${file.path} · ${tr(file.state==="added"?"추가":file.state==="deleted"?"삭제":"수정")}`):(ask.changes??[]).map(file=>file.path);const preview=previewOf(reply);const answerHidden=preview.hidden>0||replyCut;const answerNode=reply===""&&!replyCut?<Text dimColor>{tr(ask.interrupted?"앱이 꺼져 끝까지 받지 못했습니다.":"(빈 답)")}</Text>:answerOpen?<Markdown text={codePaths(fullOf(ask,"reply").trim())}/>:reply===""?<Text dimColor>{tr("(답 {0}자)",countText(lengthOf(ask,"reply")))}</Text>:<Markdown text={`${codePaths(preview.shown)}${replyCut&&preview.hidden===0?" …":""}`}/>;return<Box key={key}flexDirection="column"rowGap={1}borderStyle="round"paddingX={1}>
          <Box flexDirection="row"columnGap={1}alignItems="center">
            <Text bold color={COLORS[ask.member]??COLORS.claude}>
              {labelOf(ask.member)}
            </Text>
            <Text dimColor>{tr(ask.kind==="assign"?"작업":"질문")}</Text>
          </Box>
          <Text dimColor>{questionOpen?fullOf(ask,"question"):shortText(ask.question,questionLimit,questionCut)}</Text>
          {note("question",questionOpen&&questionCut)}
          {(ask.question.length>questionLimit||questionCut)&&<Button key={`${key}-question`}label={tr(questionOpen?"질문 접기":"질문 전체 보기")}onPress={()=>togglePastRead(openQuestions,key,ask,"question")}/>}
          <Text dimColor>
            {tr("답")} · {pastTimestamp(ask.startedAt)} · {duration}
            {!ask.interrupted&&ask.stopReason?` · ${STOP[ask.stopReason]??ask.stopReason}`:""}
          </Text>
          {ask.interrupted&&<Text color={APPROVAL_COLOR}>{tr("앱 종료로 중단됨")}</Text>}
          {ask.error&&<Text color="red">{ask.error}</Text>}
          {answerNode}
          {note("reply",answerOpen&&replyCut)}
          {reply.length>0&&ask.interrupted&&<Text dimColor>{tr("↑ 여기까지만 남았습니다.")}</Text>}
          {ask.kind!=="assign"&&toolFailureSummary(ask.failures)}
          {ask.kind!=="assign"&&toolFailureDetails(ask.failures)}
          {answerHidden&&<Button key={`${key}-answer`}label={tr(answerOpen?"답 접기":"더 보기")}onPress={()=>togglePastRead(openAnswers,key,ask,"reply")}/>}
          {thoughtLength>0&&<Box flexDirection="column">
              <Button key={`${key}-thought`}label={thoughtOpen?tr("생각 접기"):tr("생각 보기 · {0}자",countText(thoughtLength))}onPress={()=>togglePastRead(pastOpenThoughts,key,ask,"thought")}/>
              {thought!==""&&<Markdown dimColor text={codePaths(thought)}/>}
              {note("thought",thoughtOpen&&thoughtCut)}
            </Box>}
          {ask.kind==="assign"&&<Box flexDirection="column">
              <Text dimColor>{tr(ask.folderChanges===void 0?"바뀐 파일 (팀원이 알린 것)":"바뀐 파일 (폴더 변경)")}</Text>
              <Text dimColor>{files.length>0?files.join("\n"):tr("없음")}</Text>
              {nestedLine(ask)!==""&&<Text dimColor>{nestedLine(ask)}</Text>}
              {ask.checkpointError&&<Text dimColor>{tr("폴더 변경을 확인하지 못했습니다: {0}",ask.checkpointError)}</Text>}
              {commandCount>0?<Box flexDirection="column">
                  <Text dimColor>
                    {tr("실행한 명령 {0}개",countText(commandCount))}
                    {toolFailureSummary(ask.failures," · ")}
                  </Text>
                  <Button key={`${key}-commands`}label={tr(commandsOpen?"명령 접기":"명령 보기")}onPress={()=>togglePastRead(openCommands,key,ask,ask.commands?void 0:"commands")}/>
                  {commandsOpen&&commands!==void 0&&<Text dimColor>{commands.join("\n")}</Text>}
                  {note("commands",commandsOpen&&ask.commands===void 0)}
                </Box>:toolFailureSummary(ask.failures)}
              {toolFailureDetails(ask.failures)}
            </Box>}
          {ask.revertedAt!==void 0&&<Text color={APPROVAL_COLOR}>{tr("되돌림")}</Text>}
        </Box>};const summaryRow=(key,member,meta,kind,question,answer,tone,extras)=><Box key={key}flexDirection="column">
        <Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
          <Text bold color={COLORS[member]??COLORS.claude}>
            {labelOf(member)}
          </Text>
          <Text size="footnote"dimColor>
            {meta}
          </Text>
          {extras}
        </Box>
        <Box flexDirection="column"paddingLeft={2}>
          <Text dimColor>
            {kind==="assign"?tr("작업"):"Q"}. {question}
          </Text>
          <Text{...tone==="error"?{color:"red"}:tone==="dim"?{dimColor:true}:{}}>→ {answer}</Text>
        </Box>
      </Box>;const questionRowText=ask=>ask.question.trim()===""?lineOf(ask,"question",70):questionSummary(ask.question);const pastAskLine=ask=>{const reply=ask.reply.trim();const duration=ask.ms===void 0?tr("소요 시간 미기록"):tr("{0}초",(ask.ms/1e3).toFixed(1));const state=ask.interrupted?tr("앱 종료로 중단됨"):STOP[ask.stopReason??""]??ask.stopReason??"";const summary=reply!==""?answerSummary(reply):"";const answer=summary||lineOf(ask,"reply",80)||(ask.interrupted?tr("앱이 꺼져 끝까지 받지 못했습니다."):ask.error??tr("(빈 답)"));const tone=summary!==""?"plain":ask.error!==void 0&&!ask.interrupted?"error":"dim";return<Box key={`past-${ask.askId}`}flexDirection="column">
          {summaryRow(`past-row-${ask.askId}`,ask.member,`${pastTimestamp(ask.startedAt)} · ${duration}${state?` · ${state}`:""}`,ask.kind,questionRowText(ask),answer,tone,toolFailureSummary(ask.failures))}
          {ask.interrupted&&reply!==""&&<Text dimColor>{tr("↑ 여기까지만 남았습니다.")}</Text>}
          {ask.revertedAt!==void 0&&<Text color={APPROVAL_COLOR}>{tr("되돌림")}</Text>}
        </Box>};const pastSection=(area,current,member,compact=false)=>{const own=member===void 0?pastAsks:pastAsks.filter(ask=>ask.member===member);if(own.length===0)return void 0;const initial=compact?5:3;const hasCurrent=current.length>0;let view=pastSections.get(area);if(!view||view.hasCurrent!==hasCurrent){view={open:!hasCurrent,limit:initial,hasCurrent};pastSections.set(area,view)}const section=view;const remaining=Math.max(0,own.length-section.limit);const change=(open,limit)=>{pastSections.set(area,{open,limit,hasCurrent});redraw($)};return<Box key={`past-section-${area}`}flexDirection="column"rowGap={1}>
          <Text dimColor>{tr("── 지난 실행 기록 ──")}</Text>
          {!section.open?<Button key={`past-${area}-open`}label={tr("▶ 지난 실행 기록 {0}건",own.length)}onPress={()=>change(true,initial)}/>:<Box flexDirection="column"rowGap={1}>
              {own.slice(0,section.limit).map(ask=>compact?pastAskLine(ask):pastAskBox(ask))}
              {remaining>0&&<Button key={`past-${area}-more`}label={tr("더 보기 (남은 {0}건)",remaining)}onPress={()=>change(true,Math.min(own.length,section.limit+initial))}/>}
              <Button key={`past-${area}-close`}label={tr("접기")}onPress={()=>change(false,initial)}/>
            </Box>}
        </Box>};if(layout==="tabs"){const roleOf=member=>{const label=member.role&&member.role!=="none"?member.roles?.find(choice=>choice.value===member.role)?.label:void 0;return label!==void 0?trEngine(label):void 0};const chipOf=member=>{const waiting=cards.filter(card=>card.member===member.id).length;if(waiting>0)return{text:tr("⚠ 승인 {0}",waiting),color:APPROVAL_COLOR};if(member.power==="off")return{text:tr("꺼짐"),color:"gray"};if(member.power==="stopping")return{text:tr("● 끄는 중"),color:APPROVAL_COLOR};if(isBusy(member))return{text:`● ${STATUS[member.status].label}`,color:STATUS[member.status].color};if(member.signIn!==void 0)return{text:tr("● 로그인 필요"),color:SIGN_IN_STATUS.color};if(member.status==="error")return{text:tr("● 오류"),color:"red"};return void 0};const views=[{id:"all",label:tr("전체"),color:COLORS.claude??"#D97757",chip:void 0},...snap.members.map(member=>({id:member.id,label:member.label,color:COLORS[member.id]??COLORS.claude??"#D97757",chip:chipOf(member)}))];const chosen=views.find(item=>item.id===tabView)??views[0];const selectedMember=snap.members.find(member=>member.id===chosen?.id);const tabBar=<Box flexDirection="row"columnGap={1}flexWrap="wrap">
          {views.map(item=>{const isOn=item.id===chosen?.id;return pressBox({key:`tab-box-${item.id}`,paddingX:Svg!==void 0?"md":1,...isOn?{backgroundColor:item.color}:{}},{key:`tab-${item.id}`,cells:cellWidth(item.label)+(item.chip?1+cellWidth(item.chip.text):0)+4,onPress:()=>showTab($,item.id)},<Text>
                {isOn?<Text bold color="white">
                    {item.label}
                  </Text>:<Text dimColor>{item.label}</Text>}
                {item.chip?" ":""}
                {item.chip&&<Text color={isOn?"white":item.chip.color}>{item.chip.text}</Text>}
              </Text>)})}
        </Box>;const nameCells=Math.max(0,...snap.members.map(member=>cellWidth(member.label)))+1;const onRoleCells=Math.max(0,...snap.members.filter(member=>member.power!=="off").map(member=>cellWidth(tightDots(roleOf(member)??""))));const roleCells=onRoleCells>0&&snap.members.some(member=>member.power==="off")?Math.max(onRoleCells,cellWidth(tr(OFF_LABEL))):onRoleCells;const roleColumnCells=e.surface==="desktop"?Math.ceil(roleCells*4/5):roleCells+1;const columns=(member,off,tipped=false)=>{const role=roleOf(member);const name=off?<Text bold dimColor>
            {member.label}
          </Text>:<Text bold color={COLORS[member.id]??COLORS.claude}>
            {member.label}
          </Text>;return[pressBox({key:`col-name-${member.id}`,minWidth:nameCells},{key:`name-${member.id}`,cells:nameCells,onPress:()=>showTab($,member.id),spread:[1,0]},name),<Box key={`col-dot-${member.id}`}minWidth={2}alignItems="center"{...tipped?{hover:{backgroundColor:HOVER_JOIN,scope:statusScope(member.id)}}:{}}>
            {off?<Text dimColor>●</Text>:dotOnly(member)}
          </Box>,roleCells>0&&<Box key={`col-role-${member.id}`}minWidth={roleColumnCells}>
              {off?<Text dimColor size="footnote">
                  {tr(OFF_LABEL)}
                </Text>:role!==void 0&&<Text color={colorOf(member.id)}size="footnote">
                    {tightDots(role)}
                  </Text>}
            </Box>]};const memberRow=member=>{const elapsed=member.current?` · ${elapsedText(now-member.current.startedAt)}`:"";if(member.power==="off"){return<Box key={`row-${member.id}`}flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
              {columns(member,true)}
              {roleCells===0&&<Text dimColor>{tr(OFF_LABEL)}</Text>}
              <Box flexGrow={1}/>
              <Button key={`row-power-on-${member.id}`}label={tr("켜기")}onPress={()=>void setPower($,member.id,true)}/>
            </Box>}const unconnected=!isConnected(member)&&!isBusy(member);const stopping=member.power==="stopping";const status=shownStatus(member);const hasLabel=member.status!=="idle"||status===SIGN_IN_STATUS;const lead=anyBefore=>anyBefore?"· ":"";const inline=Svg===void 0;const tip=[hasLabel?`${status.label}${elapsed}`:"",stopping?tr("끄는 중"):"",unconnected?tr("연결 전"):""].filter(Boolean).join(" · ")||STATUS.idle.label;const badgeShift=nameCells+1+2+1+(roleCells>0?roleColumnCells+1:0)-2;const row=<Box key={`row-${member.id}`}flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
            {columns(member,false,!inline)}
            {inline&&hasLabel&&<Text color={status.color}>
                {status.label}
                {elapsed}
              </Text>}
            {inline&&stopping&&<Text color={APPROVAL_COLOR}>
                {lead(hasLabel)}
                {tr("끄는 중")}
              </Text>}
            {}
            {inline&&unconnected&&<Text dimColor>
                {lead(hasLabel||stopping)}
                {tr("연결 전")}
              </Text>}
            {usageBadge(member,badgeShift,true)}
            {}
            {!inline&&statusTip(member.id,tip,nameCells+1+2+1)}
            {member.current!==void 0&&<Button key={`cancel-${member.id}`}label={tr("멈춤#button")}onPress={()=>void stopMember($,member.id)}/>}
            {}
            {(stopping||snap?.canPower===true)&&<Box flexGrow={1}/>}
            {stopping?<Button key={`row-power-on-${member.id}`}label={tr("켜기")}onPress={()=>void setPower($,member.id,true)}/>:snap?.canPower===true&&<Button key={`row-power-off-${member.id}`}label={tr("끄기")}dimColor onPress={()=>void setPower($,member.id,false)}/>}
          </Box>;if(usageOpenFor!==member.id||Svg!==void 0)return row;return<Box key={`row-box-${member.id}`}flexDirection="column"rowGap="xs">
            {row}
            {usageDetail(member)}
          </Box>};const askLine=ask=>{const done=ask.stopReason!==void 0;const summary=done&&ask.reply.trim()!==""?answerSummary(ask.reply):"";const answer=ask.error!==void 0?tr("오류"):!done?tr("진행 중"):summary||lineOf(ask,"reply",80)||tr("(빈 답)");const state=ask.error!==void 0?tr("오류"):done?STOP[ask.stopReason??""]??ask.stopReason??"":"";return<Box key={`line-${ask.askId}`}flexDirection="column">
            {summaryRow(`line-row-${ask.askId}`,ask.member,`${shortTime(ask.startedAt).slice(6)}${ask.ms!==void 0?` · ${tr("{0}초",(ask.ms/1e3).toFixed(1))}`:""}${state?` · ${state}`:""}`,ask.kind,questionRowText(ask),answer,ask.error!==void 0?"error":summary!==""?"plain":"dim",toolFailureSummary(ask.failures))}
            {ask.revertedAt!==void 0&&<Text color={APPROVAL_COLOR}>{tr("되돌림")}</Text>}
          </Box>};const overview=<Box flexDirection="column"rowGap={1}>
          {}
          <Box flexDirection="column-reverse"rowGap={Svg!==void 0?"sm":1}>
            {[...snap.members].reverse().map(member=>memberRow(member))}
          </Box>
          {(snap.discussion!==void 0||snap.relay!==void 0||snap.pipeline!==void 0)&&<Text bold>{tr("함께 하는 일")}</Text>}
          {snap.discussion!==void 0&&discussionBox(snap.discussion)}
          {snap.relay!==void 0&&relayBox(snap.relay)}
          {snap.pipeline!==void 0&&pipelineBox(snap.pipeline)}
          <Text bold>{tr("최근 질문 · 작업 (모두)")}</Text>
          {historyWarning}
          {snap.minutes!==void 0&&<Text dimColor>{tr("회의록: {0}",snap.minutes)}</Text>}
          {snap.asks.length===0&&pastAsks.length===0&&<Text dimColor>{tr("기록이 아직 없습니다. 팀원에게 질문·작업을 맡기면 여기에 남습니다.")}</Text>}
          {snap.asks.slice(0,10).map(ask=>askLine(ask))}
          {pastSection("all",snap.asks,void 0,true)}
        </Box>;const asks=snap.asks;const memberTab=member=>{const own=asks.filter(ask=>ask.member===member.id).slice(0,8);return<Box flexDirection="column"rowGap={1}>
            {memberBox(member,false)}
            <Text bold>{tr("{0}의 기록",member.label)}</Text>
            {historyWarning}
            {own.length===0&&!pastAsks.some(ask=>ask.member===member.id)&&<Text dimColor>{tr("아직 기록이 없습니다.")}</Text>}
            {own.length>0&&<Box flexDirection="column"rowGap={1}>{own.map(ask=>askBox(ask))}</Box>}
            {pastSection(`member-${member.id}`,own,member.id)}
          </Box>};return traced(<Box flexDirection="column"rowGap={1}>
          {usageBackdrop}
          {header}
          {cards.map(card=>approvalCard(card))}
          {lockLine}
          {elsewhereLine}
          <Box flexDirection="column">
            {tabBar}
            <Box flexDirection="column"borderStyle="round"borderColor={chosen?.color??COLORS.claude}paddingX={1}>
              {selectedMember?memberTab(selectedMember):overview}
            </Box>
          </Box>
          {shownError()!==""&&<Text color="red">{clip(shownError(),300)}</Text>}
          {versionTip}
        </Box>)}return traced(<Box flexDirection="column"rowGap={1}>
        {usageBackdrop}
        {header}
        {cards.map(card=>approvalCard(card))}
        {lockLine}
        {elsewhereLine}
        {}
        <Box flexDirection="column-reverse"rowGap={1}>
          {[...snap.members].reverse().map(member=>memberBox(member))}
        </Box>
        {}
        {snap.discussion!==void 0&&discussionBox(snap.discussion)}
        {snap.relay!==void 0&&relayBox(snap.relay)}
        {snap.pipeline!==void 0&&pipelineBox(snap.pipeline)}
        <Text bold>{tr("최근 질문 · 작업")}</Text>
        {historyWarning}
        {snap.minutes!==void 0&&<Text dimColor>{tr("회의록: {0}",snap.minutes)}</Text>}
        {snap.asks.length===0&&pastAsks.length===0&&<Text dimColor>{tr("기록이 아직 없습니다. 팀원에게 질문·작업을 맡기면 여기에 남습니다.")}</Text>}
        {snap.asks.length>0&&<Box flexDirection="column"rowGap={1}>
            {snap.asks.slice(0,6).map(ask=>askBox(ask))}
          </Box>}
        {pastSection("single",snap.asks)}
        {shownError()!==""&&<Text color="red">{clip(shownError(),300)}</Text>}
        {versionTip}
      </Box>)})};
