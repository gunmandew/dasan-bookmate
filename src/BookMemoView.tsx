import {useState} from 'react';
import type {Post} from './data';
import {pageMemoColors,memoAuthorKey} from './memo-colors';
import {groupBookMemos,validMemoPage} from './exchange';
import {memoPreviewCandidates} from './memo-preview';

export function BookMemoView({posts,bookTitle,initialPage,onReadPage,renderPost}:{posts:Post[];bookTitle:string;initialPage?:number;onReadPage?:(page?:number)=>void;renderPost:(p:Post,color?:string)=>React.ReactNode}){
 const [limit,setLimit]=useState(initialPage===undefined?'':String(initialPage));
 const page=limit.trim()?Number(limit):undefined;
 const valid=page===undefined||validMemoPage(page);
 const filtered=memoPreviewCandidates(posts,page);
 const groups=groupBookMemos(filtered);
 const missing=filtered.filter(p=>!validMemoPage(p.pageNumber)).sort((a,b)=>a.createdAt-b.createdAt);
 const colors=pageMemoColors(filtered);
 const render=(post:Post)=>renderPost(post,colors.get(memoAuthorKey(post)));
 return <section className="book-memos">
  <header className="book-memos-heading"><h3>{bookTitle||'책 속 메모'}</h3><span>메모 {filtered.length}개</span></header>
  <div className="memo-spoiler-controls"><label>읽은 쪽까지 보기<input type="number" min={1} max={100000} step={1} placeholder="전체 쪽수" value={limit} onChange={e=>setLimit(e.target.value)} onBlur={()=>{if(valid)onReadPage?.(page)}} aria-invalid={!valid}/></label></div>
  {!valid&&<p role="alert">쪽수는 1~100,000 사이로 입력해 주세요.</p>}
  <div className="memo-page-groups">
   {groups.map(group=><section className="memo-page-group memo-feed-group" key={group.page} data-testid={`memo-page-${group.page}`}>
    <div className="memo-page-heading"><strong>{group.page}쪽</strong><span>{group.posts.length}개의 메모</span></div>{group.posts.map(render)}
   </section>)}
   {missing.length>0&&<section className="memo-page-group memo-feed-group"><div className="memo-page-heading"><strong>쪽수 미지정</strong></div>{missing.map(render)}</section>}
  </div>
  {valid&&!filtered.length&&<p className="empty-state">{page===undefined?'메모가 없습니다.':'읽은 쪽수까지 남겨진 메모가 없습니다.'}</p>}
 </section>;
}
