import {afterEach,describe,expect,it,vi} from 'vitest';
import {createSession,finishSession,parsePagesRead} from '../src/core';
import {loadState,persist,SEED} from '../src/data';
import {makeWorkbook,printHtml} from '../src/export';
afterEach(()=>vi.unstubAllGlobals());
describe('optional reading metadata',()=>{
 it('accepts unknown and zero pages but rejects negative, fractional and unsafe values',()=>{
  expect(parsePagesRead('')).toBeUndefined();expect(parsePagesRead('  ')).toBeUndefined();expect(parsePagesRead('0')).toBe(0);expect(parsePagesRead('25')).toBe(25);
  for(const value of ['-1','1.5','1e2','NaN','9007199254740992'])expect(parsePagesRead(value)).toBeNull();
 });
 it('carries book metadata from start through checkpoint and finish',()=>{
  const session=createSession(1000,'book','  작은 책  ');expect(session.bookTitle).toBe('작은 책');
  expect(finishSession({...session,lastSeenAt:30000},61000,{pagesRead:0})).toMatchObject({bookTitle:'작은 책',pagesRead:0,seconds:60});
 });
 it('roundtrips metadata and retains legacy sessions while dropping invalid optional values',()=>{
  let stored='';vi.stubGlobal('localStorage',{getItem:()=>stored,setItem:(_k:string,v:string)=>{stored=v}});
  const session={...createSession(1000,'a'),endedAt:61000,seconds:60,bookTitle:'=책 <이름>',pagesRead:0};
  persist({...structuredClone(SEED),sessions:[session,{...session,id:'bad',bookTitle:42,pagesRead:-2} as never,{...session,id:'old',bookTitle:undefined,pagesRead:undefined}],active:{...session,endedAt:null},lastBookTitle:'=책 <이름>'});
  const loaded=loadState();expect(loaded.sessions).toHaveLength(3);expect(loaded.sessions[0]).toMatchObject({bookTitle:'=책 <이름>',pagesRead:0});expect(loaded.sessions[1].bookTitle).toBeUndefined();expect(loaded.sessions[1].pagesRead).toBeUndefined();expect(loaded.active?.bookTitle).toBe('=책 <이름>');expect(loaded.lastBookTitle).toBe('=책 <이름>');
 });
 it('escapes titles in PDF and exports protected titles with numeric zero or blank pages',async()=>{
  const state={...structuredClone(SEED),sessions:[{...createSession(1000,'a'),endedAt:61000,seconds:60,bookTitle:'=<img src=x>',pagesRead:0},{...createSession(1000,'b'),endedAt:1000}]};
  const html=printHtml(state);expect(html).toContain('=&lt;img src=x&gt;');expect(html).not.toContain('=<img');expect(html).toContain('0쪽');expect(html).toContain('쪽수 미기록');
  const wb=await makeWorkbook(state);const sheet=wb.getWorksheet('독서 세션')!;expect(sheet.getRow(1).values).toContain('책 제목');expect(sheet.getRow(2).values).toContain("'=<img src=x>");expect(sheet.getCell(2,8).value).toBe(0);expect(sheet.getCell(3,8).value).toBe('');
  const {default:ExcelJS}=await import('exceljs');const restored=new ExcelJS.Workbook();await restored.xlsx.load(await wb.xlsx.writeBuffer());expect(restored.getWorksheet('독서 세션')!.getCell(2,7).value).toBe("'=<img src=x>");expect(restored.getWorksheet('독서 세션')!.getCell(2,8).value).toBe(0);
 });
});
