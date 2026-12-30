import {Heart} from 'lucide-react';

export type LikeProps={
 like?:{count:number;liked:boolean};
 likeDisabled?:boolean;
 onLike?:()=>void;
};

export function LikeButton({like,likeDisabled,onLike}:LikeProps){
 if(!like||!onLike)return null;
 return <button type="button" className="post-like" aria-label="좋아요" aria-pressed={like.liked} disabled={likeDisabled} onClick={onLike}>
  <Heart size={16} fill={like.liked?'currentColor':'none'}/><span>{like.count}</span>
 </button>;
}

