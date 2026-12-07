import {enterLocalDemo} from './demo-entry.mjs';
import {chromium} from '@playwright/test';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];const external=[];
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173/')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))external.push(r.url())});
await page.goto('http://127.0.0.1:4173/');await enterLocalDemo(page);await page.locator('canvas').waitFor();await page.waitForTimeout(1200);
const rect=await page.locator('canvas').boundingBox();if(rect.width!==1440||rect.height!==1000)throw new Error('Production canvas does not fill viewport');
await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape');await page.getByRole('button',{name:'독서 기록',exact:true}).click();await page.getByRole('button',{name:'PDF / XLSX 내보내기'}).click();const download=page.waitForEvent('download');await page.getByRole('button',{name:'전체 로컬 데이터 XLSX 저장'}).click();await(await download).saveAs('test-results/production-records.xlsx');
console.log(JSON.stringify({production:true,canvas:rect,errors,externalRequests:external}));if(errors.length||external.length)throw new Error('Production errors or external requests');await browser.close();
