import {LikeButton,type LikeProps} from './LikeButton';
import {PostPhoto} from './PostPhoto';
import {KoriAvatar} from './KoriAvatar';
import {memoColor} from './exchange';
import {useState} from 'react';
import {ChevronDown,Pencil,Trash2} from 'lucide-react';
import {dateTime} from './core';
import type {Post} from './data';
import {PostComments} from './PostComments';
import {commentRepository} from './comments-store';

export function BoardPost({post,nickname,studentId,operator=false,readOnly=false,expanded=false,hideComments=false,visitor=false,like,likeDisabled,onLike,onEdit,onDelete,onError}:LikeProps&{post:Post;nickname:string;studentId:string;operator?:boolean;readOnly?:boolean;expanded?:boolean;hideComments?:boolean;visitor?:boolean;onEdit:()=>void;onDelete:()=>void|Promise<void>;onError:(message:string)=>void}){
 const [open,setOpen]=useState(expanded);const [deleting,setDeleting]=useState(false);
 return <article className={`post ${open||expanded?'post-expanded':''}`} onClick={e=>{if(!hideComments&&!expanded&&!(e.target instanceof Element&&e.target.closest('button,section,a,input,textarea')))setOpen(v=>!v)}}><span className={`post-type ${post.type}`}>{post.type==='memo'?'메모':post.type==='notice'||post.type==='prompt'?'공지':post.type==='mission'?'미션':'인증'}</span><span className="post-page">{post.pageNumber===undefined?null:`${post.pageNumber}쪽`}</span>{post.type!=='memo'&&<h3>{hideComments?post.title:<button className="post-title-button" aria-expanded={open||expanded} aria-controls={`comments-${post.id}`} onClick={()=>setOpen(v=>!v)}>{post.title}<ChevronDown size={17}/></button>}</h3>}{(post.photoId||post.photoDataUrl)&&<PostPhoto post={post} visitor={visitor}/>}<p>{post.body}</p>{post.bookTitle&&<small className="post-linked-book">{post.bookTitle}</small>}{post.quote&&<blockquote className="post-quote">{post.quote}</blockquote>}<div className="post-meta"><span className="post-author" style={{borderLeftColor:memoColor(post.ownerId||post.author)}}><KoriAvatar id={post.koriId} label={`${post.author}의 코리`}/><span>{post.author} · {dateTime(post.createdAt)}</span></span>{(operator||(!readOnly&&(post.visitorOwned||post.owner==='local'&&post.ownerId===studentId)))&&<div><button aria-label={`수정 ${post.title}`} onClick={onEdit} disabled={deleting}><Pencil size={14}/>수정</button><button aria-label={`삭제 ${post.title}`} disabled={deleting} onClick={async()=>{setDeleting(true);try{if(post.visitorOwned)await onDelete();else await commentRepository.deleteWithPost(post.id,studentId,async()=>{await onDelete()})}catch{onError('게시글을 삭제하지 못했어요. 다시 시도해 주세요.');setDeleting(false)}}}><Trash2 size={14}/>삭제</button></div>}</div>{(!hideComments&&!expanded||like&&onLike)&&<div className="post-actions">{!hideComments&&!expanded&&<button className="post-comments-toggle" aria-expanded={open||expanded} aria-controls={`comments-${post.id}`} onClick={()=>setOpen(v=>!v)}>{open?'댓글 접기':'댓글 보기'}</button>}<LikeButton like={like} likeDisabled={likeDisabled} onLike={onLike}/></div>}{!hideComments&&(open||expanded)&&<PostComments postId={post.id} nickname={nickname} studentId={studentId} readOnly={readOnly&&!operator}/>}</article>;
}

