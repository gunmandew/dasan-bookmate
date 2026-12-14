import {useEffect,useState} from 'react';
import {remoteRpc} from './remote';
import type {Member} from './repositories';

type StudentAccount = Member & {publicId:string;deletedAt?: number};
type Directory = {members: StudentAccount[]};

export function StudentAccounts() {
  const [directory,setDirectory] = useState<Directory|null>(null);
  const [search,setSearch] = useState('');
  const [issued,setIssued] = useState<{studentId:string;code:string}|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [status,setStatus] = useState('');
  const [showDeleted,setShowDeleted] = useState(false);
  const [pendingDelete,setPendingDelete] = useState<StudentAccount|null>(null);

  async function request(work:()=>Promise<void>) {
    setBusy(true);
    setError('');
    setStatus('');
    try { await work(); }
    catch (err) { setError(err instanceof Error ? err.message : '변경 사항을 처리하지 못했어요.'); }
    finally { setBusy(false); }
  }
  const load = async () => setDirectory(await remoteRpc<Directory>('operator.members'));
  useEffect(()=>{void request(load);},[]);
  const members = directory?.members??[];
  const deleted = members.filter(member=>member.deletedAt!==undefined).length;
  const visible = members
    .filter(member=>(member.deletedAt!==undefined)===showDeleted&&member.studentId.includes(search.trim()))
    .sort((a,b)=>a.studentId.localeCompare(b.studentId));

  async function setDeleted(studentId:string,deleted:boolean){
    const account=await remoteRpc<StudentAccount>('operator.setMemberDeleted',{studentId,deleted});
    setDirectory(current=>current&&({members:current.members.map(member=>member.studentId===studentId?account:member)}));
    if(issued?.studentId===studentId)setIssued(null);
    setPendingDelete(null);
    setStatus(deleted?'이용자를 삭제했어요.':'이용자를 복구했어요.');
  }

  async function deleteAccount(account:StudentAccount){
    await remoteRpc('operator.deleteMember',{studentId:account.studentId,publicId:account.publicId});
    setDirectory(current=>current&&({members:current.members.filter(member=>member.publicId!==account.publicId)}));
    if(issued?.studentId===account.studentId)setIssued(null);
    setPendingDelete(null);
    setStatus('계정을 삭제했어요. 남긴 기록은 익명으로 보존했어요.');
  }

  return <section aria-label="이용자 관리">
    <label>학번 찾기<input value={search} onChange={event=>setSearch(event.target.value)} inputMode="numeric"/></label>
    <button className="outline" disabled={busy} onClick={()=>void request(load)}>목록 새로고침</button>
    {directory&&<div className="board-tabs" aria-label="이용자 상태">
      <button type="button" aria-pressed={!showDeleted} className={!showDeleted?'active':''} onClick={()=>setShowDeleted(false)}>등록 이용자 {members.length-deleted}명</button>
      <button type="button" aria-pressed={showDeleted} className={showDeleted?'active':''} onClick={()=>setShowDeleted(true)}>삭제된 이용자 {deleted}명</button>
    </div>}
    {pendingDelete&&<div className="inline-note" role="group" aria-label="이용자 삭제 확인">
      <p>{pendingDelete.name} ({pendingDelete.studentId}) 계정을 삭제할까요? 학번과 비밀번호 정보가 삭제되고 로그인 세션이 종료됩니다. 남긴 기록은 익명 이용자로 보존됩니다. 계정은 복구할 수 없어요.</p>
      <button type="button" className="outline" disabled={busy} onClick={()=>setPendingDelete(null)}>취소</button>
      <button type="button" className="primary" disabled={busy} onClick={()=>void request(()=>deleteAccount(pendingDelete))}>이용자 삭제</button>
    </div>}
    {directory&&!visible.length&&<p className="empty-state">표시할 이용자가 없어요.</p>}
    {directory&&<div className="operator-table-scroll"><table className="operator-table">
      <thead><tr><th>학번</th><th>이용자</th><th>관리</th></tr></thead>
      <tbody>{visible.map(member=>{
        const {studentId}=member;
        return <tr key={studentId}>
          <th>{studentId}</th><td>{member.name}{member.nickname&&<small>{member.nickname}</small>}</td>
          <td>{showDeleted?<><button type="button" className="outline" disabled={busy} onClick={()=>void request(()=>setDeleted(studentId,false))}>복구</button><button type="button" className="text-button" disabled={busy} onClick={()=>setPendingDelete(member)}>영구 삭제</button></>:<>
          <button type="button" className="outline" disabled={busy} onClick={()=>{
            setIssued(null);
            void request(async()=>{
              const result=await remoteRpc<{code:string}>('operator.issueReset',{studentId});
              setIssued({studentId,code:result.code});
            });
          }}>재설정 코드 발급</button>
          <button type="button" className="text-button" disabled={busy} onClick={()=>setPendingDelete(member)}>삭제</button></>}</td>
        </tr>;
      })}</tbody>
    </table></div>}
    {issued&&<div role="status">
      <label>학번 {issued.studentId}의 재설정 코드<input readOnly value={issued.code} onFocus={event=>event.target.select()}/></label>
      <p className="fine-print">발급 후 24시간 동안 한 번 사용할 수 있어요. 해당 학생에게 개인적으로 전달해 주세요.</p>
      <button className="outline" onClick={()=>void request(async()=>{
        await navigator.clipboard.writeText(issued.code);
        setStatus('재설정 코드를 복사했어요.');
      })}>코드 복사</button>
    </div>}
    {status&&<p role="status">{status}</p>}
    {error&&<p role="alert" className="comment-error">{error}</p>}
  </section>;
}
