import {test,expect,type Page} from '@playwright/test';
async function use2D(page:Page){await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape')}
async function point(page:Page){const text=(await page.getByTestId('position').textContent())!;const [x,z]=text.split(',').map(Number);return{x,z}}
test('right drag rotates without opening a menu and reset restores movement; no minimap',async({page})=>{
 await page.goto('/');await page.locator('canvas').waitFor();await page.waitForTimeout(700);await expect(page.getByRole('complementary',{name:'서재 안내도'})).toHaveCount(0);
 const before=await page.screenshot();await page.mouse.move(600,350);await page.mouse.down({button:'right'});await page.mouse.move(790,430,{steps:12});await page.mouse.up({button:'right'});await page.waitForTimeout(500);const after=await page.screenshot();expect(before.some((value:number,index:number)=>value!==after[index])).toBe(true);await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.keyboard.down('w');await page.waitForTimeout(550);await page.keyboard.up('w');await page.waitForTimeout(180);expect((await point(page)).x).toBeGreaterThan(.1);await page.getByRole('button',{name:'시점 초기화'}).click();
 await page.getByRole('button',{name:'도움 메뉴'}).click();await expect(page.getByText('혼자는 아닌 공간.',{exact:false})).toHaveCount(0);
});
async function walkTo(page:Page,x:number,z:number){
 const angle=Math.atan2(4.7,11.3);let previous='';let stuck=0;
 for(let i=0;i<150;i++){
  const p=await point(page);const dx=x-p.x,dz=z-p.z;if(Math.hypot(dx,dz)<.38)return;
  const sx=dx*Math.cos(angle)-dz*Math.sin(angle),sy=dx*Math.sin(angle)+dz*Math.cos(angle);const max=Math.max(Math.abs(sx),Math.abs(sy));
  const keys:string[]=[];if(Math.abs(sx)>max*.42)keys.push(sx>0?'d':'a');if(Math.abs(sy)>max*.42)keys.push(sy>0?'s':'w');
  for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(100);for(const k of keys)await page.keyboard.up(k);await page.waitForTimeout(100);
  const current=JSON.stringify(await point(page));stuck=current===previous?stuck+1:0;previous=current;if(stuck>8)throw new Error(`Blocked while walking to ${x},${z} at ${current}`);
 }throw new Error(`Did not reach ${x},${z}`);
}
test('full viewport world and physical station interaction',async({page})=>{
 test.setTimeout(180000);await page.goto('/');await page.locator('canvas').waitFor();await page.waitForTimeout(400);
 await expect(page.getByRole('heading',{name:'다산의 서재',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'방명록',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'독서 시작',exact:true})).toHaveCount(0);
 const viewport=page.viewportSize()!;const canvas=await page.locator('canvas').boundingBox();expect(canvas?.width).toBe(viewport.width);expect(canvas?.height).toBe(viewport.height);
 await walkTo(page,0,2.05);await walkTo(page,6.45,2.05);await expect(page.getByRole('button',{name:/방명록 열기/})).toBeVisible();await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'방명록'})).toBeVisible();await page.keyboard.press('Escape');
 await walkTo(page,0,2.05);await walkTo(page,0,6.7);await walkTo(page,6.1,6.7);await walkTo(page,6.1,5.6);await expect(page.getByRole('button',{name:/독서 기록 열기/})).toBeVisible();await page.getByRole('button',{name:/독서 기록 열기/}).click();await expect(page.getByRole('dialog')).toContainText('독서 기록');
});
test('local timer recovery and board CRUD through accessible 2D mode',async({page})=>{
 await page.goto('/');await use2D(page);await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();
 await expect(page.getByText('1-1번 자리에서 쉬고 있어요')).toBeVisible();await page.getByRole('button',{name:'독서 시작',exact:true}).click();await page.waitForTimeout(1200);await page.reload();
 await expect(page.getByRole('dialog')).toContainText('진행 중 독서');await page.getByRole('button',{name:'이어 읽기',exact:true}).click();await page.getByRole('button',{name:'독서 종료',exact:true}).click();await use2D(page);
 await page.getByRole('button',{name:'독서 기록',exact:true}).click();await expect(page.getByTestId('session-record')).toHaveCount(1);await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'게시판',exact:true}).click();await page.getByRole('button',{name:'1주차',exact:true}).click();await page.getByRole('button',{name:'기록 남기기'}).click();await page.getByLabel('제목').fill('나의 첫 독서');await page.getByLabel('내용').fill('오늘 마음에 남은 문장을 기록합니다.');await page.getByRole('button',{name:'저장하기',exact:true}).click();await expect(page.getByText('나의 첫 독서',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'수정 나의 첫 독서'}).click();await page.getByLabel('제목').fill('수정한 독서');await page.getByRole('button',{name:'저장하기',exact:true}).click();await page.reload();await use2D(page);await page.getByRole('button',{name:'게시판',exact:true}).click();await page.getByRole('button',{name:'1주차',exact:true}).click();await expect(page.getByText('수정한 독서',{exact:true})).toBeVisible();await page.getByRole('button',{name:'삭제 수정한 독서'}).click();await expect(page.getByText('수정한 독서',{exact:true})).toHaveCount(0);
});
test('mobile touch movement, guestbook and fixed mascot coat preference',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await page.locator('canvas').waitFor();await page.waitForTimeout(300);const before=await page.getByTestId('position').textContent();const up=page.getByRole('button',{name:'위로 이동'});const box=(await up.boundingBox())!;await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForTimeout(650);await page.mouse.up();await expect(page.getByTestId('position')).not.toHaveText(before!);
 await page.getByRole('button',{name:'프로필 설정'}).click();await expect(page.getByText('외투 색상',{exact:true})).toBeVisible();await page.getByRole('button',{name:'버건디',exact:true}).click();await page.getByRole('button',{name:'저장하기'}).click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1')!).profile.color)).toBe('#7c3545');
 await use2D(page);await page.getByRole('button',{name:'방명록',exact:true}).click();await page.getByLabel('방명록 내용').fill('좋은 독서 시간이에요.');await page.getByRole('button',{name:'방명록 남기기'}).click();await expect(page.getByText('좋은 독서 시간이에요.',{exact:true})).toBeVisible();
});
test('active duplicate tab does not trap focus; corrupt storage recovers',async({page,context})=>{
 await page.goto('/');await use2D(page);await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();await page.getByRole('button',{name:'독서 시작',exact:true}).click();
 const other=await context.newPage();await other.goto('/');await expect(other.getByRole('dialog',{name:'다중 탭 이용 안내'})).toBeVisible();await expect(other.getByRole('button',{name:'다시 확인하기'})).toBeFocused();await expect(other.getByRole('dialog')).toHaveCount(1);await other.close();
 await page.getByRole('button',{name:'독서 종료',exact:true}).click();await page.evaluate(()=>localStorage.setItem('dasan-bookmate-local-v1','{invalid'));await page.reload();await expect(page.getByRole('heading',{name:'다산의 서재',exact:true})).toBeVisible();
});
test('A4 print popup and XLSX download',async({page})=>{
 await page.goto('/');await use2D(page);await page.getByRole('button',{name:'독서 기록',exact:true}).click();await page.getByRole('button',{name:'PDF / XLSX 내보내기'}).click();const popupPromise=page.waitForEvent('popup');await page.getByRole('button',{name:'A4 인쇄 화면 열기'}).click();const popup=await popupPromise;await expect(popup.getByRole('heading',{name:'함께 읽은 시간의 기록'})).toBeVisible();await popup.pdf({path:'test-results/local-report.pdf',format:'A4',printBackground:true});await popup.close();
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'전체 로컬 데이터 XLSX 저장'}).click();const download=await downloadPromise;expect(download.suggestedFilename()).toMatch(/\.xlsx$/);await download.saveAs('test-results/local-records.xlsx');
});
