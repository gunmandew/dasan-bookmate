import {sha256} from '@noble/hashes/sha2.js';
import {bytesToHex} from '@noble/hashes/utils.js';
import {loadState,STORAGE_KEY} from './data';
import {isOperator} from './operator';
import {CURRENT_MEMBER_KEY,LEGACY_OWNER_KEY,MEMBERS_KEY,memberStateKey,normalizeMemberInput,type Member} from './repositories';
import {remoteEnabled,remoteRpc} from './remote';
import {seoulWeek,sortMarathonRows,weeklyReadingSeconds,type MarathonRow,type MarathonSnapshot} from './marathon';

export function localMarathonSnapshot(now=Date.now()):MarathonSnapshot{
 const current=localStorage.getItem(CURRENT_MEMBER_KEY);const raw=JSON.parse(localStorage.getItem(MEMBERS_KEY)||'{}');
 const people=new Map<string,Member>();
 for(const value of Object.values(raw)){
  try{const person=normalizeMemberInput(value as Member);if((value as Member).role!=='operator'&&!isOperator(person.studentId,person.name))people.set(person.studentId,person)}catch{/* Malformed member entries are not students. */}
 }
 const rows:MarathonRow[]=[];
 for(const person of people.values()){
  const key=memberStateKey(person.studentId);const hasOwn=localStorage.getItem(key)!==null;
  const legacy=!hasOwn&&localStorage.getItem(LEGACY_OWNER_KEY)===person.studentId;
  const state=loadState(legacy?STORAGE_KEY:key);const own=(s:{studentId?:string})=>!s.studentId||s.studentId===person.studentId;
  const isMe=person.studentId===current;
  rows.push({id:isMe?'local':bytesToHex(sha256(new TextEncoder().encode(`bookmate-marathon:${person.studentId}`))),nickname:person.nickname||person.name,koriId:state.profile.koriId,seconds:weeklyReadingSeconds(state.sessions.filter(own),state.active&&own(state.active)?state.active:null,now,{capActiveAtCheckpoint:true}),isMe});
 }
 const {startDay,endDay}=seoulWeek(now);return{rows:sortMarathonRows(rows),startDay,endDay,asOf:now};
}

export const marathonRepository={async list(visitor=false):Promise<MarathonSnapshot>{if(remoteEnabled())return remoteRpc<MarathonSnapshot>(visitor?'visitor.marathon':'marathon.list',{},visitor);const snapshot=localMarathonSnapshot();return visitor?{...snapshot,rows:[]}:snapshot}};
