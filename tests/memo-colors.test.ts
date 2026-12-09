import {expect,it} from 'vitest';
import {pageMemoColors,memoAuthorKey} from '../src/memo-colors';
import type {Post} from '../src/data';
const note=(id:string,ownerId:string,time=1):Post=>({id,ownerId,author:'같은 별명',owner:'local',type:'memo',week:1,title:'',body:'내용',createdAt:time,pageNumber:100});
it('assigns distinct stable author colors per page, reusing each author color',()=>{const posts=[note('one','10101',1),note('two','20202',2),note('three','10101',3),...Array.from({length:15},(_,i)=>note('more-'+i,'student-'+i,10+i))];const colors=pageMemoColors(posts);expect(colors.size).toBe(17);expect(new Set(colors.values()).size).toBe(17);expect(colors.get(memoAuthorKey(posts[0]))).toBe(colors.get(memoAuthorKey(posts[2])));expect([...pageMemoColors([...posts].reverse())]).toEqual([...colors]);expect(memoAuthorKey({...posts[0],author:'바꾼 별명'})).toBe(memoAuthorKey(posts[0]))});
