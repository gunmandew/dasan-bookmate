import {test,expect} from '@playwright/test';
test('Space opens start once, page locations calculate progress, grass survives reload',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();
 await page.getByRole('button',{name:'환경 설정',exact:true}).focus();await page.keyboard.press('Space');await expect(page.getByRole('dialog',{name:'설정',exact:true})).toBeVisible();await page.keyboard.press('Escape');await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur());
 await page.keyboard.press('Space');await expect(page.getByRole('dialog',{name:'독서 시작',exact:true})).toBeVisible();
 await page.getByLabel('책 제목 (선택)').fill('작은');await page.getByLabel('책 제목 (선택)').press('Space');await page.getByLabel('책 제목 (선택)').press('End');await expect(page.getByLabel('책 제목 (선택)')).toHaveValue('작은 ');
 await page.getByLabel('책 제목 (선택)').fill('작은 책');await page.getByRole('button',{name:'독서 시작하기'}).click();await page.waitForTimeout(1100);
 await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur());await page.keyboard.press('Space');await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.getByRole('button',{name:'독서 종료',exact:true}).click();await page.getByLabel('마지막으로 읽은 쪽').fill('84');await page.getByRole('button',{name:'독서 기록 저장'}).click();
 await page.keyboard.press('Space');await page.getByRole('button',{name:'독서 시작하기'}).click();await page.getByRole('button',{name:'독서 종료',exact:true}).click();
 await page.getByLabel('마지막으로 읽은 쪽').fill('112');await expect(page.getByText(/이번에는 28쪽/)).toBeVisible();await page.getByRole('button',{name:'독서 기록 저장'}).click();
 await page.getByRole('button',{name:'독서 기록',exact:true}).click();await expect(page.getByTestId('session-record').first()).toContainText('112쪽까지');await expect(page.getByTestId('session-record').first()).toContainText('28쪽 읽음');
 await expect(page.getByRole('region',{name:'개인 독서 잔디'}).locator('button')).toHaveCount(112);await expect(page.locator('.garden-grid button:not([data-level="0"])')).toHaveCount(1);
 await page.screenshot({animations:'disabled',path:'test-results/garden-desktop.png'});await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({animations:'disabled',path:'test-results/garden-mobile.png'});
 await page.keyboard.press('Escape');await page.setViewportSize({width:1440,height:1000});await page.getByRole('button',{name:'게시판',exact:true}).click();expect((await page.getByRole('dialog').boundingBox())!.width).toBeGreaterThan(1000);await page.screenshot({animations:'disabled',path:'test-results/board-large.png'});
 await page.reload();const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('dasan-bookmate-local-v1:student:00000')!));expect(saved.sessions[0]).toMatchObject({pageReached:112,pagesRead:28});expect(saved.sessions[1].pagesRead).toBeUndefined();
});
test('Space also opens start while seated inside the 3D world',async({page})=>{
 await page.goto('/');await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').check();await page.keyboard.press('Escape');await page.getByRole('button',{name:'자리 선택',exact:true}).click();await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();
 await page.getByRole('button',{name:'환경 설정',exact:true}).click();await page.getByLabel('2D 모드').uncheck();await page.keyboard.press('Escape');await page.locator('canvas').waitFor();await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur());await page.keyboard.press('Space');await expect(page.getByRole('dialog',{name:'독서 시작',exact:true})).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
});
