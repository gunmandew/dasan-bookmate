import {afterEach,expect,it,vi} from 'vitest';
import type {Post} from '../src/data';
import {operatorReportHtml,operatorReportWorkbook,collectOperatorReport,prepareReportComments,type OperatorReport} from '../src/operator-report';
import {localMembers,SHARED_BOARD_KEY} from '../src/repositories';
import {loadOperatorState,operatorRepository} from '../src/operator';
import {SEED} from '../src/data';
import {commentRepository} from '../src/comments-store';
const post=(id:string,type:Post['type'],week=1,extra:Partial<Post>={}):Post=>({id,type,week,title:id,body:`body-${id}`,createdAt:week,author:'작성자',owner:'local',cohortId:'cohort-default',...extra});
const report=():OperatorReport=>({cohort:{id:'cohort-default',title:'기수',bookTitle:'선정 책',requiredWeeks:[1,2],participantIds:[],archived:false},createdAt:1000,includeSamples:false,students:[],sessions:[],posts:[post('mission1','mission'),post('read2','reading',2),post('read1','reading'),post('notice','notice',7,{createdAt:0}),post('prompt','prompt',3),post('memo','memo',1,{bookTitle:'선정 책'}),post('wrong-memo','memo',1,{bookTitle:'다른 책'})]});
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks()});
it('exports notices, weekly reading and mission posts with comments, then selected-book memos without operational tables',async()=>{
 const r={...report(),comments:[{id:'comment',postId:'read1',author:'댓글쓴이',body:'=댓글 <내용>',createdAt:9}],bookMemos:[post('memo','memo',1,{bookTitle:'선정 책',pageNumber:12,quote:'마음에 남은 <문장>'}),post('library-memo','memo',1,{scope:'library',bookTitle:' 선정 책 ',createdAt:3})]};
 // The legacy memo in posts and the same memo in bookMemos have identical content.
 r.posts=r.posts.map(p=>p.id==='memo'?r.bookMemos[0]:p);
 const html=operatorReportHtml(r);const ordered=['body-notice','body-prompt','body-read1','=댓글 &lt;내용&gt;','body-mission1','body-read2','body-memo','body-library-memo'];
 for(let i=1;i<ordered.length;i++)expect(html.indexOf(ordered[i])).toBeGreaterThan(html.indexOf(ordered[i-1]));
 expect(html.match(/body-memo/g)).toHaveLength(1);expect(html).not.toContain('body-wrong-memo');expect(html).not.toContain('<table');expect(html).not.toContain('운영 결과');expect(html).not.toContain('참가자 독서 기록');
 expect(html.match(/<h2>1주차<\/h2>/g)).toHaveLength(1);
 expect(html).toContain('<h2>2주차</h2>');
 expect(html).toContain('주제도서: 선정 책');
 expect(html).toContain('출력일:');
 expect(html).not.toContain('수록 순서');
 expect(html).not.toContain('선택 기수의 공지');
 expect(html).toContain('<h2>책 속 메모</h2><p class="memo-book-title">선정 책</p>');
 const appendix=html.slice(html.indexOf('<section class="appendix">'));
 expect(appendix.indexOf('쪽수: 12쪽')).toBeLessThan(appendix.indexOf('마음에 남은 &lt;문장&gt;'));
 expect(appendix.indexOf('마음에 남은 &lt;문장&gt;')).toBeLessThan(appendix.indexOf('body-memo'));
 expect(appendix).toContain('<span class="reply-mark" aria-hidden="true">┗</span>');
 expect(appendix.match(/class="memo-quotation"/g)).toHaveLength(1);
 const wb=await operatorReportWorkbook(r);expect(wb.worksheets.map(s=>s.name)).toEqual(['게시글','댓글','선정 도서 메모']);
 expect(wb.getWorksheet('게시글')!.getColumn(1).values.slice(2)).toEqual(['notice','prompt','read1','mission1','read2']);
 expect(wb.getWorksheet('댓글')!.getCell('E2').value).toBe("'=댓글 <내용>");expect(wb.getWorksheet('선정 도서 메모')!.getColumn(1).values.slice(2)).toEqual(['memo','library-memo']);
});
it('loads actual repository comments and embeds verified raster photos, rejecting active image content',async()=>{
 const values=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v),removeItem:(k:string)=>values.delete(k)});
 await localMembers.enter({studentId:'20250105',name:'정서림',nickname:'사서'});values.set(SHARED_BOARD_KEY,JSON.stringify({...SEED,posts:[post('read','reading')]}));
 const png=new Blob([Uint8Array.from([137,80,78,71,13,10,26,10])],{type:'image/png'});
 vi.stubGlobal('indexedDB',{});vi.spyOn(commentRepository,'list').mockResolvedValue([{id:'actual',postId:'read',author:'실제 댓글',body:'저장된 댓글',createdAt:2,photo:png}]);
 const r=await collectOperatorReport('20250105','cohort-default');expect(r.comments?.[0].body).toBe('저장된 댓글');expect(operatorReportHtml(r)).toContain('<img src="data:image/png;base64,');expect((await operatorReportWorkbook(r)).getWorksheet('댓글')!.getImages()).toHaveLength(1);
 const malicious=await prepareReportComments([{id:'bad',postId:'read',author:'x',body:'x',createdAt:3,photo:new Blob(['<svg onload="alert(1)">'],{type:'image/png'}),photoDataUrl:'data:image/svg+xml;base64,PHN2Zz4='}]);
 expect(malicious[0].photoDataUrl).toBeUndefined();expect(operatorReportHtml({...r,comments:malicious})).not.toContain('<img');
});
it('collects selected-title memos across scopes using their original cohort for legacy titles',async()=>{
 const values=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v),removeItem:(k:string)=>values.delete(k)});
 await localMembers.enter({studentId:'20250105',name:'정서림',nickname:'사서'});const config=loadOperatorState();config.cohorts[0].bookTitle='선정 책';config.cohorts.push({...config.cohorts[0],id:'old',title:'과거',bookTitle:'선정 책'},{...config.cohorts[0],id:'other',title:'다른 기수',bookTitle:'다른 책'});await operatorRepository.save('20250105',config);
 values.set(SHARED_BOARD_KEY,JSON.stringify({...SEED,posts:[post('read','reading'),post('lib','memo',1,{scope:'library',bookTitle:' 선정 책 '}),post('legacy','memo',1,{cohortId:'old'}),post('wrong','memo',1,{cohortId:'other'}),post('sample','memo',1,{owner:'sample',bookTitle:'선정 책'})]}));
 const r=await collectOperatorReport('20250105','cohort-default');expect(r.posts.map(p=>p.id)).toEqual(['read']);expect(r.bookMemos?.map(p=>p.id)).toEqual(['legacy','lib']);expect(r.bookMemos?.find(p=>p.id==='legacy')?.bookTitle).toBe('선정 책');
});



it('embeds verified post photos in PDF HTML and the weekly post workbook sheet',async()=>{const r=report();r.posts[0].photoDataUrl='data:image/png;base64,iVBORw0KGgo=';const html=operatorReportHtml(r);expect(html).toContain('class="post-image"');expect(html).toContain('alt="게시글 첨부 사진"');const wb=await operatorReportWorkbook(r);expect(wb.getWorksheet('게시글')!.getImages()).toHaveLength(1);r.posts[0].photoDataUrl='data:image/svg+xml;base64,PHN2Zz4=';expect(operatorReportHtml(r)).not.toContain('src="data:image/svg');expect((await operatorReportWorkbook(r)).getWorksheet('게시글')!.getImages()).toHaveLength(0)});
