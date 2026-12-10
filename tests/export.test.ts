import {it,expect} from 'vitest';
import {SEED} from '../src/data';
import {printHtml,makeWorkbook} from '../src/export';
it('escapes user text and limits printed posts to selected week',()=>{
 const state=structuredClone(SEED);state.posts.push({id:'unsafe',owner:'local',author:'<script>bad</script>',week:2,type:'reading',title:'<img src=x onerror=alert(1)>',body:'<script>alert(1)</script>',createdAt:1000});
 const html=printHtml(state,2,false);expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');expect(html).not.toContain('<script>');expect(html).not.toContain('조금 느리게 읽어도 괜찮아서');expect(html).not.toContain('초록책갈피');
});
it('writes literal strings and session seconds into a readable XLSX',async()=>{
 const state=structuredClone(SEED);state.guestbook=[{id:'actual',owner:'local',author:'학생',body:'직접 남긴 인사',createdAt:1000}];state.profile.nickname='=1+1';state.sessions=[{id:'test',startedAt:1000,endedAt:62000,seconds:61,day:'1970-01-01'}];const wb=await makeWorkbook(state);const bytes=await wb.xlsx.writeBuffer();const {default:ExcelJS}=await import('exceljs');const read=new ExcelJS.Workbook();await read.xlsx.load(bytes);expect(read.getWorksheet('요약')!.getCell('B5').value).toBe("'=1+1");expect(read.getWorksheet('독서 세션')!.getCell('E2').value).toBe(61);expect(read.getWorksheet('방명록')!.getCell('C2').value).toBe('직접 남긴 인사');expect(read.worksheets).toHaveLength(4);
});
