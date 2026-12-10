import {test,expect,type Page} from '@playwright/test';
import {STATIONS} from '../src/core';
async function point(page:Page){const text=(await page.getByTestId('position').textContent())!;const [x,z]=text.split(',').map(Number);return{x,z}}
test('right drag rotates without opening a menu and reset restores movement; no minimap',async({page})=>{
 await page.goto('/');await page.locator('canvas').waitFor();await expect(page.getByText('로딩 중…',{exact:true})).toHaveCount(0);await expect(page.getByRole('complementary',{name:'서재 안내도'})).toHaveCount(0);
 const before=await page.screenshot();await page.mouse.move(600,350);await page.mouse.down({button:'right'});await page.mouse.move(790,430,{steps:12});await page.mouse.up({button:'right'});await page.waitForTimeout(500);const after=await page.screenshot();expect(before.some((value:number,index:number)=>value!==after[index])).toBe(true);await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.keyboard.down('w');try{await expect.poll(async()=>(await point(page)).x).toBeGreaterThan(.1)}finally{await page.keyboard.up('w')}await page.getByRole('button',{name:'시점 초기화'}).click();
 await page.getByRole('button',{name:'도움 메뉴'}).click();await expect(page.getByText('혼자는 아닌 공간.',{exact:false})).toHaveCount(0);
});
async function walkTo(page:Page,x:number,z:number){
 const angle=Math.atan2(4.7,11.3);let previous='';let stuck=0;
 for(let i=0;i<400;i++){
  const p=await point(page);const dx=x-p.x,dz=z-p.z;if(Math.hypot(dx,dz)<.38)return;
  const sx=dx*Math.cos(angle)-dz*Math.sin(angle),sy=dx*Math.sin(angle)+dz*Math.cos(angle);const max=Math.max(Math.abs(sx),Math.abs(sy));
  const keys:string[]=[];if(Math.abs(sx)>max*.42)keys.push(sx>0?'d':'a');if(Math.abs(sy)>max*.42)keys.push(sy>0?'s':'w');
  for(const k of keys)await page.keyboard.down(k);try{await expect.poll(async()=>{const q=await point(page);return Math.hypot(q.x-p.x,q.z-p.z)},{timeout:4000,intervals:[100,150,250]}).toBeGreaterThan(.05)}finally{for(const k of keys)await page.keyboard.up(k)}
  const current=JSON.stringify(await point(page));stuck=current===previous?stuck+1:0;previous=current;if(stuck>8)throw new Error(`Blocked while walking to ${x},${z} at ${current}; focus=${await page.evaluate(()=>document.activeElement?.tagName)}`);
 }throw new Error(`Did not reach ${x},${z}; stopped at ${JSON.stringify(await point(page))}`);
}
test('separate board, sticky memo wall and hall are reachable and open independently',async({page})=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',e=>{errors.push(e.message);console.log('Layout page error:',e.message)});await page.goto('/');await page.locator('canvas').waitFor();await expect(page.getByText('로딩 중…',{exact:true})).toHaveCount(0);await page.screenshot({path:'test-results/new-layout-entry.png'});
 const board=STATIONS.find(s=>s.id==='board')!,hall=STATIONS.find(s=>s.id==='marathon')!,memo=STATIONS.find(s=>s.id==='memos')!;
 await walkTo(page,board.approach.x,board.approach.z);await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'게시판',exact:true})).toBeVisible();await page.keyboard.press('Escape');await page.screenshot({path:'test-results/new-layout-board.png'});
 await walkTo(page,hall.approach.x,-6.1);await walkTo(page,hall.approach.x,hall.approach.z);await expect(page.getByRole('button',{name:/명예의 전당 열기/})).toBeVisible();await page.screenshot({path:'test-results/new-layout-hall.png'});await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'명예의 전당',exact:true})).toBeVisible();await expect(page.getByRole('progressbar')).toBeVisible();await page.keyboard.press('Escape');
 await page.locator('canvas').focus();await walkTo(page,hall.approach.x,-6.1);await walkTo(page,memo.approach.x,-6.1);await walkTo(page,memo.approach.x,memo.approach.z);await expect(page.getByRole('button',{name:/책 속 메모 열기/})).toBeVisible();await page.screenshot({path:'test-results/new-layout-memos.png'});await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'책 속 메모',exact:true})).toBeVisible();await expect(page.locator('.book-library')).toBeVisible();expect(errors).toEqual([]);
});
