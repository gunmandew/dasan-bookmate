# 공개 게시글 방문자 댓글 배포

기준 GitHub 커밋: `4e64df910f7147d7739b0ba8e99e471b8f83ff3a` (`main`).
확인한 운영 배포: Apps Script 버전 33, 2027-01-01 18:15.

## 변경 내용

- 방문자도 공개 게시글에서 댓글 목록과 사진을 보고, 글 또는 사진 댓글을 등록할 수 있습니다.
- 방문자 브라우저의 기존 영구 방문자 키로 자신의 댓글만 삭제할 수 있습니다. 로그인한 운영자의 기존 삭제 권한을 유지합니다.
- `visitor.comments.list`, `visitor.comments.add`, `visitor.comments.remove`는 인증된 댓글 처리 로직의 검증·중복 요청 처리·사진 정리·트랜잭션을 공유합니다.
- 공개 여부는 기존 공개 게시판과 같은 `owner !== 'sample' && publicNotice !== false` 조건입니다. 원글을 비공개로 바꾸거나 삭제하면 방문자 댓글 목록/등록/삭제/사진 조회도 차단됩니다. 메모에는 댓글을 지원하지 않습니다.
- 보관 기수의 댓글은 읽기만 허용합니다. 회원용 댓글/사진 API는 기존 인증을 계속 요구합니다.
- 방문자 응답은 댓글 표시 필드와 `visitorOwned`만 반환합니다. 학번, 작성자 내부 ID, 방문자 키, 요청 기록은 반환하지 않습니다.
- `cleanPersonal`에서 기존 세션 ID는 서버 원본을 보존하고, 처음 보는 ID만 추가합니다. 오래된 클라이언트의 쪽수/책 제목으로 서버의 수정된 기록을 덮어쓰거나 충돌시키지 않습니다.

## 운영 소스 전체 비교

저장소의 기존 `cleanPersonal`은 같은 ID의 내용이 다르면 `CONFLICT`를 반환했습니다. 이 부분을 사용자가 설명한 운영 버전 33의 원본 보존 동작으로 교체하고 회귀 테스트를 추가했습니다.

브라우저에서 버전 33의 배포 완료 화면을 확인한 뒤, 사용자가 제공한 운영 `Code.gs` 전체를 저장소의 `apps-script/deploy/Code.gs`와 비교했습니다. 줄 끝 공백/줄바꿈을 제외하면 차이는 두 곳입니다.

1. `cleanPersonal`: 기존 ID가 있으면 원본을 보존하고 신규 세션만 추가합니다.
2. RPC 저장 오류 처리: `[bookmate 저장 오류]`, 오류 코드, stack(또는 문자열)을 `console.error`로 기록합니다.

두 변경을 모두 `apps-script/backend.ts`에 반영하고 재생성한 `Code.gs`에도 보존했습니다. 기존 세션 보존과 오류 로그/클라이언트 응답 분리 동작은 회귀 테스트로 확인합니다. 제공받은 운영 원문을 보존한 백업과 비교 diff는 배포 패키지에 포함합니다. 운영 버전 33은 이 작업에서 변경하지 않았습니다.

## 검증

```sh
npm ci
npx vitest run --maxWorkers=2 --testTimeout=20000
npm run build:apps-script
npx playwright install chromium
npx playwright test tests/visitor-comments.spec.ts tests/visitor.spec.ts
```

새 서버 테스트는 공개/비공개/삭제/샘플/메모·보관 기수, 사진 공개 권한, 작성자 삭제 권한, 요청 중복/변조, 업로드 롤백, 속도 제한, 읽기 요청 무저장, 기존 세션 보존을 검증합니다.
새 화면 테스트는 실제 백엔드에 연결한 서로 다른 브라우저에서 댓글·사진 공유, 저장 실패 후 초안/요청 ID 보존, 재접속 후 소유권, 타인 삭제 버튼 숨김, 모바일 가로 넘침, 보관 기수, 회원 API 유지를 검증합니다. 실운영 Sheet/Drive에는 테스트 데이터를 쓰지 않습니다.

## 반영 순서

1. 제공받은 운영 버전 33의 `Code.gs` 백업을 보관하고 현재 `Index.html`, manifest도 백업합니다. 기존 Script Properties와 Sheet/Drive ID를 유지합니다. `initializeBookmate`를 다시 실행하지 않습니다.
2. 같은 소스로 `npm run build:apps-script`를 실행합니다. 생성된 `dist/`가 GitHub Pages용 결과물이고 `.apps-script-build/` 및 `apps-script/deploy/`가 Apps Script용 결과물입니다.
3. 저장소 변경을 `main`에 반영해 기존 Pages workflow가 성공하게 합니다. 새 `Index.html`이 참조하는 Pages의 JS/CSS 파일이 실제로 준비됐는지 확인합니다.
4. 기존 Apps Script 프로젝트에 `Code.gs`, `Index.html`, `appsscript.json`을 함께 반영합니다. 기존 웹 앱 배포 ID를 선택하고 새 버전으로 업데이트합니다. 기존 실행 사용자·공개 접근 설정을 유지합니다.
5. 새 방문자 브라우저에서 공개 댓글 읽기/작성, 다른 브라우저에서 재조회, 자신의 댓글 삭제, 회원 로그인, 비공개 글 접근 거절을 확인합니다.

서버와 화면이 서로 다른 버전이면 방문자 댓글에 `UNKNOWN_ACTION` 또는 자산 404가 발생할 수 있습니다. Pages 자산 준비를 확인한 후 서버와 `Index.html`을 함께 전환합니다. 되돌릴 때는 운영 배포를 버전 33으로 돌리고 해당 버전의 Index가 참조하는 Pages 자산도 유지하거나 복구합니다.
