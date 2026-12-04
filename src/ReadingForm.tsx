import {useState} from 'react';
import {parsePagesRead} from './core';
export function ReadingForm({mode,initialTitle,onCancel,onSubmit,recovery=false}:{mode:'start'|'end';initialTitle:string;onCancel:()=>void;onSubmit:(title:string,pages?:number)=>void;recovery?:boolean}){
 const [title,setTitle]=useState(initialTitle);const [pages,setPages]=useState('');const [error,setError]=useState(false);
 return <form className="reading-form" onSubmit={e=>{e.preventDefault();const value=mode==='end'?parsePagesRead(pages):undefined;if(value===null){setError(true);return}onSubmit(title,value)}}>
  <p className="modal-description">{mode==='start'?'책 제목은 비워 두어도 괜찮아요.':'이번에 읽은 쪽수를 적어요. 비워 두어도 저장돼요.'}</p>
  <label>책 제목 (선택)<input maxLength={200} value={title} onChange={e=>setTitle(e.target.value)} placeholder="어떤 책을 읽나요?"/></label>
  {mode==='end'&&<><label>읽은 쪽수 (선택)<input inputMode="numeric" value={pages} onChange={e=>{setPages(e.target.value);setError(false)}} aria-invalid={error} aria-describedby={error?'pages-error':undefined} placeholder="예: 25"/></label>{error&&<p id="pages-error" role="alert">0 이상의 정수를 입력해 주세요.</p>}<p className="fine-print">0쪽도 기록할 수 있어요. 입력하는 시간은 독서 시간에 포함하지 않아요.</p></>}
  <div className="reading-form-actions"><button type="button" className="outline" onClick={onCancel}>{recovery?'복구로 돌아가기':mode==='end'?'계속 읽기':'취소'}</button><button className="primary">{mode==='start'?'독서 시작하기':'독서 기록 저장'}</button></div>
 </form>
}
