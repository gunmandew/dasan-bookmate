import {useState} from 'react';
import {readingGarden} from './reading';
import type {Session} from './core';

export function ReadingGarden({sessions,active,now}:{sessions:Session[];active:Session|null;now:number}){
 const cells=readingGarden(sessions,active,now);const [selected,setSelected]=useState<string|null>(null);
 const cell=cells.find(c=>c.day===selected);
 const level=(seconds:number)=>seconds===0?0:seconds<900?1:seconds<1800?2:seconds<3600?3:4;
 const description=(c:typeof cells[number])=>`${c.day} · ${c.seconds?`${Math.floor(c.seconds/60)}분 ${c.seconds%60}초`:'독서 기록 없음'}`;
 return <section className="reading-garden" aria-label="개인 독서 잔디"><div className="garden-heading"><h3>나의 독서 잔디</h3><span>최근 16주</span></div><div className="garden-scroll"><div className="garden-grid">{cells.map(c=><button type="button" key={c.day} disabled={c.future} data-level={level(c.seconds)} aria-label={description(c)} aria-pressed={selected===c.day} title={description(c)} onClick={()=>setSelected(c.day)}/>)}</div></div><div className="garden-footer"><span role="status">{cell?description(cell):`${cells.filter(c=>c.seconds>0).length}일의 독서 · 서울 날짜 기준`}</span><span className="garden-legend">적게 {[0,1,2,3,4].map(n=><i key={n} data-level={n}/>)} 많이</span></div></section>;
}
