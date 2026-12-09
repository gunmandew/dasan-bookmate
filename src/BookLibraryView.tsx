import {useState} from 'react';
import type {Post} from './data';
import type {Cohort} from './operator';
import {CohortShelfPicker} from './CohortShelfPicker';
import {BookMemoView} from './BookMemoView';
import {memoBooks,bookKey,postBookTitle,isBookPost} from './memo-books';
export function BookLibraryView({posts,cohorts,studentId,selected,onSelect,onWrite,renderPost}:{posts:Post[];cohorts:Cohort[];studentId:string;selected:string;onSelect:(key:string)=>void;onWrite:(title:string)=>void;renderPost:(post:Post)=>React.ReactNode}){
 const [mine,setMine]=useState(false);const all=memoBooks(posts,cohorts,studentId);const books=all.filter(b=>!mine||b.mine);const active=all.find(b=>b.id===selected);const items=active?posts.filter(p=>isBookPost(p)&&bookKey(postBookTitle(p,cohorts))===active.id):[];
 return <section className="book-library"><div className="book-library-toolbar"><div className="board-tabs"><button className={!mine?'active':''} onClick={()=>setMine(false)}>전체 책</button><button className={mine?'active':''} onClick={()=>{setMine(true);onSelect('')}}>내 책</button></div><button className="small-primary" onClick={()=>onWrite('')}>책 추가</button></div><section aria-label="책 속 메모 책장">{books.length?<CohortShelfPicker key={books.map(b=>b.id).join('|')} cohorts={books} selectedId={selected||books[0].id} onSelect={onSelect} onClose={()=>{}} showClose={false} heading="책 속 메모 책장" confirmLabel="메모 보기"/>:<p className="empty-state">첫 책과 메모를 남겨 보세요.</p>}</section>{active&&<BookMemoView posts={items} bookTitle={active.bookTitle} renderPost={renderPost} onWrite={()=>onWrite(active.bookTitle)} readOnly={false}/>}</section>;
}
