import {expect,test} from '@playwright/test';

test.use({storageState:{cookies:[],origins:[]}});

test('a visitor can leave a greeting and publish a board post without login',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('button',{name:'환경 설정',exact:true})).toBeVisible();
 await expect(page.getByLabel('학번',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'환경 설정',exact:true}).click();
 await page.getByLabel('2D 모드').check();
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'프로필 설정'}).click();
 await expect(page.getByLabel('방문자 닉네임')).toHaveValue(/.+ \d{2}$/);
 await page.getByLabel('방문자 닉네임').fill('책친구');
 await page.getByRole('button',{name:'닉네임 저장'}).click();
 await page.getByRole('button',{name:'방명록',exact:true}).click();
 await page.getByLabel('방명록 내용').fill('방문 인사');
 await page.getByRole('button',{name:'방명록 남기기'}).click();
 await expect(page.getByText('방문 인사',{exact:true})).toBeVisible();
 await expect(page.getByText('책친구 · 방문자',{exact:false})).toBeVisible();
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'게시판',exact:true}).click();
 await page.getByRole('button',{name:'기록 남기기'}).click();
 const body=page.getByLabel('내용',{exact:true});
 await body.fill('로그인 전에 쓴 독서 인증');
 await page.getByLabel('제목',{exact:true}).fill('방문자 독서 인증');
 await page.getByRole('button',{name:'저장하기',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'로그인하고 저장'})).toHaveCount(0);
 await expect(page.getByText('로그인 전에 쓴 독서 인증',{exact:true})).toBeVisible();
 await expect(page.getByText('책친구 ·', {exact:false})).toBeVisible();
});

test('a visitor starts reading without login and keeps the completed record without login',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('button',{name:'환경 설정',exact:true})).toBeVisible();
 await expect(page.getByLabel('학번',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'환경 설정',exact:true}).click();
 await page.getByLabel('2D 모드').check();
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'자리 선택',exact:true}).click();
 await page.getByRole('button',{name:'좌석 1-1',exact:true}).click();
 await page.getByRole('button',{name:'독서 시작',exact:false}).click();
 await page.getByLabel('책 제목 (선택)').fill('방문자 독서');
 await page.getByRole('button',{name:'독서 시작하기'}).click();
 await page.getByRole('button',{name:'독서 종료',exact:true}).click();
 const pages=page.getByLabel('마지막으로 읽은 쪽 (선택)');
 await pages.fill('36');
 await page.getByRole('button',{name:'독서 기록 저장',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'로그인하고 저장'})).toHaveCount(0);
 await page.reload();
 await page.getByRole('button',{name:'환경 설정',exact:true}).click();
 await page.getByLabel('2D 모드').check();
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'독서 기록',exact:false}).click();
 await expect(page.getByTestId('session-record')).toContainText('방문자 독서');
 await expect(page.getByTestId('session-record')).toContainText('36쪽까지');
});
