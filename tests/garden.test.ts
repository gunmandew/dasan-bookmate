import {expect,it} from 'vitest';
import {createSession,finishSession,type Session} from '../src/core';
import {lastPageReached,readingProgress,readingGarden} from '../src/reading';
import {loadState,persist,SEED} from '../src/data';
import {makeWorkbook,printHtml} from '../src/export';
import {vi} from 'vitest';

const completed=(id:string,title:string,page:number,time:number):Session=>({...finishSession(createSession(time,id,title),time+60000)!,pageReached:page});
it('uses latest location per book without inventing the first or backwards page count',()=>{
 const history=[completed('old','책',20,1000),completed('new','책',84,100000),completed('other','다른 책',500,200000)];
 expect(lastPageReached(history,' 책 ')).toBe(84);
 expect(readingProgress(history,'책',112)).toEqual({pageReached:112,pagesRead:28});
 expect(readingProgress(history,'처음',112)).toEqual({pageReached:112,pagesRead:undefined});
 expect(readingProgress(history,'책',10).pagesRead).toBeUndefined();
 expect(readingProgress(history,'책',84).pagesRead).toBe(0);
 expect(readingProgress(history,'',112).pagesRead).toBeUndefined();
 expect(readingProgress(history,'책',undefined).pageReached).toBeUndefined();
});
it('preserves reached locations through storage and exports while retaining legacy counts',async()=>{
 let raw='';vi.stubGlobal('localStorage',{getItem:()=>raw,setItem:(_k:string,v:string)=>{raw=v}});
 try{
 const state={...structuredClone(SEED),sessions:[{...completed('a','책',112,1000),pagesRead:28},{...completed('b','책',84,500),pageReached:-1,pagesRead:10}]};
 persist(state);const loaded=loadState();expect(loaded.sessions[0]).toMatchObject({pageReached:112,pagesRead:28});expect(loaded.sessions[1].pageReached).toBeUndefined();expect(loaded.sessions[1].pagesRead).toBe(10);
 expect(printHtml(loaded)).toContain('112쪽까지 · 28쪽 읽음');const sheet=(await makeWorkbook(loaded)).getWorksheet('독서 세션')!;expect(sheet.getCell(2,9).value).toBe(112);expect(sheet.getCell(2,8).value).toBe(28);expect(sheet.getCell(3,9).value).toBe('');
 }finally{vi.unstubAllGlobals()}
});
it('splits Seoul midnight, includes active reading, and returns a stable 16-week grid',()=>{
 const start=Date.parse('2026-12-03T23:50:00+09:00');
 const session=finishSession(createSession(start,'midnight'),start+1800000)!;
 const end=Date.parse('2026-12-04T12:00:00+09:00');
 const cells=readingGarden([session],createSession(end-60000,'active'),end);
 expect(cells).toHaveLength(112);expect(cells.at(-1)?.day).toBe('2026-12-05');
 expect(cells.find(c=>c.day==='2026-12-03')?.seconds).toBe(600);
 expect(cells.find(c=>c.day==='2026-12-04')?.seconds).toBe(1260);
});
