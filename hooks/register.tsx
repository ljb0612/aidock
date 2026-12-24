import{answerSummary,codePaths,countText,drawable,pathParts,previewOf,questionLine,questionSummary}from"./readable.ts";import{blockingProblems,CONDUCTOR_THEMES,findTheme,lookOf,popupBackground}from"./themes.ts";import{commandsRunText,earlierTurnsText,fill,nestedReposText,revertedFilesText,textRecord,toolFailuresText,trEngine,trEngineError,trWindow}from"./text.ts";const PANE="aidock-team";const TITLE="AiDock";const REDRAW={plugin:"aidock",key:"redraw"};const REDRAW_GRACE_MS=3e3;const REDRAW_RETRY_TICKS=1e3;let redrawSeq=Date.now();let redrawByState=true;let redrawWritten;let redrawDrawn;let redrawBehindSince;let redrawFallbackTicks=0;const stopRedrawByState=()=>{redrawByState=false;redrawFallbackTicks=0;redrawBehindSince=void 0};const redraw=$=>{if(redrawByState){try{redrawWritten=++redrawSeq;void $.state.set(REDRAW,redrawWritten).catch(()=>$.ui.invalidate("ui.render"));return}catch{stopRedrawByState()}}$.ui.invalidate("ui.render")};const watchRedraw=async $=>{if(!redrawByState)return void 0;try{return(await $.state.get(REDRAW)).value}catch{stopRedrawByState();return void 0}};const checkRedraw=async $=>{if(!redrawByState){if(++redrawFallbackTicks<REDRAW_RETRY_TICKS)return;redrawByState=true;redrawWritten=void 0;redrawBehindSince=void 0;$.ui.invalidate("ui.render");return}if(!paneShown||redrawWritten===void 0||redrawDrawn===redrawWritten){redrawBehindSince=void 0;return}const now=await $.clock.now();if(redrawBehindSince===void 0){redrawBehindSince=now;return}if(now-redrawBehindSince<REDRAW_GRACE_MS||redrawDrawn===redrawWritten)return;stopRedrawByState();trace(`redraw: the panel did not draw within ${REDRAW_GRACE_MS/1e3}s after the write, so invalidate drew it`);$.ui.invalidate("ui.render")};const SERVER_KEY="team";const WAIT_MIN_MS=2e4;const WAIT_MAX_MS=25e3;const waitMs=()=>WAIT_MIN_MS+Math.floor(Math.random()*(WAIT_MAX_MS-WAIT_MIN_MS+1));const RETRY_MS=2e3;const BIND_WAIT_MS=2e3;const SENDING_MAX_MS=3e3;const SHIFT_GUARD_MS=2500;const REVERT_MIN_MS=700;const REVERT_WINDOW_MS=3e4;const COLORS={codex:"#10A37F",agy:"#4285F4",opencode:"#8B5CF6",claude:"#D97757"};const APPROVAL_COLOR="#D4A017";const statusOf=(label,color)=>({get label(){return fill(label)},color});const STATUS={idle:statusOf("Idle","gray"),starting:statusOf("Starting","#D4A017"),thinking:statusOf("Thinking","#4285F4"),answering:statusOf("Answering","#2E9E5B"),waiting:statusOf("Waiting for approval",APPROVAL_COLOR),error:statusOf("Error","red")};const SIGN_IN_STATUS=statusOf("Sign-in needed","red");const shownStatus=member=>member.signIn!==void 0&&!BLINKING.has(member.status)?SIGN_IN_STATUS:STATUS[member.status];const statusMark=status=>status==="idle"?"●":`● ${STATUS[status].label}`;const BLINKING=new Set(["starting","thinking","answering","waiting"]);export const tightDots=text=>text.replace(/\s*·\s*/g,"·");export const cellWidth=text=>{let cells=0;for(const char of text){const code=char.codePointAt(0)??0;const wide=code>=4352&&code<=4447||code>=11904&&code<=42191||code>=44032&&code<=55203||code>=63744&&code<=64255||code>=65072&&code<=65103||code>=65280&&code<=65376||code>=65504&&code<=65510;cells+=wide?2:1}return cells};const STOP=textRecord({end_turn:"Done",cancelled:"Stopped",max_tokens:"Length limit",max_turn_requests:"Rate limit",refusal:"Refused"});const CHANGE=textRecord({add:"Added",delete:"Deleted",update:"Modified"});const PIPELINE_STATUS=textRecord({ready:"Waiting to run the next stage",running:"An agent is working",claude:"Claude's turn",approval:"Waiting for your approval",verify:"Waiting for the verify command result",done:"Finished",failed:"Verify failed (retry limit reached)",stopped:"Stopped"});const BY=textRecord({user:"you",timeout:"timed out",closed:"closed",auto:"auto edit",full:"full access",review:"Codex auto-review",rule:"AiDock rule"});const FROM=textRecord({claude:"Claude",panel:"You",chat:"You (chat)",pipeline:"Pipeline",discussion:"Discussion",relay:"Relay"});const BUBBLE="#8080801F";const colorOf=id=>COLORS[id]??COLORS.claude??"#D97757";let server;let snap;let historyStartedAt;let historyNeedsBind=false;let historyReadSeq=0;let historyNow=0;const pastOpenThoughts=new Set;const openCommands=new Set;const pastSections=new Map;let since=-1;let inFlight=false;let retryAt=0;let lastError="";let pollFailures=0;const shownError=()=>lastError!==""&&pollFailures!==1?lastError:"";const pendingConnect=new Set;const IDLE_AFTER_MS=6e5;let lastActiveAt=0;const runningTurns=new Set;const MAIN_TURN="main";let asleep=false;let heardAt;let justWoke=false;let claudeReportPending=false;const holdsAwake=(view,now)=>runningTurns.size>0||pendingConnect.size>0||[...sendingApproval.values()].some(sending=>now<sending.until)||view!==void 0&&(view.members.some(isBusy)||(view.approvals?.length??0)>0||view.lock!==void 0||view.discussion?.status==="running"||view.relay?.status==="running"||view.pipeline?.status==="running");export const idleLabel=(at,now)=>{if(at===void 0)return"IDLE";const date=new Date(at);const pad=value=>String(value).padStart(2,"0");const time=`${pad(date.getHours())}:${pad(date.getMinutes())}`;return new Date(now).toDateString()===date.toDateString()?`IDLE · ${time}`:`IDLE · ${pad(date.getMonth()+1)}-${pad(date.getDate())} ${time}`};const SCROLL_TRACE_FILE=".team/logs/pane-scroll.log";const SCROLL_TRACE_MAX=2e3;const SCROLL_TRACE_NEAR_MS=15e3;let lastWheelAt=0;const scrollTrace=[];let scrollTraceOn=false;let scrollTraceDirty=false;let scrollTraceWriting=false;let lastDrawAt=0;const traceTime=at=>{const d=new Date(at);const pad=(n,width=2)=>String(n).padStart(width,"0");return`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(),3)}`};const trace=line=>{if(!scrollTraceOn)return;scrollTrace.push(`${traceTime(Date.now())} ${line}`);if(scrollTrace.length>SCROLL_TRACE_MAX)scrollTrace.splice(0,scrollTrace.length-SCROLL_TRACE_MAX);scrollTraceDirty=true};const traceNearWheel=line=>{if(Date.now()-lastWheelAt<=SCROLL_TRACE_NEAR_MS)trace(line)};export const traceFileOf=root=>`${root.replace(/[\\/]+$/,"")}/${SCROLL_TRACE_FILE}`;const flushTrace=async $=>{if(!scrollTraceDirty||scrollTraceWriting)return;scrollTraceDirty=false;scrollTraceWriting=true;try{await $.fs.write(traceFileOf(await $.session.root()),`${scrollTrace.join("\n")}
`)}catch{}finally{scrollTraceWriting=false}};const sendingApproval=new Map;let pressSeq=0;let cardIds="";let cardsChangedAt=Number.NEGATIVE_INFINITY;const seenApprovals=new Set;let armedRevert;let sendingRevert=false;let claudeWindows=[];const TAKEOVER={plugin:"aidock",key:"takeover"};let awayManual=false;let lastAway;const shownNotices=new Set;const warnedWindows=new Set;let directOpenFor;const directKinds=new Map;let directCount=0;const directDrafts=new Map;const directRows=text=>Math.min(10,Math.max(2,(text??"").split("\n").length));const closedSettings=new Set;const FAST_GLYPH="⚡︎";const segmentFrame=desktop=>desktop?{borderStyle:"single",borderColor:HOVER_JOIN,padding:0}:{};const IDLE_CHIP="#8080802E";let usageOpenFor;const USAGE_BACKDROP="usage-backdrop";const USAGE_GUARD="usage-guard";let usageOpenedAt=0;const USAGE_FOCUS_GRACE_MS=500;const usageReading=new Set;const usageReadErrors=new Map;let paneShown=false;let composeRan=false;let rolesTold;const DELEGATE={plugin:"aidock",key:"autoDelegate"};const OLD_DELEGATE_KEY="aidock.autoDelegate";const DELEGATE_STORE_PREFIX="aidock.delegate.";const DELEGATE_STORE_MAX=100;let autoDelegate=false;let delegateSavedFor;let delegateTold;const CONTEXT_DROP=.7;let contextPeak=0;let contextRenewed=false;let contextReading=false;const observeContext=tokens=>{if(tokens===void 0){if(contextPeak>0)contextRenewed=true;contextPeak=0}else if(tokens<contextPeak*CONTEXT_DROP){contextRenewed=true;contextPeak=tokens}else contextPeak=Math.max(contextPeak,tokens)};const LAYOUT={plugin:"aidock",key:"layout"};const OLD_LAYOUT_KEY="aidock.layout";let layout="single";const UPDATE_MODES=["auto","notify","off"];const UPDATE_TEXT={get settings(){return fill("Settings")},get title(){return fill("CLI updates")},mode:textRecord({auto:"Auto",notify:"Notify",off:"Off"}),detail:textRecord({auto:"Before an agent CLI starts, install its new version and remove unused old versions",notify:"When an agent CLI starts, only check for a new version and tell you. Install with 'Update now'",off:"Never check for or install new versions"}),get updateNow(){return fill("Update now")},get updateNowNote(){return fill("Check and install Codex · agy · OpenCode CLI updates now (in any mode) and remove unused old versions")},cardNewVersion:version=>fill("New version {0}",version),cardFailed:failure=>`${fill(failure.kind==="install"?"Update failed":"Update check failed")}: ${clip(failure.message.replace(/\s+/g," ").trim(),40)}`,get modeFailed(){return fill("Couldn't change the update mode")},get updateNowFailed(){return fill("Couldn't start the update")}};const REST_TEXT={get title(){return fill("Auto sleep")},get on(){return fill("On")},get off(){return fill("Off")},detailOn:minutes=>fill("Stop agent CLIs unused for {0} min to save memory. They restart on the next question and pick up the conversation",minutes),get detailOff(){return fill("Keep agent CLIs running")},get failed(){return fill("Couldn't change auto sleep")}};const OLD_LANG_KEY="aidock.lang";let panelSettingsOpen=false;let tabView="all";const openThoughts=new Set;const openAnswers=new Set;const openQuestions=new Set;let redoCount=0;let armedVerify;const detailKey=ask=>`${ask.askId}@${ask.startedAt}`;const details=new Map;const detailLoading=new Set;const detailFailed=new Map;const detailAt=new Map;const DETAIL_REFRESH_MS=5e3;const DETAIL_KEEP=40;const prefetched=new Set;const textOf=result=>drawable(result.content.filter(block=>block.type==="text").map(block=>block.text??"").join(""));const clip=(text,max)=>text.length>max?`${text.slice(0,max)}…`:text;export const clipTail=(text,max)=>text.length>max?`…${text.slice(text.length-max)}`:text;const errorText=error=>drawable(error instanceof Error?error.message:String(error));const drawableReviver=(key,value)=>typeof value==="string"?drawable(key==="error"?trEngineError(value):value):value;const parseEngineJson=raw=>{try{return JSON.parse(raw,drawableReviver)}catch(error){if(/exceeds maximum allowed tokens/i.test(raw)){throw new Error(fill("Couldn't receive the engine's state: it went over Claude Code's MCP result limit. Engine 0.0.39 or later sends it trimmed"))}throw new Error(fill("Couldn't read the engine reply: {0} ({1})",clip(raw.replace(/\s+/g," "),120),errorText(error)))}};const isFinished=ask=>ask.ms!==void 0||ask.error!==void 0||ask.stopReason!==void 0;const loadDetail=async($,ask,options={})=>{const key=detailKey(ask);if(detailLoading.has(key))return;const known=details.get(key);const enough=known!==void 0&&(known.done||!isFinished(ask))&&(!options.commands||known.commands!==void 0);if(enough&&!options.refresh&&!detailFailed.has(key))return;detailLoading.add(key);detailFailed.delete(key);redraw($);try{const detail=parseEngineJson(await callTool($,"team_panel",{action:"detail",ask:ask.askId,...options.commands||known?.commands?{commands:true}:{}}));if(detail.startedAt!==void 0&&detail.startedAt!==ask.startedAt){throw new Error(fill("That question changed (the engine restarted). The full text is in the log"))}details.delete(key);details.set(key,detail);detailAt.set(key,Date.now());for(const old of details.keys()){if(details.size<=DETAIL_KEEP)break;details.delete(old);detailAt.delete(old)}}catch(error){detailFailed.set(key,errorText(error))}finally{detailLoading.delete(key)}redraw($)};const keepDetailFresh=($,ask)=>{const key=detailKey(ask);const known=details.get(key);if(detailLoading.has(key)||detailFailed.has(key))return;if(!known){if(clippedField(ask,"reply")||clippedField(ask,"question")||clippedField(ask,"thought")){void Promise.resolve().then(()=>loadDetail($,ask))}return}if(known.done)return;const finished=isFinished(ask);const knownLength=known.truncated?.reply??known.reply.length;const grown=Date.now()-(detailAt.get(key)??0)>=DETAIL_REFRESH_MS&&(ask.replyLength??ask.reply.length)>knownLength;if(finished||grown)void Promise.resolve().then(()=>loadDetail($,ask,{refresh:true}))};const detailOf=ask=>details.get(detailKey(ask));const detailNote=(ask,field)=>{const key=detailKey(ask);const failed=detailFailed.get(key);if(failed!==void 0)return fill("Couldn't load the full text: {0} (collapse and expand to retry)",clip(failed,160));const known=detailOf(ask);if(detailLoading.has(key)&&(known===void 0||field==="commands"&&known.commands===void 0))return fill("Loading the full text…");const cut=known?.truncated?.[field];if(cut===void 0)return void 0;if(field==="commands")return fill("First {0} of {1} (all of them are in the log)",countText(known?.commands?.length??0),countText(cut));return fill(field==="thought"?"Showing the end only ({0} characters; full text in the log)":"Showing the start only ({0} characters; full text in the log)",countText(cut))};const isBusy=member=>member.status==="starting"||member.status==="thinking"||member.status==="answering"||member.status==="waiting";const isConnected=member=>(member.models?.length??0)>0;const labelOf=id=>snap?.members.find(item=>item.id===id)?.label??id;const handoffText=handoff=>{if(!handoff)return void 0;const{asks,tasks,discussions,usage}=handoff;const total=asks+tasks+discussions;if(total<1)return void 0;const limits=[];const tokens=[];for(const item of usage){if(item.window!==void 0&&item.percent!==void 0){const reset=item.reset?` ${fill("(includes a reset)")}`:"";limits.push(`${labelOf(item.member)} ${trWindow(item.window).toLowerCase()} +${item.percent}%${reset}`)}if(item.tokens!==void 0)tokens.push(`${labelOf(item.member)} ${item.tokens.toLocaleString("en-US")}`)}const parts=[fill("Handed off {0} (questions {1} · tasks {2} · discussions {3})",total,asks,tasks,discussions)];if(limits.length>0)parts.push(`${fill("Limit used {0}",limits.join(" · "))} ${fill("(includes other sessions)")}`);if(tokens.length>0)parts.push(fill("API tokens {0}",tokens.join(" · ")));return parts.join(" · ")};const withCurrentChoice=(choices,current)=>current===void 0||choices.some(choice=>choice.value===current)?choices:[{value:current,label:fill("{0} (current)",current)},...choices];const engineChoices=choices=>(choices??[]).map(choice=>({...choice,label:trEngine(choice.label)}));const fallbackLabel=card=>{const label=(card.choices.find(choice=>choice.kind==="reject")??card.choices.find(choice=>choice.kind==="cancel"))?.label;return label!==void 0?trEngine(label):fill("Cancel")};const connect=async $=>{const connected=await $.mcp.connect(SERVER_KEY);if(!connected.isConnected){const failed=connected;throw new Error(fill("Couldn't connect to the AiDock engine:{0} {1}",failed.reason??"",failed.message??"").trim())}return connected.server};const refreshHistoryStartedAt=async $=>{const seq=++historyReadSeq;let startedAt;try{const usage=await $.session.usage();if(usage!==null&&typeof usage==="object"&&"startedAt"in usage){const value=usage.startedAt;if(typeof value==="number"&&Number.isFinite(value))startedAt=value}}catch{}if(seq===historyReadSeq){if(historyStartedAt!==startedAt){historyNeedsBind=startedAt!==void 0;pastSections.clear();pastOpenThoughts.clear();for(const key of openQuestions)if(key.startsWith("past-"))openQuestions.delete(key);for(const key of openAnswers)if(key.startsWith("past-"))openAnswers.delete(key)}historyStartedAt=startedAt}};const pastTimestamp=at=>{const date=new Date(at);const today=new Date(historyNow);if(Number.isNaN(date.getTime()))return fill("Unknown time");const pad=value=>String(value).padStart(2,"0");const day=date.getFullYear()===today.getFullYear()&&date.getMonth()===today.getMonth()&&date.getDate()===today.getDate()?fill("Today"):`${pad(date.getMonth()+1)}-${pad(date.getDate())}`;return`${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`};const callTool=async($,tool,args)=>{server??=await connect($);const startedAt=tool==="team_panel"?historyStartedAt:void 0;const result=await $.mcp.call(server,tool,{...args,...startedAt!==void 0?{startedAt}:{}});const text=textOf(result);if(result.isError)throw new Error(text);if(startedAt!==void 0&&historyStartedAt===startedAt)historyNeedsBind=false;return text};const THEME_KEY="aidock.theme";let appliedTheme;const themeList=()=>CONDUCTOR_THEMES.map(theme=>`${theme.id} (${theme.label})`).join(", ");const applyTheme=async($,theme)=>{const{look,problems}=lookOf(theme);const blocking=blockingProblems(problems);const label=theme.label;if(blocking.length>0)return{text:fill("Didn't apply the '{0}' theme: the desktop app can't draw these colors: {1}",label,clip(blocking[0]??"",200)),blocked:true};const result=await $.theme.set(look);return{text:result.isDrawn?fill("Applied the '{0}' theme to all open and future sessions. To turn it off: /team-theme off",label):fill("Set the '{0}' theme, but nothing is drawing it now ({1}). It shows in the desktop app",label,String(result.reason)),blocked:false}};const storeGet=async($,key)=>{try{return await $.store.get(key)}catch{return void 0}};const storeSet=async($,key,value)=>{try{if(value===void 0)await $.store.delete(key);else await $.store.set(key,value)}catch{}};const TICKET_PREFIX="aidock.ticket.";const LAST_PREFIX="aidock.last.";const CARRY_KEEP_MS=7*24*60*6e4;const CARRY_WAIT_MS=5e3;const INHERIT_WAIT_MS=8e3;const START_SESSION_TOOL="mcp__ccd_session__start_session";const TICKET_TAG=/\s*\[aidock:([0-9a-z]{4,40})\]/i;let ticketTaken=false;let ticketSeen=false;const LAST_DELAY_MS=3e3;let lastSettled=false;let lastTried=false;let ticketSeq=0;let lastRecording=false;let lastAgain=false;const hashKey=text=>{let hash=2166136261;for(let index=0;index<text.length;index++){hash^=text.charCodeAt(index);hash=Math.imul(hash,16777619)>>>0}return hash.toString(36)};const lastKey=repo=>`${LAST_PREFIX}${hashKey(repo)}`;const storePut=async($,key,value)=>{try{await $.store.set(key,value);return true}catch{return false}};const storedCarry=value=>{if(value===null||typeof value!=="object")return void 0;const stored=value;if(typeof stored.at!=="number"||stored.carry===null||typeof stored.carry!=="object"||typeof stored.carry.members!=="object")return void 0;return stored};const sessionLabel=async($,at)=>{let name="";try{name=(await $.session.cwd()).split(/[\\/]+/).filter(Boolean).pop()??""}catch{}const date=new Date(at);const pad=value=>String(value).padStart(2,"0");return[name,`${pad(date.getHours())}:${pad(date.getMinutes())}`].filter(Boolean).join(" · ")};const carryNow=async($,withNext)=>{try{const raw=await Promise.race([callTool($,"team_panel",{action:"snapshot",...withNext?{next:true,hold:true}:{}}),$.clock.sleep(CARRY_WAIT_MS).then(()=>void 0)]);if(raw===void 0)return void 0;const carry=parseEngineJson(raw);if(carry===null||typeof carry!=="object"||typeof carry.members!=="object")return void 0;return{...carry,delegate:carry.delegate??autoDelegate}}catch{return void 0}};const recordLast=async $=>{if(lastRecording){lastAgain=true;return}lastRecording=true;try{do{lastAgain=false;const repo=snap?.repo;if(!repo||snap?.inherit==="open"&&!lastSettled)return;const carry=await carryNow($,false);if(!carry)return;const at=await $.clock.now();await storePut($,lastKey(repo),{at,from:await sessionLabel($,at),carry})}while(lastAgain)}finally{lastRecording=false}};const sweepCarries=async($,now)=>{try{for(const key of await $.store.keys()){if(!key.startsWith(TICKET_PREFIX)&&!key.startsWith(LAST_PREFIX))continue;const stored=storedCarry(await storeGet($,key));if(!stored||now-stored.at>CARRY_KEEP_MS)await storeSet($,key,void 0)}}catch{}};const makeTicket=async($,withNext)=>{const got=await carryNow($,withNext);if(!got)return void 0;const{nextUntil,...carry}=got;const at=await $.clock.now();const id=`${at.toString(36)}${(++ticketSeq).toString(36)}${Math.floor(Math.random()*36**4).toString(36)}`;if(!await storePut($,`${TICKET_PREFIX}${id}`,{at,from:await sessionLabel($,at),carry}))return void 0;void sweepCarries($,at);return{id,...withNext&&typeof nextUntil==="number"?{until:nextUntil}:{}}};let nextTicketBusy=false;const applyCarriedDelegate=async($,on)=>{if(on===void 0||on===autoDelegate)return;autoDelegate=on;try{await $.state.set(DELEGATE,on)}catch{}await saveDelegate($);redraw($)};const takeTicket=async($,id)=>{const key=`${TICKET_PREFIX}${id}`;const stored=storedCarry(await storeGet($,key));if(!stored){$.ui.toast(fill("Couldn't find the team settings of the session that created this one (ticket {0}), so it opens with this folder's defaults",id));return}const run=callTool($,"team_panel",{action:"inherit",source:"ticket",carry:stored.carry,...stored.from?{from:stored.from}:{}}).then(async raw=>{const answer=parseEngineJson(raw);if(answer?.accepted===true){ticketTaken=true;await applyCarriedDelegate($,stored.carry.delegate)}await storeSet($,key,void 0)}).catch(error=>$.ui.toast(fill("Couldn't apply the team settings of the session that created this one: {0}",clip(errorText(error),200))));await Promise.race([run,$.clock.sleep(INHERIT_WAIT_MS)])};const takeLast=async($,repo)=>{if(!repo)return;const stored=storedCarry(await storeGet($,lastKey(repo)));if(!stored||await $.clock.now()-stored.at>CARRY_KEEP_MS||ticketSeen)return;try{const raw=await callTool($,"team_panel",{action:"inherit",source:"last",carry:stored.carry,...stored.from?{from:stored.from}:{}});if(parseEngineJson(raw)?.accepted===true&&!ticketTaken)await applyCarriedDelegate($,stored.carry.delegate)}catch{}};let lastRun;const settleLast=($,repo)=>{lastTried=true;lastRun??=(ticketSeen?Promise.resolve():takeLast($,repo).catch(()=>void 0)).finally(()=>{lastSettled=true});return lastRun};const nextSessionText=next=>{const choiceLabel=(pick,value)=>{const label=snap?.members.flatMap(member=>pick(member)??[]).find(choice=>choice.value===value)?.label;return label!==void 0?trEngine(label):value};const parts=Object.entries(next.members).flatMap(([id,change])=>{if(!change)return[];const words=[change.on===false?"off":change.on===true?"on":void 0,change.model,change.effort,change.fast===true?fill("fast mode"):change.fast===false?fill("fast mode off"):void 0,change.permission!==void 0?choiceLabel(member=>member.permissions,change.permission):void 0,change.role!==void 0?fill("role {0}",choiceLabel(member=>member.roles,change.role)):void 0].filter(word=>word!==void 0&&word!=="");return[[labelOf(id),...words].join(" ")]});if(next.delegate!==void 0)parts.push(fill(next.delegate?"auto-delegate on":"auto-delegate off"));return parts.join(" · ")};const clearNextSession=async $=>{try{$.ui.toast(await callTool($,"team_panel",{action:"next-clear",seq:++pressSeq}))}catch(error){$.ui.toast(fill("Couldn't change: {0}",clip(errorText(error),200)))}};const themeCommand=async($,args)=>{const word=args.trim();const current=await storeGet($,THEME_KEY);const now=typeof current==="string"?findTheme(current)?.label??current:fill("App default");if(!word||word==="목록"||word==="list"){return fill("AiDock theme (now: {0})\nAvailable: {1}\nPick one with /team-theme <name>. /team-theme off goes back to the app default.",now,themeList())}if(["끄기","꺼","off","clear","none"].includes(word.toLowerCase())){await $.theme.clear();appliedTheme=void 0;themeFollowed=void 0;await storeSet($,THEME_KEY,void 0);return fill("Turned off the theme. Other open sessions go back to the app default too.")}const theme=findTheme(word);if(!theme)return fill("There is no '{0}' theme. Available: {1}",word,themeList());const result=await applyTheme($,theme);if(!result.blocked){appliedTheme=theme;themeFollowed=theme.id;await storeSet($,THEME_KEY,theme.id)}return result.text};const followTheme=async $=>{let saved;try{saved=await $.store.get(THEME_KEY)}catch{return}const id=typeof saved==="string"?saved:void 0;if(id===themeFollowed)return;themeFollowed=id;if(id===void 0){if(appliedTheme===void 0)return;try{await $.theme.clear()}catch{}appliedTheme=void 0}else{const theme=findTheme(id);if(!theme)return;try{if((await applyTheme($,theme)).blocked)return}catch{return}appliedTheme=theme}redraw($)};const THEME_FOLLOW_MS=1e4;let themeFollowed;let themeCheckedAt=0;const directChats=[];let directChatCount=0;const DIRECT_LOST_MS=18e4;const PLUGIN_NAME="aidock";const USER_ORIGINS=new Set(["composer","sdk","bridge"]);const HOST_BLOCK=/<system-reminder>[\s\S]*?<\/system-reminder>/g;const MENTION=/^\s*@(codex|코덱스|agy|에이지와이|opencode|오픈코드)(에게|한테|께|야|아)?(?=[\s,:：]|$)[\s,:：]*([\s\S]*)$/i;const MENTION_MEMBER={codex:"codex",코덱스:"codex",agy:"agy",에이지와이:"agy",opencode:"opencode",오픈코드:"opencode"};export const parseMention=text=>{const match=MENTION.exec(text.replace(HOST_BLOCK,""));const member=match?MENTION_MEMBER[(match[1]??"").toLowerCase()]:void 0;const question=(match?.[3]??"").trim();return member&&question?{member,question}:void 0};const directAsk=chat=>{if(chat.done)return chat.done;const match=chat.match;let ask;if(match){ask=snap?.asks.find(item=>item.askId===match.askId&&item.startedAt===match.startedAt)}else{const taken=new Set(directChats.flatMap(other=>other!==chat&&other.match?[detailKey(other.match)]:[]));ask=(snap?.asks??[]).filter(item=>item.member===chat.member&&(item.kind??"ask")===chat.kind&&sameQuestion(item,chat)&&item.startedAt>=chat.sentAt-2e3&&!taken.has(detailKey(item))).sort((a,b)=>Math.abs(a.startedAt-chat.sentAt)-Math.abs(b.startedAt-chat.sentAt))[0];if(ask)chat.match={askId:ask.askId,startedAt:ask.startedAt}}if(ask&&(ask.stopReason||ask.error))chat.done=ask;return ask};const FOLDER_STATE=textRecord({added:"Added",modified:"Modified",deleted:"Deleted"});const folderLabel=change=>`${FOLDER_STATE[change.state]}${change.uncertain?` · ${fill("Unknown source")}`:""}`;export const nestedLine=ask=>{const names=ask?.nestedRepos??[];const count=ask?.nestedRepoCount??names.length;if(count===0)return"";const shown=names.length>0?` (${names.map(name=>drawable(name)).join(", ")}${count>names.length?` ${fill("and {0} more",count-names.length)}`:""})`:"";return nestedReposText(count,shown)};export const rolesContext=()=>{if(composeRan)return void 0;const note=snap?.rolesNote??(rolesTold?"AiDock team roles: the user cleared them all (none). Assign work to agents by your own judgment, as before.":void 0);if(note===void 0||note===rolesTold)return void 0;rolesTold=note;return note};const DEFAULT_SPLIT=()=>"design & build to codex, research & UI to agy, test & cleanup and light questions to opencode (the team's local LLM, no limit)";const REVIEW_SPLIT=()=>"- Review: give it to an agent other than the one who made the work (agy if Codex made it, otherwise Codex). A different company's model catches different mistakes.";export const delegateNote=hasRoles2=>["AiDock auto-delegate (the user turned it on in the panel): when you get work from the user, first split it and assign it to agents. Claude does the planning, splitting, checking and finishing. The goal is to save Claude usage.","- What to hand off: building, fixing and writing tests with team_assign (file-changing tasks go to one agent at a time); finding files, reading code, research and reviews with team_ask (you may ask several agents at once).","- Open a discussion (team_discuss) only for decisions where designs diverge, changes that are hard to undo, or large edits. One round by default; one more round only when objections or open disputes remain.",hasRoles2?`- To whom: as set in 'AiDock team roles'. Work no role covers: ${DEFAULT_SPLIT()}.`:`- To whom: ${DEFAULT_SPLIT()}.`,...hasRoles2?[]:[REVIEW_SPLIT()],"- When you hand off: after the goal · done-when line at the top (see AiDock agent report below), state the task, the files to change and what not to do, and ask for a summary of what changed and what was checked in five lines at the end of the answer. Check every result that comes back (read the changed files, run tests if needed).","- What Claude does itself: asking the user and deciding, planning and splitting, checking results, fixing what agents got wrong (yourself, without sending it back), and very small jobs that are faster than handing off.","- If the agent for a job has used up its limit, is busy, or its tool fails, give the job to another agent; if none can, Claude does it. Tell the user you did so.","- Do not hand off work the user told you to do yourself."].join("\n");const hasRoles=()=>/^AiDock (?:팀 역할|team roles)/.test(snap?.rolesNote??"");const hasIdea=()=>snap?.members.some(member=>member.role==="idea"&&!member.power)===true;export const DELEGATE_OFF_NOTE="AiDock auto-delegate off (the user set this in the panel): hand work to agents (team_ask · team_assign · discussion · relay · pipeline) only when the user tells you to. Do work the user did not hand off yourself. Use the AiDock team roles and the review rule only to decide who gets the work, and how, when the user tells you to hand it off.";export const IDEA_EXCEPTION="Exception: asking the agent with the idea role for counter-arguments and ideas follows the idea-role instruction in the roles block, whatever the auto-delegate switch says (the user gave that job through the role).";export const REPORT_NOTE="AiDock agent report (whatever the auto-delegate switch says):\n- Before handing off a task (team_assign · pipeline), first write one line in the chat, 'Goal: … / Done when: …', and put the same line at the top of the task text.\n- In a turn that used agent results (questions · tasks · discussions · relays · pipelines), start the answer with three lines: ① who did what ② objections: one sentence an agent objected to or flagged (quoted as written, with its evidence file:line), or 'no objections' if none ③ what Claude chose and why, in one line. In a turn that only asked the ideas-role agent, that role's 'opinion · Claude's judgment · final summary' layout replaces the three lines.";export const RECORDS_NOTE="AiDock past records: the full text of questions, answers, tasks and discussions with agents is in .team/minutes/*.md (one file per engine session, by date, old ones are cleaned up); discussion summaries are in .team/DECISIONS.md. If you need an earlier decision or result that is not in the conversation, Grep for a word and read only that part (do not read whole files).";const delegateInstruction=()=>{const off=DELEGATE_OFF_NOTE;const idea=IDEA_EXCEPTION;const report=REPORT_NOTE;return`${autoDelegate?delegateNote(hasRoles()):hasIdea()?`${off} ${idea}`:off}
${report}
${RECORDS_NOTE}`};export const delegateContext=()=>{if(composeRan)return void 0;const note=delegateInstruction();if(note===delegateTold)return void 0;delegateTold=note;return note};const readContext=async $=>{try{observeContext((await $.session.usage()).context.tokens)}catch{}};const watchingContext=()=>!composeRan&&(rolesTold!==void 0||delegateTold!==void 0);const directAnswer=ask=>{const text=fullOf(ask,"reply").trim();if(text===""&&!clippedField(ask,"reply"))return"(empty answer)";if(text.length>1200||!cutNow(ask,"reply"))return clip(text,1200);const length=countText(lengthOf(ask,"reply"));return`${text} … ${`(answer ${length} chars, full text in the minutes .team/minutes)`}`};export const directContext=now=>{const pending=directChats.filter(chat=>!chat.told);if(pending.length===0)return void 0;const lines=pending.map(chat=>{const ask=directAsk(chat);const lost=!chat.error&&!ask&&now-chat.sentAt>DIRECT_LOST_MS;const answer=chat.error?`(not sent: ${clip(chat.error,300)})`:lost?"(answer not found: see the panel and the minutes)":!ask?"(waiting for the answer)":ask.error?`(no answer: ${clip(ask.error,300)})`:ask.stopReason?directAnswer(ask):"(in progress: reported next time when done)";if(chat.error||lost||ask?.error||ask?.stopReason)chat.told=true;const where=chat.via==="chat"?`chat @${chat.member}`:"panel 1:1";const what=chat.kind==="assign"?"task":"question";const folder=ask?.stopReason||ask?.error?ask.folderChanges??[]:[];const more=folder.length-10;const files=folder.length>0?`
  ${"Changed files"}: ${folder.slice(0,10).map(change=>`${change.path} (${FOLDER_STATE[change.state]})`).join(", ")}${more>0?` and ${more} more`:""}`:"";return`- ${labelOf(chat.member)} ${what} (${where}): ${clip(chat.text,300)}
  ${"Answer"}: ${answer}${files}`});return`${"[AiDock] Questions and tasks the user exchanged with agents directly, without going through Claude (chat @name · panel 1:1; you did not see them; for reference):"}
${lines.join("\n")}`};const WARN_PERCENT=90;const shortTime=at=>{const date=new Date(at);const pad=value=>String(value).padStart(2,"0");return`${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`};const exhaustedNow=(limits,now)=>Boolean(limits?.exhausted&&(limits.exhausted.until===void 0||limits.exhausted.until>now));const windowsText=windows=>windows.map(window=>`${fill("{0} {1}% used",trWindow(window.name),window.usedPercent)}${window.resetsAt?` (${fill("resets {0}",shortTime(window.resetsAt))})`:""}`).join(" · ");const limitsLine=(limits,now)=>{if(limits.unlimited)return fill("No limit ({0})",trEngine(String(limits.source)));const exhausted=exhaustedNow(limits,now)&&limits.exhausted?`${fill("Used up: {0}",trEngine(limits.exhausted.reason))}${limits.exhausted.until?` · ${fill("resets {0}",shortTime(limits.exhausted.until))}`:""}`:"";return[exhausted,windowsText(limits.windows)||(exhausted?"":fill("No limit window info")),limits.error?fill("Couldn't read: {0}",clip(limits.error,80)):""].filter(Boolean).join(" · ")};const limitsColor=(limits,now)=>exhaustedNow(limits,now)?"red":limits.windows.some(window=>window.usedPercent>=WARN_PERCENT)?APPROVAL_COLOR:void 0;export const bandSummary=(connected,cards,busy,claudeAway2,delegating=false)=>{if(!connected)return fill("Connecting to the engine");const parts=[cards>0?fill("{0} waiting for approval",cards):"",busy.length>0?fill("{0} working",busy.join(" · ")):"",claudeAway2?fill("Takeover on"):""].filter(Boolean);const base=parts.length>0?parts.join(" · "):fill("All idle");return delegating?`${base} · ${fill("Auto-delegate: on")}`:base};const RING_WARN=70;const ringColor=percent=>percent>=WARN_PERCENT?"#E5534B":percent>=RING_WARN?APPROVAL_COLOR:"#3FB950";export const isResetPassed=(window,now)=>window.resetsAt!==void 0&&window.resetsAt<=now;export const shownPercent=(window,now)=>now!==void 0&&isResetPassed(window,now)?0:window.usedPercent;export const topWindow=(windows,now)=>windows.reduce((top,window)=>top===void 0||shownPercent(window,now)>shownPercent(top,now)?window:top,void 0);const escapeXml=text=>text.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[char]??char);const windowRank=name=>/(?<!\d)(?:5-hour|5시간)/.test(name)?0:/Weekly|주간/.test(name)?1:2;export const sortWindows=windows=>[...windows].sort((a,b)=>windowRank(a.name)-windowRank(b.name));export const windowsShort=(windows,now)=>sortWindows(windows).map(window=>now!==void 0&&isResetPassed(window,now)?fill("{0} reset",trWindow(window.name)):`${trWindow(window.name)} ${window.usedPercent}%`).join(" · ");export const agoText=ms=>{if(ms<2*6e4)return"";const minutes=Math.floor(ms/6e4);if(minutes<60)return fill("{0}m ago",minutes);const hours=Math.floor(minutes/60);return hours<24?fill("{0}h ago",hours):fill("{0}d ago",Math.floor(hours/24))};export const accountEmail=account=>typeof account?.email==="string"?account.email.trim():"";export const accountLine=account=>accountEmail(account)!==""?fill("Account {0}",accountEmail(account)):"";export const keySignedIn=account=>account?.authMode?.toLowerCase()==="apikey";const shownWindows=member=>[...member.limits?.windows??[]];export const usageTitle=(who,windows,note,readAt,account,now)=>`${fill("{0} usage",who)}${accountLine(account)?`
${accountLine(account)}`:""}
${sortWindows(windows).map(window=>now!==void 0&&isResetPassed(window,now)?fill("{0} reset (not refreshed yet)",trWindow(window.name)):`${fill("{0} {1}% used",trWindow(window.name),window.usedPercent)}${window.resetsAt?` · ${fill("resets {0}",shortTime(window.resetsAt))}`:""}`).join("\n")}${note?`
(${note})`:""}${readAt!==void 0?`
${fill("Updated {0}",shortTime(readAt))}`:""}`;export const ringSvg=(percent,title)=>{const used=Math.max(0,Math.min(100,percent));const length=2*Math.PI*7;return`<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><title>${escapeXml(title)}</title><circle cx="9" cy="9" r="7" fill="none" stroke="#8B949E" stroke-opacity="0.35" stroke-width="2.5"/><circle cx="9" cy="9" r="7" fill="none" stroke="${ringColor(used)}" stroke-width="2.5" stroke-dasharray="${(length*used/100).toFixed(2)} ${length.toFixed(2)}" transform="rotate(-90 9 9)"/></svg>`};export const FAST_PX=16;export const fastSvg=(on,color,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${FAST_PX}" height="${FAST_PX}" viewBox="0 0 24 24"><title>${escapeXml(title)}</title><path d="M13.5 2 4 13.5h7L10 22l9.5-11.5h-7L13.5 2z" stroke-linejoin="round" stroke-width="2" `+(on?`fill="${escapeXml(color)}" stroke="${escapeXml(color)}"/>`:'fill="none" stroke="#8B949E"/>')+"</svg>";const OFF_LABEL="Off";const DIGEST_LINE=120;const CARD_BG="userMessageBackgroundHover";export const BAR_WIDTH=1e3;export const POPUP_WIDTH=46;const popupLook=()=>({borderStyle:"round",borderColor:"promptBorder",backgroundColor:popupBackground(appliedTheme)??CARD_BG});const TIP_PAD={paddingX:"sm",paddingY:"xs"};const tipLook=()=>({...TIP_PAD,...popupLook()});const TIP_WIDTH=28;const SETTING_TIP_WIDTH=44;const VERSION_TIP_SCOPE="aidock-version-tip";const API_TIP_WIDTH=34;const HOVER_JOIN="#00000000";export const RING_PRESS_LABEL="⠀";export const pressCover=cells=>RING_PRESS_LABEL.repeat(Math.max(1,cells));const WEEKDAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];export const resetPhrase=(at,now)=>{if(at<=now)return fill("Reset (not refreshed yet)");const date=new Date(at);const hours=date.getHours();const clock=`${hours%12===0?12:hours%12}:${String(date.getMinutes()).padStart(2,"0")}`;const time=fill(hours<12?"{0} AM":"{0} PM",clock);return fill("Resets {0}",`${date.toDateString()===new Date(now).toDateString()?"":`(${fill(WEEKDAYS[date.getDay()]??"Sun")}) `}${time}`)};export const tipLine=(window,now)=>isResetPassed(window,now)?fill("{0} reset (not refreshed yet)",trWindow(window.name)):`${trWindow(window.name)} ${window.usedPercent}%`+(window.resetsAt===void 0?"":` · ${fill("resets {0}",resetClock(window.resetsAt,now))}`);const resetClock=(at,now)=>{const full=shortTime(at);return full.slice(0,5)===shortTime(now).slice(0,5)?full.slice(6):full};export const usedText=usedPercent=>`${Math.round(usedPercent*10)/10}%`;export const barSvg=usedPercent=>{const used=Math.max(0,Math.min(100,usedPercent));const fill2=BAR_WIDTH*used/100;return`<svg xmlns="http://www.w3.org/2000/svg" width="${BAR_WIDTH}" height="6" viewBox="0 0 ${BAR_WIDTH} 6" preserveAspectRatio="none"><rect width="${BAR_WIDTH}" height="6" rx="9" ry="3" fill="#8B949E" fill-opacity="0.3"/>`+(fill2>0?`<rect width="${fill2.toFixed(1)}" height="6" rx="9" ry="3" fill="${ringColor(used)}"/>`:"")+"</svg>"};export const BLINK_DOT_PX=12;export const blinkDotSvg=(color,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${BLINK_DOT_PX}" height="${BLINK_DOT_PX}" viewBox="0 0 ${BLINK_DOT_PX} ${BLINK_DOT_PX}"><title>${escapeXml(title)}</title><circle cx="${BLINK_DOT_PX/2}" cy="${BLINK_DOT_PX/2}" r="${BLINK_DOT_PX/2}" fill="${escapeXml(color)}"><animate attributeName="opacity" values="1;0.25;1" dur="1.2s" repeatCount="indefinite"/></circle></svg>`;const SVG_NAMED_COLORS={gray:"#8B8D98",red:"#E5484D"};export const dotSvg=(color,title,opacity=1)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${BLINK_DOT_PX}" height="${BLINK_DOT_PX}" viewBox="0 0 ${BLINK_DOT_PX} ${BLINK_DOT_PX}"><title>${escapeXml(title)}</title><circle cx="${BLINK_DOT_PX/2}" cy="${BLINK_DOT_PX/2}" r="${BLINK_DOT_PX/2}" fill="${escapeXml(SVG_NAMED_COLORS[color]??color)}"${opacity<1?` fill-opacity="${opacity}"`:""}/></svg>`;const CLAUDE_WINDOW={five_hour:"5-hour",seven_day:"7-day",spend_limit:"Spend limit"};const claudeWindowsOf=rateLimits=>rateLimits.map(limit=>{const reset=limit.resetsAt?Date.parse(limit.resetsAt):Number.NaN;return{name:CLAUDE_WINDOW[limit.kind]??limit.kind,usedPercent:limit.percentUsed,...Number.isFinite(reset)?{resetsAt:reset}:{}}});const claudeAway=now=>{const full=claudeWindows.filter(window=>window.usedPercent>=100&&(window.resetsAt===void 0||window.resetsAt>now));if(full.length>0){const until=Math.max(...full.map(window=>window.resetsAt??0));return{away:true,reason:"limit",...until>0?{until}:{}}}return awayManual?{away:true,reason:"manual"}:{away:false}};const updateClaudeWindows=async($,windows)=>{claudeWindows=windows;for(const window of windows){if(window.usedPercent<WARN_PERCENT||window.usedPercent>=100)continue;const key=`claude:${window.name}:${window.resetsAt??""}`;if(warnedWindows.has(key))continue;warnedWindows.add(key);$.ui.toast(`${fill("Used {1}% of Claude's {0} limit",trWindow(window.name),window.usedPercent)}${window.resetsAt?` (${fill("resets {0}",shortTime(window.resetsAt))})`:""}`)}await reportClaude($)};const reportClaude=async $=>{const state=claudeAway(await $.clock.now());if(lastAway!==void 0&&lastAway!==state.away){$.ui.toast(state.away?state.reason==="limit"?fill("Claude hit its limit, so AiDock switches to Takeover{0}. Continue with 'Ask directly' on an agent card",state.until?` (${fill("resets {0}",shortTime(state.until))})`:""):fill("Takeover is on. Continue with 'Ask directly' on an agent card"):fill("Takeover is off. Back to working with Claude"))}lastAway=state.away;redraw($);if(asleep){claudeReportPending=true;return}claudeReportPending=false;try{await callTool($,"team_panel",{action:"claude",...state,windows:claudeWindows})}catch{}};const announceLimits=($,next,now,quiet=false)=>{for(const notice of next.notices??(next.notice?[next.notice]:[])){const key=`${notice.id}@${notice.at}`;if(shownNotices.has(key))continue;shownNotices.add(key);if(now-notice.at<15e3)$.ui.toast(clip(notice.text,200))}for(const key of shownNotices){if(shownNotices.size<=50)break;shownNotices.delete(key)}for(const member of next.members){for(const window of member.limits?.windows??[]){if(window.usedPercent<WARN_PERCENT)continue;const key=`${member.id}:${window.name}:${window.resetsAt??""}`;if(warnedWindows.has(key))continue;warnedWindows.add(key);if(quiet)continue;$.ui.toast(`${fill("{0} has used {2}% of its {1} limit",member.label,trWindow(window.name),window.usedPercent)}${window.resetsAt?` (${fill("resets {0}",shortTime(window.resetsAt))})`:""}`)}}};const announceApprovals=($,next)=>{for(const card of next.approvals??[]){if(seenApprovals.has(card.id))continue;seenApprovals.add(card.id);void $.ui.open({id:PANE,title:TITLE});$.ui.toast(fill("{0} is waiting for approval: {1}",labelOf(card.member),trEngine(card.title)))}};const prefetchDirect=$=>{for(const chat of directChats.slice(-10)){if(chat.error)continue;const ask=directAsk(chat);if(!ask||!isFinished(ask)||!clippedField(ask,"reply")||prefetched.has(detailKey(ask)))continue;prefetched.add(detailKey(ask));void loadDetail($,ask)}};const visibleSnapshot=next=>next.members.some(member=>member.notInstalled)?{...next,members:next.members.filter(member=>!member.notInstalled)}:next;const pollOnce=async $=>{if(inFlight)return;if(await $.clock.now()<retryAt)return;inFlight=true;try{const next=visibleSnapshot(parseEngineJson(await callTool($,"team_panel",{action:"wait",since,timeoutMs:waitMs()})));historyNow=await $.clock.now();heardAt=historyNow;const quiet=justWoke;justWoke=false;const changed=next.version!==since||lastError!=="";snap=next;since=next.version;if(next.inherit==="open"&&!lastTried){lastTried=true;const repo=next.repo;void $.clock.sleep(LAST_DELAY_MS).then(()=>settleLast($,repo))}lastError="";pollFailures=0;const ids=(next.approvals??[]).map(card=>card.id).join(",");if(ids!==cardIds){cardIds=ids;cardsChangedAt=await $.clock.now()}let released=false;for(const[id,sending]of sendingApproval){if(!sending.returned)continue;sendingApproval.delete(id);released=true}if(changed){announceApprovals($,next);announceLimits($,next,await $.clock.now(),quiet);if(Boolean(next.claude?.away)!==claudeAway(await $.clock.now()).away)void reportClaude($)}if(changed)traceNearWheel(`new state v${next.version}`);if(changed)prefetchDirect($);if(changed||released)redraw($)}catch(error){lastError=errorText(error);pollFailures++;server=void 0;retryAt=await $.clock.now()+RETRY_MS;redraw($)}finally{inFlight=false}};let paneFocused=false;const dismissUsage=$=>{if(usageOpenFor===void 0)return;usageOpenFor=void 0;redraw($)};const refreshPaneShown=async $=>{let shown=false;let focused=false;try{const panes=await $.ui.panes();const pane=Array.isArray(panes)?panes.find(item=>item.id===PANE):void 0;shown=pane!==void 0&&pane.isPlaced&&pane.isShown;focused=pane?.isFocused===true}catch{}if(paneFocused&&!focused||paneShown&&!shown)dismissUsage($);paneFocused=focused;if(shown===paneShown)return;paneShown=shown;if(shown)themeCheckedAt=0;redrawBehindSince=void 0;redraw($)};const updateAwake=($,now)=>{if(holdsAwake(pollFailures===0?snap:void 0,now))lastActiveAt=now;const awake=now-lastActiveAt<IDLE_AFTER_MS;if(awake===!asleep)return awake;asleep=!awake;if(awake){justWoke=true;themeCheckedAt=0;if(claudeReportPending)void reportClaude($)}redraw($);return awake};const nowOf=async $=>{try{return await $.clock.now()}catch{return Date.now()}};const touch=async $=>{const now=await nowOf($);lastActiveAt=now;if(asleep&&updateAwake($,now))void pollOnce($)};const tick=async $=>{const now=await nowOf($);const awake=updateAwake($,now);if(awake)void pollOnce($);void refreshPaneShown($);void flushTrace($);void checkRedraw($).catch(()=>void 0);if(awake&&now-themeCheckedAt>=THEME_FOLLOW_MS){themeCheckedAt=now;void followTheme($).catch(()=>void 0)}if(awake&&watchingContext()&&!contextReading){contextReading=true;void readContext($).finally(()=>{contextReading=false})}if(snap?.members.some(isBusy)||(snap?.approvals?.length??0)>0||snap?.lock!==void 0||armedRevert!==void 0||armedVerify!==void 0||lastClockText!==""){let expired=false;if(armedRevert!==void 0&&now-armedRevert.at>REVERT_WINDOW_MS){armedRevert=void 0;expired=true}if(armedVerify!==void 0&&now-armedVerify.at>REVERT_WINDOW_MS){armedVerify=void 0;expired=true}const shown=clockText(now);if(expired||shown!==lastClockText){lastClockText=shown;redraw($)}}if(paneShown&&snap?.members.some(member=>(member.limits?.windows.length??0)>0)){const minute=Math.floor(now/6e4);if(minute!==lastUsageMinute){const first=lastUsageMinute===void 0;lastUsageMinute=minute;if(!first)redraw($)}}};let lastUsageMinute;const refusedAfterShift=async($,seq,label)=>{const now=await $.clock.now();if(now-cardsChangedAt>=SHIFT_GUARD_MS)return false;$.ui.toast(fill("Ignored the '{0}' click (#{1}): an approval card just appeared or closed, so the buttons may have moved. Check the screen and click again",label,seq));return true};const cancel=async($,member,seq)=>{try{$.ui.toast(await callTool($,"team_panel",{action:"cancel",member,seq}))}catch(error){$.ui.toast(fill("Couldn't stop: {0}",errorText(error)))}};const connectMember=async($,member,seq)=>{if(pendingConnect.has(member)){$.ui.toast(fill("Ignored the connect click for '{0}' (#{1}): it is already connecting",labelOf(member),seq));return}pendingConnect.add(member);redraw($);try{$.ui.toast(await callTool($,"team_panel",{action:"connect",member,seq}))}catch(error){$.ui.toast(fill("Couldn't connect: {0}",clip(errorText(error),200)))}finally{pendingConnect.delete(member);redraw($)}};const connectAll=async($,members)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,fill("Connect all")))return;for(const member of members)void connectMember($,member,seq)};const connectOne=async($,member)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,fill("Connect {0}",labelOf(member))))return;await connectMember($,member,seq)};const stopMember=async($,member)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,fill("Stop {0}",labelOf(member))))return;await cancel($,member,seq)};const armRevert=async($,kind,work)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,kind==="revert"?fill("Revert task #{0}",work):fill("Undo revert")))return;armedRevert={kind,work,at:await $.clock.now()};redraw($)};const disarmRevert=$=>{armedRevert=void 0;redraw($)};const sendRevert=async $=>{const seq=++pressSeq;const armed=armedRevert;if(!armed||sendingRevert)return;const now=await $.clock.now();if(now-armed.at<REVERT_MIN_MS){$.ui.toast(fill("Ignored the 'Confirm revert' click (#{0}): it came right after choosing. Click it once more",seq));return}if(now-armed.at>REVERT_WINDOW_MS){disarmRevert($);$.ui.toast(fill("The revert choice expired after 30 seconds. Choose again"));return}if(await refusedAfterShift($,seq,fill("Confirm revert")))return;armedRevert=void 0;sendingRevert=true;redraw($);try{const args=armed.kind==="revert"?{action:"revert",work:armed.work,seq}:{action:"undo",seq};$.ui.toast(clip((await callTool($,"team_panel",args)).split("\n")[0]??"",200))}catch(error){$.ui.toast(fill(armed.kind==="revert"?"Couldn't revert: {0}":"Couldn't undo the revert: {0}",clip(errorText(error),200)))}finally{sendingRevert=false;redraw($)}};const setPower=async($,member,on)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,fill(on?"Turn on {0}":"Turn off {0}",labelOf(member))))return;await configure($,member,{enabled:on},seq)};const switchAccount=($,member,mode)=>{const billing=member.billing;if(!billing||billing.mode===mode)return;void configure($,member.id,{billing:mode},++pressSeq)};const configure=async($,member,change,seq)=>{try{$.ui.toast(await callTool($,"team_panel",{action:"configure",member,...change,seq}));void recordLast($)}catch(error){$.ui.toast(fill("Couldn't change: {0}",clip(errorText(error),200)))}};const ORIGINAL={question:"questionLength",reply:"replyLength",thought:"thoughtLength"};const stateText=(ask,field)=>field==="thought"?ask.thought??"":ask[field];const clippedField=(ask,field)=>(ask[ORIGINAL[field]]??0)>stateText(ask,field).length;const fullOf=(ask,field)=>{const state=stateText(ask,field);const detail=detailOf(ask)?.[field];return detail!==void 0&&detail.length>=state.length?detail:state};const lengthOf=(ask,field)=>Math.max(fullOf(ask,field).length,ask[ORIGINAL[field]]??0);const cutNow=(ask,field)=>fullOf(ask,field).length<lengthOf(ask,field);const lineOf=(ask,field,max)=>{const flat=ask[field].replace(/\s+/g," ").trim();if(flat==="")return clippedField(ask,field)?fill("({0} characters)",countText(lengthOf(ask,field))):"";return flat.length>max||clippedField(ask,field)?`${flat.slice(0,max)}…`:flat};const sameQuestion=(shown,chat)=>shown.question===chat.text||shown.questionLength!==void 0&&shown.questionLength===chat.length&&shown.question!==""&&chat.text.startsWith(shown.question);const toggleThought=($,askId,ask)=>{if(openThoughts.has(askId))openThoughts.delete(askId);else{openThoughts.add(askId);if(ask&&clippedField(ask,"thought"))void loadDetail($,ask)}redraw($)};const toggleOpen=($,set,key,ask,field)=>{if(set.has(key))set.delete(key);else{set.add(key);if(ask&&field&&clippedField(ask,field))void loadDetail($,ask)}redraw($)};const isPanelButton=key=>!(key.startsWith("model-")||key.startsWith("effort-")||key.startsWith("permission-")||key.startsWith("role-")||key.startsWith("direct-kind-")||key.startsWith("direct-input-")||key.startsWith("pipe-redo-"));const toggleAway=async($,on)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,fill(on?"Takeover on":"Takeover off")))return;awayManual=on;try{await $.state.set(TAKEOVER,on)}catch{}await reportClaude($)};const setLayout=async($,next)=>{layout=next;redraw($);try{await $.state.set(LAYOUT,next)}catch{}};const saveDelegate=async $=>{const at=historyStartedAt;if(at===void 0)return;const key=`${DELEGATE_STORE_PREFIX}${at}`;if(!autoDelegate){delegateSavedFor=void 0;await storeSet($,key,void 0);return}if(delegateSavedFor===at)return;delegateSavedFor=at;await storeSet($,key,"on");try{const startOf=name=>Number(name.slice(DELEGATE_STORE_PREFIX.length));const saved=(await $.store.keys()).filter(name=>name.startsWith(DELEGATE_STORE_PREFIX)).sort((a,b)=>startOf(b)-startOf(a));for(const name of saved.slice(DELEGATE_STORE_MAX))await storeSet($,name,void 0)}catch{}};const setAutoDelegate=async($,on)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,fill(on?"Auto-delegate on":"Auto-delegate off")))return;autoDelegate=on;redraw($);void recordLast($);$.ui.toast(on?fill("Auto-delegate is on (this session only). From the next request, Claude hands building and research to agents first (by role)"):fill("Auto-delegate is off. Claude hands work to agents only when you ask"));try{await $.state.set(DELEGATE,on)}catch{}await saveDelegate($)};const showTab=($,view)=>{tabView=view;redraw($)};const togglePanelSettings=$=>{panelSettingsOpen=!panelSettingsOpen;redraw($)};const setUpdateMode=async($,mode)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,UPDATE_TEXT.mode[mode]))return;try{$.ui.toast(clip(await callTool($,"team_panel",{action:"update-mode",updateMode:mode,seq}),200))}catch(error){$.ui.toast(`${UPDATE_TEXT.modeFailed}: ${clip(errorText(error),200)}`)}};const setRest=async($,enabled)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,enabled?REST_TEXT.on:REST_TEXT.off))return;try{$.ui.toast(clip(await callTool($,"team_panel",{action:"rest-setting",restEnabled:enabled,seq}),200))}catch(error){$.ui.toast(`${REST_TEXT.failed}: ${clip(errorText(error),200)}`)}};const updateNow=async $=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,UPDATE_TEXT.updateNow))return;try{$.ui.toast(await callTool($,"team_panel",{action:"update-now",seq}))}catch(error){$.ui.toast(`${UPDATE_TEXT.updateNowFailed}: ${clip(errorText(error),200)}`)}};const reconnectAll=async $=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,fill("Reconnect")))return;try{$.ui.toast(await callTool($,"team_panel",{action:"reconnect",seq}))}catch(error){$.ui.toast(fill("Couldn't reconnect: {0}",errorText(error)))}};const toggleDirect=($,member)=>{directOpenFor=member;directDrafts.clear();redraw($)};const toggleSettings=($,member)=>{if(!closedSettings.delete(member))closedSettings.add(member);redraw($)};const pressUsage=async($,member)=>{if(usageOpenFor===member){usageOpenFor=void 0;redraw($);return}usageOpenFor=member;usageOpenedAt=await $.clock.now();usageReadErrors.delete(member);if(usageReading.has(member)||pendingConnect.has(member)){redraw($);return}usageReading.add(member);redraw($);try{await callTool($,"team_panel",{action:"connect",member,seq:++pressSeq})}catch(error){usageReadErrors.set(member,clip(errorText(error),200))}finally{usageReading.delete(member);redraw($)}};const closeUsage=$=>{usageOpenFor=void 0;redraw($)};const lastPanelChat=member=>directChats.findLast(chat=>chat.member===member&&chat.via==="panel");const sendDirect=async($,member,words)=>{if(!words.trim())return;const seq=++pressSeq;try{const sentAt=await $.clock.now();const kind=directKinds.get(member)??"ask";$.ui.toast(await callTool($,"team_panel",{action:kind,member,text:words,seq}));directChats.push({id:`panel-${sentAt.toString(36)}-${++directChatCount}`,member,kind,via:"panel",text:drawable(words),length:words.length,sentAt,told:false});directCount+=1;directDrafts.delete(member)}catch(error){$.ui.toast(fill("Couldn't send: {0}",clip(errorText(error),200)))}redraw($)};const pipeAction=async($,op,extra,label)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,label))return;try{const result=await callTool($,"team_panel",{action:"pipeline",op,...extra,seq});$.ui.toast(clip(result.split("\n").filter(Boolean).at(-1)??result,200));if(op==="redo")redoCount+=1}catch(error){$.ui.toast(`${label}: ${clip(errorText(error),200)}`)}redraw($)};const armVerify=async $=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,fill("Run verify command")))return;armedVerify={at:await $.clock.now()};redraw($)};const disarmVerify=$=>{armedVerify=void 0;redraw($)};const sendVerify=async $=>{const armed=armedVerify;if(!armed)return;const now=await $.clock.now();if(now-armed.at<REVERT_MIN_MS){$.ui.toast(fill("Ignored the 'Run verify command' click (#{0}): it came right after choosing. Click it once more",++pressSeq));return}armedVerify=void 0;if(now-armed.at>REVERT_WINDOW_MS){$.ui.toast(fill("The verify command choice expired after 30 seconds. Choose again"));redraw($);return}await pipeAction($,"verify",{},fill("Run verify command"))};const PANE_ROTATION={plan:["agy","codex","opencode"],design:["agy","codex","opencode"],build:["codex","agy","opencode"],verify:["codex","agy","opencode"]};const READ_ONLY_ROLES=new Set(["research","summary","idea"]);const selfReviewer=(p,stageId)=>stageId==="verify"?p.stages.find(item=>item.id==="build")?.owner:stageId==="build"?p.stages.find(item=>item.id==="verify")?.owner:void 0;const paneRotation=(stageId,owner,now,avoid)=>(PANE_ROTATION[stageId]??[]).filter(id=>{const member=snap?.members.find(item=>item.id===id);if(id===avoid)return false;if(stageId!=="verify"&&member?.role!==void 0&&READ_ONLY_ROLES.has(member.role))return false;return id!==owner&&member!==void 0&&!exhaustedNow(member.limits,now)});const isSending=(cardId,now)=>{const sending=sendingApproval.get(cardId);return sending!==void 0&&now<sending.until};const stepLabel=(card,step)=>step.action==="approve"?trEngine(card.choices.find(choice=>choice.id===step.choice)?.label??step.choice):step.action==="confirm"?fill("Send"):fill("Back");const sendApproval=async($,card,step)=>{const seq=++pressSeq;if(await refusedAfterShift($,seq,stepLabel(card,step)))return;const now=await $.clock.now();if(isSending(card.id,now)){$.ui.toast(fill("Approval: ignored the '{0}' click (#{1}): the previous click is still being sent. Click again after the card changes",stepLabel(card,step),seq));return}sendingApproval.set(card.id,{returned:false,until:now+SENDING_MAX_MS});redraw($);try{const reply=await callTool($,"team_panel",{...step,approval:card.id,seq});const sending=sendingApproval.get(card.id);if(sending)sending.returned=true;$.ui.toast(reply)}catch(error){sendingApproval.delete(card.id);$.ui.toast(fill("Approval: {0}",clip(errorText(error),200)))}finally{redraw($)}};const leftText=ms=>{const left=Math.max(0,Math.ceil(ms/1e3));return left>=60?fill("{0}m {1}s",Math.floor(left/60),left%60):fill("{0}s",left)};export const elapsedText=ms=>{const s=Math.max(0,Math.floor(ms/1e3));if(s<60)return fill("{0}s",s);const m=Math.floor(s/60);if(s<600)return fill("{0}m {1}s",m,Math.floor(s%60/5)*5);if(m<60)return fill("{0}m",m);return fill("{0}h {1}m",Math.floor(m/60),m%60)};const clockText=now=>{const parts=[...(snap?.members??[]).map(member=>member.current?elapsedText(now-member.current.startedAt):""),...(snap?.approvals??[]).map(card=>`${leftText(card.expiresAt-now)}${card.armed?`/${leftText(card.armed.until-now)}`:""}`),snap?.lock?elapsedText(now-snap.lock.startedAt):""];return parts.some(part=>part!=="")?parts.join("|"):""};let lastClockText="";const teamToolKind=tool=>{if(!tool.includes("aidock"))return void 0;if(tool.endsWith("__team_ask"))return"ask";if(tool.endsWith("__team_assign"))return"assign";return void 0};const teamModeTool=tool=>{if(!tool.includes("aidock"))return void 0;if(tool.endsWith("__team_discuss"))return"discuss";if(tool.endsWith("__team_decide"))return"decide";if(tool.endsWith("__team_relay"))return"relay";if(tool.endsWith("__team_pipeline"))return"pipeline";if(tool.endsWith("__team_revert"))return"revert";return void 0};const PIPELINE_ACTION=textRecord({start:"Start pipeline",run:"Pipeline · run stage",done:"Pipeline · Claude's stage done",approve:"Pipeline · approve",redo:"Pipeline · redo",verified:"Pipeline · verify result",status:"Pipeline status",stop:"Stop pipeline"});const speakerLabel=id=>id==="claude"?"Claude":labelOf(id);const strings=value=>Array.isArray(value)?value.map(item=>String(item).trim()).filter(Boolean):[];const TOPIC_LABEL=/^\s*(?:\*\*)?\s*(?:주제|topic)\s*(?:\*\*)?\s*[:：]\s*(?:\*\*)?\s*/i;const topicText=topic=>topic.trim().replace(TOPIC_LABEL,"").trim();const topicLine=topic=>topicText(topic).split(/\r?\n/).map(line=>line.trim()).find(Boolean)??"";const handoffOf=turn=>{if(turn.speaker==="claude")return"";if(turn.error)return` · ${fill("No answer")}`;if(turn.marker?.kind==="done")return" · DONE";if(turn.marker?.kind==="next")return` · → ${turn.marker.to?speakerLabel(turn.marker.to):`@${turn.marker.raw}`}`;return` · ${fill("No handoff marker")}`};const outputText=output=>{if(typeof output==="string")return drawable(output);if(Array.isArray(output)){return drawable(output.map(block=>block&&typeof block==="object"&&"text"in block?String(block.text):"").join(""))}if(output&&typeof output==="object"&&"content"in output)return outputText(output.content);return""};const DELEGATING_TOOL=/team_(?:ask|assign|discuss|pipeline|relay)$/;const TEAM_TOOL=/(?:^|__)team_/;const IGNORED_TURN_TOOLS=new Set(["ToolSearch","AskUserQuestion","TaskCreate","TaskUpdate","TaskList","TaskGet"]);export const lastTurnTools=rows=>{let own=0;let team=0;const counts=new Map;for(let i=rows.length-1;i>=0;i--){const row=rows[i];if(!row)continue;if(row.role==="user"&&!row.toolResults?.length&&row.text?.trim())break;if(row.role!=="assistant")continue;for(const{tool}of row.toolUses??[]){if(tool.startsWith("mcp__ccd_")||IGNORED_TURN_TOOLS.has(tool))continue;if(DELEGATING_TOOL.test(tool)){team++;continue}if(TEAM_TOOL.test(tool))continue;own++;counts.set(tool,(counts.get(tool)??0)+1)}}const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,4);return{own,team,top}};export const delegateReminder=(look,hasFullNote=false)=>{const lines=[];if(!hasFullNote){lines.push("AiDock auto-delegate on: split the work in this message too and hand it to agents first (building · fixing with team_assign, research · reading code · web checks with team_ask, by role). Claude only asks, plans, checks, fixes a line or two, and does what the user told it to do itself.")}if(look&&look.team===0&&look.own>=8){const top=look.top.map(([name,count])=>`${name} ${count}`).join(" · ");lines.push(`Last turn: Claude used tools itself ${look.own} times (${top}) and handed nothing to agents. Unless that was checking or finishing, hand off the parts that can be handed off first this time.`)}return lines.join("\n")};export const register=on=>{on("session.start",async($,e,next)=>{lastActiveAt=await nowOf($);await refreshHistoryStartedAt($);try{await $.command.register({name:"team",description:fill("Open the AiDock panel")});await $.command.register({name:"team-theme",description:fill("AiDock color theme: name · off · list")})}catch(error){lastError=fill("Couldn't register the command: {0}",errorText(error))}let heldDelegate;try{const[savedLayout,savedTakeover,savedDelegate]=await Promise.all([$.state.get(LAYOUT),$.state.get(TAKEOVER),$.state.get(DELEGATE)]);layout=savedLayout.value==="tabs"?"tabs":"single";awayManual=savedTakeover.value===true;heldDelegate=typeof savedDelegate.value==="boolean"?savedDelegate.value:void 0}catch{}autoDelegate=heldDelegate??(historyStartedAt!==void 0&&await storeGet($,`${DELEGATE_STORE_PREFIX}${historyStartedAt}`)==="on");delegateSavedFor=void 0;if(autoDelegate)await saveDelegate($);for(const key of[OLD_LAYOUT_KEY,OLD_DELEGATE_KEY,OLD_LANG_KEY])if(await storeGet($,key)!==void 0)await storeSet($,key,void 0);const savedTheme=await storeGet($,THEME_KEY);themeFollowed=typeof savedTheme==="string"?savedTheme:void 0;const theme=typeof savedTheme==="string"?findTheme(savedTheme):void 0;if(theme){try{if(!(await applyTheme($,theme)).blocked)appliedTheme=theme}catch{}}void $.ui.open({id:PANE,title:TITLE});$.clock.every(300,()=>void tick($));try{const usage=await $.session.usage();await updateClaudeWindows($,claudeWindowsOf(usage.rateLimits??[]))}catch{}return next(e)});on("session.measure",async($,e,next)=>{await updateClaudeWindows($,claudeWindowsOf(e.rateLimits??[]));if(!composeRan)observeContext(e.context?.tokens);return next(e)});on("turn.start",async($,e,next)=>{runningTurns.add(e.agentId??MAIN_TURN);await touch($);return next(e)});on("turn.complete",async($,e,next)=>{runningTurns.delete(e.agentId??MAIN_TURN);await touch($);return next(e)});on("session.attach",async($,e,next)=>{themeCheckedAt=0;await touch($);return next(e)});on("ui.press",async($,e,next)=>{await touch($);if(usageOpenFor!==void 0&&e.element!==`ring-${usageOpenFor}`&&e.element!==`usage-close-${usageOpenFor}`)dismissUsage($);return next(e)});on("ui.select",async($,e,next)=>{await touch($);dismissUsage($);return next(e)});on("ui.input",async($,e,next)=>{await touch($);dismissUsage($);return next(e)});on("ui.message",async($,e,next)=>{if(e.element!==USAGE_BACKDROP&&e.element!==USAGE_GUARD)return next(e);const down=typeof e.data==="object"&&e.data!==null&&e.data.down===true;if(down&&e.element===USAGE_BACKDROP)dismissUsage($);return{}});on("ui.focus",{requestId:PANE},async($,e,next)=>{if(e.origin.kind==="person")await touch($);const open=usageOpenFor;if(open!==void 0&&e.origin.kind==="person"&&e.element!==`ring-${open}`&&e.element!==`usage-close-${open}`){const early=e.element===void 0&&await $.clock.now()-usageOpenedAt<USAGE_FOCUS_GRACE_MS;if(!early)dismissUsage($)}if(e.element!==void 0&&isPanelButton(e.element)){trace(`focus ${e.origin.kind} → ${e.element}: blocked`);return{deny:"AiDock panel buttons are pressed by clicking only (not with Enter)"}}const result=await next(e);trace(`focus ${e.origin.kind} → ${e.element??"(engine spot)"}${result.deny!==void 0?`: denied (${result.deny})`:": moved"}`);return result});on("ui.scroll",{component:"Pane",requestId:PANE},async($,e,next)=>{if(e.origin.kind==="person")scrollTraceOn=true;if(e.origin.kind==="person")await touch($);const started=Date.now();lastWheelAt=started;const result=await next(e);const who=e.origin.kind==="person"?"person":`plugin ${e.origin.name}`;const pointer=e.pointer!==void 0?` · pointer row ${e.pointer.row}`:"";const denied=result.deny!==void 0?` · denied (${result.deny})`:"";trace(`wheel ${who} by ${e.by} → ${e.offset} · content ${e.contentRows} rows · window ${e.bodyRows} rows (end ${Math.max(0,e.contentRows-e.bodyRows)})${pointer}${denied} · ${Date.now()-started}ms`);return result});on("command.run",{command:"team"},async $=>{await touch($);const opened=await $.ui.open({id:PANE,title:TITLE});return{text:opened.isPlaced?fill("Opened the AiDock panel."):fill("The AiDock panel isn't shown yet.")}});on("command.run",{command:"team-theme"},async($,e)=>({text:await themeCommand($,e.args)}));on("ui.render",{component:"AbovePrompt"},async($,e,next)=>{await watchRedraw($);if(e.props.hasSurvey||paneShown)return next(e);const{Box,Text,Button}=$.ui.resolve(e);const cards=snap?.approvals?.length??0;const busy=snap?.members.filter(isBusy)??[];const summary=bandSummary(snap!==void 0,cards,busy.map(member=>member.label),claudeAway(await $.clock.now()).away,autoDelegate);return<Box flexDirection="row"columnGap={1}alignItems="center">
        <Text bold>AiDock</Text>
        <Text color={cards>0?APPROVAL_COLOR:void 0}dimColor={cards===0}>
          {summary}
        </Text>
        <Button key="band-open-team"label={fill("Open panel")}onPress={()=>void $.ui.open({id:PANE,title:TITLE})}/>
      </Box>});on("prompt.compose",async($,e,next)=>{composeRan=true;const composed=await next(e);const note=snap?.rolesNote;const added=[...note?[{id:"aidock:roles",text:note,scope:"session"}]:[],{id:"aidock:delegate",text:delegateInstruction(),scope:"session"}];return{sections:[...composed.sections,...added]}});on("session.compact",async($,e,next)=>{const result=await next(e);if(e.agentId===void 0&&!("skip"in result&&result.skip!==void 0)){rolesTold=void 0;delegateTold=void 0}return result});on("tool.call",async($,e,next)=>{if(String(e.tool)!==START_SESSION_TOOL)return next(e);const args=e;const prompt=args.prompt;const elsewhereTarget=["cwd","host","preset","environment","repository"].some(key=>args[key]!==void 0)||args.target!==void 0&&args.target!=="local";if(typeof prompt!=="string"||prompt.trim()===""||TICKET_TAG.test(prompt)||elsewhereTarget)return next(e);const withNext=!nextTicketBusy;if(withNext)nextTicketBusy=true;try{const ticket=await makeTicket($,withNext);if(ticket===void 0)return next(e);const answer=await next({...args,prompt:`${prompt}

[aidock:${ticket.id}]`});if(ticket.until!==void 0&&answer.deny===void 0&&answer.isError!==true){await Promise.race([callTool($,"team_panel",{action:"next-clear",until:ticket.until}).catch(()=>void 0),$.clock.sleep(CARRY_WAIT_MS)])}return answer}finally{if(withNext)nextTicketBusy=false}});on("prompt.submit",async($,e,next)=>{await touch($);await refreshHistoryStartedAt($);if(autoDelegate)void saveDelegate($);let boundView;if(historyNeedsBind&&historyStartedAt!==void 0){try{const raw=await Promise.race([callTool($,"team_panel",{action:"state"}),$.clock.sleep(BIND_WAIT_MS).then(()=>void 0)]);if(raw!==void 0&&snap===void 0)boundView=parseEngineJson(raw)}catch{}}const tagged=TICKET_TAG.exec(e.text);if(tagged){ticketSeen=true;e={...e,text:e.text.replace(TICKET_TAG,"")};if(!ticketTaken&&tagged[1]!==void 0)await takeTicket($,tagged[1].toLowerCase());lastSettled=true}else if(USER_ORIGINS.has(e.origin.kind)&&!e.command&&!e.isMeta){const view=snap??boundView;if(view?.inherit==="open"&&!lastSettled)await Promise.race([settleLast($,view.repo),$.clock.sleep(INHERIT_WAIT_MS)]);void recordLast($)}const mention=USER_ORIGINS.has(e.origin.kind)&&!e.command&&!e.isMeta?parseMention(e.text):void 0;const now=await $.clock.now();if(!mention){const plain=!e.command&&!e.isMeta;if(plain&&!composeRan){await readContext($);if(contextRenewed){contextRenewed=false;rolesTold=void 0;delegateTold=void 0}}let look;if(plain&&autoDelegate){try{look=lastTurnTools(await $.session.messages())}catch{}}const delegateExtra=()=>{const fullNote=delegateContext();if(!autoDelegate)return fullNote;const reminder=delegateReminder(look,fullNote!==void 0);if(!reminder)return fullNote;return fullNote?`${fullNote}
${reminder}`:reminder};const extra=[directContext(now),plain?rolesContext():void 0,plain?delegateExtra():void 0].filter(item=>item!==void 0);return extra.length>0?next({...e,context:[...e.context??[],...extra]}):next(e)}const chat={id:`direct-${now.toString(36)}-${++directChatCount}`,member:mention.member,kind:"ask",via:"chat",text:drawable(mention.question),length:mention.question.length,sentAt:now,told:false};directChats.push(chat);let sent="";try{sent=await callTool($,"team_panel",{action:"ask",member:mention.member,text:mention.question,via:"chat",seq:++pressSeq})}catch(error){chat.error=errorText(error)}const placed=await $.ui.place({id:chat.id});redraw($);const where=placed.isPlaced?"":fill(" · couldn't draw a row in the chat ({0}); the answer shows in the panel",String(placed.reason));return{drop:chat.error?fill("Couldn't send to {0}: {1}",labelOf(mention.member),clip(chat.error,200)):`${clip(sent,120)||fill("Sent to {0}",labelOf(mention.member))}${where}`}});on("ui.render",{component:"Placed"},async($,e,next)=>{if(e.props.plugin!==PLUGIN_NAME||!e.props.id.startsWith("direct-"))return next(e);await watchRedraw($);const{Box,Text,Markdown}=$.ui.resolve(e);const chat=directChats.find(item=>item.id===e.props.id);if(!chat)return<Text dimColor>{fill("(Direct chat with an agent: not kept after a reload · see the log in .team/minutes)")}</Text>;const ask=directAsk(chat);const member=snap?.members.find(item=>item.id===chat.member);const live=member?.current&&sameQuestion(member.current,chat)?member.current.text:"";const reply=(ask?fullOf(ask,"reply"):"")||live;const state=chat.error?fill("Not sent"):!ask?fill("Sending…"):ask.error?fill("No answer"):ask.stopReason?fill("{0}s",((ask.ms??0)/1e3).toFixed(1)):fill("Answering…");const color=COLORS[chat.member]??COLORS.claude;return<Box flexDirection="column"borderStyle="round"borderColor={color}paddingX={1}>
        <Box flexDirection="row"columnGap={1}flexWrap="wrap">
          <Text bold color={color}>
            {labelOf(chat.member)}
          </Text>
          <Text dimColor>{fill("· From the chat (read-only) · {0}",state)}</Text>
        </Box>
        <Text dimColor>
          {fill("You.")} {clip(chat.text,300)}
        </Text>
        {chat.error!==void 0&&<Text color="red">{clip(chat.error,300)}</Text>}
        {chat.error===void 0&&ask?.error!==void 0&&<Text color="red">{clip(ask.error,300)}</Text>}
        {chat.error===void 0&&ask?.error===void 0&&(reply?<Markdown text={clip(reply,4e3)}/>:<Text dimColor>…</Text>)}
      </Box>});on("ui.render",{component:"ToolUse"},async($,e,next)=>{const mode=teamModeTool(e.props.tool);if(!mode||e.props.isExpanded===true)return next(e);const{Box,Text,Markdown}=$.ui.resolve(e);const input=e.props.input??{};const text=key=>typeof input[key]==="string"?drawable(input[key]):"";const output=outputText(e.props.output).trim();const action=text("action");const work=typeof input.work==="number"?input.work:void 0;const title=mode==="discuss"?text("discussion")?fill("Discussion {0} · next round",text("discussion")):fill("Start discussion"):mode==="decide"?fill("Discussion {0} summary",text("discussion")):mode==="pipeline"?PIPELINE_ACTION[action]??fill("Pipeline"):mode==="revert"?work!==void 0?fill("Revert task #{0}",work):fill("Undo revert"):text("relay")?fill("Continue relay {0}",text("relay")):fill("Start relay");const state=e.props.isRunning?mode==="decide"||mode==="revert"||mode==="pipeline"&&action!=="run"?fill("Working…"):mode==="pipeline"?fill("Waiting for agent work and review…"):fill("Waiting for agent answers…"):e.props.isInterrupted?fill("Interrupted"):e.props.isErrored?fill("Error"):mode==="decide"?fill("Saved"):mode==="relay"||mode==="pipeline"?fill("Returned"):mode==="revert"?fill("Done"):fill("Round done");const lists=mode==="decide"?[["Agreed",strings(input.agreements)],["Open issues",strings(input.disputes)],["For you to decide",strings(input.forUser)]]:[];return<Box flexDirection="column"borderStyle="round"borderColor={COLORS.claude}paddingX={1}>
        <Box flexDirection="row"columnGap={1}flexWrap="wrap">
          <Text bold color={COLORS.claude}>
            {title}
          </Text>
          <Text dimColor>· {state}</Text>
        </Box>
        {mode==="discuss"&&topicText(text("topic"))!==""&&<Text dimColor>
            {fill("Topic.")} {clip(topicText(text("topic")),300)}
          </Text>}
        {mode==="discuss"&&<Text dimColor>
            {fill("Claude's view.")} {clip(text("opinion"),400)}
          </Text>}
        {mode==="relay"&&text("task")!==""&&<Text dimColor>
            {fill("Task.")} {clip(text("task"),300)}
          </Text>}
        {mode==="relay"&&text("note")!==""&&<Text dimColor>
            {fill("Claude's note.")} {clip(text("note"),300)}
          </Text>}
        {mode==="pipeline"&&text("task")!==""&&<Text dimColor>
            {fill("Task.")} {clip(text("task"),300)}
          </Text>}
        {mode==="pipeline"&&text("verify")!==""&&<Text dimColor>
            {fill("Verify command.")} {clip(text("verify"),200)}
          </Text>}
        {mode==="pipeline"&&text("note")!==""&&<Text dimColor>
            {fill("Claude's note.")} {clip(text("note"),300)}
          </Text>}
        {mode==="pipeline"&&text("feedback")!==""&&<Text dimColor>
            {fill("To fix.")} {clip(text("feedback"),300)}
          </Text>}
        {mode==="pipeline"&&typeof input.passed==="boolean"&&<Text dimColor>
            {fill("Verify command result.")} {fill(input.passed?"Passed":"Failed")}
          </Text>}
        {lists.map(([name,items])=><Text key={`decide-${name}`}dimColor>
            {fill(name)}. {items.length>0?clip(items.join(" / "),400):fill("None")}
          </Text>)}
        {output!==""&&mode!=="decide"&&!e.props.isErrored&&<Markdown text={clip(output,4e3)}/>}
        {output!==""&&(mode==="decide"||e.props.isErrored)&&<Text color={e.props.isErrored?"red":void 0}>{clip(output,600)}</Text>}
      </Box>});on("ui.render",{component:"ToolUse"},async($,e,next)=>{const kind=teamToolKind(e.props.tool);if(!kind||e.props.isExpanded===true)return next(e);if(snap===void 0||e.props.isRunning&&kind==="assign")await watchRedraw($);const{Box,Text,Markdown}=$.ui.resolve(e);const input=e.props.input??{};const member=String(input.member??"?");const label=labelOf(member);const color=COLORS[member]??"claude";const answer=outputText(e.props.output).trim();const split=answer.indexOf("\n\n");const meta=split>=0?answer.slice(0,split):"";const body=split>=0?answer.slice(split+2):answer;const waiting=(snap?.approvals??[]).filter(card=>card.member===member).length;const state=e.props.isRunning?kind==="assign"?waiting>0?fill("{0} waiting for approval (AiDock panel)",waiting):fill("Working…"):fill("Waiting for the answer…"):e.props.isInterrupted?fill("Interrupted"):e.props.isErrored?fill("Error"):kind==="assign"?fill("Task done"):fill("Answered");const prompt=drawable(String((kind==="assign"?input.task:input.question)??""));return<Box flexDirection="column"borderStyle="round"borderColor={color}paddingX={1}>
        <Box flexDirection="row"columnGap={1}flexWrap="wrap">
          <Text bold color={color}>
            {label}
          </Text>
          <Text dimColor>
            · {fill(kind==="assign"?"Claude's task":"Claude's question")} · {state}
          </Text>
        </Box>
        <Text dimColor>
          {kind==="assign"?fill("Task"):"Q"}. {clip(prompt,300)}
        </Text>
        {meta!==""&&<Text dimColor>{meta}</Text>}
        {body!==""&&kind==="assign"&&!e.props.isErrored&&<Markdown text={clip(body,3e3)}/>}
        {body!==""&&(kind==="ask"||e.props.isErrored)&&<Text color={e.props.isErrored?"red":void 0}>{clip(body,1200)}</Text>}
      </Box>});on("ui.render",{component:"ToolResult"},async($,e,next)=>{if(!teamToolKind(e.props.tool)&&!teamModeTool(e.props.tool)||e.props.isExpanded===true)return next(e);const{Box}=$.ui.resolve(e);return<Box/>});on("ui.render",{component:"Pane",requestId:PANE},async($,e)=>{const seen=await watchRedraw($);if(seen!==void 0&&seen!==redrawDrawn){redrawDrawn=seen;redrawBehindSince=void 0}const drawStarted=Date.now();const traced=tree=>{traceNearWheel(`draw at ${e.props.scroll.offset} · window ${e.props.scroll.bodyRows} rows · ${Date.now()-drawStarted}ms · since last draw ${lastDrawAt===0?"-":`${drawStarted-lastDrawAt}ms`}`);lastDrawAt=drawStarted;return tree};const elements=$.ui.resolve(e);const{Box,Text,Button,Select,Input,Markdown}=elements;const Svg=e.surface!=="terminal"&&"Svg"in elements?elements.Svg:void 0;const Client=Svg!==void 0&&"Client"in elements?elements.Client:void 0;const usageBackdrop=Client!==void 0&&usageOpenFor!==void 0?<Box position="absolute"top={0}bottom={0}left={0}right={0}>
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
        </Box>};const statusDot=(memberStatus,elapsed)=>{const status=STATUS[memberStatus];if(Svg===void 0)return<Text color={status.color}>{`${statusMark(memberStatus)}${elapsed}`}</Text>;const dot=<Svg source={(BLINKING.has(memberStatus)?blinkDotSvg:dotSvg)(status.color,status.label)}alt={status.label}width={BLINK_DOT_PX}height={BLINK_DOT_PX}/>;if(memberStatus==="idle")return dot;return<Box flexDirection="row"columnGap={1}alignItems="center">
          {dot}
          <Text color={status.color}>{`${status.label}${elapsed}`}</Text>
        </Box>};const dotOnly=member=>{const status=shownStatus(member);if(Svg===void 0)return<Text color={status.color}>●</Text>;return<Svg source={(BLINKING.has(member.status)?blinkDotSvg:dotSvg)(status.color,status.label)}alt={status.label}width={BLINK_DOT_PX}height={BLINK_DOT_PX}/>};const statusScope=id=>`aidock-status-tip-${id}`;const cardStatusScope=id=>`aidock-card-status-tip-${id}`;const statusTip=(scope,text,left)=>Svg===void 0?void 0:<Box position="absolute"top={0}left={left}display="none"hover={{display:"flex",scope}}minWidth={cellWidth(text)+2}{...tipLook()}>
          <Text>{text}</Text>
        </Box>;const statusTipText=(member,elapsed)=>{const status=shownStatus(member);const hasLabel=member.status!=="idle"||status===SIGN_IN_STATUS;const unconnected=!isConnected(member)&&!isBusy(member);return[hasLabel?`${status.label}${elapsed}`:"",member.power==="stopping"?fill("Turning off"):"",unconnected?fill("Not connected"):""].filter(Boolean).join(" · ")||STATUS.idle.label};const now=await $.clock.now();const usageTip=(windows,age,place)=>{if(Svg===void 0)return void 0;return<Box{...place}display="none"hover={{display:"flex"}}flexDirection="column"minWidth={TIP_WIDTH}{...tipLook()}>
          {sortWindows(windows).map(window=><Text>{tipLine(window,now)}</Text>)}
          {age!==""&&<Text size="footnote"dimColor>
              {fill("From {0} · click to refresh",age)}
            </Text>}
        </Box>};const usageDetail=(member,place)=>{const windows=shownWindows(member);const email=accountEmail(member.account);const note=member.limits?.note!==void 0?trEngine(member.limits.note):void 0;const reading=usageReading.has(member.id)||pendingConnect.has(member.id);const failed=usageReadErrors.get(member.id);const failure=!reading&&failed!==void 0?fill("Read error: {0}",failed):"";const guard=Client!==void 0&&place!==void 0?<Box position="absolute"top={0}bottom={0}left={0}right={0}>
            <Client key={USAGE_GUARD}module="./usage-backdrop.tsx"width="100%"height="100%"/>
          </Box>:void 0;const close=<Button key={`usage-close-${member.id}`}label={fill("Dismiss")}plain dimColor onPress={()=>closeUsage($)}/>;return<Box key={`usage-card-${member.id}`}{...place??{alignSelf:"flex-start"}}flexDirection="column"rowGap="sm"width={POPUP_WIDTH}paddingX="md"paddingTop="sm"paddingBottom="md"{...popupLook()}>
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
                <Text>{fill("{0} usage",trWindow(window.name))}</Text>
                <Box flexDirection="row"columnGap={1}>
                  {window.resetsAt!==void 0&&<Text dimColor>{resetPhrase(window.resetsAt,now)}</Text>}
                  {}
                  {!isResetPassed(window,now)&&<Text color={window.usedPercent>=RING_WARN?ringColor(window.usedPercent):void 0}>{usedText(window.usedPercent)}</Text>}
                </Box>
              </Box>
              {Svg!==void 0&&<Svg source={barSvg(shownPercent(window,now))}alt={fill("{0} usage {1}",trWindow(window.name),isResetPassed(window,now)?fill("Reset"):usedText(window.usedPercent))}height={6}/>}
            </Box>)}
          {windows.length===0&&!reading&&<Text dimColor>{fill("No usage data yet")}</Text>}
          {note!==void 0&&note!==""&&<Text size="footnote"dimColor>{note}</Text>}
          {failure!==""&&<Text size="footnote"color="red">
              {failure}
            </Text>}
        </Box>};const usageBadge=(member,shift,tipRight)=>{const key=member.id;const windows=shownWindows(member);const checkedAt=member.limits?.checkedAt;const top=topWindow(windows,now);if(top===void 0)return void 0;const topPercent=shownPercent(top,now);const age=checkedAt!==void 0?agoText(now-checkedAt):"";const title=usageTitle(member.label,windows,member.limits?.note!==void 0?trEngine(member.limits.note):void 0,age?checkedAt:void 0,member.account,now);const press=()=>pressUsage($,key);return<Box key={`usage-${key}`}flexDirection="row"columnGap={1}alignItems="center">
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
        </Box>};const notConnected=snap?.members.filter(member=>!member.power&&!isConnected(member)&&!isBusy(member))??[];const claude=claudeAway(now);if(e.props.placement==="widget"){if(!snap)return<Text dimColor>{fill("AiDock · {0}",fill(lastError?"Retrying the engine connection":"Connecting…"))}</Text>;const busy=snap.members.filter(isBusy);const cards2=snap.approvals?.length??0;const p=snap.pipeline;const pipelineText=p&&!["done","failed","stopped"].includes(p.status)?`${fill("Pipeline")} · ${trEngine(p.stages.find(item=>item.id===p.current)?.title??p.current)} · ${PIPELINE_STATUS[p.status]}`:void 0;return<Box flexDirection="column">
          {cards2>0&&<Text bold color={APPROVAL_COLOR}>
              {fill("{0} waiting for approval · open the panel to choose",cards2)}
            </Text>}
          {busy.length===0&&<Text dimColor>{fill("AiDock · {0}",fill("All idle"))}</Text>}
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
          {claude.away&&<Text color={APPROVAL_COLOR}>{fill("Takeover on")}</Text>}
        </Box>}const choiceBox=(key,label)=><Box key={key}paddingX={Svg!==void 0?"md":1}{...Svg!==void 0?{paddingY:"xs"}:{}}backgroundColor={COLORS.claude??"#D97757"}>
        <Text bold color="white">
          {label}
        </Text>
      </Box>;const tipScope=id=>`aidock-setting-tip-${id}`;const tipTarget=(id,item)=>Svg===void 0?item:<Box hover={{backgroundColor:HOVER_JOIN,scope:tipScope(id)}}>{item}</Box>;const settingTip=(id,text,place)=><Box position="absolute"{...place}left={0}display="none"hover={{display:"flex",scope:tipScope(id)}}minWidth={Math.min(SETTING_TIP_WIDTH,Math.ceil(cellWidth(text)*.85)+2)}{...tipLook()}>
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
            {fill("Takeover on ({0}) · continue with 'Ask directly' on an agent card",claude.reason==="limit"?`${fill("Claude limit")}${claude.until?` · ${fill("resets {0}",shortTime(claude.until))}`:""}`:fill("turned on by you"))}
          </Text>}
        {}
        <Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
          {claude.reason!=="limit"&&<Button key={awayManual?"away-off":"away-on"}label={fill(awayManual?"Takeover off":"Takeover on")}onPress={()=>void toggleAway($,!awayManual)}/>}
          {snap!==void 0&&<Button key="reconnect-all"label={fill("Reconnect")}onPress={()=>void reconnectAll($)}/>}
          {}
          {snap!==void 0&&<Button key={layout==="tabs"?"layout-single":"layout-tabs"}label={fill(layout==="tabs"?"Single view":"Tab view")}onPress={()=>void setLayout($,layout==="tabs"?"single":"tabs")}/>}
          {}
          {}
          {autoDelegate?pressBox({key:"delegate-box",paddingX:Svg!==void 0?"md":1,backgroundColor:COLORS.claude??"#D97757"},{key:"delegate-off",cells:cellWidth(fill("Auto-delegate: on"))+4,onPress:()=>void setAutoDelegate($,false)},<Text bold color="white">
                {fill("Auto-delegate: on")}
              </Text>):<Button key="delegate-on"label={fill("Auto-delegate on")}onPress={()=>void setAutoDelegate($,true)}/>}
          {}
          {(snap?.updates!==void 0||snap?.rest!==void 0)&&<Button key="panel-settings"label={`${UPDATE_TEXT.settings} ${panelSettingsOpen?"▴":"▾"}`}onPress={()=>togglePanelSettings($)}/>}
          {}
          {snap?.aidockUpdate!==void 0&&(Svg===void 0?<Text size="footnote"color={APPROVAL_COLOR}>
                {fill("AiDock {0} available",snap.aidockUpdate.latest)}
              </Text>:<Box key="aidock-version"hover={{backgroundColor:HOVER_JOIN,scope:VERSION_TIP_SCOPE}}>
                <Text size="footnote"color={APPROVAL_COLOR}>
                  {fill("AiDock {0} available",snap.aidockUpdate.latest)}
                </Text>
              </Box>)}
          {}
          {asleep&&<Button key="idle-wake"label={idleLabel(heardAt,now)}onPress={()=>void touch($)}/>}
        </Box>
        {handoffSummary!==void 0&&<Text dimColor>{handoffSummary}</Text>}
        {panelSettingsOpen&&(snap?.updates!==void 0||snap?.rest!==void 0)&&panelSettings(snap?.updates,snap?.rest)}
        {notConnected.length>0&&<Button key="connect-all"label={fill("Connect all to get the model lists")}onPress={()=>{void connectAll($,notConnected.map(member=>member.id))}}/>}
      </Box>;const versionTip=Svg!==void 0&&snap?.aidockUpdate!==void 0?<Box position="absolute"top={claude.away?3:2}left={0}display="none"hover={{display:"flex",scope:VERSION_TIP_SCOPE}}flexDirection="column"minWidth={SETTING_TIP_WIDTH}{...tipLook()}>
          <Text>{fill("Auto: /plugin → Marketplaces → aidock → turn on auto-update")}</Text>
          <Text>{fill("Manual: claude plugin marketplace update aidock, then claude plugin update aidock@aidock")}</Text>
          <Text size="footnote"dimColor>
            {fill("Takes effect in new sessions · see README 'Updates'")}
          </Text>
        </Box>:void 0;if(!snap){return<Box flexDirection="column"rowGap={1}>
          {header}
          <Text dimColor>{lastError?fill("Retrying the AiDock engine connection: {0}",clip(lastError,300)):fill("Connecting to the AiDock engine…")}</Text>
        </Box>}const approvalCard=card=>{const sending=isSending(card.id,now);const armed=card.armed;const armedChoice=armed?card.choices.find(choice=>choice.id===armed.choiceId):void 0;const twoStep=card.choices.some(choice=>choice.kind==="allow"||choice.kind==="allowSession");return<Box flexDirection="column"borderStyle="round"borderColor={APPROVAL_COLOR}paddingX={1}>
          <Text bold color={APPROVAL_COLOR}>
            {fill("Approval request · {0} · {1}",labelOf(card.member),trEngine(card.title))}
          </Text>
          {(card.files??[]).map(file=><Box flexDirection="column">
              <Text>
                {file.path} ({CHANGE[file.change]} +{file.added} −{file.removed})
              </Text>
              {file.preview!==""&&<Text dimColor>{clip(file.preview,600)}</Text>}
            </Box>)}
          {card.command!==void 0&&<Text>{clip(card.command,600)}</Text>}
          {card.cwd!==void 0&&<Text dimColor>{fill("Folder: {0}",card.cwd)}</Text>}
          {card.reason!==void 0&&<Text dimColor>{fill("Reason: {0}",clip(card.reason,400))}</Text>}
          <Text dimColor>{fill("If there's no answer within {0}, AiDock answers '{1}'",leftText(card.expiresAt-now),fallbackLabel(card))}</Text>
          {}
          {armed===void 0&&<Box flexDirection="row"columnGap={1}flexWrap="wrap">
              {card.choices.map(choice=><Button key={`approval-${card.id}-choice-${choice.id}`}label={trEngine(choice.label)}onPress={()=>void sendApproval($,card,{action:"approve",choice:choice.id})}/>)}
            </Box>}
          {armed!==void 0&&<Box flexDirection="row"columnGap={1}flexWrap="wrap">
              {}
              <Button key={`approval-${card.id}-back-${armed.at}`}label={fill("Back")}onPress={()=>void sendApproval($,card,{action:"disarm"})}/>
              {}
              <Button key={`approval-${card.id}-send-${armed.at}`}label={fill("Send: {0}",armedChoice?trEngine(armedChoice.label):armed.choiceId)}onPress={()=>void sendApproval($,card,{action:"confirm"})}/>
            </Box>}
          {}
          {sending&&<Text dimColor>{fill("Sending… (waiting for the engine's new state)")}</Text>}
          {!sending&&armed!==void 0&&<Text bold>
              {fill("Send '{0}'? It reaches the agent only after you click 'Send' (within {1})",armedChoice?trEngine(armedChoice.label):armed.choiceId,leftText(armed.until-now))}
            </Text>}
          {!sending&&armed===void 0&&twoStep&&<Text dimColor>{fill("Allow choices reach the agent only after you click 'Send' once more")}</Text>}
        </Box>};const memberBox=(member,framed=true)=>{const color=COLORS[member.id]??"claude";const elapsed=member.current?` · ${elapsedText(now-member.current.startedAt)}`:"";const connecting=pendingConnect.has(member.id)||member.status==="starting";const models=withCurrentChoice(member.models??[],member.model);const efforts=withCurrentChoice(member.efforts??[],member.effort);const limitWindows=member.limits?.windows??[];const cards2=(snap?.approvals??[]).filter(card=>card.member===member.id);const directOpen=directOpenFor===member.id;const chat=directOpen?lastPanelChat(member.id):void 0;const chatAsk=chat?directAsk(chat):void 0;const shownBelow=chatAsk!==void 0&&member.current?.askId===chatAsk.askId;const liveAsk=member.current?snap?.asks.find(item=>item.askId===member.current?.askId):void 0;if(liveAsk!==void 0&&openQuestions.has(`live-${liveAsk.askId}`))keepDetailFresh($,liveAsk);const directKind=directKinds.get(member.id)??"ask";const settingsOpen=!closedSettings.has(member.id);const roleText=member.role!==void 0&&member.role!=="none"?member.roles?.find(choice=>choice.value===member.role)?.label:void 0;const roleLabel=roleText!==void 0?trEngine(roleText):void 0;const chosenLabel=(choices,value)=>choices.find(choice=>choice.value===(value??choices[0]?.value))?.label??value;const summaryText=[isConnected(member)?chosenLabel(member.models??[],member.model):void 0,isConnected(member)?chosenLabel(member.efforts??[],member.effort):void 0,isConnected(member)&&member.fast?.on===true?"⚡":void 0,chosenLabel(engineChoices(member.permissions),member.permission)].filter(part=>part!==void 0).join(" · ");const connectControl=connecting?<Text dimColor>{fill("Connecting…")}</Text>:<Button key={`connect-${member.id}`}label={fill("Connect to get the model list")}onPress={()=>void connectOne($,member.id)}/>;if(member.power==="off"){return<Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center"{...framed?{borderStyle:"round",borderColor:"gray",paddingX:1}:{}}>
            <Text bold dimColor>
              {member.label}
            </Text>
            <Text dimColor>{fill("● Off · not connected, gets no work")}</Text>
            <Button key={`power-on-${member.id}`}label={fill("On")}onPress={()=>void setPower($,member.id,true)}/>
          </Box>}const signInShown=member.signIn!==void 0&&!isBusy(member);const cardStatus=!signInShown?statusDot(member.status,elapsed):Svg===void 0?<Text color={SIGN_IN_STATUS.color}>{fill("● Sign-in needed")}</Text>:<Box flexDirection="row"columnGap={1}alignItems="center">
          <Svg source={dotSvg(SIGN_IN_STATUS.color,SIGN_IN_STATUS.label)}alt={SIGN_IN_STATUS.label}width={BLINK_DOT_PX}height={BLINK_DOT_PX}/>
          <Text color={SIGN_IN_STATUS.color}>{SIGN_IN_STATUS.label}</Text>
        </Box>;const cardStatusLabel=signInShown?SIGN_IN_STATUS.label:member.status==="idle"?"":`${STATUS[member.status].label}${elapsed}`;const cardStatusCells=2+(cardStatusLabel===""?0:1+cellWidth(cardStatusLabel));const cardHeader=<Box flexDirection="row"columnGap={1}alignItems="center">
          <Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center"flexGrow={1}flexShrink={1}>
            <Text bold color={color}>
              {member.label}
            </Text>
            {}
            {Svg===void 0?cardStatus:<Box key={`card-dot-${member.id}`}alignItems="center"hover={{backgroundColor:HOVER_JOIN,scope:cardStatusScope(member.id)}}>
                {cardStatus}
              </Box>}
            {}
            {member.billing?.mode==="api"?<Text size="footnote"color={APPROVAL_COLOR}>
                {member.billing.parts!==void 0?fill("API · in {0} · out {1} · cache {2}",countText(member.billing.parts.input),countText(member.billing.parts.output),countText(member.billing.parts.cached)):member.billing.tokens!==void 0?fill("API · {0} tokens",countText(member.billing.tokens)):fill("API · pay per use")}
              </Text>:keySignedIn(member.account)?Svg===void 0?<Text size="footnote"color={APPROVAL_COLOR}>
                  {fill("API key sign-in · pay per use")}
                </Text>:<Box key={`key-sign-in-${member.id}`}>
                  <Text size="footnote"color={APPROVAL_COLOR}>
                    {fill("API key sign-in · pay per use")}
                  </Text>
                  <Box position="absolute"top={1}left={0}display="none"hover={{display:"flex"}}flexDirection="column"minWidth={SETTING_TIP_WIDTH}{...tipLook()}>
                    <Text>{fill("Signed in with an API key, so it bills per use even with 'API' off")}</Text>
                    <Text size="footnote"dimColor>
                      {fill("Same sign-in as the Codex app and codex login. To use the subscription, sign in again with your ChatGPT account")}
                    </Text>
                  </Box>
                </Box>:usageBadge(member,cellWidth(member.label)+3,false)}
            {}
            {member.newVersion!==void 0&&<Text size="footnote"color={APPROVAL_COLOR}>
                {UPDATE_TEXT.cardNewVersion(member.newVersion)}
              </Text>}
            {}
            {member.updateError!==void 0&&<Text size="footnote"dimColor>
                {UPDATE_TEXT.cardFailed(member.updateError)}
              </Text>}
            {}
          </Box>
          <Box flexDirection="row"columnGap={1}alignItems="center"flexShrink={0}>
            {}
            {member.billing!==void 0&&(()=>{const billing=member.billing;const apiOn=billing.mode==="api";const label="API";const tip=fill("On: API key ({0}), pay per use · Off: subscription",billing.keyName);return<Box key={`api-switch-${member.id}`}>
                    <Box flexDirection="row"overflow="hidden"{...segmentFrame(Svg!==void 0)}>
                      {pressBox({key:`api-switch-box-${member.id}`,paddingX:Svg!==void 0?"md":1,backgroundColor:apiOn?color:IDLE_CHIP},{key:apiOn?`api-off-${member.id}`:`api-on-${member.id}`,cells:cellWidth(label)+4,onPress:()=>switchAccount($,member,apiOn?"subscription":"api")},apiOn?<Text bold color="white">
                            {label}
                          </Text>:<Text bold dimColor>
                            {label}
                          </Text>)}
                    </Box>
                    {Svg!==void 0&&<Box position="absolute"top={1}right={0}display="none"hover={{display:"flex"}}flexDirection="column"minWidth={Math.min(API_TIP_WIDTH,Math.ceil(cellWidth(tip)*.85)+2)}{...tipLook()}>
                        <Text>{tip}</Text>
                        {!billing.hasKey&&<Text size="footnote"dimColor>
                            {fill("No API key found: set the Windows environment variable {0}, then click again",billing.keyName)}
                          </Text>}
                      </Box>}
                  </Box>})()}
            <Button key={`settings-${member.id}`}label={fill(settingsOpen?"Settings ▴":"Settings ▾")}dimColor onPress={()=>toggleSettings($,member.id)}/>
            {}
            {member.power===void 0?snap?.canPower===true&&<Button key={`power-off-${member.id}`}label={fill("Off")}dimColor onPress={()=>void setPower($,member.id,false)}/>:<Button key={`power-on-${member.id}`}label={fill("On")}onPress={()=>void setPower($,member.id,true)}/>}
          </Box>
          {}
          {statusTip(cardStatusScope(member.id),statusTipText(member,elapsed),cellWidth(member.label)+1+cardStatusCells+1)}
        </Box>;return<Box flexDirection="column-reverse"{...framed?{borderStyle:"round",borderColor:color,paddingX:1}:{}}>
          <Box flexDirection="column">
            {}
            {usageOpenFor===member.id&&Svg===void 0&&usageDetail(member)}
            {}
            {}
            <Box flexDirection="row"columnGap={1}alignItems={settingsOpen?"flex-end":"center"}>
              {!settingsOpen&&<Box key={`summary-${member.id}`}flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center"flexGrow={1}flexShrink={1}>
                  {roleLabel!==void 0&&<Text color={colorOf(member.id)}size="footnote">
                      {tightDots(roleLabel)}
                    </Text>}
                  {summaryText!==""&&<Text dimColor size="footnote">
                      {roleLabel!==void 0?"· ":""}
                      {summaryText}
                    </Text>}
                  {!isConnected(member)&&connectControl}
                </Box>}
              {settingsOpen&&<Box flexDirection="column"alignItems="flex-start"flexGrow={1}flexShrink={1}>
                  {(member.roles??[]).length>0&&<Select key={`role-${member.id}`}label={fill("Role ")}options={engineChoices(member.roles)}value={member.role??"none"}onSelect={value=>void configure($,member.id,{role:value},++pressSeq)}/>}
                  {isConnected(member)?<Box flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
                      <Select key={`model-${member.id}`}label={fill("Model ")}options={models}value={member.model??models[0]?.value}onSelect={value=>void configure($,member.id,{model:value},++pressSeq)}/>
                      {efforts.length>0&&<Select key={`effort-${member.id}`}options={efforts}value={member.effort??efforts[0]?.value}onSelect={value=>void configure($,member.id,{effort:value},++pressSeq)}/>}
                      {}
                      {member.fast!==void 0&&(Svg!==void 0?pressBox({key:`fast-box-${member.id}`,paddingX:"xs"},{key:member.fast.on?`fast-off-${member.id}`:`fast-on-${member.id}`,cells:2,onPress:()=>void configure($,member.id,{fast:member.fast?.on!==true},++pressSeq)},<Svg source={fastSvg(member.fast.on,color,`${member.fast.label}${member.fast.note?` (${member.fast.note})`:""}`)}alt={member.fast.label}width={FAST_PX}height={FAST_PX}/>):<Button key={member.fast.on?`fast-off-${member.id}`:`fast-on-${member.id}`}plain onPress={()=>void configure($,member.id,{fast:member.fast?.on!==true},++pressSeq)}>
                            {member.fast.on?<Text color={color}>{FAST_GLYPH}</Text>:<Text dimColor>{FAST_GLYPH}</Text>}
                          </Button>)}
                    </Box>:connectControl}
                  {(member.permissions??[]).length>0&&<Select key={`permission-${member.id}`}label={fill("Permission ")}options={engineChoices(member.permissions)}value={member.permission??member.permissions?.[0]?.value}onSelect={value=>void configure($,member.id,{permission:value},++pressSeq)}/>}
                </Box>}
              {(member.current!==void 0||member.power===void 0)&&<Box flexDirection="row"columnGap={1}alignItems="center"flexShrink={0}>
                  {member.current!==void 0&&<Button key={`cancel-${member.id}`}label={fill("Stop")}onPress={()=>void stopMember($,member.id)}/>}
                  {}
                  {member.power===void 0&&(directOpen?<Button key={`direct-close-${member.id}`}label={fill("Ask directly ▴")}onPress={()=>toggleDirect($,void 0)}/>:<Button key={`direct-open-${member.id}`}label={fill("Ask directly ▾")}onPress={()=>toggleDirect($,member.id)}/>)}
                </Box>}
            </Box>
            {member.power==="stopping"&&<Text color={APPROVAL_COLOR}>{fill("Turning off · stops after its current work (takes no new work). Click Stop to stop now")}</Text>}
            {}
            {directOpen&&<Box key={`direct-${member.id}`}flexDirection="column"rowGap={1}>
                <Select key={`direct-kind-${member.id}`}label={fill("Type ")}options={[{value:"ask",label:fill("Question (read-only)")},{value:"assign",label:fill("Task (edits files)")}]}value={directKind}onSelect={value=>{directKinds.set(member.id,value==="assign"?"assign":"ask");redraw($)}}/>
                {}
                <Box flexDirection="column"alignItems="stretch"width="100%">
                  <Input key={`direct-input-${member.id}-${directCount}`}placeholder={fill("Message to {0} (Enter to send · Shift+Enter for a new line)",member.label)}submitLabel={fill("Send")}rows={directRows(directDrafts.get(member.id))}onInput={value=>{const before=directRows(directDrafts.get(member.id));directDrafts.set(member.id,value);if(directRows(value)!==before)redraw($)}}onSubmit={value=>void sendDirect($,member.id,value)}/>
                </Box>
                {chat!==void 0&&directResult(chat,chatAsk)}
              </Box>}
            {}
            {member.limits!==void 0&&!member.limits.unlimited&&(exhaustedNow(member.limits,now)||member.limits.error!==void 0||limitWindows.length===0)&&<Text color={limitsColor(member.limits,now)}dimColor={limitsColor(member.limits,now)===void 0}>
                {fill("Limit: {0}",limitsLine(member.limits,now))}
              </Text>}
            {}
            {member.current!==void 0&&!shownBelow&&questionBubble(`live-${member.current.askId}`,member.id,member.current.kind,member.current.from,liveAsk?.question??member.current.question,liveAsk)}
            {cards2.length>0&&<Text color={APPROVAL_COLOR}>{fill("{0} waiting for approval (card at the top of the panel)",cards2.length)}</Text>}
            {member.activity!==void 0&&<Text size="footnote"dimColor>
                {fill("Now:")} {monoPaths(clip(drawable(trEngine(member.activity)),200))}
              </Text>}
            {member.current?.thought!==void 0&&member.current.thought!==""&&<Text size="footnote"dimColor>
                {fill("Thinking: {0}",clipTail(drawable(member.current.thought).replace(/\s+/g," "),300))}
              </Text>}
            {member.current!==void 0&&!shownBelow&&member.current.text.trim()!==""&&<Markdown text={`${codePaths(previewOf(member.current.text.trim()).shown)} …`}/>}
            {}
            {(member.signIn??member.detail)!==void 0&&<Text color={member.signIn!==void 0||member.status==="error"?"red":APPROVAL_COLOR}>{clip(member.signIn??member.detail??"",300)}</Text>}
          </Box>
          {cardHeader}
        </Box>};const monoPaths=text=>pathParts(text).map(part=>part.path?<Text mono>{part.text}</Text>:part.text);const questionBubble=(key,member,kind,from,question,ask)=>{const isWork=kind==="assign";const cut=ask!==void 0&&clippedField(ask,"question");const line=questionLine(question);const long=line.long||cut;const isOpen=long&&openQuestions.has(key);const full=isOpen&&ask?fullOf(ask,"question"):question;const note=isOpen&&ask&&cut?detailNote(ask,"question"):void 0;return<Box alignSelf="flex-start"flexDirection="column"backgroundColor={BUBBLE}borderStyle="round"borderColor={BUBBLE}paddingX="sm"paddingY="xs">
          <Text size="caption"{...isWork?{color:APPROVAL_COLOR}:{dimColor:true}}>
            {fill(isWork?"Task":"Question")}
            {from?` · ${FROM[from]??from}`:""} → {labelOf(member)}
          </Text>
          {isOpen?<Markdown text={codePaths(full.trim())}/>:<Text>{monoPaths(line.long||!cut?line.text:`${line.text}…`)}</Text>}
          {note!==void 0&&<Text size="caption"dimColor>
              {note}
            </Text>}
          {long&&pressBox({key:`question-box-${key}`,alignSelf:"flex-start"},{key:`question-${key}`,cells:cellWidth(fill("Show full question")),onPress:()=>toggleOpen($,openQuestions,key,ask,"question"),spread:[1,1]},<Text size="caption"dimColor>
                {fill(isOpen?"Collapse question":"Show full question")}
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
        </Text>;if(full===""){if(cut&&ask)return<Text dimColor>{fill("(Answer of {0} characters: click More to load it)",countText(lengthOf(ask,"reply")))}</Text>;return<Text dimColor>{running?"…":fill("(Empty answer: the agent sent no text)")}</Text>}const preview=previewOf(full);const text=open||preview.hidden===0?full:preview.shown;const more=!open&&cut&&preview.hidden===0&&!running?" …":"";const body=<Markdown text={`${codePaths(text)}${running||open&&ask!==void 0&&cutNow(ask,"reply")?" …":more}`}/>;return noteLine?<Box flexDirection="column">
          {body}
          {noteLine}
        </Box>:body};const moreButton=(key,reply,member,ask)=>{const shown=reply.trim();const preview=previewOf(shown);const hidden=ask!==void 0&&clippedField(ask,"reply")?Math.max(preview.hidden,lengthOf(ask,"reply")-(shown.length-preview.hidden)):preview.hidden;if(hidden<=0)return void 0;const text=openAnswers.has(key)?fill("Collapse answer"):fill("More · {0} more characters",countText(hidden));return pressBox({key:`more-box-${key}`,alignSelf:"flex-start"},{key:`more-${key}`,cells:cellWidth(text),onPress:()=>toggleOpen($,openAnswers,key,ask,"reply"),spread:[1,1]},<Text size="footnote"color={colorOf(member)}>
          {text}
        </Text>)};const fileList=(files,max)=>[...files.slice(0,max).flatMap((file,index)=>[index>0?", ":"",<Text mono>{drawable(file.path)}</Text>,` (${file.label})`]),files.length>max?` ${fill("and {0} more",files.length-max)}`:""];const toolFailureSummary=(failures,prefix="")=>{const count=failures?.reduce((sum,failure)=>sum+failure.count,0)??0;if(count===0)return void 0;return<Text size="footnote"color={APPROVAL_COLOR}dimColor={false}>
          {prefix}
          {toolFailuresText(count)}
        </Text>};const toolFailureDetails=failures=>{if(!failures?.length)return void 0;const shown=failures.slice(0,3);const remaining=failures.length-shown.length;return<Box flexDirection="column">
          {shown.map(({tool,error,count},index)=><Text key={`tool-failure-${index}`}size="footnote"dimColor>
              · {tool}{count>1?` ×${count}`:""}: {clip(error,120)}
            </Text>)}
          {remaining>0&&<Text size="footnote"dimColor>{fill("{0} more kinds (all in the result and the log)",remaining)}</Text>}
        </Box>};const directResult=(chat,ask)=>{const state=chat.error?fill("Not sent"):!ask?fill("Sending"):ask.error?fill("Error"):ask.stopReason?fill("Done · {0}",fill("{0}s",((ask.ms??0)/1e3).toFixed(1))):fill("Answering");const running=ask!==void 0&&ask.error===void 0&&ask.stopReason===void 0;const folder=ask?.folderChanges??[];const key=`direct-${chat.id}`;if(ask!==void 0&&openAnswers.has(key))keepDetailFresh($,ask);return<Box key={`direct-result-${chat.id}`}flexDirection="column"rowGap="sm">
          {questionBubble(key,chat.member,chat.kind,chat.via,chat.text)}
          {answerHead(chat.member,[state],chat.error!==void 0||ask?.error!==void 0?"error":running?"working":"done")}
          {chat.error!==void 0&&<Text color="red">{clip(chat.error,300)}</Text>}
          {ask?.error!==void 0&&<Text color="red">{clip(ask.error,300)}</Text>}
          {ask!==void 0&&ask.error===void 0&&answerBody(key,ask.reply,running,ask)}
          {ask!==void 0&&ask.error===void 0&&moreButton(key,ask.reply,chat.member,ask)}
          {chat.kind==="assign"&&folder.length>0&&<Text size="footnote"dimColor>
              {fill("Changed files:")} {fileList(folder.map(change=>({path:change.path,label:folderLabel(change)})),10)}
            </Text>}
          {chat.kind==="assign"&&ask?.stopReason!==void 0&&nestedLine(ask)!==""&&<Text size="footnote"dimColor>
              {nestedLine(ask)}
            </Text>}
          {toolFailureSummary(ask?.failures)}
          {toolFailureDetails(ask?.failures)}
        </Box>};const askBox=ask=>{const running=ask.error===void 0&&ask.stopReason===void 0;const state=ask.error?fill("Error"):ask.stopReason?STOP[ask.stopReason]??ask.stopReason:fill("Answering");const seconds=ask.ms!==void 0?fill("{0}s",(ask.ms/1e3).toFixed(1)):"";const settings=[ask.model,ask.effort].filter(Boolean).join(" · ");const isWork=ask.kind==="assign";const hasWorkSummary=isWork&&ask.stopReason!==void 0;const key=`ask-${ask.askId}`;const files=ask.folderChanges?ask.folderChanges.map(change=>({path:change.path,label:folderLabel(change)})):(ask.changes??[]).map(change=>({path:change.path,label:CHANGE[change.change]}));const approvals=(ask.approvals??[]).map(item=>`${trEngine(item.decision)}(${BY[item.by]})`).join(", ")||fill("None");const thoughtLength=ask.stopReason!==void 0?lengthOf(ask,"thought"):0;const thoughtOpen=thoughtLength>0&&openThoughts.has(ask.askId);const thought=thoughtOpen?fullOf(ask,"thought"):"";if(openAnswers.has(key)||openQuestions.has(key)||thoughtOpen)keepDetailFresh($,ask);const more=ask.error===void 0?moreButton(key,ask.reply,ask.member,ask):void 0;const armed=armedRevert!==void 0&&armedRevert.work===ask.askId&&now-armedRevert.at<=REVERT_WINDOW_MS?armedRevert:void 0;const confirmRow=(kind,at,question)=><Box flexDirection="column">
          <Text color={APPROVAL_COLOR}>{question}</Text>
          <Box flexDirection="row"columnGap={1}flexWrap="wrap">
            <Button key={`${kind}-${ask.askId}-send-${at}`}label={fill("Send")}onPress={()=>void sendRevert($)}/>
            <Button key={`${kind}-${ask.askId}-back-${at}`}label={fill("Back")}onPress={()=>disarmRevert($)}/>
          </Box>
        </Box>;const revertRow=!isWork||snap?.lock!==void 0||sendingRevert?void 0:ask.revertedAt!==void 0?snap?.undoable?.work===ask.askId?armed?.kind==="undo"?confirmRow("undo",armed.at,fill("Undo the revert? (Only the reverted files go back to just before the revert. Files changed again since then stay as they are)")):<Button key={`undo-${ask.askId}`}label={fill("Undo revert")}onPress={()=>void armRevert($,"undo",ask.askId)}/>:void 0:ask.checkpoint!==void 0?armed?.kind==="revert"?confirmRow("revert",armed.at,fill("Revert the files task #{0} changed? Files changed again since then and files of unknown source stay as they are.{1}",ask.askId,nestedLine(ask)!==""?fill(" Changes inside nested Git repositories stay too."):"")):<Button key={`revert-${ask.askId}`}label={fill("Revert task #{0}",ask.askId)}onPress={()=>void armRevert($,"revert",ask.askId)}/>:void 0;return<Box flexDirection="column"rowGap="sm">
          {questionBubble(key,ask.member,ask.kind,ask.from,ask.question,ask)}
          {answerHead(ask.member,[seconds,state],ask.error!==void 0?"error":running?"working":"done",settings)}
          {ask.error!==void 0&&<Text color="red">{clip(ask.error,300)}</Text>}
          {ask.error===void 0&&answerBody(key,ask.reply,running,ask)}
          {hasWorkSummary&&<Text size="footnote"dimColor>
              {files.length===0?fill("No changed files"):fill("Changed files {0}: ",files.length)}
              {fileList(files,6)}
              {fill(" · commands {0} · approvals {1}",ask.commandCount??ask.commands?.length??0,approvals)}
              {toolFailureSummary(ask.failures," · ")}
            </Text>}
          {hasWorkSummary&&nestedLine(ask)!==""&&<Text size="footnote"dimColor>
              {nestedLine(ask)}
            </Text>}
          {!hasWorkSummary&&toolFailureSummary(ask.failures)}
          {toolFailureDetails(ask.failures)}
          {ask.revertedAt!==void 0&&<Text color={APPROVAL_COLOR}>
              {ask.revertCounts?revertedFilesText(ask.revertCounts.applied,ask.revertCounts.skipped>0?fill(" (skipped {0}; the reasons are in the result)",ask.revertCounts.skipped):""):fill("Reverted · back to the state before this task")}
            </Text>}
          {(more!==void 0||thoughtLength>0)&&<Box flexDirection="row"columnGap="md"flexWrap="wrap">
              {more}
              {thoughtLength>0&&pressBox({key:`thought-box-${ask.askId}`,alignSelf:"flex-start"},{key:`thought-${ask.askId}`,cells:cellWidth(fill("Show thinking · {0} characters",countText(thoughtLength))),onPress:()=>toggleThought($,ask.askId,ask),spread:[1,1]},<Text size="footnote"dimColor>
                    {thoughtOpen?fill("Collapse thinking"):fill("Show thinking · {0} characters",countText(thoughtLength))}
                  </Text>)}
            </Box>}
          {thoughtOpen&&<Box paddingLeft="sm"flexDirection="column">
              {thought!==""&&<Markdown dimColor text={codePaths(thought)}/>}
              {clippedField(ask,"thought")&&detailNote(ask,"thought")!==void 0&&<Text size="caption"dimColor>
                  {detailNote(ask,"thought")}
                </Text>}
            </Box>}
          {revertRow}
        </Box>};const discussionBox=d=>{const round=d.rounds.at(-1);const roundText=round?`Round ${round.index}/${Math.max(d.plannedRounds,round.index)}`:fill("Not started");const state=fill(d.status==="running"?"Waiting for agent answers":d.status==="decided"?"Summarized":round?"Waiting for the next round or the summary":"Started");const waitingFor=d.status==="running"&&round?d.members.filter(id=>!round.opinions.some(item=>item.speaker===id)):[];const forUser=(d.decision?.forUser??[]).map(item=>item.trim()).filter(Boolean);return<Box key={`discussion-${d.id}`}flexDirection="column"borderStyle="round"borderColor={COLORS.claude}paddingX={1}>
          <Box flexDirection="row"columnGap={1}flexWrap="wrap">
            <Text bold color={COLORS.claude}>
              {fill("Discussion {0}",d.id)}
            </Text>
            <Text dimColor>
              · {roundText} · {state}
            </Text>
          </Box>
          <Text dimColor>
            {fill("Topic.")} {clip(topicLine(d.topic),160)}
          </Text>
          {(round?.opinions??[]).map(opinion=><Box key={`discussion-${d.id}-${round?.index}-${opinion.speaker}`}flexDirection="column">
              <Text bold color={COLORS[opinion.speaker]}>
                {opinion.label}
                {opinion.ms!==void 0&&opinion.speaker!=="claude"?` · ${fill("{0}s",(opinion.ms/1e3).toFixed(1))}`:""}
                {opinion.error?` · ${fill("No answer")}`:""}
              </Text>
              {}
              {opinion.error?<Text color="red">{clip(opinion.error,200)}</Text>:<Text>{answerSummary(opinion.text,DIGEST_LINE)||fill("(Empty answer)")}</Text>}
            </Box>)}
          {waitingFor.map(id=><Text key={`discussion-${d.id}-waiting-${id}`}dimColor>
              {fill("{0} · waiting for the answer…",labelOf(id))}
            </Text>)}
          {d.decision!==void 0&&<Text bold>
              {fill("Summary → {0}",d.decision.file)} · {fill("agreed {0}",d.decision.agreements.filter(item=>item.trim()).length)} · {fill("open issues")}{" "}
              {d.decision.disputes.filter(item=>item.trim()).length}
            </Text>}
          {forUser.map((item,index)=><Text key={`discussion-${d.id}-for-user-${index}`}color={APPROVAL_COLOR}>
              {fill("To decide.")} {clip(item,160)}
            </Text>)}
        </Box>};const relayBox=r=>{const state=r.status==="running"?fill("Turn {0} running",r.turns.length+1):r.status==="done"?fill("Done (DONE)"):r.turns.length===0?fill("Started"):fill("Stopped · {0}",r.stop?.detail??"");const recent=r.turns.slice(-3);return<Box key={`relay-${r.id}`}flexDirection="column"borderStyle="round"borderColor={COLORS.claude}paddingX={1}>
          <Box flexDirection="row"columnGap={1}flexWrap="wrap">
            <Text bold color={COLORS.claude}>
              {fill("Relay {0}",r.id)}
            </Text>
            <Text dimColor>· {clip(state,160)}</Text>
          </Box>
          <Text dimColor>
            {fill("Task.")} {clip(r.task,160)}
          </Text>
          {r.order!==void 0&&<Text dimColor>{fill("Order: {0}",r.order.map(speakerLabel).join(" → "))}</Text>}
          {r.turns.length>recent.length&&<Text dimColor>{earlierTurnsText(r.turns.length-recent.length)}</Text>}
          {recent.map(turn=><Box key={`relay-${r.id}-${turn.index}`}flexDirection="column">
              <Text bold color={COLORS[turn.speaker]}>
                {fill("Turn {0} · {1}",turn.index,turn.speaker==="claude"?fill("Claude (note)"):turn.label)}
                {handoffOf(turn)}
              </Text>
              {}
              {turn.error?<Text color="red">{clip(turn.error,200)}</Text>:<Text>{answerSummary(turn.text,DIGEST_LINE)||fill("(Empty answer)")}</Text>}
            </Box>)}
        </Box>};const pipelineBox=p=>{const active=!["done","failed","stopped"].includes(p.status);const bar=p.stages.map(stage2=>`${trEngine(stage2.title)}${stage2.status==="done"?" ✓":stage2.id===p.current&&active?" ●":""}`).join(" → ");const stage=p.stages.find(item=>item.id===p.current);const waiting=claude.away?p.status==="approval"?fill(" · approve below or say what to fix"):p.status==="verify"?fill(" · run the verify command below"):"":p.status==="approval"?fill(" · Claude asks for approval in the chat"):p.status==="verify"?fill(" · Claude runs the verify command ({0})",String(p.verify)):"";const verdict=p.review===void 0?"":p.review.verdict==="pass"?"PASS":p.review.verdict==="fail"?`FAIL${p.review.reason?` — ${clip(p.review.reason,120)}`:""}`:fill("No verdict");return<Box key={`pipeline-${p.id}`}flexDirection="column"borderStyle="round"borderColor={COLORS.claude}paddingX={1}>
          <Box flexDirection="row"columnGap={1}flexWrap="wrap">
            <Text bold color={COLORS.claude}>
              {fill("Pipeline {0}",p.id)}
            </Text>
            <Text dimColor>· {PIPELINE_STATUS[p.status]}</Text>
          </Box>
          <Text dimColor>
            {fill("Task.")} {clip(p.task.split(/\r?\n/)[0]??"",160)}
          </Text>
          <Text>{bar}</Text>
          {active&&stage!==void 0&&<Text dimColor>
              {fill("Now: {0}",`${trEngine(stage.title)} · ${speakerLabel(stage.owner)}`)}
              {stage.attempts>1?` · ${fill("attempt {0}",stage.attempts)}`:""}
              {waiting}
            </Text>}
          {p.review!==void 0&&<Text color={p.review.verdict==="pass"?"#2E9E5B":APPROVAL_COLOR}>{fill("Review #{0}: {1}",p.review.attempt,verdict)}</Text>}
          {p.lastVerify!==void 0&&<Text color={p.lastVerify.passed?"#2E9E5B":"red"}>{fill("Verify command: {0}",fill(p.lastVerify.passed?"Passed":"Failed"))}</Text>}
          {p.retries>0&&<Text color={APPROVAL_COLOR}>{fill("Retry {0}/{1} after a failed verify",p.retries,p.maxRetries)}</Text>}
          {p.error!==void 0&&<Text color="red">{clip(p.error,200)}</Text>}
          {claude.away&&active&&pipelineControls(p)}
        </Box>};const pipelineControls=p=>{const stage=p.stages.find(item=>item.id===p.current);if(!stage)return null;const ownerOut=stage.owner==="claude"||exhaustedNow(snap?.members.find(member=>member.id===stage.owner)?.limits,now);const rotateButtons=(p.status==="ready"||p.status==="claude")&&ownerOut?paneRotation(stage.id,stage.owner,now,selfReviewer(p,stage.id)).map(id=><Button key={`pipe-rotate-${id}`}label={fill("Hand over to {0}",labelOf(id))}onPress={()=>void pipeAction($,"rotate",{to:id},fill("Hand over to {0}",labelOf(id)))}/>):[];const armed=armedVerify!==void 0&&now-armedVerify.at<=REVERT_WINDOW_MS?armedVerify:void 0;return<Box flexDirection="column">
          {ownerOut&&(p.status==="ready"||p.status==="claude")&&<Text color={APPROVAL_COLOR}>
              {fill("The {0} owner ({1}) cannot work now. Choose an agent to take over the role{2}",trEngine(stage.title),speakerLabel(stage.owner),rotateButtons.length===0?fill(" (no agent can take it over)"):"")}
            </Text>}
          {rotateButtons.length>0&&<Box flexDirection="row"columnGap={1}flexWrap="wrap">
              {rotateButtons}
            </Box>}
          {p.status==="ready"&&!ownerOut&&<Button key="pipe-run"label={fill("Run the next stage ({0} · {1})",trEngine(stage.title),speakerLabel(stage.owner))}onPress={()=>void pipeAction($,"run",{},fill("Run the next stage"))}/>}
          {p.status==="approval"&&<Box flexDirection="column">
              <Button key="pipe-approve"label={fill("Approve {0}",trEngine(stage.title))}onPress={()=>void pipeAction($,"approve",{},fill("Approve {0}",trEngine(stage.title)))}/>
              <Input key={`pipe-redo-${redoCount}`}placeholder={fill("Write what to fix and press Enter (redo)")}submitLabel={fill("Redo")}onSubmit={value=>{if(value.trim())void pipeAction($,"redo",{text:value},fill("Redo"))}}/>
            </Box>}
          {p.status==="verify"&&(armed?<Box flexDirection="column">
                <Text color={APPROVAL_COLOR}>{fill("Run this command in this folder? {0}",String(p.verify))}</Text>
                <Box flexDirection="row"columnGap={1}flexWrap="wrap">
                  <Button key={`pipe-verify-send-${armed.at}`}label={fill("Send")}onPress={()=>void sendVerify($)}/>
                  <Button key={`pipe-verify-back-${armed.at}`}label={fill("Back")}onPress={()=>disarmVerify($)}/>
                </Box>
              </Box>:<Button key="pipe-verify"label={fill("Run verify command: {0}",clip(String(p.verify),60))}onPress={()=>void armVerify($)}/>)}
        </Box>};const lock=snap.lock;const cards=snap.approvals??[];const lockLine=lock!==void 0&&<Text color={APPROVAL_COLOR}>{fill("File task running: {0} · {1} (other file tasks in this session wait until it ends)",lock.member!==void 0?labelOf(lock.member):lock.label??"",elapsedText(now-lock.startedAt))}</Text>;const elsewhere=snap.elsewhere??[];const elsewhereLine=elsewhere.length>0&&<Text color={APPROVAL_COLOR}>
        {fill("This folder is also open in {0}. The engines are separate and don't see each other's file tasks or reverts, so don't edit the same file at the same time",elsewhere.join(" · "))}
      </Text>;const nextSession=snap.nextSession;const nextLine=nextSession!==void 0&&<Box flexDirection="row"columnGap={1}flexWrap="wrap">
        <Text color={APPROVAL_COLOR}>{fill("Next session only: {0}",nextSessionText(nextSession))}</Text>
        <Button key="next-clear"label={fill("Clear")}onPress={()=>void clearNextSession($)}/>
      </Box>;const pastAsks=snap?.past??[];const historyError=snap?.history?.error;const historyWarning=historyError?<Text dimColor>{fill("Couldn't save the history: {0}",clip(historyError.replace(/\s+/g," ").trim(),300))}</Text>:void 0;const togglePastRead=(values,key,ask,field)=>{if(values.has(key))values.delete(key);else{values.add(key);if(ask&&field==="commands")void loadDetail($,ask,{commands:true});else if(ask&&field&&field!=="commands"&&clippedField(ask,field))void loadDetail($,ask)}redraw($)};const shortText=(text,max,cut)=>text.length>max?`${text.slice(0,max)}…`:cut?`${text}…`:text;const pastAskBox=ask=>{const key=`past-${ask.askId}`;const questionOpen=openQuestions.has(key);const answerOpen=openAnswers.has(key);const thoughtOpen=pastOpenThoughts.has(key);const commandsOpen=openCommands.has(key);const questionLimit=300;const questionCut=clippedField(ask,"question");const replyCut=clippedField(ask,"reply");const thoughtCut=clippedField(ask,"thought");const reply=ask.reply.trim();const thoughtLength=lengthOf(ask,"thought");const thought=thoughtOpen?fullOf(ask,"thought"):"";const commandCount=ask.commandCount??ask.commands?.length??0;const commands=ask.commands?.map(command=>command.command)??detailOf(ask)?.commands;const note=(field,shown)=>{const line=shown?detailNote(ask,field):void 0;return line!==void 0?<Text size="caption"dimColor>{line}</Text>:void 0};const duration=ask.ms===void 0?fill("Duration not recorded"):fill("{0}s",(ask.ms/1e3).toFixed(1));const files=ask.folderChanges!==void 0?ask.folderChanges.map(file=>`${file.path} · ${fill(file.state==="added"?"Added":file.state==="deleted"?"Deleted":"Modified")}`):(ask.changes??[]).map(file=>file.path);const preview=previewOf(reply);const answerHidden=preview.hidden>0||replyCut;const answerNode=reply===""&&!replyCut?<Text dimColor>{fill(ask.interrupted?"The app closed before the whole answer arrived.":"(Empty answer)")}</Text>:answerOpen?<Markdown text={codePaths(fullOf(ask,"reply").trim())}/>:reply===""?<Text dimColor>{fill("(Answer of {0} characters)",countText(lengthOf(ask,"reply")))}</Text>:<Markdown text={`${codePaths(preview.shown)}${replyCut&&preview.hidden===0?" …":""}`}/>;return<Box key={key}flexDirection="column"rowGap={1}borderStyle="round"paddingX={1}>
          <Box flexDirection="row"columnGap={1}alignItems="center">
            <Text bold color={COLORS[ask.member]??COLORS.claude}>
              {labelOf(ask.member)}
            </Text>
            <Text dimColor>{fill(ask.kind==="assign"?"Task":"Question")}</Text>
          </Box>
          <Text dimColor>{questionOpen?fullOf(ask,"question"):shortText(ask.question,questionLimit,questionCut)}</Text>
          {note("question",questionOpen&&questionCut)}
          {(ask.question.length>questionLimit||questionCut)&&<Button key={`${key}-question`}label={fill(questionOpen?"Collapse question":"Show full question")}onPress={()=>togglePastRead(openQuestions,key,ask,"question")}/>}
          <Text dimColor>
            {fill("Answer")} · {pastTimestamp(ask.startedAt)} · {duration}
            {!ask.interrupted&&ask.stopReason?` · ${STOP[ask.stopReason]??ask.stopReason}`:""}
          </Text>
          {ask.interrupted&&<Text color={APPROVAL_COLOR}>{fill("Interrupted: the app closed")}</Text>}
          {ask.error&&<Text color="red">{ask.error}</Text>}
          {answerNode}
          {note("reply",answerOpen&&replyCut)}
          {reply.length>0&&ask.interrupted&&<Text dimColor>{fill("↑ Only this much was kept.")}</Text>}
          {ask.kind!=="assign"&&toolFailureSummary(ask.failures)}
          {ask.kind!=="assign"&&toolFailureDetails(ask.failures)}
          {answerHidden&&<Button key={`${key}-answer`}label={fill(answerOpen?"Collapse answer":"More")}onPress={()=>togglePastRead(openAnswers,key,ask,"reply")}/>}
          {thoughtLength>0&&<Box flexDirection="column">
              <Button key={`${key}-thought`}label={thoughtOpen?fill("Collapse thinking"):fill("Show thinking · {0} characters",countText(thoughtLength))}onPress={()=>togglePastRead(pastOpenThoughts,key,ask,"thought")}/>
              {thought!==""&&<Markdown dimColor text={codePaths(thought)}/>}
              {note("thought",thoughtOpen&&thoughtCut)}
            </Box>}
          {ask.kind==="assign"&&<Box flexDirection="column">
              <Text dimColor>{fill(ask.folderChanges===void 0?"Changed files (reported by the agent)":"Changed files (found in the folder)")}</Text>
              <Text dimColor>{files.length>0?files.join("\n"):fill("None")}</Text>
              {nestedLine(ask)!==""&&<Text dimColor>{nestedLine(ask)}</Text>}
              {ask.checkpointError&&<Text dimColor>{fill("Couldn't check the folder changes: {0}",ask.checkpointError)}</Text>}
              {commandCount>0?<Box flexDirection="column">
                  <Text dimColor>
                    {commandsRunText(countText(commandCount))}
                    {toolFailureSummary(ask.failures," · ")}
                  </Text>
                  <Button key={`${key}-commands`}label={fill(commandsOpen?"Collapse commands":"Show commands")}onPress={()=>togglePastRead(openCommands,key,ask,ask.commands?void 0:"commands")}/>
                  {commandsOpen&&commands!==void 0&&<Text dimColor>{commands.join("\n")}</Text>}
                  {note("commands",commandsOpen&&ask.commands===void 0)}
                </Box>:toolFailureSummary(ask.failures)}
              {toolFailureDetails(ask.failures)}
            </Box>}
          {ask.revertedAt!==void 0&&<Text color={APPROVAL_COLOR}>{fill("Reverted")}</Text>}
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
            {kind==="assign"?fill("Task"):"Q"}. {question}
          </Text>
          <Text{...tone==="error"?{color:"red"}:tone==="dim"?{dimColor:true}:{}}>→ {answer}</Text>
        </Box>
      </Box>;const questionRowText=ask=>ask.question.trim()===""?lineOf(ask,"question",70):questionSummary(ask.question);const pastAskLine=ask=>{const reply=ask.reply.trim();const duration=ask.ms===void 0?fill("Duration not recorded"):fill("{0}s",(ask.ms/1e3).toFixed(1));const state=ask.interrupted?fill("Interrupted: the app closed"):STOP[ask.stopReason??""]??ask.stopReason??"";const summary=reply!==""?answerSummary(reply):"";const answer=summary||lineOf(ask,"reply",80)||(ask.interrupted?fill("The app closed before the whole answer arrived."):ask.error??fill("(Empty answer)"));const tone=summary!==""?"plain":ask.error!==void 0&&!ask.interrupted?"error":"dim";return<Box key={`past-${ask.askId}`}flexDirection="column">
          {summaryRow(`past-row-${ask.askId}`,ask.member,`${pastTimestamp(ask.startedAt)} · ${duration}${state?` · ${state}`:""}`,ask.kind,questionRowText(ask),answer,tone,toolFailureSummary(ask.failures))}
          {ask.interrupted&&reply!==""&&<Text dimColor>{fill("↑ Only this much was kept.")}</Text>}
          {ask.revertedAt!==void 0&&<Text color={APPROVAL_COLOR}>{fill("Reverted")}</Text>}
        </Box>};const pastSection=(area,current,member,compact=false)=>{const own=member===void 0?pastAsks:pastAsks.filter(ask=>ask.member===member);if(own.length===0)return void 0;const initial=compact?5:3;const hasCurrent=current.length>0;let view=pastSections.get(area);if(!view||view.hasCurrent!==hasCurrent){view={open:!hasCurrent,limit:initial,hasCurrent};pastSections.set(area,view)}const section=view;const remaining=Math.max(0,own.length-section.limit);const change=(open,limit)=>{pastSections.set(area,{open,limit,hasCurrent});redraw($)};return<Box key={`past-section-${area}`}flexDirection="column"rowGap={1}>
          <Text dimColor>{fill("── Earlier runs ──")}</Text>
          {!section.open?<Button key={`past-${area}-open`}label={fill("▶ Earlier runs ({0})",own.length)}onPress={()=>change(true,initial)}/>:<Box flexDirection="column"rowGap={1}>
              {own.slice(0,section.limit).map(ask=>compact?pastAskLine(ask):pastAskBox(ask))}
              {remaining>0&&<Button key={`past-${area}-more`}label={fill("More ({0} left)",remaining)}onPress={()=>change(true,Math.min(own.length,section.limit+initial))}/>}
              <Button key={`past-${area}-close`}label={fill("Collapse")}onPress={()=>change(false,initial)}/>
            </Box>}
        </Box>};if(layout==="tabs"){const roleOf=member=>{const label=member.role&&member.role!=="none"?member.roles?.find(choice=>choice.value===member.role)?.label:void 0;return label!==void 0?trEngine(label):void 0};const chipOf=member=>{const waiting=cards.filter(card=>card.member===member.id).length;if(waiting>0)return{text:fill("⚠ Approval {0}",waiting),color:APPROVAL_COLOR};if(member.power==="off")return{text:fill("Off"),color:"gray"};if(member.power==="stopping")return{text:fill("● Turning off"),color:APPROVAL_COLOR};if(isBusy(member))return{text:`● ${STATUS[member.status].label}`,color:STATUS[member.status].color};if(member.signIn!==void 0)return{text:fill("● Sign-in needed"),color:SIGN_IN_STATUS.color};if(member.status==="error")return{text:fill("● Error"),color:"red"};return void 0};const views=[{id:"all",label:fill("All"),color:COLORS.claude??"#D97757",chip:void 0},...snap.members.map(member=>({id:member.id,label:member.label,color:COLORS[member.id]??COLORS.claude??"#D97757",chip:chipOf(member)}))];const chosen=views.find(item=>item.id===tabView)??views[0];const selectedMember=snap.members.find(member=>member.id===chosen?.id);const tabBar=<Box flexDirection="row"columnGap={1}flexWrap="wrap">
          {views.map(item=>{const isOn=item.id===chosen?.id;return pressBox({key:`tab-box-${item.id}`,paddingX:Svg!==void 0?"md":1,...isOn?{backgroundColor:item.color}:{}},{key:`tab-${item.id}`,cells:cellWidth(item.label)+(item.chip?1+cellWidth(item.chip.text):0)+4,onPress:()=>showTab($,item.id)},<Text>
                {isOn?<Text bold color="white">
                    {item.label}
                  </Text>:<Text dimColor>{item.label}</Text>}
                {item.chip?" ":""}
                {item.chip&&<Text color={isOn?"white":item.chip.color}>{item.chip.text}</Text>}
              </Text>)})}
        </Box>;const nameCells=Math.max(0,...snap.members.map(member=>cellWidth(member.label)))+1;const onRoleCells=Math.max(0,...snap.members.filter(member=>member.power!=="off").map(member=>cellWidth(tightDots(roleOf(member)??""))));const roleCells=onRoleCells>0&&snap.members.some(member=>member.power==="off")?Math.max(onRoleCells,cellWidth(fill(OFF_LABEL))):onRoleCells;const roleColumnCells=e.surface==="desktop"?Math.ceil(roleCells*4/5):roleCells+1;const columns=(member,off,tipped=false)=>{const role=roleOf(member);const name=off?<Text bold dimColor>
            {member.label}
          </Text>:<Text bold color={COLORS[member.id]??COLORS.claude}>
            {member.label}
          </Text>;return[pressBox({key:`col-name-${member.id}`,minWidth:nameCells},{key:`name-${member.id}`,cells:nameCells,onPress:()=>showTab($,member.id),spread:[1,0]},name),<Box key={`col-dot-${member.id}`}minWidth={2}alignItems="center"{...tipped?{hover:{backgroundColor:HOVER_JOIN,scope:statusScope(member.id)}}:{}}>
            {}
            {off?Svg===void 0?<Text dimColor>●</Text>:<Svg source={dotSvg("gray",fill(OFF_LABEL),.6)}alt={fill(OFF_LABEL)}width={BLINK_DOT_PX}height={BLINK_DOT_PX}/>:dotOnly(member)}
          </Box>,roleCells>0&&<Box key={`col-role-${member.id}`}minWidth={roleColumnCells}>
              {off?<Text dimColor size="footnote">
                  {fill(OFF_LABEL)}
                </Text>:role!==void 0&&<Text color={colorOf(member.id)}size="footnote">
                    {tightDots(role)}
                  </Text>}
            </Box>]};const memberRow=member=>{const elapsed=member.current?` · ${elapsedText(now-member.current.startedAt)}`:"";if(member.power==="off"){return<Box key={`row-${member.id}`}flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
              {columns(member,true)}
              {roleCells===0&&<Text dimColor>{fill(OFF_LABEL)}</Text>}
              <Box flexGrow={1}/>
              <Button key={`row-power-on-${member.id}`}label={fill("On")}onPress={()=>void setPower($,member.id,true)}/>
            </Box>}const unconnected=!isConnected(member)&&!isBusy(member);const stopping=member.power==="stopping";const status=shownStatus(member);const hasLabel=member.status!=="idle"||status===SIGN_IN_STATUS;const lead=anyBefore=>anyBefore?"· ":"";const inline=Svg===void 0;const tip=statusTipText(member,elapsed);const badgeShift=nameCells+1+2+1+(roleCells>0?roleColumnCells+1:0)-2;const row=<Box key={`row-${member.id}`}flexDirection="row"columnGap={1}flexWrap="wrap"alignItems="center">
            {columns(member,false,!inline)}
            {inline&&hasLabel&&<Text color={status.color}>
                {status.label}
                {elapsed}
              </Text>}
            {inline&&stopping&&<Text color={APPROVAL_COLOR}>
                {lead(hasLabel)}
                {fill("Turning off")}
              </Text>}
            {}
            {inline&&unconnected&&<Text dimColor>
                {lead(hasLabel||stopping)}
                {fill("Not connected")}
              </Text>}
            {usageBadge(member,badgeShift,true)}
            {}
            {!inline&&statusTip(statusScope(member.id),tip,nameCells+1+2+1)}
            {member.current!==void 0&&<Button key={`cancel-${member.id}`}label={fill("Stop")}onPress={()=>void stopMember($,member.id)}/>}
            {}
            {(stopping||snap?.canPower===true)&&<Box flexGrow={1}/>}
            {stopping?<Button key={`row-power-on-${member.id}`}label={fill("On")}onPress={()=>void setPower($,member.id,true)}/>:snap?.canPower===true&&<Button key={`row-power-off-${member.id}`}label={fill("Off")}dimColor onPress={()=>void setPower($,member.id,false)}/>}
          </Box>;if(usageOpenFor!==member.id||Svg!==void 0)return row;return<Box key={`row-box-${member.id}`}flexDirection="column"rowGap="xs">
            {row}
            {usageDetail(member)}
          </Box>};const askLine=ask=>{const done=ask.stopReason!==void 0;const summary=done&&ask.reply.trim()!==""?answerSummary(ask.reply):"";const answer=ask.error!==void 0?fill("Error"):!done?fill("In progress"):summary||lineOf(ask,"reply",80)||fill("(Empty answer)");const state=ask.error!==void 0?fill("Error"):done?STOP[ask.stopReason??""]??ask.stopReason??"":"";return<Box key={`line-${ask.askId}`}flexDirection="column">
            {summaryRow(`line-row-${ask.askId}`,ask.member,`${shortTime(ask.startedAt).slice(6)}${ask.ms!==void 0?` · ${fill("{0}s",(ask.ms/1e3).toFixed(1))}`:""}${state?` · ${state}`:""}`,ask.kind,questionRowText(ask),answer,ask.error!==void 0?"error":summary!==""?"plain":"dim",toolFailureSummary(ask.failures))}
            {ask.revertedAt!==void 0&&<Text color={APPROVAL_COLOR}>{fill("Reverted")}</Text>}
          </Box>};const overview=<Box flexDirection="column"rowGap={1}>
          {}
          <Box flexDirection="column-reverse"rowGap={Svg!==void 0?"sm":1}>
            {[...snap.members].reverse().map(member=>memberRow(member))}
          </Box>
          {(snap.discussion!==void 0||snap.relay!==void 0||snap.pipeline!==void 0)&&<Text bold>{fill("Team activity")}</Text>}
          {snap.discussion!==void 0&&discussionBox(snap.discussion)}
          {snap.relay!==void 0&&relayBox(snap.relay)}
          {snap.pipeline!==void 0&&pipelineBox(snap.pipeline)}
          <Text bold>{fill("Recent questions · tasks (all)")}</Text>
          {historyWarning}
          {snap.minutes!==void 0&&<Text dimColor>{fill("Log: {0}",snap.minutes)}</Text>}
          {snap.asks.length===0&&pastAsks.length===0&&<Text dimColor>{fill("No records yet. Questions and tasks you give agents show up here.")}</Text>}
          {snap.asks.slice(0,10).map(ask=>askLine(ask))}
          {pastSection("all",snap.asks,void 0,true)}
        </Box>;const asks=snap.asks;const memberTab=member=>{const own=asks.filter(ask=>ask.member===member.id).slice(0,8);return<Box flexDirection="column"rowGap={1}>
            {memberBox(member,false)}
            <Text bold>{fill("{0}'s history",member.label)}</Text>
            {historyWarning}
            {own.length===0&&!pastAsks.some(ask=>ask.member===member.id)&&<Text dimColor>{fill("No records yet.")}</Text>}
            {own.length>0&&<Box flexDirection="column"rowGap={1}>{own.map(ask=>askBox(ask))}</Box>}
            {pastSection(`member-${member.id}`,own,member.id)}
          </Box>};return traced(<Box flexDirection="column"rowGap={1}>
          {usageBackdrop}
          {header}
          {cards.map(card=>approvalCard(card))}
          {lockLine}
          {elsewhereLine}
          {nextLine}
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
        {nextLine}
        {}
        <Box flexDirection="column-reverse"rowGap={1}>
          {[...snap.members].reverse().map(member=>memberBox(member))}
        </Box>
        {}
        {snap.discussion!==void 0&&discussionBox(snap.discussion)}
        {snap.relay!==void 0&&relayBox(snap.relay)}
        {snap.pipeline!==void 0&&pipelineBox(snap.pipeline)}
        <Text bold>{fill("Recent questions · tasks")}</Text>
        {historyWarning}
        {snap.minutes!==void 0&&<Text dimColor>{fill("Log: {0}",snap.minutes)}</Text>}
        {snap.asks.length===0&&pastAsks.length===0&&<Text dimColor>{fill("No records yet. Questions and tasks you give agents show up here.")}</Text>}
        {snap.asks.length>0&&<Box flexDirection="column"rowGap={1}>
            {snap.asks.slice(0,6).map(ask=>askBox(ask))}
          </Box>}
        {pastSection("single",snap.asks)}
        {shownError()!==""&&<Text color="red">{clip(shownError(),300)}</Text>}
        {versionTip}
      </Box>)})};
