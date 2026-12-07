import {test,expect,type Page} from '@playwright/test';
import {SEED} from '../src/data';
import {createSession,finishSession} from '../src/core';
async function use2D(page:Page){await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape')}
test('local marathon uses real weekly time, labels examples, and saves the goal',async({page})=>{
 const now=Date.parse('2026-12-04T17:00:00+09:00');await page.clock.install({time:now});
 const seed={...structuredClone(SEED),sessions:[finishSession(createSession(now-4500000,'real','책'),now)!,finishSession(createSession(now-8*86400000,'previous','책'),now-8*86400000+36000000)!]};
 await page.addInitScript(seed=>{if(!localStorage.getItem('dasan-bookmate-local-v1:student:00000'))localStorage.setItem('dasan-bookmate-local-v1',JSON.stringify(seed))},seed);
 await page.goto('/');await use2D(page);await page.getByRole('button',{name:'독서마라톤',exact:true}).click();
 await expect(page.getByRole('progressbar',{name:'이번 주 독서 목표'})).toHaveAttribute('aria-valuenow','25');await expect(page.getByTestId('marathon-me')).toContainText('01:15:00');
 await expect(page.getByTestId('marathon-ranking').getByText('예시',{exact:true})).toHaveCount(3);await expect(page.getByText('나 · 이 브라우저')).toBeVisible();
 await expect(page.locator('.marathon-ranking li .marathon-row-progress')).toHaveCount(4);await expect(page.locator('.marathon-ranking li .kori-face')).toHaveCount(4);await expect(page.getByTestId('marathon-ranking').locator('svg')).toHaveCount(0);await expect(page.getByTestId('marathon-me').locator('.marathon-row-fill')).toHaveAttribute('style','width: 25%;');
 await page.getByLabel('이번 주 목표').selectOption('1');await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','100');await expect(page.getByText('이번 주 목표를 완주했어요.')).toBeVisible();
 await page.screenshot({path:'test-results/marathon-desktop.png',animations:'disabled'});await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/marathon-mobile.png',animations:'disabled'});
 await page.reload();await use2D(page);await page.getByRole('button',{name:'독서마라톤',exact:true}).click();await expect(page.getByLabel('이번 주 목표')).toHaveValue('1');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!));expect(saved.sessions).toHaveLength(2);expect(saved.sessions.some((s:{id:string})=>s.id.startsWith('sample'))).toBe(false);
});
