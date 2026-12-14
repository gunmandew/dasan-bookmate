import {useEffect,useRef,useState} from 'react';
import type {Post} from './data';
import {resolvePostPhoto} from './post-photos';
export function PostPhoto({post,preview=false,visitor=false}:{post:Pick<Post,'photoId'|'photoDataUrl'>;preview?:boolean;visitor?:boolean}){
 const [url,setUrl]=useState(''),[error,setError]=useState(false),[retry,setRetry]=useState(0);const box=useRef<HTMLDivElement>(null);
 useEffect(()=>{let cancelled=false,observer:IntersectionObserver|undefined;setUrl('');setError(false);const load=async()=>{try{const src=await resolvePostPhoto(post,visitor);if(!cancelled)setUrl(src??'')}catch{if(!cancelled)setError(true)}};if(post.photoDataUrl||!globalThis.IntersectionObserver)void load();else if(box.current){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();void load()}},{rootMargin:'200px'});observer.observe(box.current)}return()=>{cancelled=true;observer?.disconnect()}},[post.photoId,post.photoDataUrl,retry,visitor]);
 return <div className="post-photo" ref={box}>{url?<img src={url} alt={preview?'게시글 사진 미리보기':'게시글 첨부 사진'} data-testid={preview?'post-photo-preview':'post-photo'} loading={preview?'eager':'lazy'}/>:error?<button type="button" className="text-button" onClick={()=>setRetry(n=>n+1)}>사진 다시 불러오기</button>:<span>사진을 불러오는 중…</span>}</div>
}
