import {useRef,useState} from 'react';
import {invitationRepository} from './repositories';

export function StudentInvites({actorId}:{actorId:string}){
 const [studentId,setStudentId]=useState('');const [issued,setIssued]=useState<{studentId:string;code:string}|null>(null);const [busy,setBusy]=useState(false);const pending=useRef(false);const [error,setError]=useState('');const [copied,setCopied]=useState(false);
 return <section aria-label="학생 초대"><h3>학생 초대 코드 발급</h3><p>처음 가입할 학생의 학번으로 초대 코드를 발급하고, 해당 학생에게 전달해 주세요. 기존 학생은 초대 코드 없이 입장할 수 있어요.</p>
 <form onSubmit={async event=>{event.preventDefault();if(pending.current)return;pending.current=true;setBusy(true);setError('');setCopied(false);setIssued(null);try{const id=studentId.normalize('NFKC').trim();const result=await invitationRepository.issue(actorId,id);setIssued({studentId:id,code:result.code})}catch(error){setError(error instanceof Error?error.message:'초대 코드를 발급하지 못했어요. 다시 시도해 주세요.')}finally{pending.current=false;setBusy(false)}}}>
 <label>초대할 학생 학번<input required inputMode="numeric" minLength={3} maxLength={12} value={studentId} disabled={busy} onChange={event=>{setStudentId(event.target.value);setIssued(null);setCopied(false);setError('')}}/></label><button className="primary" disabled={busy}>{busy?'발급 중…':'초대 코드 발급'}</button>
 </form>
 {issued&&<div role="status"><p>학번 {issued.studentId}의 초대 코드가 발급됐어요.</p><label>발급된 초대 코드<input readOnly value={issued.code} onFocus={event=>event.target.select()}/></label><button type="button" className="outline" onClick={async()=>{try{await navigator.clipboard.writeText(issued.code);setCopied(true);setError('')}catch{setError('복사하지 못했어요. 위의 초대 코드를 선택해 직접 복사해 주세요.')}}}>{copied?'복사했어요':'초대 코드 복사'}</button><p className="fine-print">24시간 동안 지정한 학번의 첫 가입에 한 번 사용할 수 있어요. 새로 발급하면 이전 코드는 만료돼요.</p></div>}
 {error&&<p role="alert" className="comment-error">{error}</p>}
 </section>;
}
