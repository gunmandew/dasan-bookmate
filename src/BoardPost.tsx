import {useState} from 'react';
import {ChevronDown,Pencil,Trash2} from 'lucide-react';
import {dateTime} from './core';
import type {Post} from './data';
import {PostComments} from './PostComments';
import {commentRepository} from './comments-store';

export function BoardPost({post,nickname,studentId,operator=false,readOnly=false,onEdit,onDelete,onError}:{post:Post;nickname:string;studentId:string;operator?:boolean;readOnly?:boolean;onEdit:()=>void;onDelete:()=>void;onError:(message:string)=>void}){
 const [open,setOpen]=useState(false);const [deleting,setDeleting]=useState(false);
 return <article className={`post ${open?'post-expanded':''}`} onClick={e=>{if(!(e.target instanceof Element&&e.target.closest('button,section,a,input,textarea')))setOpen(v=>!v)}}><span className={`post-type ${post.type}`}>{post.type==='notice'?'공지':post.type==='prompt'?'미션 안내':post.type==='mission'?'미션 답변':'독서 인증'}</span><h3><button className="post-title-button" aria-expanded={open} aria-controls={`comments-${post.id}`} onClick={()=>setOpen(v=>!v)}>{post.title}<ChevronDown size={17}/></button></h3><p>{post.body}</p><div className="post-meta"><span>{post.author} · {dateTime(post.createdAt)}</span>{(operator||(!readOnly&&post.owner==='local'&&post.ownerId===studentId))&&<div><button aria-label={`수정 ${post.title}`} onClick={onEdit} disabled={deleting}><Pencil size={14}/>수정</button><button aria-label={`삭제 ${post.title}`} disabled={deleting} onClick={async()=>{setDeleting(true);try{await commentRepository.removeForPost(post.id,studentId);onDelete()}catch{onError('게시글을 삭제하지 못했어요. 다시 시도해 주세요.');setDeleting(false)}}}><Trash2 size={14}/>삭제</button></div>}</div><button className="post-comments-toggle" aria-expanded={open} aria-controls={`comments-${post.id}`} onClick={()=>setOpen(v=>!v)}>{open?'댓글 접기':'댓글 보기'}</button>{open&&<PostComments postId={post.id} nickname={nickname} studentId={studentId} readOnly={readOnly&&!operator}/>}</article>;
}
