import {test,expect,type Page} from '@playwright/test';
import {PerspectiveCamera,Vector3} from 'three';
import {cameraPosition,DEFAULT_ORBIT,STATIONS} from '../src/core';
async function use2D(page:Page){await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape')}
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
  for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(100);for(const k of keys)await page.keyboard.up(k);await page.waitForTimeout(100);
  const current=JSON.stringify(await point(page));stuck=current===previous?stuck+1:0;previous=current;if(stuck>8)throw new Error(`Blocked while walking to ${x},${z} at ${current}`);
 }throw new Error(`Did not reach ${x},${z}; stopped at ${JSON.stringify(await point(page))}`);
}
test('front wall boards are reached from the main aisle and open independently',async({page})=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await page.locator('canvas').waitFor();await expect(page.getByText('로딩 중…',{exact:true})).toHaveCount(0);
 await page.waitForTimeout(600);await page.screenshot({path:'test-results/front-wall-entry.png'});
 await walkTo(page,-1.25,-6.2);await expect(page.getByRole('button',{name:/게시판 열기/})).toBeVisible();await page.screenshot({path:'test-results/front-wall-close.png'});
 await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'게시판',exact:true})).toBeVisible();await page.keyboard.press('Escape');
 await walkTo(page,1.25,-6.2);await expect(page.getByRole('button',{name:/독서마라톤 열기/})).toBeVisible();await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'독서마라톤',exact:true})).toBeVisible();await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','0');
 await page.keyboard.press('Escape');await page.waitForTimeout(600);const p=await point(page);const size=page.viewportSize()!;const camera=new PerspectiveCamera(52,size.width/size.height,.1,100);const location=cameraPosition(p,DEFAULT_ORBIT);camera.position.set(location.x,location.y,location.z);camera.lookAt(p.x,1.65,p.z);camera.updateMatrixWorld();const target=new Vector3(3,2.85,-7.26).project(camera);await page.mouse.click((target.x+1)*size.width/2,(1-target.y)*size.height/2);await expect(page.getByRole('dialog',{name:'독서마라톤',exact:true})).toBeVisible();await page.keyboard.press('Escape');await walkTo(page,.15,-6.2);await expect(page.getByRole('button',{name:/책 속 메모 열기/})).toBeVisible();await page.screenshot({path:'test-results/front-memo-object.png',animations:'disabled'});await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'책 속 메모',exact:true})).toBeVisible();await expect(page.locator('.book-library')).toBeVisible();expect(errors).toEqual([]);
});
test('full viewport world and physical station interaction',async({page})=>{
 test.setTimeout(240000);await page.goto('/');await page.locator('canvas').waitFor();await page.waitForTimeout(400);
 await expect(page.getByRole('heading',{name:'다산의 서재',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'방명록',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'독서 시작',exact:true})).toHaveCount(0);
 const viewport=page.viewportSize()!;const canvas=await page.locator('canvas').boundingBox();expect(canvas?.width).toBe(viewport.width);expect(canvas?.height).toBe(viewport.height);
 const guest=STATIONS.find(s=>s.id==='guest')!,records=STATIONS.find(s=>s.id==='records')!;
 await walkTo(page,0,4);await walkTo(page,guest.approach.x,4);await walkTo(page,guest.approach.x,guest.approach.z);await expect(page.getByRole('button',{name:/방명록 열기/})).toBeVisible();await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'방명록'})).toBeVisible();await page.keyboard.press('Escape');
 await walkTo(page,records.approach.x,records.approach.z);await expect(page.getByRole('button',{name:/독서 기록 열기/})).toBeVisible();await page.getByRole('button',{name:/독서 기록 열기/}).click();await expect(page.getByRole('dialog')).toContainText('독서 기록');
});
test('local timer recovery and board CRUD through accessible 2D mode',async({page})=>{
 await page.goto('/');await use2D(page);await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();
 await expect(page.getByText('1-1번 자리에서 쉬고 있어요')).toBeVisible();await page.getByRole('button',{name:'독서 시작',exact:true}).click();await page.getByRole('button',{name:'독서 시작하기',exact:true}).click();await page.waitForTimeout(1200);await page.reload();
 await expect(page.getByRole('dialog')).toContainText('진행 중 독서');await page.getByRole('button',{name:'이어 읽기',exact:true}).click();await page.getByRole('button',{name:'독서 종료',exact:true}).click();await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();await use2D(page);
 await page.getByRole('button',{name:'독서 기록',exact:true}).click();await expect(page.getByTestId('session-record')).toHaveCount(1);await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'게시판',exact:true}).click();await page.getByRole('button',{name:'1주차',exact:true}).click();await page.getByRole('button',{name:'기록 남기기'}).click();await page.getByLabel('제목').fill('나의 첫 독서');await page.getByLabel('내용').fill('오늘 마음에 남은 문장을 기록합니다.');await page.getByRole('button',{name:'저장하기',exact:true}).click();await expect(page.getByText('나의 첫 독서',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'수정 나의 첫 독서'}).click();await page.getByLabel('제목').fill('수정한 독서');await page.getByRole('button',{name:'저장하기',exact:true}).click();await page.reload();await use2D(page);await page.getByRole('button',{name:'게시판',exact:true}).click();await page.getByRole('button',{name:'1주차',exact:true}).click();await expect(page.getByText('수정한 독서',{exact:true})).toBeVisible();await page.getByRole('button',{name:'삭제 수정한 독서'}).click();await expect(page.getByText('수정한 독서',{exact:true})).toHaveCount(0);
});
test('mobile touch movement, guestbook and fixed mascot coat preference',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await page.locator('canvas').waitFor();await page.waitForTimeout(300);const before=await page.getByTestId('position').textContent();const up=page.getByRole('group',{name:'이동 조이스틱'});const box=(await up.boundingBox())!;await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2,box.y+box.height/2-32,{steps:6});await page.waitForTimeout(650);await page.mouse.up();await expect(page.getByTestId('position')).not.toHaveText(before!);
 await page.getByRole('button',{name:'프로필 설정'}).click();await expect(page.getByText('외투 색상',{exact:true})).toBeVisible();await page.getByRole('button',{name:'버건디',exact:true}).click();await page.getByRole('button',{name:'저장하기'}).click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!).profile.color)).toBe('#7c3545');
 await use2D(page);await page.getByRole('button',{name:'방명록',exact:true}).click();await page.getByLabel('방명록 내용').fill('좋은 독서 시간이에요.');await page.getByRole('button',{name:'방명록 남기기'}).click();await expect(page.getByText('좋은 독서 시간이에요.',{exact:true})).toBeVisible();
});
test('active duplicate tab does not trap focus; corrupt storage recovers',async({page,context})=>{
 await page.goto('/');await use2D(page);await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();await page.getByRole('button',{name:'독서 시작',exact:true}).click();
 await page.getByRole('button',{name:'독서 시작하기',exact:true}).click(); const other=await context.newPage();await other.goto('/');await expect(other.getByRole('dialog',{name:'다중 탭 이용 안내'})).toBeVisible();await expect(other.getByRole('button',{name:'다시 확인하기'})).toBeFocused();await expect(other.getByRole('dialog')).toHaveCount(1);await other.close();
 await page.getByRole('button',{name:'독서 종료',exact:true}).click();await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();await page.evaluate(()=>localStorage.setItem('dasan-bookmate-local-v1:student:00000','{invalid'));await page.reload();await expect(page.getByRole('heading',{name:'다산의 서재',exact:true})).toBeVisible();
});
test('ordinary reading records have no operator report controls',async({page})=>{await page.goto('/');await use2D(page);await page.getByRole('button',{name:'독서 기록',exact:true}).click();await expect(page.getByRole('button',{name:/내보내기|엑셀 저장|PDF/})).toHaveCount(0);await page.keyboard.press('Escape');await page.getByRole('button',{name:'도움 메뉴'}).click();await expect(page.getByRole('button',{name:'운영자 페이지',exact:true})).toHaveCount(0)});

test('optional book and pages flow freezes end time, resumes on cancel, survives reload and stands after save',async({page})=>{
 await page.clock.install();await page.goto('/');await use2D(page);await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();
 await page.getByRole('button',{name:'독서 시작',exact:true}).click();await page.getByLabel('책 제목 (선택)').fill('작은 책 <숲>');await page.clock.fastForward(10000);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!).active)).toBeNull();await page.getByRole('button',{name:'독서 시작하기',exact:true}).click();
 await page.clock.fastForward(2000);await page.getByRole('button',{name:'독서 종료',exact:true}).click();await page.clock.fastForward(10000);await page.getByRole('button',{name:'계속 읽기',exact:true}).click();await page.clock.fastForward(1000);
 await page.keyboard.press('e');await expect(page.getByRole('dialog',{name:'독서 마무리'})).toBeVisible();await page.getByLabel('마지막으로 읽은 쪽 (선택)').fill('-1');await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();await expect(page.getByRole('alert')).toContainText('0 이상의 정수');
 await page.getByLabel('마지막으로 읽은 쪽 (선택)').fill('0');await page.clock.fastForward(10000);await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();
 const session=await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!).sessions[0]);expect(session.bookTitle).toBe('작은 책 <숲>');expect(session.pageReached).toBe(0);expect(session.pagesRead).toBeUndefined();expect(session.seconds).toBeGreaterThanOrEqual(13);expect(session.seconds).toBeLessThan(15);await expect(page.getByRole('region',{name:'착석 독서'})).toHaveCount(0);
 await page.getByRole('button',{name:'독서 기록',exact:true}).click();await expect(page.getByTestId('session-record')).toContainText('작은 책 <숲>');await expect(page.getByTestId('session-record')).toContainText('0쪽');await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();await page.getByRole('button',{name:'독서 시작',exact:true}).click();await expect(page.getByLabel('책 제목 (선택)')).toHaveValue('작은 책 <숲>');await page.getByRole('button',{name:'독서 시작하기',exact:true}).click();await page.reload();
 await expect(page.getByRole('dialog',{name:'진행 중 독서'})).toContainText('작은 책 <숲>');await page.getByRole('button',{name:'이어 읽기',exact:true}).click();await page.getByRole('button',{name:'독서 종료',exact:true}).click();await expect(page.getByLabel('책 제목 (선택)')).toHaveValue('작은 책 <숲>');await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!));expect(data.sessions).toHaveLength(2);expect(data.sessions[0].pagesRead).toBeUndefined();
});

test('blank book and unknown pages remain optional, end can add a forgotten book title',async({page})=>{
 await page.goto('/');await use2D(page);await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();await page.getByRole('button',{name:'독서 시작',exact:true}).click();await page.keyboard.press('Escape');expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!).active)).toBeNull();
 await page.getByRole('button',{name:'독서 시작',exact:true}).click();await page.getByRole('button',{name:'독서 시작하기',exact:true}).click();await page.getByRole('button',{name:'독서 종료',exact:true}).click();await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'독서 종료',exact:true})).toBeVisible();await page.getByRole('button',{name:'일어나기',exact:false}).click();await page.getByLabel('책 제목 (선택)').fill('뒤늦게 적은 책');await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();
 const session=await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!).sessions[0]);expect(session.bookTitle).toBe('뒤늦게 적은 책');expect(session.pagesRead).toBeUndefined();
});

test('recovery end collects pages at the last checkpoint and cancel returns to recovery',async({page})=>{
 const startedAt=Date.UTC(2026,11,1,0);const lastSeenAt=startedAt+60000;
 await page.addInitScript(({startedAt,lastSeenAt})=>localStorage.setItem('dasan-bookmate-local-v1',JSON.stringify({version:1,profile:{nickname:'책숲지기',color:'#344d81'},posts:[],guestbook:[],sessions:[],active:{id:'recovery-book',startedAt,endedAt:null,seconds:0,day:'2026-12-01',lastSeenAt,bookTitle:'복구한 책'}})),{startedAt,lastSeenAt});
 await page.goto('/');await page.getByRole('button',{name:'마지막 확인 시각에 종료',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(1);await expect(page.getByRole('dialog',{name:'독서 마무리'})).toBeVisible();await expect(page.getByLabel('책 제목 (선택)')).toHaveValue('복구한 책');
 await page.keyboard.press('Escape');await expect(page.getByRole('dialog',{name:'진행 중 독서'})).toBeVisible();await expect(page.getByRole('dialog')).toHaveCount(1);let data=await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!));expect(data.sessions).toHaveLength(0);expect(data.active.lastSeenAt).toBe(lastSeenAt);
 await page.getByRole('button',{name:'마지막 확인 시각에 종료',exact:true}).click();await page.getByRole('button',{name:'복구로 돌아가기',exact:true}).click();await expect(page.getByRole('dialog',{name:'진행 중 독서'})).toBeVisible();await page.getByRole('button',{name:'마지막 확인 시각에 종료',exact:true}).click();await page.getByLabel('마지막으로 읽은 쪽 (선택)').fill('12');await page.getByLabel('책 제목 (선택)').fill('복구한 책 수정');await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
 data=await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!));expect(data.active).toBeNull();expect(data.sessions).toHaveLength(1);expect(data.sessions[0]).toMatchObject({endedAt:lastSeenAt,seconds:60,bookTitle:'복구한 책 수정',pageReached:12});
});
