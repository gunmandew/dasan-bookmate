import {test,expect,type BrowserContext,type Page} from '@playwright/test';
import {Buffer} from 'node:buffer';
import {createBookmateBackend,createMemoryHost,passwordCrypto,type Request} from '../apps-script/backend';

const key='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
function setup(){
 const host=createMemoryHost({crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}});
 const api=createBookmateBackend(host);api.setup_({name:'Owner',password:'owner-password'});
 const auth=api.bookmate({action:'auth.enter',payload:{studentId:'12345',name:'Member',nickname:'회원 독자',password:'student-password'}});
 if(!auth.ok)throw Error(auth.error.message);
 const db=host.inspect()!;db.posts.push(...['공개 글','비공개 글'].map((title,i)=>({id:i?'private':'public',title,body:title+' 본문',type:'reading' as const,week:1,owner:'local',ownerId:'12345',author:'회원 독자',publicNotice:!i,createdAt:1,revision:1})));host.write(db);
 const seed=api.bookmate({action:'comments.add',token:auth.data.token,payload:{postId:'public',body:'회원이 남긴 댓글',requestId:'seed'}});expect(seed.ok).toBe(true);
 return{host,api,token:auth.data.token};
}
async function bridge(context:BrowserContext,api:ReturnType<typeof createBookmateBackend>,requests:Request[]){
 await context.exposeBinding('__bookmateCall',(_source,r:Request)=>{requests.push(r);return api.bookmate(r)});
 await context.addInitScript(()=>{
  (window as any).__BOOKMATE_REMOTE__=true;
  const runner=(ok:(v:any)=>void=()=>{},fail:(v:any)=>void=()=>{}):any=>({withSuccessHandler:(fn:any)=>runner(fn,fail),withFailureHandler:(fn:any)=>runner(ok,fn),bookmate:(r:any)=>(window as any).__bookmateCall(r).then(ok,fail)});
  (window as any).google={script:{run:runner()}};
 });
}
async function board(page:Page){
 await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'게시판',exact:true}).click();await page.getByRole('button',{name:'1주차',exact:true}).click();
 const post=page.locator('article.post').filter({has:page.getByRole('button',{name:'공개 글',exact:true})});
 await post.getByRole('button',{name:'댓글 보기',exact:true}).click();return post;
}
test('visitors read and write shared text/photo replies, retain failed drafts, and delete only their replies',async({browser})=>{
 const {host,api}=setup(),requests:Request[]=[];
 const a=await browser.newContext(),b=await browser.newContext();
 try{
  await bridge(a,api,requests);await bridge(b,api,[]);
  await a.addInitScript(key=>{localStorage.setItem('dasan-bookmate-visitor-record-key',key);localStorage.setItem('dasan-bookmate-visitor-nickname','방문친구')},key);
  const page=await a.newPage();await page.goto('/');let post=await board(page);
  await expect(page.getByRole('button',{name:'비공개 글',exact:true})).toHaveCount(0);
  await expect(post.getByTestId('post-comment')).toContainText('회원이 남긴 댓글');
  await expect(post.getByRole('button',{name:'댓글 삭제'})).toHaveCount(0);
  await post.getByLabel('댓글 내용').fill('방문자가 쓴 댓글');
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=40;c.height=30;c.getContext('2d')!.fillRect(0,0,40,30);return c.toDataURL('image/png').split(',')[1]});
  await post.getByLabel('사진 첨부').setInputFiles({name:'reading.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await expect(post.getByTestId('comment-preview')).toBeVisible();
  const write=host.write;let failed=false;host.write=db=>{if(!failed&&db.comments.length>1){failed=true;throw Error('test write failure')}write(db)};
  await post.getByRole('button',{name:'댓글 등록',exact:true}).click();
  await expect(post.getByRole('alert')).toContainText('저장하지 못했어요');
  await expect(post.getByLabel('댓글 내용')).toHaveValue('방문자가 쓴 댓글');await expect(post.getByTestId('comment-preview')).toBeVisible();
  await post.getByRole('button',{name:'댓글 등록',exact:true}).click();
  await expect(post.getByTestId('post-comment')).toHaveCount(2);
  expect(requests.filter(r=>r.action==='visitor.comments.add').map(r=>r.payload?.requestId)).toEqual([expect.any(String),requests.find(r=>r.action==='visitor.comments.add')!.payload!.requestId]);
  const other=await b.newPage();await other.goto('/');const otherPost=await board(other);
  await expect(otherPost.getByTestId('post-comment')).toHaveCount(2);await otherPost.locator('.comment-photo-wrap').scrollIntoViewIfNeeded();await expect(otherPost.getByTestId('comment-photo')).toBeVisible();
  await other.setViewportSize({width:390,height:844});await otherPost.locator('.comment-photo-wrap').scrollIntoViewIfNeeded();
  expect(await other.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await other.screenshot({path:'test-results/visitor-comments-mobile.png',animations:'disabled'});
  await expect(otherPost.getByRole('button',{name:'댓글 삭제'})).toHaveCount(0);
  await page.reload();post=await board(page);await expect(post.getByTestId('post-comment')).toHaveCount(2);
  await expect(post.getByRole('button',{name:'댓글 삭제'})).toHaveCount(1);
  await post.getByRole('button',{name:'댓글 삭제'}).click();await expect(post.getByTestId('post-comment')).toHaveCount(1);
  await page.reload();post=await board(page);await expect(post.getByTestId('post-comment')).toHaveCount(1);expect(host.files.size).toBe(0);
 }finally{await a.close();await b.close()}
});

test('archived public comments remain readable and signed-in readers keep authenticated comment routes',async({browser})=>{
 const {host,api,token}=setup(),requests:Request[]=[];
 const member=await browser.newContext(),visitor=await browser.newContext();
 try{
  await bridge(member,api,requests);await member.addInitScript(token=>sessionStorage.setItem('dasan-bookmate-remote-session-v1',token),token);
  const page=await member.newPage();await page.goto('/');const post=await board(page);
  await post.getByLabel('댓글 내용').fill('회원 경로 확인');await post.getByRole('button',{name:'댓글 등록',exact:true}).click();
  await expect(post.getByTestId('post-comment')).toHaveCount(2);expect(requests.some(r=>r.action==='comments.add'&&r.token===token)).toBe(true);expect(requests.some(r=>r.action==='visitor.comments.add')).toBe(false);
  const db=host.inspect()!;db.settings.cohorts[0].archived=true;host.write(db);
  await bridge(visitor,api,[]);const guest=await visitor.newPage();await guest.goto('/');const archived=await board(guest);
  await expect(archived.getByTestId('post-comment')).toHaveCount(2);await expect(archived.getByText('보관된 기수의 댓글입니다.')).toBeVisible();await expect(archived.getByLabel('댓글 내용')).toHaveCount(0);
 }finally{await member.close();await visitor.close()}
});
