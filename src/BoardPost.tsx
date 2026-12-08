import {KoriAvatar} from './KoriAvatar';
import {memoColor} from './exchange';
import {useState} from 'react';
import {ChevronDown,Pencil,Trash2} from 'lucide-react';
import {dateTime} from './core';
import type {Post} from './data';
import {PostComments} from './PostComments';
import {commentRepository} from './comments-store';

export function BoardPost({post,nickname,studentId,operator=false,readOnly=false,onEdit,onDelete,onError}:{post:Post;nickname:string;studentId:string;operator?:boolean;readOnly?:boolean;onEdit:()=>void;onDelete:()=>void|Promise<void>;onError:(message:string)=>void}){
 const [open,setOpen]=useState(false);const [deleting,setDeleting]=useState(false);
 return <article className={`post ${open?'post-expanded':''}`} onClick={e=>{if(!(e.target instanceof Element&&e.target.closest('button,section,a,input,textarea')))setOpen(v=>!v)}}><span className={`post-type ${post.type}`}>{post.type==='memo'?'자유 메모':post.type==='notice'?'공지':post.type==='prompt'?'미션 안내':post.type==='mission'?'미션 답변':'독서 인증'}</span><span className="post-page">{post.pageNumber===undefined?null:`${post.pageNumber}쪽`}</span>{post.type!=='memo'&&<h3><button className="post-title-button" aria-expanded={open} aria-controls={`comments-${post.id}`} onClick={()=>setOpen(v=>!v)}>{post.title}<ChevronDown size={17}/></button></h3>}<p>{post.body}</p>{post.bookTitle&&<small className="post-linked-book">{post.bookTitle}</small>}{post.quote&&<blockquote className="post-quote">{post.quote}</blockquote>}<div className="post-meta"><span className="post-author" style={{borderLeftColor:memoColor(post.ownerId||post.author)}}><KoriAvatar id={post.koriId} label={`${post.author}의 코리`}/><span>{post.author} · {dateTime(post.createdAt)}</span></span>{(operator||(!readOnly&&post.owner==='local'&&post.ownerId===studentId))&&<div><button aria-label={`수정 ${post.title}`} onClick={onEdit} disabled={deleting}><Pencil size={14}/>수정</button><button aria-label={`삭제 ${post.title}`} disabled={deleting} onClick={async()=>{setDeleting(true);try{await commentRepository.deleteWithPost(post.id,studentId,async()=>{await onDelete()})}catch{onError('게시글을 삭제하지 못했어요. 다시 시도해 주세요.');setDeleting(false)}}}><Trash2 size={14}/>삭제</button></div>}</div><button className="post-comments-toggle" aria-expanded={open} aria-controls={`comments-${post.id}`} onClick={()=>setOpen(v=>!v)}>{open?'댓글 접기':'댓글 보기'}</button>{open&&<PostComments postId={post.id} nickname={nickname} studentId={studentId} readOnly={readOnly&&!operator}/>}</article>;
}
