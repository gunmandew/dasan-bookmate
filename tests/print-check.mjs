import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
await fs.mkdir('test-results',{recursive:true});
const browser=await chromium.launch({headless:true});const page=await browser.newPage();await page.goto('http://127.0.0.1:5176');
const html=await page.evaluate(async()=>{
 const {SEED}=await import('/src/data.ts');const {printHtml}=await import('/src/export.ts');const s=structuredClone(SEED);
 for(let i=0;i<48;i++)s.posts.push({id:'long'+i,owner:'sample',author:'합성독자 '+i,week:1+i%3,type:'reading',title:`긴 글 출력 검증 ${String(i).padStart(2,'0')}`,body:Array.from({length:18},(_,j)=>`문단 ${i}-${j}: 오늘 읽은 책에서 발견한 문장을 일상과 연결해 보았습니다. 조용한 도서관에서 생각을 차곡차곡 기록합니다.`).join('\n\n'),createdAt:Date.UTC(2026,11,4)});
 return printHtml(s,-1,true);
});await fs.writeFile('test-results/print-stress.html',html);await page.setContent(html);await page.emulateMedia({media:'print'});await page.pdf({path:'test-results/print-stress.pdf',format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:'<div></div>',footerTemplate:'<div style="width:100%;text-align:center;font-size:9px;color:#777"><span class="pageNumber"></span> / <span class="totalPages"></span></div>'});
await page.emulateMedia({media:'screen'});await page.setViewportSize({width:794,height:1123});await page.screenshot({path:'test-results/print-screen.png'});console.log('A4 synthetic stress PDF saved');await browser.close();
