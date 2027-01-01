import {COAT_COLORS} from './kori-colors';
import {PasswordChange} from './PasswordChange';
import {enterRemoteLibrary,remoteEnabled,remoteSavedPosts,remoteRpc,patchRemoteReading,refreshRemoteShared,restoreRemoteLibrary} from './remote';
import {syncRoomPresence} from './presence';
import {initialCohortId,readingClubContext} from './cohort-books';
import {finishReadingWithMemo} from './reading-end';
import {ExchangeBoard} from './ExchangeBoard';
import {KoriAvatar} from './KoriAvatar';
import {randomKoriId,koriPortrait,validKoriId} from './kori';
import {OperatorPanel} from './OperatorPanel';
import {operatorRepository,DEFAULT_COHORT_ID,joinCohort,loadOperatorState,isOperator,postCohort,type OperatorState} from './operator';
import {MemberEntry} from './MemberEntry';
import {authRepository,libraryRepository,type AuthInput,type Member} from './repositories';
import {ReadingGarden} from './ReadingGarden';
import {ReadingRecordsList} from './ReadingRecordsList';
import {changeReadingRecord,type ReadingRecordChange} from './reading';
import {MarathonPanel} from './MarathonPanel';
import {normalizeGoalHours,weeklyMarathon,type MarathonSnapshot} from './marathon';
import {marathonRepository} from './marathon-repository';
import {ReadingForm} from './ReadingForm';
import {SITE} from './content';
import {useCallback,useEffect,useRef,useState} from 'react';
import {BookOpen,ArrowRight,Armchair,Clock3,X,Check,Trash2,Leaf,Pencil} from 'lucide-react';
import {SEATS,BEANBAGS,ALL_SEATS,SPAWN,clock,createSession,elapsedSeconds,dateTime,seoulDay,secondsOnDay,normalizeBookTitle,type Seat,type Point,type Station} from './core';
import {SEED,type State,type Guest} from './data';
import {Modal} from './Modal';
import {Ambience,type AmbienceSound} from './audio';
import type {LibraryScene,SceneOptions} from './scene';
import {ImmersiveView,type ViewPanel} from './ImmersiveView';
type Panel=ViewPanel|null;
const VISITOR_NICKNAME='dasan-bookmate-visitor-nickname';
function visitorNickname(){
 const prefixes=['다정한','느긋한','호기심 많은','부지런한','포근한','고요한'];
 const names=['책갈피','책벌레','독서가','코리','책친구','서가 탐험가'];
 const pick=(words:string[])=>words[Math.floor(Math.random()*words.length)];
 const generated=pick(prefixes)+' '+pick(names)+' '+(10+Math.floor(Math.random()*90));
 try{
  const saved=localStorage.getItem(VISITOR_NICKNAME)?.trim().slice(0,16);
  if(saved&&saved!=='방문자')return saved;
  localStorage.setItem(VISITOR_NICKNAME,generated);
 }catch{/* Use the generated name for this visit. */}
 return generated;
}
type Entry={user:Member;initial:State;settings:OperatorState};
type VisitorLibrary=Pick<State,'posts'|'guestbook'>&{settings:OperatorState};
const VISITOR_READING='dasan-bookmate-visitor-reading-v1';
const VISITOR_RECORD_KEY='dasan-bookmate-visitor-record-key';
const VISITOR_GUESTBOOK='dasan-bookmate-visitor-guestbook-v1';
function visitorRecordKey(){
 const fresh=crypto.randomUUID();
 try{const saved=localStorage.getItem(VISITOR_RECORD_KEY);if(saved)return saved;localStorage.setItem(VISITOR_RECORD_KEY,fresh)}catch{/* Use a key for this visit. */}
 return fresh;
}
type VisitorReading={sessions:State['sessions'];memos:State['posts'];lastBookTitle?:string};
function loadVisitorReading():VisitorReading{
 try{
  const saved=JSON.parse(localStorage.getItem(VISITOR_READING)||'null') as VisitorReading|null;
  if(saved&&Array.isArray(saved.sessions)&&Array.isArray(saved.memos))return {...saved,memos:saved.memos.map(post=>({...post,owner:'visitor-local',visitorOwned:true}))};
 }catch{/* No saved visitor records are available. */}
 return {sessions:[],memos:[]};
}
function loadVisitorGuestbook():Guest[]{
 try{
  const saved=JSON.parse(localStorage.getItem(VISITOR_GUESTBOOK)||'[]');
  if(Array.isArray(saved))return saved;
 }catch{/* No local guestbook is available. */}
 return [];
}
function visitorPresenceKey(){
 const key=crypto.randomUUID();
 try{const existing=sessionStorage.getItem('dasan-bookmate-visitor-presence');if(existing)return existing;sessionStorage.setItem('dasan-bookmate-visitor-presence',key)}catch{/* Use this visit's key. */}
 return key;
}
function createVisitorEntry(){
 const reading=loadVisitorReading();
 return {
  visitorKey:visitorPresenceKey(),
  user:{studentId:'visitor',name:'방문자',nickname:'방문자'},
  initial:{...SEED,sessions:reading.sessions,posts:reading.memos,guestbook:remoteEnabled()?[]:loadVisitorGuestbook(),lastBookTitle:reading.lastBookTitle,profile:{...SEED.profile,nickname:visitorNickname(),koriId:randomKoriId()}},
  settings:loadOperatorState(),
 };
}
async function loadEntry(input?:AuthInput){
 if(remoteEnabled()){
  if(input)void import('./scene').catch(()=>{});
  const entry=await (input?enterRemoteLibrary(input):restoreRemoteLibrary());
  if(entry&&!validKoriId(entry.initial.profile.koriId))entry.initial.profile.koriId=randomKoriId();
  return entry;
 }
 const user=await (input?authRepository.enter(input):authRepository.current());
 if(!user)return null;
 const [initial,settings]=await Promise.all([libraryRepository.load(user),operatorRepository.load()]);
 return {user,initial,settings};
}
export default function App(){
 const [session,setSession]=useState<(Entry&{visitorKey?:string})|null>(null);
 useEffect(()=>{
  const expired=()=>setSession(current=>current?.visitorKey?current:createVisitorEntry());
  window.addEventListener('bookmate-session-expired',expired);
  return()=>window.removeEventListener('bookmate-session-expired',expired);
 },[]);
 useEffect(()=>{
  let cancelled=false;
  void loadEntry().then(entry=>{if(!cancelled)setSession(entry??createVisitorEntry())})
    .catch(()=>{if(!cancelled)setSession(createVisitorEntry())});
  return()=>{cancelled=true};
 },[]);
 if(!session)return <main className="member-entry" role="status">서재를 준비하는 중…</main>;
 return <LibraryApp visitorKey={session.visitorKey} onUpgrade={setSession}
  key={session.user.studentId} user={session.user} initial={session.initial} initialSettings={session.settings}
  onLogout={async()=>{await authRepository.leave();setSession(createVisitorEntry())}}
  onMemberChange={async nickname=>{const user=await authRepository.update!(nickname);setSession(s=>s?{...s,user}:s)}}/>;
}
function LibraryApp({user,initial,initialSettings,onLogout,onMemberChange,visitorKey,onUpgrade}:{user:Member;initial:State;initialSettings:OperatorState;onLogout:()=>Promise<void>;onMemberChange:(nickname:string)=>Promise<void>;visitorKey?:string;onUpgrade:(entry:Entry)=>void}){
 const [recordKey]=useState(()=>visitorKey?visitorRecordKey():undefined);
 const [pendingLogin,setPendingLogin]=useState<{save:(entry:Entry)=>Promise<Entry>;cancel:()=>void}|null>(null);
 const [loginBusy,setLoginBusy]=useState(false);
 const loginBusyRef=useRef(false);
 const signedEntry=useRef<Entry|null>(null);
 const [peerCount,setPeerCount]=useState(0);
 const [guestBusy,setGuestBusy]=useState(false);
 const [guestEdit,setGuestEdit]=useState<Guest|null>(null);
 const visitorLibraryVersion=useRef(0);
 const visitorLibraryLoaded=useRef(false);
 const guestRequest=useRef<{body:string;id:string}|null>(null);
 const requestLogin=(save:(entry:Entry)=>Promise<Entry>)=>new Promise<void>((resolve,reject)=>{
  setPendingLogin({save:async entry=>{const updated=await save(entry);resolve();return updated},
   cancel:()=>reject(new Error('로그인을 취소했습니다. 입력한 내용은 유지됩니다.'))});
 });
 const openLogin=()=>void requestLogin(async entry=>entry).catch(()=>{});
 const cancelLogin=useCallback(()=>{
  if(loginBusyRef.current)return;
  pendingLogin?.cancel();
  setPendingLogin(null);
 },[pendingLogin]);
 const [operations,setOperations]=useState(initialSettings);const [cohortId,setCohortId]=useState(()=>initialCohortId(initialSettings,user.studentId,initial.currentCohortId));const cohort=operations.cohorts.find(c=>c.id===cohortId)??operations.cohorts[0];const site=operations.site;const operator=isOperator(user.studentId,user.name);
 const [state,setState]=useState(initial);const [modal,setModal]=useState<Panel>(null);const [compose,setCompose]=useState<'memo'|'reading'|undefined>();const [recover,setRecover]=useState(!!state.active);
 const [readingForm,setReadingForm]=useState<'start'|'end'|null>(null);const [pendingEnd,setPendingEnd]=useState<{cutoff:number;stand:boolean;recovery:boolean}|null>(null);
 const [hallSnapshot,setHallSnapshot]=useState<MarathonSnapshot|null>(null);const [station,setStation]=useState<Station|null>(null);const [seat,setSeat]=useState<Seat|null>(null);const [near,setNear]=useState<Seat|null>(null);const [now,setNow]=useState(Date.now());
 const [twoD,setTwoD]=useState(false);const [ready,setReady]=useState(false);const [shadows,setShadows]=useState(true);const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [soundBusy,setSoundBusy]=useState(false);const [ambienceSound,setAmbienceSound]=useState<AmbienceSound>('fireplace');const [muted,setMuted]=useState(true);const [volume,setVolume]=useState(.4);const [toast,setToast]=useState('');const [saveError,setSaveError]=useState(false);const [position,setPosition]=useState<Point>({...SPAWN});
 const [guest,setGuest]=useState('');
 const [saveErrorMessage,setSaveErrorMessage]=useState('');const [retryingSave,setRetryingSave]=useState(false);
 const [portrait,setPortrait]=useState(state.profile.koriId);
 const [nickname,setNickname]=useState(user.nickname);const [avatar,setAvatar]=useState(state.profile.color);const [tabOwner,setTabOwner]=useState<'checking'|'owner'|'blocked'>('checking');
 const host=useRef<HTMLDivElement>(null);const engine=useRef<LibraryScene|null>(null);const audio=useRef<Ambience|null>(null);const savingReading=useRef(false);
 const readingClub=readingClubContext(operations,user.studentId,cohort.id);const memoCohort=operations.cohorts.find(c=>c.id===(state.active?.cohortId||DEFAULT_COHORT_ID));const reading=!!state.active&&!recover;const seconds=state.active?elapsedSeconds(state.active.startedAt,pendingEnd?.cutoff??now):0;
 const total=state.sessions.reduce((s,r)=>s+r.seconds,0)+(reading?seconds:0);
 const day=seoulDay(now);const today=state.sessions.reduce((n,s)=>n+secondsOnDay(s.startedAt,s.endedAt??s.startedAt,day),0)+(reading&&state.active?secondsOnDay(state.active.startedAt,pendingEnd?.cutoff??now,day):0);
 const goalHours=normalizeGoalHours(state.marathonGoalHours);const marathon=weeklyMarathon(state.sessions,reading?state.active:null,pendingEnd?.cutoff??now,goalHours);
 const notify=useCallback((text:string)=>setToast(text),[]);const close=useCallback(()=>{setModal(null);setCompose(undefined)},[]);
 const chooseSeat=useCallback((s:Seat)=>{setSeat(s);setModal(null);notify(s.kind==='beanbag'?'빈백에 누웠어요. 준비되면 독서를 시작해요.':`${s.id}번 자리에 앉았어요. 준비되면 독서를 시작해요.`)},[notify]);
 const openStation=useCallback((s:Station)=>{setModal(s.id)},[]);
 const hooks=useRef({chooseSeat,notify,openStation});hooks.current={chooseSeat,notify,openStation};
 const options:SceneOptions={color:state.profile.color,seat,reading,bookTitle:reading?state.active?.bookTitle:undefined,paused:!!pendingLogin||!!modal||!!readingForm||tabOwner!=='owner',shadows,reduced,nickname:state.profile.nickname,stationLabels:site.menus,frontBoards:{rankingRows:hallSnapshot?.rows,rankingLoaded:hallSnapshot!==null,memoPosts:state.posts.filter(p=>p.type==='memo'),posts:state.posts.filter(p=>p.type!=='memo'&&postCohort(p)===cohort.id),nickname:state.profile.nickname,seconds:marathon.seconds,goalHours,site,cohortTitle:cohort.title}};const optionsRef=useRef(options);optionsRef.current=options;
 useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(timer)},[]);
 useEffect(()=>{if(station?.id!=='marathon')return;let cancelled=false;marathonRepository.list(!!visitorKey).then(snapshot=>{if(!cancelled)setHallSnapshot(snapshot)}).catch(()=>{if(!cancelled)notify('순위를 불러오지 못했어요. 명예의 전당을 열어 다시 확인해 주세요.')});return()=>{cancelled=true}},[station?.id,visitorKey]);
 const stateRef=useRef(state);stateRef.current=state;
 useEffect(()=>{if(visitorKey||!navigator.locks){setTabOwner('owner');return}let release:()=>void=()=>{};let cancelled=false;void navigator.locks.request('dasan-bookmate-local-writer',{ifAvailable:true},async lock=>{if(cancelled)return;if(!lock){setTabOwner('blocked');return}setTabOwner('owner');await new Promise<void>(resolve=>{release=resolve})});return()=>{cancelled=true;release()}},[]);
 const previousView=useRef<State|undefined>(undefined);
 useEffect(()=>{
  if(visitorKey||!remoteEnabled()||tabOwner!=='owner'||!['board','memos','guest','operator'].includes(modal??''))return;
  let cancelled=false;
  const before=stateRef.current;
  void refreshRemoteShared().then(shared=>{
   if(cancelled||stateRef.current!==before)return;
   const next={...before,posts:shared.posts,guestbook:shared.guestbook};
   previousView.current=next;
   setOperations(shared.settings);
   setState(next);
  }).catch(()=>{if(!cancelled)notify('서버의 최신 글을 불러오지 못했어요.')});
  return()=>{cancelled=true};
 },[modal,tabOwner,notify,visitorKey]);
 useEffect(()=>{
  if(!visitorKey||!remoteEnabled())return;
  if(modal&&!['board','memos','guest'].includes(modal))return;
  if(!modal&&visitorLibraryLoaded.current)return;
  let stale=false;
  const version=visitorLibraryVersion.current;
  void remoteRpc<VisitorLibrary>('visitor.library',{visitorKey:recordKey},true).then(({posts,guestbook,settings})=>{
   if(stale||version!==visitorLibraryVersion.current)return;
   visitorLibraryLoaded.current=true;
   setOperations(settings);
   setState(s=>({...s,posts:[...posts,...loadVisitorReading().memos],guestbook}));
  }).catch(()=>{if(!stale)notify('공개 글을 불러오지 못했어요.')});
  return()=>{stale=true};
 },[visitorKey,recordKey,modal,notify]);
 useEffect(()=>{
  if(!recordKey||!remoteEnabled())return;
  let ignore=false;
  void remoteRpc<State['sessions']>('visitor.reading',{visitorKey:recordKey},true).then(sessions=>{
   if(!ignore)setState(s=>({...s,sessions:[...s.sessions,...sessions.filter(saved=>!s.sessions.some(local=>local.id===saved.id))].sort((a,b)=>b.startedAt-a.startedAt)}));
  }).catch(()=>{if(!ignore)notify('방문자 독서 기록을 불러오지 못했어요.')});
  return()=>{ignore=true};
 },[recordKey,notify]);
 useEffect(()=>{
  if(!recordKey||!remoteEnabled())return;
  const track=()=>void remoteRpc('visitor.track',{visitorKey:recordKey},true).catch(()=>{});
  track();
  const timer=window.setInterval(track,60*60*1000);
  return()=>clearInterval(timer);
 },[recordKey]);
 useEffect(()=>{if(visitorKey||tabOwner!=='owner')return;const basis=previousView.current;previousView.current=state;void libraryRepository.save(user.studentId,state,basis).then(()=>{setSaveError(false);setSaveErrorMessage('')}).catch(error=>{setSaveError(true);setSaveErrorMessage(error instanceof Error?error.message:'저장하지 못했어요.')})},[state,tabOwner]);
 useEffect(()=>{if(visitorKey||!reading||pendingEnd||tabOwner!=='owner')return;const checkpoint=()=>setState(s=>s.active?{...s,active:{...s.active,lastSeenAt:Date.now()}}:s);const timer=window.setInterval(checkpoint,remoteEnabled()?60000:15000);const leaving=()=>{const current=stateRef.current;if(current.active)void libraryRepository.save(user.studentId,{...current,active:{...current.active,lastSeenAt:Date.now()}},current).catch(()=>{})};window.addEventListener('pagehide',leaving);return()=>{clearInterval(timer);window.removeEventListener('pagehide',leaving)}},[reading,pendingEnd,tabOwner]);
 useEffect(()=>{if(!toast)return;const t=window.setTimeout(()=>setToast(''),4500);return()=>clearTimeout(t)},[toast]);
 useEffect(()=>{if(recover)setModal('recover')},[recover]);
 useEffect(()=>{if(twoD){setNear(null);setStation(null);return}if(!host.current)return;let cancelled=false;setReady(false);
  import('./scene').then(({LibraryScene})=>{if(cancelled||!host.current)return;try{engine.current=new LibraryScene(host.current,optionsRef.current,{write:()=>setModal('desk'),near:setNear,interact:s=>hooks.current.chooseSeat(s),station:s=>hooks.current.openStation(s),nearStation:setStation,position:setPosition,ready:()=>setReady(true),message:t=>hooks.current.notify(t)})}catch(error){console.error('3D 초기화 실패:',error);setTwoD(true);notify('3D를 시작할 수 없어 2D 서재로 전환했어요. 독서 기록을 계속 이용할 수 있어요.')}}).catch(()=>{setTwoD(true);notify('3D 모듈을 불러올 수 없어 2D 모드로 전환했어요.')});
  return()=>{cancelled=true;engine.current?.dispose();engine.current=null}
 },[twoD,notify]);
 useEffect(()=>{engine.current?.update(options)},[state.profile,seat,reading,modal,readingForm,shadows,reduced,tabOwner,state.posts,marathon.seconds,goalHours,operations,cohort.id,hallSnapshot]);
 useEffect(()=>()=>audio.current?.dispose(),[]);
 useEffect(()=>{
  const scene=engine.current;
  if(!remoteEnabled()||twoD||!ready||tabOwner!=='owner'||!scene)return;
  return syncRoomPresence(()=>scene.presencePose(),peers=>{scene.updatePeers(peers);setPeerCount(peers.length)},visitorKey,()=>stateRef.current.profile.nickname);
 },[twoD,ready,tabOwner,visitorKey]);
 const requestEnd=useCallback((stand=false)=>{if(!stateRef.current.active)return;const cutoff=Date.now();setPendingEnd({cutoff,stand,recovery:false});setState(s=>s.active?{...s,active:{...s.active,lastSeenAt:cutoff}}:s);setReadingForm('end')},[]);
 const requestRecoveryEnd=useCallback(()=>{const active=stateRef.current.active;if(!active)return;const cutoff=Math.max(active.startedAt,Math.min(active.lastSeenAt??active.startedAt,Date.now()));setPendingEnd({cutoff,stand:false,recovery:true});setModal(null);setReadingForm('end')},[]);
 const cancelReadingForm=useCallback(()=>{if(savingReading.current)return;if(pendingEnd?.recovery)setModal('recover');setReadingForm(null);setPendingEnd(null)},[pendingEnd]);
 const stand=useCallback(()=>{if(reading){requestEnd(true);return}setSeat(null);notify('일어났습니다.')},[reading,requestEnd,notify]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{const target=e.target;if(e.code==='Space'&&seat&&!modal&&!readingForm&&tabOwner==='owner'&&!stateRef.current.active&&!recover&&!(target instanceof HTMLElement&&target.closest('input,textarea,select,button,a,[contenteditable="true"]'))){e.preventDefault();if(!e.repeat)setReadingForm('start');return}if(e.key.toLowerCase()==='e'&&!e.repeat&&seat&&!modal&&!readingForm&&tabOwner==='owner'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)){stand()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[seat,modal,readingForm,stand,tabOwner,recover]);
 const startReading=()=>{if(recover){setModal('recover');return}if(!seat){setModal('seats');return}if(state.active)return;setReadingForm('start')};
 const toggleSound=async (sound:AmbienceSound|'off')=>{
  if(soundBusy||sound===(muted?'off':ambienceSound))return;
  setSoundBusy(true);
  try{
   audio.current??=new Ambience();
   if(sound==='off'){
    await audio.current.mute();
    setMuted(true);
   }else{
    await audio.current.play(volume,sound);
    setAmbienceSound(sound);
    setMuted(false);
   }
  }catch{notify('환경음을 재생하지 못했어요. 다시 시도해 주세요.')}
  finally{setSoundBusy(false)}
 };
 const openProfile=()=>{setNickname(visitorKey?state.profile.nickname:user.nickname);setAvatar(state.profile.color);setPortrait(state.profile.koriId);setModal('profile')};
 return <div className="immersive-app"><ImmersiveView onWave={()=>engine.current?.wave()} onLogin={visitorKey&&!reading?openLogin:undefined} onToggleView={()=>setTwoD(value=>!value)} peerCount={remoteEnabled()&&!twoD?peerCount:undefined} host={host} twoD={twoD} ready={ready} blocked={tabOwner!=='owner'} nickname={state.profile.nickname} koriId={state.profile.koriId} color={state.profile.color} seat={seat} near={near} station={station} position={position} reading={reading} recover={recover} seconds={seconds} sound={muted?'off':ambienceSound} soundBusy={soundBusy} site={site} operatorEnabled={operator} controlsPaused={!!pendingLogin||!!modal||!!readingForm} onPanel={panel=>panel==='profile'?openProfile():setModal(panel)} onInteract={()=>seat?stand():station?openStation(station):near&&chooseSeat(near)} onStart={startReading} onStop={()=>requestEnd()} onStand={stand} onSound={sound=>void toggleSound(sound)} onZoom={delta=>engine.current?.changeZoom(delta)} onResetCamera={()=>engine.current?.resetCamera()} onTouch={(x,z)=>engine.current?.touch(x,z)}/>
  <output data-testid="position" className="sr-only">{position.x.toFixed(1)}, {position.z.toFixed(1)}</output>
  {tabOwner==='blocked'&&<div className="duplicate-tab" role="dialog" aria-modal="true" aria-label="다중 탭 이용 안내"><BookOpen size={40}/><h2>이미 다른 탭에서 서재를 이용하고 있어요.</h2><p>독서 기록이 겹치지 않도록 한 탭에서만 사용할 수 있어요.<br/>다른 서재 탭을 닫고 이 페이지를 새로고침해 주세요.</p><button autoFocus className="primary" onClick={()=>location.reload()}>다시 확인하기</button></div>}
  {saveError&&<div className="storage-error" role="alert">{remoteEnabled()?(saveErrorMessage||'서버에 아직 저장되지 않은 변경 사항이 있어요. 다시 저장해 주세요. 다른 기기와 충돌한 경우 입력 내용을 복사한 뒤 새로고침해 주세요.'):'브라우저 저장 공간이 부족하거나 차단되어 변경 사항을 저장하지 못했습니다. 기록을 내보내고 저장 공간을 확인해 주세요.'}<button className="outline" disabled={retryingSave} onClick={async()=>{setRetryingSave(true);try{await libraryRepository.save(user.studentId,stateRef.current);setSaveError(false)}catch(error){setSaveError(true);setSaveErrorMessage(error instanceof Error?error.message:'저장하지 못했어요.')}finally{setRetryingSave(false)}}}>{retryingSave?'저장 중…':'다시 저장'}</button></div>}
  {toast&&<div className="toast" role="status"><Check size={17}/>{toast}<button aria-label="알림 닫기" onClick={()=>setToast('')}><X size={14}/></button></div>}
  {pendingLogin&&<Modal title="로그인" onClose={cancelLogin}><MemberEntry onEnter={async input=>{
   loginBusyRef.current=true;
   setLoginBusy(true);
   try{
    const entry=signedEntry.current??await loadEntry({...input,visitorKey:recordKey});
    if(!entry)throw new Error('로그인하지 못했어요.');
    signedEntry.current=entry;
    const result=await pendingLogin.save(entry);
    if(visitorKey){
     const saved=loadVisitorReading();
     const localGuests=remoteEnabled()?[]:loadVisitorGuestbook();
     if(saved.sessions.length||saved.memos.length||localGuests.length){
      const own={owner:'local',ownerId:result.user.studentId,author:result.initial.profile.nickname,visitorOwned:undefined};
      const merge=<T extends {id:string},>(current:T[],extra:T[])=>{
       const seen=new Set(current.map(item=>item.id));
       return [...current,...extra.filter(item=>!seen.has(item.id))];
      };
      const initial=result.initial;
      const merged={...initial,
       sessions:merge(initial.sessions,saved.sessions.map(session=>({...session,studentId:result.user.studentId,visitorNickname:undefined}))).sort((a,b)=>b.startedAt-a.startedAt),
       posts:merge(initial.posts,saved.memos.map(post=>({...post,...own}))),
       guestbook:merge(initial.guestbook,localGuests.map(guest=>({...guest,...own}))),
       lastBookTitle:initial.lastBookTitle??saved.lastBookTitle,
      };
      await libraryRepository.save(result.user.studentId,merged,initial);
      result.initial=merged;
     }
     try{
      localStorage.removeItem(VISITOR_READING);
      localStorage.removeItem(VISITOR_GUESTBOOK);
      if(localStorage.getItem(VISITOR_RECORD_KEY)===recordKey)localStorage.removeItem(VISITOR_RECORD_KEY);
     }catch{/* The server has already transferred the records. */}
    }
    signedEntry.current=null;
    onUpgrade(result);
   }catch(error){signedEntry.current=null;throw error}
   finally{loginBusyRef.current=false;setLoginBusy(false)}
  }}/>{loginBusy&&<p role="status">로그인과 저장을 진행 중이에요.</p>}</Modal>}
  {readingForm&&tabOwner==='owner'&&<Modal suspended={!!pendingLogin} title={readingForm==='start'?'독서 시작':'독서 마무리'} onClose={cancelReadingForm}><ReadingForm memoForm={operations.boardForm} memoCohortTitle={memoCohort?.title} memoAllowed={!!visitorKey||!!memoCohort&&(operator||!memoCohort.archived)} sessions={state.sessions} key={readingForm} mode={readingForm} recovery={pendingEnd?.recovery} initialTitle={readingForm==='start'?(readingClub.bookTitle||state.lastBookTitle||state.sessions.find(s=>s.bookTitle)?.bookTitle||''):(state.active?.bookTitle||'')} onCancel={cancelReadingForm} onSubmit={async(bookTitle,pageReached,memo)=>{const normalized=normalizeBookTitle(bookTitle);if(readingForm==='start'){const startedAt=Date.now();setNow(startedAt);setState(s=>s.active?s:{...s,active:{...createSession(startedAt,crypto.randomUUID(),normalized),studentId:user.studentId,seatId:seat?.id,cohortId:readingClub.cohortId},lastBookTitle:normalized||s.lastBookTitle});notify('독서 시작')}else if(pendingEnd){if(savingReading.current)return;savingReading.current=true;try{if(visitorKey){
  const current=stateRef.current;
  if(!current.active)return;
  const saved=loadVisitorReading();
  const publicPosts=current.posts.filter(post=>post.owner!=='visitor-local');
  const active={...current.active,cohortId:DEFAULT_COHORT_ID,visitorNickname:current.profile.nickname};
  const next=finishReadingWithMemo({...current,active,sessions:remoteEnabled()?current.sessions:saved.sessions,posts:remoteEnabled()?[]:saved.memos},pendingEnd.cutoff,{title:bookTitle,pageReached,memo},loadOperatorState());
  const memos=next.posts.map(post=>({...post,owner:'visitor-local',visitorOwned:true}));
  if(remoteEnabled()){
   const session=next.sessions.find(item=>item.id===active.id);
   if(!session||!recordKey)throw new Error('저장할 독서 기록을 찾지 못했어요.');
   const uploaded=await remoteRpc<State['sessions']>('visitor.reading.save',{
    visitorKey:recordKey,nickname:current.profile.nickname,session,post:next.posts[0]
   },true);
   setState({...next,posts:current.posts,sessions:uploaded});
   setHallSnapshot(null);
  }else{
   localStorage.setItem(VISITOR_READING,JSON.stringify({sessions:next.sessions,memos,lastBookTitle:next.lastBookTitle}));
   setState({...next,posts:[...publicPosts,...memos]});
  }
  if(pendingEnd.stand)setSeat(null);
  setReadingForm(null);setPendingEnd(null);
  notify(remoteEnabled()?'독서 기록을 저장했어요.':'이 브라우저에 독서 기록을 저장했어요.');
  return;
 }const next=finishReadingWithMemo(stateRef.current,pendingEnd.cutoff,{title:bookTitle,pageReached,memo},operations);await libraryRepository.save(user.studentId,next,stateRef.current);setState(next);setRecover(false);if(pendingEnd.stand)setSeat(null);notify(memo?'독서 기록과 메모를 저장했습니다.':'독서 시간을 저장했습니다.')}finally{savingReading.current=false}}setReadingForm(null);setPendingEnd(null)}}/></Modal>}
  {modal&&tabOwner==='owner'&&<Modal suspended={!!pendingLogin} title={modal in site.menus?(site.menus[modal as keyof typeof site.menus]??SITE.panels[modal]):SITE.panels[modal]} onClose={close} wide={modal==='board'||modal==='memos'||modal==='seats'||modal==='operator'} className={modal==='board'||modal==='memos'||modal==='operator'?'board-modal':''}>
   {modal==='operator'&&operator&&<OperatorPanel actorId={user.studentId} settings={operations} posts={state.posts} cohortId={cohort.id} onSave={async draft=>{const saved=await operatorRepository.save(user.studentId,draft);setOperations(saved);if(saved.defaultCohortId!==operations.defaultCohortId)setCohortId(initialCohortId(saved,user.studentId));notify('운영 설정을 저장했어요.')}}/>}
   {modal==='desk'&&<div className="desk-writing-choices"><button className="primary full" onClick={()=>{setCompose('memo');setModal('memos')}}>자유 메모 남기기</button><button className="outline full" disabled={cohort.archived} onClick={()=>{setCompose('reading');setModal('board')}}>인증·미션 쓰기</button></div>}

   {modal==='marathon'&&<MarathonPanel visitor={!!visitorKey} onSnapshot={setHallSnapshot} sessions={state.sessions} active={reading?state.active:null} now={pendingEnd?.cutoff??now} nickname={state.profile.nickname} koriId={state.profile.koriId} goalHours={goalHours} description={site.descriptions.marathon} onGoal={hours=>setState(s=>({...s,marathonGoalHours:normalizeGoalHours(hours)}))}/>}
   {(modal==='board'||modal==='memos')&&<ExchangeBoard visitor={!!visitorKey} visitorKey={visitorKey?recordKey:undefined} initialCompose={compose} initialBookTitle={state.active?.bookTitle||state.lastBookTitle||readingClub.bookTitle} initialView={modal==='memos'?'book':'week'} key={modal} posts={state.posts} profile={state.profile} studentId={user.studentId} operator={operator} settings={operations} cohortId={cohort.id} readPages={state.memoReadPages} notify={notify} onCohort={id=>{setCohortId(id);setState(s=>({...s,currentCohortId:id}))}} onJoin={async()=>setOperations(await joinCohort(user.studentId,cohort.id))} onReadPage={(key,page)=>setState(s=>{const pages={...s.memoReadPages};if(page===undefined)delete pages[key];else pages[key]=page;return {...s,memoReadPages:pages}})} onPosts={async (posts,{post,kind})=>{if(visitorKey){
  const existing=stateRef.current.posts.find(item=>item.id===post.id);
  if(remoteEnabled()&&existing?.owner!=='visitor-local'){
   const action=kind==='create'?'visitor.post':`visitor.post.${kind}`;
   const shared=await remoteRpc<State['posts']>(action,{visitorKey:recordKey,nickname:stateRef.current.profile.nickname,post},true);
   visitorLibraryVersion.current++;
   setState(s=>({...s,posts:[...shared,...loadVisitorReading().memos]}));
  }else{
   const saved=loadVisitorReading();
   const own={...post,owner:'visitor-local',visitorOwned:true};
   const memos=kind==='create'?[own,...saved.memos]:kind==='update'?saved.memos.map(item=>item.id===post.id?own:item):saved.memos.filter(item=>item.id!==post.id);
   localStorage.setItem(VISITOR_READING,JSON.stringify({...saved,memos}));
   setState(s=>({...s,posts:[...s.posts.filter(item=>item.owner!=='visitor-local'),...memos]}));
  }
  return;
 }await libraryRepository.save(user.studentId,{...stateRef.current,posts},stateRef.current);setState(s=>({...s,posts:remoteEnabled()?(remoteSavedPosts()??posts):posts}));setOperations(await operatorRepository.load())}}/>}
   {modal==='guest'&&<><p className="modal-description">{site.descriptions.guest}</p><form className="guest-form" onSubmit={async e=>{
    e.preventDefault();if(!guest.trim()||guestBusy)return;
    if(visitorKey){
     const body=guest.trim();
     const request=guestEdit?{id:guestEdit.id,body,revision:guestEdit.revision}:guestRequest.current?.body===body?guestRequest.current:{body,id:crypto.randomUUID()};
     guestRequest.current=request;
     setGuestBusy(true);
     try{
      let guestbook:Guest[];
      if(remoteEnabled()){
       guestbook=await remoteRpc<State['guestbook']>(guestEdit?'visitor.guestbook.update':'visitor.guestbook',{...request,visitorKey:recordKey,nickname:state.profile.nickname},true);
       visitorLibraryVersion.current++;
      }else{
       guestbook=guestEdit?stateRef.current.guestbook.map(g=>g.id===guestEdit.id?{...g,body}:g):[{...request,owner:'public',visitorOwned:true,author:state.profile.nickname==='방문자'?'방문자':state.profile.nickname+' · 방문자',createdAt:Date.now()},...stateRef.current.guestbook];
       localStorage.setItem(VISITOR_GUESTBOOK,JSON.stringify(guestbook));
      }
      setState(s=>({...s,guestbook}));setGuest('');setGuestEdit(null);guestRequest.current=null;notify('저장했습니다.');
     }catch(error){notify(error instanceof Error?error.message:'방명록을 저장하지 못했어요.')}
     finally{setGuestBusy(false)}
     return;
    }
    setState(s=>({...s,guestbook:[{id:crypto.randomUUID(),owner:'local',ownerId:user.studentId,author:s.profile.nickname,body:guest.trim(),createdAt:Date.now()},...s.guestbook]}));setGuest('');notify('저장했습니다.');
   }}><label>방명록 내용<textarea placeholder="오늘의 서재에 한마디를 남겨 주세요." value={guest} onChange={e=>setGuest(e.target.value)} required maxLength={300} rows={3} disabled={guestBusy}/></label><button className="primary" aria-label={guestEdit?'방명록 수정 저장':'방명록 남기기'} disabled={guestBusy}>{guestEdit?'수정 저장':'인사 남기기'}<ArrowRight size={15}/></button>{guestEdit&&<button type="button" className="outline" disabled={guestBusy} onClick={()=>{setGuestEdit(null);setGuest('');guestRequest.current=null}}>취소</button>}</form>
    <div className="guest-list">{state.guestbook.map(g=><article key={g.id}><Leaf size={18}/><div><p>{g.body}</p><small>{g.ownerId===user.studentId?state.profile.nickname:g.author} · {dateTime(g.createdAt)}</small></div>
     {visitorKey&&g.visitorOwned&&<button className="icon-button" disabled={guestBusy} aria-label={`방명록 수정 ${g.body}`} onClick={()=>{setGuestEdit(g);setGuest(g.body);guestRequest.current=null}}><Pencil size={15}/></button>}
     {(operator||g.visitorOwned||(g.ownerId===user.studentId&&['local','visitor'].includes(g.owner)))&&<button className="icon-button" disabled={guestBusy} aria-label={`방명록 삭제 ${g.body}`} onClick={async()=>{
      if(!visitorKey){setState(s=>({...s,guestbook:s.guestbook.filter(x=>x.id!==g.id)}));return}
      setGuestBusy(true);
      try{
       let guestbook:Guest[];
       if(remoteEnabled()){
        guestbook=await remoteRpc<State['guestbook']>('visitor.guestbook.delete',{visitorKey:recordKey,id:g.id,revision:g.revision},true);
        visitorLibraryVersion.current++;
       }else{
        guestbook=stateRef.current.guestbook.filter(x=>x.id!==g.id);
        localStorage.setItem(VISITOR_GUESTBOOK,JSON.stringify(guestbook));
       }
       setState(s=>({...s,guestbook}));if(guestEdit?.id===g.id){setGuestEdit(null);setGuest('');guestRequest.current=null}
       notify('글을 삭제했어요.');
      }catch(error){notify(error instanceof Error?error.message:'방명록을 삭제하지 못했어요.')}
      finally{setGuestBusy(false)}
     }}><Trash2 size={15}/></button>}
    </article>)}</div></>}
   {modal==='records'&&<>{visitorKey&&<p className="fine-print">{remoteEnabled()?'방문자 기록은 서버에 저장되고, 이 브라우저에서 다시 볼 수 있어요.':'방문자 독서 기록은 이 브라우저에 저장됩니다.'}</p>}<p className="modal-description">{site.descriptions.records}</p><div className="record-stats"><div><Clock3 size={19}/><strong>{clock(total)}</strong><span>누적 독서 시간 · 오늘 {Math.floor(today/60)}분</span></div><div><BookOpen size={19}/><strong>{state.sessions.length}</strong><span>완료한 독서 세션</span></div></div>{reading&&<div className="inline-note">지금 읽고 있어요 · {clock(seconds)} · 종료하면 아래에 저장됩니다.</div>}<ReadingGarden sessions={state.sessions} active={reading?state.active:null} now={pendingEnd?.cutoff??now}/><h3 className="section-title">최근의 독서</h3>{!state.sessions.length?<div className="empty-state"><BookOpen size={35} strokeWidth={1}/><p>독서 기록이 없습니다.<br/></p></div>:<ReadingRecordsList sessions={state.sessions} onChange={async(session,change:ReadingRecordChange)=>{
    const legacyVisitor=visitorKey&&session.studentId==='visitor';
    if(remoteEnabled()&&!legacyVisitor){
     const sessions=await patchRemoteReading(session.id,change,recordKey);
     setState(s=>({...s,sessions:[...sessions,...(visitorKey?s.sessions.filter(record=>record.studentId==='visitor'):[])].sort((a,b)=>b.startedAt-a.startedAt)}));
    }else if(visitorKey){
     const saved=loadVisitorReading();
     const sessions=changeReadingRecord(saved.sessions,session.id,change);
     localStorage.setItem(VISITOR_READING,JSON.stringify({...saved,sessions}));
     setState(s=>({...s,sessions:changeReadingRecord(s.sessions,session.id,change)}));
    }else{
     const current=stateRef.current;
     const next={...current,sessions:changeReadingRecord(current.sessions,session.id,change)};
     await libraryRepository.save(user.studentId,next,current);
     setState(next);
    }
    setHallSnapshot(null);
    notify('remove' in change?'독서 기록을 삭제했어요.':'쪽수를 수정했어요.');
   }}/>}</>}
   {modal==='profile'&&visitorKey&&<><form className="profile-form" onSubmit={e=>{
    e.preventDefault();
    const displayName=nickname.trim()||visitorNickname();
    try{localStorage.setItem(VISITOR_NICKNAME,displayName)}catch{/* Keep the name for this visit. */}
    setState(s=>({...s,profile:{...s.profile,nickname:displayName}}));
    close();
   }}><label>방문자 닉네임<input value={nickname} onChange={e=>setNickname(e.target.value)} maxLength={16} placeholder="방문자"/></label><button className="primary full">닉네임 저장</button></form><button className="outline" disabled={reading} onClick={openLogin}>로그인</button></>}
   {modal==='profile'&&!visitorKey&&<form className="profile-form" onSubmit={async e=>{e.preventDefault();try{await onMemberChange(nickname.trim())}catch{notify('프로필을 저장하지 못했어요.');return}setState(s=>({...s,profile:{...s.profile,nickname:nickname.trim()||user.name,color:avatar,koriId:portrait}}));close();notify('저장했습니다.')}}><div className="member-details"><span>학번 {user.studentId}</span><span>{user.name}</span></div><div className="kori-profile-picker"><KoriAvatar id={portrait} className="kori-profile-preview"/><span>{koriPortrait(portrait).label} 코리</span><button type="button" className="outline" onClick={()=>setPortrait(randomKoriId(portrait))}>다른 코리 뽑기</button></div><label>닉네임<input value={nickname} onChange={e=>setNickname(e.target.value)} maxLength={16} placeholder="선택 · 비워 두면 이름 표시"/></label><fieldset><legend>외투 색상</legend><div className="color-options">{COAT_COLORS.map(c=><button type="button" aria-label={c.name} aria-pressed={avatar===c.value} className={avatar===c.value?'selected':''} key={c.value} onClick={()=>setAvatar(c.value)}><span style={{background:c.value}}>{avatar===c.value&&<Check size={17}/>}</span>{c.name}</button>)}</div></fieldset><button className="primary full">저장하기</button><p className="fine-print">{remoteEnabled()?'학번과 비밀번호로 다른 기기에서도 내 기록을 불러올 수 있어요.':'학번 기준으로 이 브라우저의 독서 기록을 불러옵니다. 실제 본인 인증은 아직 연결되지 않았어요.'}</p>{remoteEnabled()&&<PasswordChange disabled={!!state.active} onChanged={()=>location.reload()}/>}<button type="button" className="outline full" disabled={!!state.active} onClick={()=>void onLogout().catch(()=>notify('로그아웃하지 못했어요.'))}>로그아웃</button>{state.active&&<p className="fine-print">독서를 마무리한 뒤 로그아웃할 수 있어요.</p>}</form>}
   {modal==='settings'&&<div className="settings"><p className="modal-description"></p><label className="setting-row"><span><strong>그림자 켜기</strong><small>느린 기기에서는 꺼 두면 더 부드러워요.</small></span><input type="checkbox" checked={shadows} onChange={e=>setShadows(e.target.checked)}/></label><label className="setting-row"><span><strong>애니메이션 최소화</strong><small>캐릭터의 걷기와 독서 움직임을 줄여요.</small></span><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/></label><label className="setting-row"><span><strong>2D 모드</strong><small>3D 없이 자리 선택과 독서 기능을 이용해요.</small></span><input type="checkbox" checked={twoD} onChange={e=>setTwoD(e.target.checked)}/></label><fieldset className="ambience-options"><legend>환경음</legend><button type="button" className="outline" aria-pressed={!muted&&ambienceSound==='fireplace'} disabled={soundBusy} onClick={()=>void toggleSound('fireplace')}>장작 소리</button><button type="button" className="outline" aria-pressed={!muted&&ambienceSound==='rain'} disabled={soundBusy} onClick={()=>void toggleSound('rain')}>빗소리</button><button type="button" className="outline" aria-pressed={muted} disabled={soundBusy} onClick={()=>void toggleSound('off')}>끄기</button></fieldset><label>환경음 볼륨<input type="range" min="0" max="1" step="0.05" value={volume} onChange={e=>{setVolume(+e.target.value);audio.current?.volume(+e.target.value)}}/></label></div>}
   {modal==='help'&&<><p className="modal-description">우클릭 드래그: 카메라 회전 · 휠: 확대/축소</p><div className="help-list"><div><span>01</span><div><h3>이동</h3><p>WASD 또는 방향키로 화면 방향에 맞춰 이동해요. 모바일에서는 왼쪽 아래 조이스틱을 드래그하세요.</p></div></div><div><span>02</span><div><h3>상호작용</h3><p>의자에 가까이 가서 E를 누르거나 의자를 클릭하세요. 게시판·방명록·독서 기록대도 직접 다가가 E로 열어요. 이동이 어려우면 설정의 2D 모드에서 24개의 좌석을 바로 고를 수 있어요.</p></div></div><div><span>03</span><div><h3>독서</h3><p>책 제목을 적고 시작하면 탭을 바꿔도 시간이 이어져요. 앉은 상태에서 스페이스바로도 시작할 수 있어요. 종료하거나 일어날 때 마지막으로 읽은 쪽을 기록해요. 제목과 쪽수는 비워 두어도 괜찮아요. 새로고침 후에는 이어 읽기 여부를 확인해요.</p></div></div></div><div className="inline-note">E: 착석 / 일어나기 · ESC: 창 닫기 · 휠 또는 + / −: 제한된 줌<br/>{remoteEnabled()?'이 앱의 글과 사진은 가입한 참가자에게 공유됩니다.':'실제 학생 정보 대신 닉네임과 테스트 글만 입력해 주세요.'}</div><button className="primary full" onClick={close}>닫기<ArrowRight size={16}/></button></>}
   {modal==='seats'&&<><div className="seat-map">{[0,1,2,3,4,5].map(i=><div className="seat-table" key={i}><span>TABLE {String(i+1).padStart(2,'0')}<Leaf size={16}/></span><div>{SEATS.slice(i*4,i*4+4).map(s=><button key={s.id} aria-label={`좌석 ${s.id}`} className={seat?.id===s.id?'occupied':''} disabled={reading} onClick={()=>chooseSeat(s)}><Armchair size={17}/>{s.id}</button>)}</div></div>)}</div><h3 className="section-title">빈백존 · 누워 읽기</h3><div className="beanbag-seat-options">{BEANBAGS.map((s,i)=><button className="outline" key={s.id} aria-label={`빈백 ${i+1}`} disabled={reading} onClick={()=>chooseSeat(s)}>빈백 {i+1}</button>)}</div>{reading&&<p className="inline-note">독서를 종료한 뒤 다른 자리로 이동할 수 있어요.</p>}</>}
   {modal==='recover'&&<><div className="recovery-icon"><Clock3 size={38} strokeWidth={1}/></div><p>이전에 시작한 독서 기록이 남아 있어요.</p><p className="modal-description">책: {state.active?.bookTitle||'제목 미기록'}<br/>시작: {state.active&&dateTime(state.active.startedAt)}<br/>지금까지 {clock(seconds)} 경과<br/>이 시간은 아직 기록으로 확정하지 않았어요.</p><div className="inline-note">이어 읽기는 닫혀 있던 동안의 시간을 포함하겠다는 확인입니다. 종료는 마지막으로 확인한 시각까지만 저장합니다. {remoteEnabled()?'60초 간격으로 서버에 마지막 확인 시각을 저장합니다. 브라우저 강제 종료 직전의 저장은 완료되지 않을 수 있어요.':'15초 간격으로 마지막 확인 시각을 저장합니다.'}</div><div className="recovery-actions"><button className="primary" onClick={()=>{setRecover(false);setSeat(ALL_SEATS.find(s=>s.id===state.active?.seatId)||SEATS[0]);close()}}>이어 읽기</button><button className="outline" onClick={requestRecoveryEnd}>마지막 확인 시각에 종료</button><button className="text-button" onClick={()=>{setState(s=>({...s,active:null}));setRecover(false);close();notify('미완료 세션을 버렸어요.')}}>미완료 세션 버리기</button></div></>}
  </Modal>}
 </div>
}
