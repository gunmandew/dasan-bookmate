import {useEffect,useRef,useState} from 'react';
import {KoriAvatar} from './KoriAvatar';
import {clock,type Session} from './core';
import {GOAL_HOURS,marathonRowProgress,weeklyMarathon,type MarathonSnapshot} from './marathon';
import {marathonRepository} from './marathon-repository';

export function MarathonPanel({sessions,active,now,nickname,koriId,goalHours,onGoal,description,onSnapshot,visitor=false}:{sessions:Session[];active:Session|null;now:number;nickname:string;koriId?:string;goalHours:number;description?:string;visitor?:boolean;onSnapshot?:(snapshot:MarathonSnapshot)=>void;onGoal:(hours:number)=>void}){
 const race=weeklyMarathon(sessions,active,now,goalHours);const percent=Math.floor(race.percent);
 const request=useRef<Promise<MarathonSnapshot>|null>(null);const [snapshot,setSnapshot]=useState<MarathonSnapshot|null>(null);const [error,setError]=useState('');const [attempt,setAttempt]=useState(0);
 useEffect(()=>{let mounted=true;setError('');const pending=request.current??(request.current=marathonRepository.list(visitor));pending.then(value=>{if(mounted){setSnapshot(value);onSnapshot?.(value)}},()=>{if(mounted)setError('순위를 불러오지 못했어요. 다시 시도해 주세요.')});return()=>{mounted=false}},[attempt]);
 const retry=()=>{request.current=null;setAttempt(n=>n+1)};const rank=snapshot?.rows??[];const leader=Math.max(0,...rank.map(row=>row.seconds));
 return <div className="marathon-panel"><div className="marathon-intro"><span className="marathon-week">{race.startDay.slice(5).replace('-','.')} — {race.endDay.slice(5).replace('-','.')} · 이번 주</span></div>
 {!visitor&&<section className="marathon-course" aria-label="나의 주간 마라톤"><div className="marathon-course-top"><div><small>나의 이번 주</small><strong data-testid="marathon-time">{clock(race.seconds)}</strong></div><span className="marathon-completion">{percent}%</span></div>
 <div className="marathon-track" role="progressbar" aria-label="이번 주 독서 목표" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${percent}% · ${clock(race.seconds)} / ${goalHours}시간`}><div style={{width:`${race.percent}%`}}/></div>
 <p className="marathon-progress-copy">{percent>=100?'이번 주 목표를 완주했어요.':`${race.days}일 독서 · 목표 ${goalHours}시간`}</p>
 <label className="marathon-goal">이번 주 목표<select value={goalHours} onChange={e=>onGoal(Number(e.target.value))}>{GOAL_HOURS.map(n=><option key={n} value={n}>{n}시간</option>)}</select></label></section>}
 <div className="marathon-ranking-title"><h3>이번 주 독서 순위</h3></div>
 {error?<div role="alert"><p>{error}</p><button onClick={retry}>다시 시도</button></div>:!snapshot?<p role="status">순위를 불러오는 중이에요.</p>:<>
 <ol className="marathon-ranking" data-testid="marathon-ranking">{rank.map((row,i)=>{const progress=marathonRowProgress(row.seconds,leader);const name=row.nickname.trim()||(row.isMe?nickname:'책친구');return <li key={row.id} className={row.isMe?'is-me':''} data-testid={row.isMe?'marathon-me':undefined}><span className="marathon-rank">{i+1}</span><KoriAvatar id={row.koriId||(row.isMe?koriId:undefined)} label={`${name}의 코리 프로필`}/><div className="marathon-row-body"><div className="marathon-row-heading"><strong>{name}</strong><time>{clock(row.seconds)}</time></div>{row.isMe&&<small>나</small>}<div className="marathon-row-progress" role="img" aria-label={`${name} · 이번 주 1위 독서 시간 대비 ${Math.floor(progress)}%`}><div className="marathon-row-fill" style={{width:`${progress}%`}}/></div></div></li>})}</ol>
 {!rank.length&&<p>아직 이번 주 순위에 참여한 학생이 없어요.</p>}
 <p className="fine-print">{snapshot.startDay} — {snapshot.endDay} · {new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'}).format(snapshot.asOf)} 조회 기준</p></>}
 <p className="fine-print">{description??'서울 시간 월요일부터 일요일까지'} · 순위 막대는 이번 주 1위 독서 시간 기준 · 순위를 다시 열면 갱신돼요.</p></div>;
}
