import {useState} from 'react';
import type {Post} from './data';
import {pageMemoColors,memoAuthorKey} from './memo-colors';
import {groupBookMemos,validMemoPage} from './exchange';
export function BookMemoView({posts,bookTitle,renderPost}:{posts:Post[];bookTitle:string;renderPost:(p:Post,color?:string)=>React.ReactNode}){
 const [limit,setLimit]=useState('');const page=Number(limit);const filtered=limit&&validMemoPage(page)?posts.filter(p=>validMemoPage(p.pageNumber)&&p.pageNumber<=page):posts;const groups=groupBookMemos(filtered);const missing=filtered.filter(p=>p.type==='memo'&&!validMemoPage(p.pageNumber)).sort((a,b)=>a.createdAt-b.createdAt);
 const rows=(items:Post[])=>{const colors=pageMemoColors(items);return items.map(post=>renderPost(post,colors.get(memoAuthorKey(post))))};
 return <section className="book-memos"><header className="book-memos-heading"><h3>{bookTitle||'책 속 메모'}</h3></header><div className="memo-spoiler-controls"><label>읽은 쪽까지 보기<input type="number" min={1} max={100000} step={1} placeholder="전체 쪽수" value={limit} onChange={e=>setLimit(e.target.value)}/></label><button className="outline" onClick={()=>setLimit('')}>전체 보기</button></div><div className="memo-page-groups">{groups.map(g=><section className="memo-page-group memo-feed-group" key={g.page} data-testid={`memo-page-${g.page}`}><div className="memo-page-heading"><strong>{g.page}쪽</strong><span>{g.posts.length}개의 메모</span></div>{rows(g.posts)}</section>)}{missing.length>0&&<section className="memo-page-group memo-feed-group"><div className="memo-page-heading"><strong>쪽수 미지정</strong></div>{rows(missing)}</section>}</div>{!filtered.length&&<p className="empty-state">메모가 없습니다.</p>}</section>;
}
