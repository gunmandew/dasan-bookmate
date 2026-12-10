import {test,expect,type Page} from '@playwright/test';
import {SEED} from '../src/data';
import {createSession,finishSession} from '../src/core';
async function use2D(page:Page){await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape')}

test('marathon snapshots real student ranking on open and keeps personal goals independent',async({page})=>{
 const now=Date.parse('2026-12-04T17:00:00+09:00');await page.clock.install({time:now});
 const seed={...structuredClone(SEED),sessions:[finishSession(createSession(now-4500000,'real','책'),now)!,finishSession(createSession(now-8*86400000,'previous','책'),now-8*86400000+36000000)!]};
 await page.addInitScript(({seed,now})=>{
  if(localStorage.getItem('marathon-fixture'))return;
  localStorage.setItem('marathon-fixture','yes');
  localStorage.setItem('dasan-bookmate-local-v1',JSON.stringify(seed));
  const members=JSON.parse(localStorage.getItem('dasan-bookmate-members-v1')||'{}');
  members['11111']={studentId:'11111',name:'실제 친구',nickname:'달리는독자'};
  members['20250105']={studentId:'20250105',name:'정서림',nickname:'운영자'};
  localStorage.setItem('dasan-bookmate-members-v1',JSON.stringify(members));
  for(const id of ['11111','20250105'])localStorage.setItem(`dasan-bookmate-local-v1:student:${id}`,JSON.stringify({...seed,profile:{...seed.profile,nickname:id==='11111'?'달리는독자':'운영자'},sessions:[{id:'friend-time',startedAt:now-9000000,endedAt:now,seconds:9000,day:'2026-12-04'}]}));
  const getItem=Storage.prototype.getItem;Storage.prototype.getItem=function(key:string){if(key==='dasan-bookmate-local-v1:student:11111')(window as any).rankingReads=((window as any).rankingReads||0)+1;return getItem.call(this,key)};
 },{seed,now});
 await page.goto('/');await use2D(page);await page.getByRole('button',{name:'명예의 전당',exact:true}).click();
 await expect(page.getByRole('progressbar',{name:'이번 주 독서 목표'})).toHaveAttribute('aria-valuenow','25');await expect(page.getByTestId('marathon-me')).toContainText('01:15:00');
 const ranking=page.getByTestId('marathon-ranking');await expect(ranking.locator('li')).toHaveCount(2);await expect(ranking.locator('li').first()).toContainText('달리는독자');await expect(ranking).not.toContainText('운영자');await expect(ranking.getByText('예시',{exact:true})).toHaveCount(0);
 await expect(ranking.locator('img')).toHaveCount(2);await expect(page.getByTestId('marathon-me').locator('.marathon-row-fill')).toHaveAttribute('style','width: 50%;');
 const initialReads=await page.evaluate(()=>(window as any).rankingReads);
 await page.getByLabel('이번 주 목표').selectOption('1');await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','100');await expect(page.getByText('이번 주 목표를 완주했어요.')).toBeVisible();await expect(page.getByTestId('marathon-me').locator('.marathon-row-fill')).toHaveAttribute('style','width: 50%;');
 await page.evaluate(()=>{const key='dasan-bookmate-local-v1:student:11111';const friend=JSON.parse(localStorage.getItem(key)!);friend.sessions[0].startedAt=friend.sessions[0].endedAt-18000000;friend.sessions[0].seconds=18000;localStorage.setItem(key,JSON.stringify(friend))});
 await page.clock.fastForward(3000);await expect(ranking.locator('li').first()).toContainText('02:30:00');await expect(page.getByTestId('marathon-me').locator('.marathon-row-fill')).toHaveAttribute('style','width: 50%;');
 // The manual fixture read above accounts for the only additional storage read.
 expect(await page.evaluate(()=>(window as any).rankingReads)).toBe(initialReads+1);
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'명예의 전당',exact:true}).click();await expect(ranking.locator('li').first()).toContainText('05:00:00');await expect(page.getByTestId('marathon-me').locator('.marathon-row-fill')).toHaveAttribute('style','width: 25%;');
 await page.reload();await use2D(page);await page.getByRole('button',{name:'명예의 전당',exact:true}).click();await expect(page.getByLabel('이번 주 목표')).toHaveValue('1');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!));expect(saved.sessions).toHaveLength(2);expect(saved.sessions.some((s:{id:string})=>s.id.startsWith('sample'))).toBe(false);
});

test('a failed ranking read offers an explicit retry',async({page})=>{
 await page.goto('/');await use2D(page);
 const original=await page.evaluate(()=>{const key='dasan-bookmate-members-v1';const value=localStorage.getItem(key)!;localStorage.setItem(key,'{');return value});
 await page.getByRole('button',{name:'명예의 전당',exact:true}).click();await expect(page.getByRole('alert')).toContainText('순위를 불러오지 못했어요.');
 await page.evaluate(value=>localStorage.setItem('dasan-bookmate-members-v1',value),original);await page.getByRole('button',{name:'다시 시도',exact:true}).click();await expect(page.getByTestId('marathon-ranking').locator('li')).toHaveCount(1);await expect(page.getByRole('alert')).toHaveCount(0);
});


