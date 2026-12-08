import {KoriAvatar} from './KoriAvatar';
import {clock,type Session} from './core';
import {GOAL_HOURS,marathonRanking,weeklyMarathon} from './marathon';

export function MarathonPanel({sessions,active,now,nickname,koriId,goalHours,onGoal,description}:{sessions:Session[];active:Session|null;now:number;nickname:string;koriId?:string;goalHours:number;description?:string;onGoal:(hours:number)=>void}){
 const race=weeklyMarathon(sessions,active,now,goalHours);const rank=marathonRanking(nickname,race.seconds);const percent=Math.floor(race.percent);
 return <div className="marathon-panel"><div className="marathon-intro"><span className="marathon-week">{race.startDay.slice(5).replace('-','.')} — {race.endDay.slice(5).replace('-','.')} · 이번 주</span></div>
 <section className="marathon-course" aria-label="나의 주간 마라톤"><div className="marathon-course-top"><div><small>나의 이번 주</small><strong data-testid="marathon-time">{clock(race.seconds)}</strong></div><span className="marathon-completion">{percent}%</span></div>
 <div className="marathon-track" role="progressbar" aria-label="이번 주 독서 목표" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${percent}% · ${clock(race.seconds)} / ${goalHours}시간`}><div style={{width:`${race.percent}%`}}/></div>
 <p className="marathon-progress-copy">{percent>=100?'이번 주 목표를 완주했어요.':`${race.days}일 독서 · 목표 ${goalHours}시간`}</p>
 <label className="marathon-goal">이번 주 목표<select value={goalHours} onChange={e=>onGoal(Number(e.target.value))}>{GOAL_HOURS.map(n=><option key={n} value={n}>{n}시간</option>)}</select></label></section>
 <div className="marathon-ranking-title"><h3>이번 주 독서</h3><span>로컬 미리보기</span></div><p className="marathon-demo-note">내 시간만 실제 기록이에요. 다른 참가자는 가상 예시입니다.</p>
 <ol className="marathon-ranking" data-testid="marathon-ranking">{rank.map((row,i)=>{const progress=Math.min(100,row.seconds/race.goalSeconds*100);return <li key={row.id} className={row.example?'':'is-me'} data-testid={row.example?undefined:'marathon-me'}><span className="marathon-rank">{i+1}</span><KoriAvatar id={row.example?['kori-study','kori-hello','kori-cheer'][Number(row.id.slice(-1))-1]:koriId} label={`${row.nickname}의 코리 프로필`}/><div className="marathon-row-body"><div className="marathon-row-heading"><strong>{row.nickname}</strong><time>{clock(row.seconds)}</time></div><small>{row.example?'예시':'나 · 이 브라우저'}</small><div className="marathon-row-progress" role="img" aria-label={`${row.nickname} · 주 ${goalHours}시간 기준 ${Math.floor(progress)}%`}><div className="marathon-row-fill" style={{width:`${progress}%`}}/></div></div></li>})}</ol><p className="fine-print">{description??'서울 시간 월요일부터 일요일까지'} · 막대는 주 {goalHours}시간 기준</p></div>;
}
