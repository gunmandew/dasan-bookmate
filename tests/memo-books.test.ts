import {expect,it} from 'vitest';
import {memoBooks,postBookTitle} from '../src/memo-books';
import type {Post} from '../src/data';
const cohort={id:'cohort-default',title:'1기',bookTitle:'함께 읽는 책',bookIsbn:'9788936434120',participantIds:['10101'],requiredWeeks:[1],archived:false};
const note=(id:string,title?:string):Post=>({id,owner:'local',ownerId:'10101',author:'학생',type:'memo',week:1,title:'',body:'생각',createdAt:1000,pageNumber:23,bookTitle:title});
it('groups actual memo book titles across clubs while preserving legacy club book metadata',()=>{const posts=[note('legacy'),{...note('other','다른 책'),scope:'library' as const},note('same',' 다른 책 ')];const books=memoBooks(posts,[cohort],'10101');expect(books.map(b=>[b.bookTitle,b.count])).toEqual([['함께 읽는 책',1],['다른 책',2]]);expect(books[0].bookIsbn).toBe('9788936434120');expect(books.every(b=>b.mine)).toBe(true);expect(postBookTitle({...note('unassigned'),scope:'library'},[cohort])).toBe('도서 미지정')});

it('includes only memo posts in the book shelf and page groups',async()=>{const {groupBookMemos}=await import('../src/exchange');const posts=[note('memo','책'),{...note('reading','인증만 있는 책'),type:'reading' as const},{...note('mission','미션만 있는 책'),type:'mission' as const}];expect(memoBooks(posts,[],'10101').map(b=>b.bookTitle)).toEqual(['책']);expect(groupBookMemos(posts).flatMap(g=>g.posts.map(p=>p.id))).toEqual(['memo'])});
