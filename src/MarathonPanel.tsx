import {Flag,Trophy} from 'lucide-react';
import {clock,type Session} from './core';
import {GOAL_HOURS,marathonRanking,weeklyMarathon} from './marathon';

export function MarathonPanel({sessions,active,now,nickname,goalHours,onGoal}:{sessions:Session[];active:Session|null;now:number;nickname:string;goalHours:number;onGoal:(hours:number)=>void}){
 const race=weeklyMarathon(sessions,active,now,goalHours);const rank=marathonRanking(nickname,race.seconds);const percent=Math.floor(race.percent);
 return <div className="marathon-panel"><div className="marathon-intro"><span className="marathon-week">{race.startDay.slice(5).replace('-','.')} — {race.endDay.slice(5).replace('-','.')} · 이번 주</span></div>
 <section className="marathon-course" aria-label="나의 주간 마라톤"><div className="marathon-course-top"><div><small>이번 주 읽은 시간</small><strong data-testid="marathon-time">{clock(race.seconds)}</strong></div><Flag size={28} strokeWidth={1.5}/></div>
 <div className="marathon-track" role="progressbar" aria-label="이번 주 독서 목표" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${percent}% · ${clock(race.seconds)} / ${goalHours}시간`}><div className="marathon-trail"/><div className="marathon-trail-filled" style={{width:`${race.percent}%`}}/><span className="marathon-runner" style={{left:`${race.percent}%`}} aria-hidden="true">ᴥ</span><Flag className="marathon-finish" size={18}/></div>
 <div className="marathon-course-labels"><span>출발</span><span>{goalHours}시간 · 완주</span></div><p className="marathon-progress-copy">{percent>=100?'이번 주 목표를 완주했어요.':`${percent}% · ${race.days}일 독서`}</p>
 <label className="marathon-goal">이번 주 목표<select value={goalHours} onChange={e=>onGoal(Number(e.target.value))}>{GOAL_HOURS.map(n=><option key={n} value={n}>{n}시간</option>)}</select></label></section>
 <div className="marathon-ranking-title"><h3><Trophy size={17}/>주간 리더보드</h3><span>로컬 미리보기</span></div><p className="marathon-demo-note">내 시간만 실제 기록이에요. 다른 참가자는 가상 예시입니다.</p>
 <ol className="marathon-ranking" data-testid="marathon-ranking">{rank.map((row,i)=><li key={row.id} className={row.example?'':'is-me'} data-testid={row.example?undefined:'marathon-me'}><span className="marathon-rank">{String(i+1).padStart(2,'0')}</span><div><strong>{row.nickname}</strong><small>{row.example?'예시':'나 · 이 브라우저'}</small></div><time>{clock(row.seconds)}</time></li>)}</ol><p className="fine-print">서울 시간 월요일부터 일요일까지 집계해요. 목표는 이 브라우저에 저장되며 예시 순위는 개인 기록과 내보내기에 포함되지 않아요.</p></div>;
}
