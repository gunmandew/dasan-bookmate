import {resolvePostPhoto} from './post-photos';
import {remoteEnabled,remoteRpc,getRemotePhoto} from './remote';
import fontStyles from './fonts.css?inline';
import {assertOperator,isOperator,loadOperatorState,postCohort,evaluateCompletion,type Cohort} from './operator';
import {memberDirectory,memberStateKey,SHARED_BOARD_KEY} from './repositories';
import {loadState,type Post} from './data';
import {dateTime,sanitizeCell,seoulDay,type Session} from './core';
import {commentRepository,type PostComment} from './comments-store';
import {bookKey,postBookTitle} from './memo-books';

type Student={studentId:string;name:string;nickname:string;seconds:number;complete:boolean;submitted:number;total:number;weeks:{week:number;reading:boolean;mission:boolean}[]};
export type ReportComment=PostComment&{photoDataUrl?:string;photoId?:string};
export type OperatorReport={cohort:Cohort;createdAt:number;posts:Post[];students:Student[];sessions:(Session&{studentId:string;nickname:string})[];includeSamples:boolean;comments?:ReportComment[];bookMemos?:Post[]};
// Only verified raster bytes become self-contained report images. No remote image URLs or SVG.
function rasterType(bytes:Uint8Array):'png'|'jpeg'|'webp'|undefined{
 if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b))return 'png';
 if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpeg';
 if(bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'webp';
}
function safePhoto(value?:string){if(!value||value.length>15*1024*1024)return undefined;const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);if(!match)return undefined;try{const bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));return rasterType(bytes)===match[1]?value:undefined}catch{return undefined}}
export async function prepareReportComments(comments:ReportComment[]):Promise<ReportComment[]>{
 return Promise.all(comments.map(async comment=>{let photoDataUrl=safePhoto(comment.photoDataUrl);if(comment.photo&&comment.photo.size<=10*1024*1024){const bytes=new Uint8Array(await comment.photo.arrayBuffer());const type=rasterType(bytes);if(type&&comment.photo.type===`image/${type}`){let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));photoDataUrl=`data:image/${type};base64,${btoa(binary)}`}}return{...comment,photoDataUrl}}));
}
async function prepareReportPosts(posts:Post[]){return Promise.all(posts.map(async post=>({...post,photoDataUrl:post.photoId||post.photoDataUrl?await resolvePostPhoto(post):undefined})))}
export async function collectOperatorReport(actorId:string,cohortId:string,includeSamples=false):Promise<OperatorReport>{
 assertOperator(actorId);
 if(remoteEnabled()){const report=await remoteRpc<OperatorReport>('report.collect',{cohortId,includeSamples});const hydrated:ReportComment[]=[];for(const comment of report.comments||[]){hydrated.push({...comment,photo:comment.photoId?await getRemotePhoto(comment.photoId):undefined})}return{...report,posts:await prepareReportPosts(report.posts),comments:await prepareReportComments(hydrated)}}
 const config=loadOperatorState(),cohort=config.cohorts.find(c=>c.id===cohortId);if(!cohort)throw new Error('보고할 기수를 선택해 주세요.');
 const people=await memberDirectory.list(actorId);assertOperator(actorId);
 const shared=loadState(SHARED_BOARD_KEY).posts;
 const allPosts=shared.filter(p=>p.type!=='memo'&&p.scope!=='library'&&postCohort(p)===cohort.id);
 const ids=[...new Set([...cohort.participantIds,...allPosts.filter(p=>p.owner==='local'&&['reading','mission'].includes(p.type)&&p.ownerId&&!isOperator(p.ownerId)&&/^\d{3,12}$/.test(p.ownerId)).map(p=>p.ownerId!)])];
 const sessions:OperatorReport['sessions']=[];
 const students=ids.map(studentId=>{const person=people.find(m=>m.studentId===studentId);const own=loadState(memberStateKey(studentId)).sessions.filter(s=>(s.cohortId||'cohort-default')===cohort.id&&(!s.studentId||s.studentId===studentId));const nickname=person?.nickname||person?.name||'미등록';sessions.push(...own.map(s=>({...s,studentId,nickname})));return{studentId,name:person?.name||'미등록',nickname,seconds:own.reduce((n,s)=>n+s.seconds,0),...evaluateCompletion(cohort,allPosts,studentId)}});
 const posts=allPosts.filter(p=>includeSamples||p.owner!=='sample').sort(postOrder);
 const bookMemos=[...new Map(shared.filter(p=>p.type==='memo'&&(includeSamples||p.owner!=='sample')&&!!bookKey(cohort.bookTitle)&&bookKey(postBookTitle(p,config.cohorts))===bookKey(cohort.bookTitle)).map(p=>[p.id,{...p,bookTitle:postBookTitle(p,config.cohorts)}])).values()].sort(postOrder);
 const comments=globalThis.indexedDB?await prepareReportComments((await Promise.all(posts.map(p=>commentRepository.list(p.id)))).flat()):[];
 assertOperator(actorId);
 return{cohort,createdAt:Date.now(),posts:await prepareReportPosts(posts),students,sessions,includeSamples,comments,bookMemos};
}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const typeName=(type:Post['type'])=>({reading:'독서 인증',mission:'미션',notice:'공지',prompt:'공지',memo:'메모'}[type]);
const postOrder=(a:Post,b:Post)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id);
function reportContent(r:OperatorReport){
 const eligible=(p:Post)=>r.includeSamples||p.owner!=='sample';
 const posts=r.posts.filter(p=>p.type!=='memo'&&eligible(p));
 const notices=posts.filter(p=>p.type==='notice'||p.type==='prompt').sort(postOrder);
 const weeks=[...new Set(posts.filter(p=>p.type==='reading'||p.type==='mission').map(p=>p.week))].sort((a,b)=>a-b);
 const sections=[{title:'공지사항',posts:notices},...weeks.map(week=>({
  title:`${week}주차`,
  posts:['reading','mission'].flatMap(type=>posts.filter(p=>p.week===week&&p.type===type).sort(postOrder)),
 }))];
 const memos=[...new Map([...(r.bookMemos||[]),...r.posts.filter(p=>p.type==='memo')].filter(p=>p.type==='memo'&&eligible(p)&&!!bookKey(r.cohort.bookTitle)&&bookKey(postBookTitle(p,[r.cohort]))===bookKey(r.cohort.bookTitle)).map(p=>[p.id,p])).values()].sort(postOrder);
 return{sections,memos,comments:(r.comments||[]).slice().sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id))};
}
export function operatorReportHtml(r:OperatorReport){
 const {sections,memos,comments}=reportContent(r);
 const authorLine=(p:Post)=>`${esc(p.author)}${p.ownerId?` · ${esc(p.ownerId)}`:''} · ${esc(dateTime(p.createdAt))}${p.owner==='sample'?' · 합성 예시':''}`;
 const renderPost=(p:Post)=>{
  const photo=safePhoto(p.photoDataUrl);
  const replies=comments.filter(c=>c.postId===p.id).map(c=>{
   const image=safePhoto(c.photoDataUrl);
   return `<div class="comment"><small>댓글 · ${esc(c.author)} · ${esc(dateTime(c.createdAt))}</small><p>${esc(c.body)}</p>${image?`<img src="${image}" alt="${esc(c.author)}의 댓글 사진">`:''}</div>`;
  }).join('');
  return `<article><header><h3>${esc(p.title)}</h3><small>${typeName(p.type)} · ${authorLine(p)}</small></header>${photo?`<img class="post-image" src="${photo}" alt="게시글 첨부 사진">`:''}<p>${esc(p.body)}</p>${p.pageNumber===undefined?'':`<small>쪽수: ${esc(String(p.pageNumber))}쪽</small>`}${p.quote?`<blockquote>${esc(p.quote)}</blockquote>`:''}${replies}</article>`;
 };
 const renderMemo=(p:Post)=>`<article class="report-memo"><header><span class="memo-page">쪽수: ${p.pageNumber===undefined?'미지정':`${esc(String(p.pageNumber))}쪽`}</span></header>${p.quote?`<blockquote class="memo-quotation"><span class="quotation-text">${esc(p.quote)}</span></blockquote>`:''}<div class="memo-reflection"><span class="reply-mark" aria-hidden="true">┗</span><div><header><strong>감상</strong><small>${authorLine(p)}</small></header><p>${esc(p.body)}</p></div></div></article>`;
 return `<!doctype html>
 <html lang="ko"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer">
 <title>${esc(r.cohort.title)} · 독서클럽 결과보고</title>
 <style>
 ${fontStyles}
 @page{size:A4;margin:18mm}
 *{box-sizing:border-box}
 body{max-width:176mm;margin:auto;color:#253e32;font:10pt/1.8 "Pretendard","Malgun Gothic",sans-serif}
 h1{font:24pt "Pretendard",sans-serif;border-bottom:3px solid #315547;padding-bottom:15px}
 h2{font-size:15pt;margin-top:26px;break-after:avoid}
 h3{margin:0;font-size:12pt;break-after:avoid}
 .meta{background:#f0eee5;padding:16px}
 header{break-inside:avoid;break-after:avoid}
 article{border-bottom:1px solid #d4dbd4;padding:16px 0}
 article p,blockquote{white-space:pre-wrap;overflow-wrap:anywhere;orphans:3;widows:3}
 .comment{margin:15px 0 0 12px;padding:10px 12px;border-left:2px solid #d4dbd4}
 .post-image,.comment img{display:block;max-width:100%;max-height:110mm;object-fit:contain;break-inside:avoid}
 small{color:#677468;font-size:9pt}
 button{padding:12px;background:#315547;color:white;border:0;margin:16px 0}
 .appendix{break-before:page}
 .appendix h2{margin-bottom:4px}
 .memo-book-title{margin:0 0 9px;font-size:12pt;font-weight:600;break-after:avoid}
 .memo-page{font-weight:600;font-size:10pt}
 .memo-quotation{position:relative;margin:10px 0;padding:10px 30px 12px;background:#f6f4ee;color:#3c4e41;font:11pt/1.8 "Ridibatang",Batang,serif;break-inside:avoid;break-after:avoid}
 .memo-quotation::before,.memo-quotation::after{position:absolute;color:#879481;font:29pt/1 Georgia,serif}
 .memo-quotation::before{content:"“";left:8px;top:7px}
 .memo-quotation::after{content:"”";right:8px;bottom:0}
 .memo-reflection{position:relative;padding-left:25px;margin:10px 0 0 13px}
 .reply-mark{position:absolute;left:0;top:0;color:#81907e;font-size:15pt;line-height:1.25}
 .memo-reflection header{line-height:1.5}
 .memo-reflection header small{display:block}
 .memo-reflection p{margin:6px 0 0}
 @media print{button{display:none}body{max-width:none}.memo-quotation{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
 </style></head><body>
 <button onclick="window.print()">인쇄 / PDF로 저장</button><small>DASAN BOOKMATE · 독서클럽</small>
 <h1>독서클럽 결과보고서</h1>
 <div class="meta"><strong>${esc(r.cohort.title)}</strong><br>주제도서: ${esc(r.cohort.bookTitle||'미설정')}<br>출력일: ${esc(dateTime(r.createdAt))} (Asia/Seoul)</div>
 ${sections.filter(s=>s.posts.length).map(s=>`<section><h2>${esc(s.title)}</h2>${s.posts.map(renderPost).join('')}</section>`).join('')||'<p>수록할 게시글이 없습니다.</p>'}
 <section class="appendix"><h2>책 속 메모</h2><p class="memo-book-title">${esc(r.cohort.bookTitle||'주제도서 미설정')}</p>${memos.map(renderMemo).join('')||'<p>메모가 없습니다.</p>'}</section>
 </body></html>`;
}
export async function operatorReportWorkbook(r:OperatorReport){
 const {default:ExcelJS}=await import('exceljs');const wb=new ExcelJS.Workbook();wb.creator='DASAN BOOKMATE';wb.title=`${r.cohort.title} · ${r.cohort.bookTitle} · 독서클럽 결과보고서`;wb.created=new Date(r.createdAt);
 const {sections,memos,comments}=reportContent(r),ordered=sections.flatMap(s=>s.posts);
 const addPosts=(name:string,rows:Post[])=>{const sheet=wb.addWorksheet(name);sheet.addRow(['ID','학번','닉네임','주차','유형','제목','본문','작성일','구분','관련 쪽수','책 속 문장','연결 도서']);for(const p of rows)sheet.addRow([sanitizeCell(p.id),sanitizeCell(p.ownerId||''),sanitizeCell(p.author),p.type==='memo'?'':p.week,typeName(p.type),sanitizeCell(p.type==='memo'?'':p.title),sanitizeCell(p.body),dateTime(p.createdAt),p.owner==='sample'?'합성 예시':'게시글',p.pageNumber??'',sanitizeCell(p.quote||''),sanitizeCell(p.bookTitle||'')]);return sheet};
 const postsSheet=addPosts('게시글',ordered);postsSheet.getRow(1).getCell(13).value='첨부 사진';for(const [i,p]of ordered.entries()){const photo=safePhoto(p.photoDataUrl);if(!photo)continue;const format=/^data:image\/(png|jpeg|webp)/.exec(photo)![1];const row=postsSheet.getRow(i+2);if(format==='webp')row.getCell(13).value='WebP 사진은 PDF / HTML 보고서에서 확인해 주세요.';else{const image=wb.addImage({base64:photo,extension:format as 'png'|'jpeg'});postsSheet.addImage(image,{tl:{col:12,row:i+1},ext:{width:160,height:120}});row.height=95;row.getCell(13).value='첨부 사진'}}
 const replies=wb.addWorksheet('댓글');replies.addRow(['ID','게시글 ID','닉네임','학번','본문','작성일','첨부 사진']);
 for(const p of ordered)for(const c of comments.filter(c=>c.postId===p.id)){const photo=safePhoto(c.photoDataUrl),row=replies.addRow([sanitizeCell(c.id),sanitizeCell(c.postId),sanitizeCell(c.author),sanitizeCell(c.authorId||''),sanitizeCell(c.body),dateTime(c.createdAt),photo?'첨부 사진':c.photoId||c.photo?'사진을 불러오지 못했습니다':'']);if(photo){const format=/^data:image\/(png|jpeg|webp)/.exec(photo)![1];if(format==='webp'){row.getCell(7).value='WebP 사진은 PDF / HTML 보고서에서 확인해 주세요.'}else{const image=wb.addImage({base64:photo,extension:format as 'png'|'jpeg'});replies.addImage(image,{tl:{col:6,row:row.number-1},ext:{width:160,height:120}});row.height=95}}}
 addPosts('선정 도서 메모',memos);
 for(const sheet of wb.worksheets){sheet.columns.forEach(c=>c.width=22);sheet.getRow(1).font={bold:true};sheet.views=[{state:'frozen',ySplit:1}];sheet.eachRow(row=>row.alignment={vertical:'top',wrapText:true});sheet.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0};sheet.headerFooter.oddHeader=`${r.cohort.title.replace(/&/g,'&&')} · ${r.cohort.bookTitle.replace(/&/g,'&&')}`;sheet.headerFooter.oddFooter='&P / &N'}return wb;
}
export async function downloadOperatorReport(r:OperatorReport){const wb=await operatorReportWorkbook(r);const data=await wb.xlsx.writeBuffer();const url=URL.createObjectURL(new Blob([data as ArrayBuffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=`bookmate-report-${seoulDay()}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

