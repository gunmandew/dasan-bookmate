import {useState,type CSSProperties} from 'react';
import {Pencil,Trash2} from 'lucide-react';
import {KoriAvatar} from './KoriAvatar';
import {dateTime} from './core';
import type {Post} from './data';
import {commentRepository} from './comments-store';
import {LikeButton,type LikeProps} from './LikeButton';
type Props=LikeProps&{post:Post;color:string;studentId:string;operator:boolean;readOnly:boolean;onEdit:()=>void;onDelete:()=>Promise<void>;onError:(message:string)=>void};
export function MemoPost({post,color,studentId,operator,readOnly,onEdit,onDelete,onError,...reaction}:Props){
 const [deleting,setDeleting]=useState(false);
 const remove=async()=>{if(deleting)return;setDeleting(true);try{if(post.visitorOwned)await onDelete();else await commentRepository.deleteWithPost(post.id,studentId,onDelete)}catch{setDeleting(false);onError('메모를 삭제하지 못했어요. 다시 시도해 주세요.')}};
 return <article className="memo-note" style={{'--memo-color':color} as CSSProperties}>
  <header><span className="memo-note-author"><KoriAvatar id={post.koriId} label={`${post.author}의 코리`}/><strong>{post.author}</strong></span><time>{dateTime(post.createdAt)}</time>
   {(operator||(!readOnly&&(post.visitorOwned||post.owner==='local'&&post.ownerId===studentId)))&&<div className="memo-note-actions"><button aria-label="메모 수정" disabled={deleting} onClick={onEdit}><Pencil size={13}/>수정</button><button aria-label="메모 삭제" disabled={deleting} onClick={()=>void remove()}><Trash2 size={13}/>삭제</button></div>}
  </header><p>{post.body}</p>
  {post.quote&&<details className="memo-quote" open><summary>책 속 문장</summary><blockquote>{post.quote}</blockquote></details>}
  <div className="memo-reaction"><LikeButton {...reaction}/></div>
 </article>;
}

