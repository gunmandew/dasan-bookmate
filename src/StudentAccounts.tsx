import {useEffect,useState} from 'react';
import {remoteRpc} from './remote';
import type {Member} from './repositories';

type Directory = {members: Member[]};

export function StudentAccounts() {
  const [directory,setDirectory] = useState<Directory|null>(null);
  const [search,setSearch] = useState('');
  const [issued,setIssued] = useState<{studentId:string;code:string}|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [status,setStatus] = useState('');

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
  const members = new Map(directory?.members.map(member=>[member.studentId,member]));
  const ids = [...members.keys()]
    .filter(id=>id.includes(search.trim())).sort();

  return <section aria-label="이용자 관리">
    <label>학번 찾기<input value={search} onChange={event=>setSearch(event.target.value)} inputMode="numeric"/></label>
    <button className="outline" disabled={busy} onClick={()=>void request(load)}>목록 새로고침</button>
    {directory&&<div className="operator-table-scroll"><table className="operator-table">
      <thead><tr><th>학번</th><th>이용자</th><th>관리</th></tr></thead>
      <tbody>{ids.map(studentId=>{
        const member=members.get(studentId)!;
        return <tr key={studentId}>
          <th>{studentId}</th><td>{member.name}{member.nickname&&<small>{member.nickname}</small>}</td>
          <td><button className="outline" disabled={busy} onClick={()=>{
            setIssued(null);
            void request(async()=>{
              const result=await remoteRpc<{code:string}>('operator.issueReset',{studentId});
              setIssued({studentId,code:result.code});
            });
          }}>재설정 코드 발급</button></td>
        </tr>;
      })}</tbody>
    </table></div>}
    {issued&&<div role="status">
      <label>학번 {issued.studentId}의 재설정 코드<input readOnly value={issued.code} onFocus={event=>event.target.select()}/></label>
      <p className="fine-print">30분 안에 한 번 사용할 수 있어요. 해당 학생에게 개인적으로 전달해 주세요.</p>
      <button className="outline" onClick={()=>void request(async()=>{
        await navigator.clipboard.writeText(issued.code);
        setStatus('재설정 코드를 복사했어요.');
      })}>코드 복사</button>
    </div>}
    {status&&<p role="status">{status}</p>}
    {error&&<p role="alert" className="comment-error">{error}</p>}
  </section>;
}
