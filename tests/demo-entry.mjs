// Synthetic browser-test profile; never real student information.
export async function enterLocalDemo(page){await page.getByLabel('학번',{exact:true}).fill('00000');await page.getByLabel('이름',{exact:true}).fill('가상 테스트');await page.getByLabel('닉네임',{exact:true}).fill('책숲지기');await page.getByRole('button',{name:'서재 입장',exact:true}).click();await page.getByRole('button',{name:'프로필 설정'}).waitFor()}
