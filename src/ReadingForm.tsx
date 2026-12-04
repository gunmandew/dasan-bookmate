import {useState} from 'react';
import {parsePagesRead} from './core';
import {lastPageReached} from './reading';
import type {Session} from './core';
export function ReadingForm({mode,initialTitle,onCancel,onSubmit,recovery=false,sessions=[]}:{mode:'start'|'end';initialTitle:string;onCancel:()=>void;onSubmit:(title:string,pages?:number)=>void;recovery?:boolean;sessions?:Session[]}){
 const [title,setTitle]=useState(initialTitle);const [pages,setPages]=useState('');const [error,setError]=useState(false);
 const previous=lastPageReached(sessions,title);const value=parsePagesRead(pages);
 return <form className="reading-form" onSubmit={e=>{e.preventDefault();const value=mode==='end'?parsePagesRead(pages):undefined;if(value===null){setError(true);return}onSubmit(title,value)}}>
  <p className="modal-description">{mode==='start'?'책 제목은 비워 두어도 괜찮아요.':'오늘 어디까지 읽었나요?'}</p>
  <label>책 제목 (선택)<input maxLength={200} value={title} onChange={e=>setTitle(e.target.value)} placeholder="어떤 책을 읽나요?"/></label>
  {mode==='end'&&<><label>마지막으로 읽은 쪽 (선택)<input inputMode="numeric" value={pages} onChange={e=>{setPages(e.target.value);setError(false)}} aria-invalid={error} aria-describedby={error?'pages-error':'page-hint'} placeholder={previous===undefined?'예: 112':`지난번 ${previous}쪽`}/></label>{error&&<p id="pages-error" role="alert">0 이상의 정수를 입력해 주세요.</p>}<p id="page-hint" className="fine-print">{previous===undefined?'첫 기록은 다음 독서의 기준점이 돼요.':`지난번 ${previous}쪽까지 읽었어요.`}{value!=null&&previous!==undefined&&(value>=previous?` 이번에는 ${value-previous}쪽 읽었어요.`:' 앞쪽으로 돌아간 위치를 저장해요.')} 비워 두면 시간만 저장해요.</p></>}
  <div className="reading-form-actions"><button type="button" className="outline" onClick={onCancel}>{recovery?'복구로 돌아가기':mode==='end'?'계속 읽기':'취소'}</button><button className="primary">{mode==='start'?'독서 시작하기':'독서 기록 저장'}</button></div>
 </form>
}
