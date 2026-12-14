import {build} from 'esbuild';
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=process.cwd(),output=resolve(root,'.apps-script-build');
const requested=process.env.BOOKMATE_ASSET_BASE||'https://gunmandew.github.io/dasan-bookmate/';const url=new URL(requested);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error('BOOKMATE_ASSET_BASE must be an HTTPS directory URL without credentials/query/hash');const assetBase=url.href.replace(/\/?$/,'/');
const page=await readFile(resolve(root,'dist/index.html'),'utf8');if(!page.includes('type="module"'))throw Error('Run npm run build first');
await mkdir(output,{recursive:true});
const bundle=await build({entryPoints:[resolve(root,'apps-script/gas.ts')],bundle:true,format:'iife',globalName:'BookmateGas',target:'es2020',platform:'neutral',write:false,minify:false,legalComments:'inline'});
const wrappers='\nfunction bookmate(request){return BookmateGas.bookmate(request)}\nfunction doGet(){return BookmateGas.doGet()}\nfunction doPost(event){return BookmateGas.doPost(event)}\nfunction setupBookmate_(){return BookmateGas.setup_()}\nfunction resetStudentPassword_(){return BookmateGas.resetPassword_()}\nfunction initializeBookmate(){return setupBookmate_()}\nfunction resetStudentPassword(){return resetStudentPassword_()}\n';
await writeFile(resolve(output,'Code.gs'),bundle.outputFiles[0].text+wrappers);
const shell=page.replace('<head>',`<head><base href="${assetBase}" target="_top"><script>window.__BOOKMATE_REMOTE__=true;</script>`);
await writeFile(resolve(output,'Index.html'),shell);await copyFile(resolve(root,'apps-script/appsscript.json'),resolve(output,'appsscript.json'));
// Public deployment copies contain code/assets only; credentials stay in private Script Properties.
const sourceBundle=resolve(root,'apps-script/deploy');await mkdir(sourceBundle,{recursive:true});for(const name of ['Code.gs','Index.html','appsscript.json'])await copyFile(resolve(output,name),resolve(sourceBundle,name));
await writeFile(resolve(output,'DEPLOY.txt'),'Google Apps Script 새 프로젝트에 Code.gs, Index.html, appsscript.json을 복사하세요.\n비공개 Script Properties에 BOOKMATE_OWNER_EMAIL, BOOKMATE_OPERATOR_NAME, BOOKMATE_INITIAL_PASSWORD를 설정하세요.\ninitializeBookmate를 편집기에서 실행하여 권한을 승인하고 초기 DB/사진 폴더를 생성하세요.\n웹앱 배포: 실행 사용자=나, 접근=모든 사용자. 비밀번호 없이 API 데이터를 읽을 수는 없습니다.\n기본 접속 학번은 20250105이며 이름은 설정한 운영자 이름, 비밀번호는 초기 비밀번호입니다.\n비밀번호와 소유자 이메일은 GitHub에 올리지 마세요. 자세한 안내는 docs/APPS_SCRIPT_DEPLOY.md를 보세요.\n');
console.log(JSON.stringify({output,assetBase,files:['Code.gs','Index.html','appsscript.json','DEPLOY.txt']}));
