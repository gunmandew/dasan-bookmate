import {test,expect,type Page,type BrowserContext} from '@playwright/test';
import {Buffer} from 'node:buffer';
import {createBookmateBackend,createMemoryHost,type Request} from '../apps-script/backend';
async function bridge(context:BrowserContext,api:ReturnType<typeof createBookmateBackend>){await context.exposeBinding('__bookmateCall',(_source,request:Request)=>api.bookmate(request));await context.addInitScript(()=>{(window as any).__BOOKMATE_REMOTE__=true;const runner=(success:(v:any)=>void=()=>{},failure:(v:any)=>void=()=>{}):any=>({withSuccessHandler:(fn:any)=>runner(fn,failure),withFailureHandler:(fn:any)=>runner(success,fn),bookmate:(request:any)=>(window as any).__bookmateCall(request).then(success,failure)});(window as any).google={script:{run:runner()}}})}
async function enter(page:Page,id:string,name:string,password='readpass'){await page.getByLabel('학번',{exact:true}).fill(id);await page.getByLabel('이름',{exact:true}).fill(name);await page.getByLabel('비밀번호',{exact:true}).fill(password);await page.getByRole('button',{name:'서재 입장',exact:true}).click();await page.getByRole('button',{name:'프로필 설정'}).waitFor()}
async function twoD(page:Page){await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape')}

test('a visitor waves to another browser and keeps the reading on signing in',async({browser})=>{
 test.setTimeout(90000);
 const host=createMemoryHost();
 const api=createBookmateBackend(host);
 api.setup_({name:'Owner',password:'initial-operator-password'});
 const visitorKey='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
 const now=Date.now();
 const session={id:'visit',startedAt:now-60000,endedAt:now,seconds:60,day:'2026-12-14',bookTitle:'방문자 책'};
 expect(api.bookmate({action:'visitor.reading.save',payload:{visitorKey,session}}).ok).toBe(true);
 const a=await browser.newContext(),b=await browser.newContext();
 try{
  await bridge(a,api);await bridge(b,api);
  await a.addInitScript(key=>localStorage.setItem('dasan-bookmate-visitor-record-key',key),visitorKey);
  const page=await a.newPage(),other=await b.newPage();
  await Promise.all([page.goto('/'),other.goto('/')]);
  await expect(other.locator('.peer-label')).toBeVisible({timeout:15000});
  await page.getByRole('button',{name:'인사하기'}).click();
  await expect(page.locator('.world-book-label:not(.peer-label)[data-waving]')).toBeVisible();
  await expect(other.locator('.peer-label[data-waving]')).toBeVisible({timeout:6000});
  await expect(other.locator('.peer-label[data-waving]')).toHaveCount(0,{timeout:8000});
  await other.close();
  await page.getByRole('button',{name:'로그인',exact:true}).click();
  await page.getByLabel('학번',{exact:true}).fill('30123');
  await page.getByLabel('이름',{exact:true}).fill('새 독자');
  await page.getByLabel('비밀번호',{exact:true}).fill('readpass');
  await page.getByRole('button',{name:'서재 입장',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'로그인'})).toHaveCount(0,{timeout:25000});
  await page.getByRole('button',{name:'2D 서재로 전환'}).click();
  await page.getByRole('button',{name:'내 독서 기록',exact:true}).click();
  await expect(page.getByTestId('session-record')).toContainText('방문자 책');
 }finally{await Promise.all([a.close(),b.close()])}
});

test('two readers in separate browsers see each other and the active book', async ({browser}) => {
  test.setTimeout(150000);
  const host = createMemoryHost();
  const api = createBookmateBackend(host);
  api.setup_({name:'정서림',password:'initial-operator-password'});


  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  try {
    const pages = await Promise.all(contexts.map(async (context, index) => {
      await bridge(context, api);
      const page = await context.newPage();
      await page.goto('/');
      const studentId = String(31000 + index);
      await enter(page,studentId,index ? '단풍' : '은행');
      return page;
    }));
    const [reader, observer] = pages;
    await expect(observer.locator('.peer-label')).toContainText('은행',{timeout:35000});
    await expect(reader.locator('.peer-label')).toContainText('단풍',{timeout:35000});
    await twoD(reader);
    await reader.getByRole('button',{name:'자리 선택',exact:true}).click();
    await reader.getByRole('button',{name:'좌석 1-1',exact:true}).click();
    await reader.getByRole('button',{name:'독서 시작',exact:true}).click();
    await reader.getByLabel('책 제목 (선택)').fill('겨울의 서재');
    await reader.getByRole('button',{name:'독서 시작하기',exact:true}).click();
    await reader.getByRole('button',{name:'환경 설정',exact:true}).click();
    await reader.getByLabel('2D 모드').uncheck();
    await reader.keyboard.press('Escape');
    await expect(observer.locator('.peer-label')).toContainText('겨울의 서재',{timeout:35000});
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
});
test('remote password accounts share posts/private photos but isolate reading, and export content-only reports',async({browser})=>{test.setTimeout(120000);const host=createMemoryHost();const api=createBookmateBackend(host);api.setup_({name:'정서림',password:'initial-operator-password'});const admin=api.bookmate({action:'auth.enter',payload:{studentId:'20250105',name:'정서림',nickname:'',password:'initial-operator-password'}}) as any;const settings=(api.bookmate({action:'operator.load',token:admin.data.token}) as any).data;settings.cohorts[0].bookTitle='함께 읽는 책';settings.cohorts[0].participantIds=['10101','20202'];expect(api.bookmate({action:'operator.save',token:admin.data.token,payload:{settings}}).ok).toBe(true);const a=await browser.newContext();await bridge(a,api);const page=await a.newPage();const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await enter(page,'10101','가상 하나');await twoD(page);await page.getByRole('button',{name:'게시판',exact:true}).click();await page.getByRole('button',{name:'1주차',exact:true}).click();await page.getByRole('button',{name:'기록 남기기',exact:true}).click();await page.getByLabel('제목',{exact:true}).fill('공유 인증');await page.getByLabel('내용',{exact:true}).fill('서버에 저장한 인증 본문');await expect(page.getByLabel('쪽수',{exact:true})).toHaveCount(0);const postPng=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=100;c.height=100;const x=c.getContext('2d')!;x.fillStyle='#aa5544';x.fillRect(0,0,100,100);return c.toDataURL('image/png').split(',')[1]});await page.getByLabel('사진 첨부',{exact:true}).setInputFiles({name:'post.png',mimeType:'image/png',buffer:Buffer.from(postPng,'base64')});await expect(page.getByTestId('post-photo-preview')).toBeVisible();await page.getByRole('button',{name:'저장하기',exact:true}).click();await page.getByRole('button',{name:'공유 인증',exact:true}).click();await page.getByLabel('댓글 내용').fill('서버 사진 댓글');const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=250;const ctx=c.getContext('2d')!;ctx.fillStyle='#ddbb77';ctx.fillRect(0,0,400,250);return c.toDataURL('image/png').split(',')[1]});await page.getByLabel('사진 첨부').setInputFiles({name:'book.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await expect(page.getByTestId('comment-preview')).toBeVisible();await page.getByRole('button',{name:'댓글 등록',exact:true}).click();await expect(page.getByTestId('post-comment')).toContainText('서버 사진 댓글');await page.locator('.comment-photo-wrap').first().scrollIntoViewIfNeeded();await expect(page.getByTestId('comment-photo')).toBeVisible();expect(host.files.size).toBe(2);await page.keyboard.press('Escape');await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();await page.getByRole('button',{name:'독서 시작',exact:true}).click();await expect(page.getByLabel('책 제목 (선택)')).toHaveValue('함께 읽는 책');await page.getByRole('button',{name:'독서 시작하기',exact:true}).click();await page.waitForTimeout(1200);await page.getByRole('button',{name:'독서 종료',exact:true}).click();await page.getByLabel('마지막으로 읽은 쪽',{exact:false}).fill('12');await page.getByLabel('자유 메모 남기기',{exact:true}).check();await page.getByLabel('내용',{exact:true}).fill('선정 도서 메모 마지막 부록');await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect.poll(()=>host.inspect()!.personal.find(p=>p.studentId==='10101')?.state.sessions.length).toBe(1);await page.reload();await twoD(page);await page.getByRole('button',{name:'게시판',exact:true}).click();await page.getByRole('button',{name:'1주차',exact:true}).click();await page.getByRole('button',{name:'공유 인증',exact:true}).click();await expect(page.getByTestId('post-comment')).toContainText('서버 사진 댓글');await page.locator('.comment-photo-wrap').first().scrollIntoViewIfNeeded();await expect(page.getByTestId('comment-photo')).toBeVisible();await expect(page.getByRole('alert')).toHaveCount(0);
const b=await browser.newContext();await bridge(b,api);const other=await b.newPage();await other.goto('/');await enter(other,'20202','가상 둘');await twoD(other);await other.getByRole('button',{name:'게시판',exact:true}).click();await other.getByRole('button',{name:'1주차',exact:true}).click();await expect(other.getByRole('button',{name:'공유 인증',exact:true})).toBeVisible();await expect(other.getByRole('button',{name:'수정 공유 인증',exact:true})).toHaveCount(0);expect(host.inspect()!.personal.find(p=>p.studentId==='20202')?.state.sessions.length||0).toBe(0);await b.close();await page.keyboard.press('Escape');await page.getByRole('button',{name:'프로필 설정'}).click();await page.getByRole('button',{name:'로그아웃',exact:true}).click();await enter(page,'20250105','정서림','initial-operator-password');await page.getByRole('button',{name:'도움 메뉴'}).click();await page.getByRole('button',{name:'운영자 페이지',exact:true}).click();await page.getByRole('button',{name:'보고서 내보내기',exact:true}).click();await page.getByRole('button',{name:'결과보고서 PDF / 인쇄',exact:true}).click();const report=page.frameLocator('iframe[title="결과보고서 미리보기"]');await expect(report.getByText('서버에 저장한 인증 본문',{exact:true})).toBeVisible();await expect(report.getByText('서버 사진 댓글',{exact:true})).toBeVisible();await expect(report.locator('.appendix')).toContainText('선정 도서 메모 마지막 부록');await expect(report.getByText('학생별 제출 현황',{exact:true})).toHaveCount(0);await expect(report.locator('.comment img')).toBeVisible();await expect(report.locator('.post-image')).toBeVisible();await page.screenshot({path:'test-results/remote-report.png',animations:'disabled'});expect(errors).toEqual([]);await a.close()});

