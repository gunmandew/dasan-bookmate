import {useState} from 'react';
import {BookOpen,Pencil,Trash2} from 'lucide-react';
import {clock,dateTime,parsePagesRead,type Session} from './core';
import type {ReadingRecordChange} from './reading';

export function ReadingRecordsList({sessions,onChange}:{sessions:Session[];onChange:(session:Session,change:ReadingRecordChange)=>Promise<void>}){
 const [editing,setEditing]=useState<{id:string;mode:'page'|'delete'}>();
 const [page,setPage]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');

 const begin=(session:Session,mode:'page'|'delete')=>{
  setEditing({id:session.id,mode});
  setPage(session.pageReached?.toString()??'');
  setError('');
 };
 async function apply(session:Session,change:ReadingRecordChange){
  if(busy)return;
  setBusy(true);
  setError('');
  try{await onChange(session,change);setEditing(undefined)}
  catch(error){setError(error instanceof Error?error.message:'독서 기록을 변경하지 못했어요.')}
  finally{setBusy(false)}
 }

 return <div className="sessions">{sessions.map(session=>{
  const title=session.bookTitle||'제목 미기록';
  const isEditing=editing?.id===session.id;
  return <div className="session-entry" data-testid="session-record" key={session.id}>
   <div className="session-row">
    <span className="session-book"><BookOpen size={17}/><span>{title}
     <small>{session.visitorNickname&&session.visitorNickname+' · '}{dateTime(session.startedAt)} · {session.pageReached!==undefined?`${session.pageReached}쪽까지${session.pagesRead===undefined?'':` · ${session.pagesRead}쪽 읽음`}`:session.pagesRead===undefined?'쪽수 미기록':`${session.pagesRead}쪽 읽음`}</small>
    </span></span>
    <div className="session-actions">
     <strong>{clock(session.seconds)}</strong>
     <button type="button" className="icon-button" title="쪽수 수정" aria-label={`${title} 쪽수 수정`} disabled={busy} onClick={()=>begin(session,'page')}><Pencil size={15}/></button>
     <button type="button" className="icon-button" title="기록 삭제" aria-label={`${title} 기록 삭제`} disabled={busy} onClick={()=>begin(session,'delete')}><Trash2 size={15}/></button>
    </div>
   </div>
   {isEditing&&<form className="session-edit" onSubmit={event=>{
    event.preventDefault();
    if(editing.mode==='delete'){void apply(session,{remove:true});return}
    const pageReached=parsePagesRead(page);
    if(pageReached===null){setError('0 이상의 정수를 입력해 주세요.');return}
    void apply(session,{pageReached:pageReached??null});
   }}>
    {editing.mode==='page'?<label>마지막으로 읽은 쪽<input autoFocus inputMode="numeric" value={page} onChange={event=>setPage(event.target.value)} disabled={busy}/></label>
     :<p>이 독서 기록을 삭제할까요? 삭제하면 되돌릴 수 없어요.</p>}
    <div className="session-edit-actions">
     <button type="button" className="text-button" disabled={busy} onClick={()=>setEditing(undefined)}>취소</button>
     <button type="submit" className="outline" disabled={busy}>{editing.mode==='page'?'쪽수 저장':'삭제 확인'}</button>
    </div>
    {error&&<p role="alert" className="comment-error">{error}</p>}
   </form>}
  </div>;
 })}</div>;
}
