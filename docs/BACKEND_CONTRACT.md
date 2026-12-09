# 서버 연결 계약과 남은 작업

현재 구현은 로컬 프로필 입장이다. 학번·이름·닉네임을 안다고 본인 인증이 되는 것은 아니다. 실제 다른 기기에서 공유되는 회원 서비스는 아직 연결하지 않았다.

## 교체 지점

- `src/repositories.ts`: `AuthRepository`와 `LibraryRepository`의 로컬 구현을 원격 구현으로 교체한다. 현재 내보내는 `authRepository`, `libraryRepository`가 화면의 진입점이다.
- `src/comments-store.ts`: `CommentRepository` 구현을 원격 댓글 API/사진 저장소로 교체한다. 사진은 현재 Blob이며 원격 구현도 등록 시 Blob을 받고 목록에서 표시 가능한 사진을 반환해야 한다.
- `BookCatalogProvider`: ISBN별 도서 검색/조회 계약만 마련했다. 외부 API 요청과 키는 아직 없다. `pageCount`, `heightMm`, `widthMm`, `thicknessMm`는 없으면 null, 실측 확인은 `dimensionsVerified`로 구분한다.
- `src/operator.ts`: `OperatorRepository`는 서재 문구·기수·필수 주차·참가 명단의 저장 계약이다. 원격에서는 공개 기수 정보와 운영자만 읽는 학생 명단/완주 현황 응답을 분리하고 실제 인증 계정의 운영 권한을 검증해야 한다. 현재 로컬 운영 권한은 지정된 학번과 이름이 모두 일치할 때만 부여한다.

현재 로컬 구현을 실제 서버 인증으로 표시하거나, DB 주소 하나를 넣으면 서버 권한 검증까지 완성된다고 가정하면 안 된다.

## 권장 DB 관계

```mermaid
erDiagram
  MEMBERS ||--o{ READING_SESSIONS : reads
  MEMBERS ||--o{ POSTS : writes
  MEMBERS ||--o{ COMMENTS : writes
  POSTS ||--o{ COMMENTS : contains
  BOOK_EDITIONS ||--o{ READING_SESSIONS : edition
  MEMBERS {
    text student_id PK
    uuid auth_user_id UK
    text name
    text nickname
  }
  READING_SESSIONS {
    uuid id PK
    text student_id FK
    text book_id FK
    timestamp started_at
    timestamp ended_at
    int seconds
    int page_reached
    int pages_read
  }
  POSTS {
    uuid id PK
    text owner_student_id FK
    text title
    text body
  }
  COMMENTS {
    uuid id PK
    uuid post_id FK
    text author_student_id FK
    text body
    text photo_storage_key
  }
  BOOK_EDITIONS {
    text isbn PK
    text title
    int page_count
    int height_mm
    int thickness_mm
  }
```

학번이 숫자로 변환되지 않도록 문자열로 보관한다. 현재 학번은 숫자 3~12자리이며 앞자리 0을 유지한다. 한 학교의 명부 안에서 학번이 유일하다는 가정이다. 여러 학교/학년도에서 학번이 재사용된다면 운영 도입 전 school/입학연도 등과 함께 유일성 범위를 정해야 한다.

## 서버 구현 시 필수 동작

1. 인증된 계정을 학번에 연결한다. 학번을 요청 본문에 써서 보냈다는 이유만으로 접근을 허용하지 않는다. 실제 인증 제공자는 학교 Google 계정/초대 등 운영 방식에 맞춰 선택한다.
2. 독서 세션·프로필 실명/학번은 본인과 승인된 관리자만 읽고 수정한다. 공개 게시판/순위 응답에는 닉네임만 반환한다.
3. 게시글/댓글 수정·삭제는 인증된 작성자의 학번으로 검증한다. 사진 업로드도 같은 권한으로 제한한다. 게시글 삭제와 댓글 삭제/사진 정리의 재시도를 처리한다.
4. `LibraryRepository.save`는 전체 공유 게시판을 통째로 덮어쓰지 않는다. 본인 소유 변경분을 트랜잭션/버전 조건으로 반영한다. 현재 로컬 구현도 타인 글/방명록의 변경·삭제는 보존한다.
5. 세션 중복 종료, 동시 좌석 선택, 재접속 체크포인트, 오프라인 실패/재시도를 서버 기준으로 처리한다. 페이지 종료 시의 비동기 요청 도착을 가정하지 않는다.
6. 서비스 비밀키와 도서 API 비밀키를 브라우저 번들에 넣지 않는다. 원격 DB/스토리지/인증 연결 후 권한·다중 기기·복구·보존 정책 검증을 별도로 실행한다.

이 문서와 인터페이스는 연결 위치/데이터 계약 준비이며, 원격 어댑터·인증·권한 정책 자체를 구현한 것은 아니다. SQL 마이그레이션은 선택한 서버가 정해진 뒤 검증해 적용한다.

## 로컬 데이터

- 프로필 명부: `dasan-bookmate-members-v1`, 현재 학번: `dasan-bookmate-current-member-v1`
- 개인 기록: `dasan-bookmate-local-v1:student:<학번>`
- 공유 게시판/방명록: `dasan-bookmate-board-v1`
- 사진 댓글: IndexedDB `dasan-bookmate-comments-v1`
- 첫 익명 기록 소유자: `dasan-bookmate-legacy-owner-v1`. 기존 `dasan-bookmate-local-v1` 원본은 삭제하지 않는다.

기존 익명 사진 댓글은 첫 등록 학번이 이어받는다. 로컬 원본·사진은 GitHub에 업로드하지 않는다. localhost와 Pages는 다른 저장 공간이다.

## 책장·재미 요소 제안

책장은 완독 컬렉션, 잔디는 독서 습관을 보여 주는 보조 지표로 두는 방식을 추천한다. 쪽수는 읽은 분량이고 판형 높이는 책 높이, 실제 두께는 책등 폭이다. 치수 없는 책을 쪽수만으로 실측처럼 표시하지 않는다. 현재는 기존 잔디를 유지하고 있다.

다음 후보는 한 문장 책갈피, 독서일에 따른 책장 소품, 참가자들이 완독한 책으로 채우는 공동 서가다. 아직 구현하지 않았다. Google Sites는 안내/일정/입장 링크용 포털로 쓰고 3D 앱은 독립 호스팅으로 유지하는 것을 추천한다.

확인 자료: [민음사 앱 소개](https://app.minumsa.com/atrium/app-download/), [Google Sites 삽입 안내](https://support.google.com/sites/answer/90569?hl=ko), [Supabase Auth 사용자 모델](https://supabase.com/docs/guides/auth/users).

운영자 보고서: `src/operator-report.ts`의 `collectOperatorReport`는 현재 로컬 저장소에서 선택 기수의 참가자·제출 글·종료 세션을 모읍니다. 원격 연결 시 운영자 인증을 거친 서버 집계 API로 교체해야 하며 다른 학생의 개인 기록을 일반 이용자에게 제공하면 안 됩니다. 프로필의 `koriId`는 `src/kori.ts`에 허용된 이미지 ID로 저장합니다.

교환독서: 기존 `Post`에 선택적 `pageNumber`, `quote`, `bookTitle` 스냅샷, `koriId`를 추가하고 `memo` 유형은 완주 집계에서 제외합니다. 쪽수별 보기/댓글은 같은 게시글 ID를 사용합니다. 개인 `memoReadPages`는 기수 ID와 정규화한 책 제목을 키로 저장합니다. 실제 책/판본 ID가 도입되면 이 임시 키의 비파괴 이전이 필요합니다. `joinCohort`는 현재 로컬 로그인 학번을 검증합니다. 원격에서는 이 함수와 글 쓰기의 사용자·기수·책 검증을 서버에서 수행해야 합니다. `deleteWithPost`는 댓글을 먼저 삭제하지 않고 tombstone 예약→글 저장→사진/댓글 정리 순서로 처리합니다. 원격 연결 시 게시글·댓글·사진 삭제를 서버 트랜잭션/재시도 가능한 정리 작업으로 옮겨야 합니다.

운영 설정 `boardForm`은 기존 설정 버전 1을 비파괴 확장합니다. 라벨·표시 여부와 유형별 선택/필수 규칙은 `src/board-form.ts`에서 정규화하며, 바뀐 게시글의 저장 시 같은 규칙으로 검증합니다. 원격 전환 시 서버도 현재 운영 설정을 기준으로 검증해야 합니다. 기존 글은 설정 변경만으로 수정하지 않습니다.

독서 종료 메모: `Post.readingSessionId`는 자유 메모와 개인 독서 세션의 연결 키입니다. 종료 메모 ID는 세션별로 결정되며 재시도 시 중복 생성하지 않습니다. `finishReadingWithMemo`가 세션의 기수/책과 메모를 함께 구성하고 저장 성공 후 UI에 확정합니다. 현재 로컬 구현은 저장 오류 시 개인/공유 키의 이전 값을 복구합니다. 원격에서는 종료 세션+메모를 서버 트랜잭션/멱등 키로 처리해야 하며, 브라우저 종료·전원 차단까지 localStorage를 원자적 DB로 간주하면 안 됩니다.

제목 없는 메모: 새 `memo` 글의 `title`은 호환성을 위해 빈 문자열로 저장하며 본문은 필수입니다. 기존 제목 값은 보존하고 화면/보고서에서 생략합니다. 자유 메모 제목 규칙은 항상 hidden으로 정규화하므로 이전 required 설정이 새 입력을 막지 않습니다. 원격 검증도 자유 메모에 제목을 강제하면 안 됩니다.

기수 책장: `OperatorState.defaultCohortId`와 `Cohort.bookAuthor/bookIsbn/bookCoverUrl/bookSourceUrl`은 선택적 필드로 기존 버전 1 설정을 확장합니다. 잘못된 기본값/보관 기수는 첫 활성 기수로 대체하며, 기존 4개 메뉴 설정도 새 `menus.memos` 기본값과 병합합니다. ISBN 체크섬 및 HTTPS URL을 정규화합니다. 서버 연결 시 운영자 권한으로 설정 변경을 검증하고 표지 제공처의 이용 조건을 확인해야 합니다. 현재는 별도 검색 API·비밀키·표지 캐시 서버를 사용하지 않습니다.

초기 기수 선택은 본인 참여 명단 중 운영자 기본 기수 → 기억된 참여 기수 → 첫 참여 기수 순서이며, 참여 기수가 없으면 운영자 기본값을 사용합니다. 독서 시작은 선택된 본인 참여 기수의 도서/기수 ID를 함께 사용합니다. 제목은 수정할 수 있고 세션에 스냅샷으로 보존합니다. 원격에서는 참여 명단과 기본값을 인증된 서버 응답에서 읽고 세션의 기수 접근 권한을 검증해야 합니다.

독립 책장 메모: 선택적 `Post.scope='library'`는 `type='memo'`에만 적용합니다. 기수 없이 작성·댓글·본인 수정/삭제가 가능하고 기수 보관 여부에 영향을 받지 않으며 기수 보고서/가입/완주 집계에서 제외합니다. 주차별 기존 글과 독서 종료 연결 메모는 기존 기수/세션 연결을 유지합니다. 서버에서도 메모 범위와 글 유형을 함께 검증하고 작성자/운영자 권한은 별도로 확인해야 합니다. ISBN과 표지 URL은 저장 데이터를 읽을 때 정규화합니다. 현재 책장은 정규화한 제목으로 묶으며 판본 ID 기반 그룹은 아직 아닙니다.

책 속 메모는 사용자의 변경 요청에 따라 쪽수별 글과 댓글을 기본으로 모두 표시합니다. 저장되어 있던 `memoReadPages` 데이터는 삭제하지 않지만 새 화면에 자동 적용하지 않습니다. 현재 입력한 쪽수 필터는 화면을 벗어나면 초기화합니다. 원격 연결 시에도 이 표시 정책과 실제 데이터 접근 권한을 구분해야 합니다.

운영자 보고서는 `ReportExport` 내부 sandbox iframe(srcDoc)에서 확인합니다. 출력 권한은 `collectOperatorReport`가 검사하고 HTML 본문은 이스케이프합니다. 새 탭 DOM 쓰기에 의존하지 않으며 HTML 저장과 XLSX 저장을 지원합니다. 원격에서는 보고서 조회/다운로드도 운영자 인증을 검증해야 합니다.

선택 닉네임: `Member.nickname`은 빈 문자열을 허용합니다(입력한 경우 최대 16자). `State.profile.nickname`은 화면용 이름으로 빈 별명일 때 `Member.name`을 사용합니다. 명부의 원본 빈 값은 유지해 프로필 편집에서 다시 빈 입력으로 보입니다. 학생 이름은 최대 30자이며 댓글 작성자 스냅샷도 이름 전체를 보존합니다. 원격 어댑터에서도 원본 별명과 표시 이름을 구분하고 이름으로 대체할 때 별명 길이 제한으로 잘라내지 않아야 합니다.

유형 분리: 주차별 UI는 reading(인증), mission(미션), notice(공지)와 호환용 prompt(공지)만 표시합니다. book memo 집계/쪽수 그룹은 memo만 포함합니다. 새 공지 작성·변경은 기존 운영자 검증을 통해 제한하며 학생이 직접 저장 함수를 호출해도 notice/prompt를 만들 수 없습니다. 기수 기본 작성 유형은 reading/mission만 허용하고 이전 memo 기본값은 reading으로 정규화합니다. 원격 권한 검증도 UI 숨김과 별개로 적용해야 합니다.

메모 표시 정책: `MemoPost`는 기존 Post ID로 본문과 작성자만 표시하고 댓글 UI를 렌더링하지 않습니다. `canCommentOnPost`는 memo를 거부하고 `canManagePost`는 댓글 쓰기 권한과 독립적으로 본인/운영자·보관 상태를 확인합니다. 따라서 새 메모 댓글을 차단해도 본인 메모 삭제와 기존 댓글/사진 정리는 가능합니다. 기존 IndexedDB 댓글은 메모 기능 변경만으로 삭제하지 않습니다.

`pageMemoColors`는 쪽수 그룹의 최초 작성 시각/ID 순서와 소유자 학번(없으면 이전 작성자명)을 기준으로 색을 배정하며 별명 변경에 영향을 받지 않습니다. 동일 목록에서 색은 결정적이고 중복을 피하지만, 작성자 구성 변경 후 충돌 해소 색은 재배정될 수 있습니다. 색은 권한/신원 판정 근거가 아닙니다.

글꼴은 `src/fonts.css`에서 제공된 CDN @font-face를 선언하고 일반 화면과 인쇄 HTML에서 공유합니다. 브라우저 밖의 서버 보고서 렌더러를 도입하면 같은 글꼴 로딩과 인쇄 결과를 별도로 검증해야 합니다.

## Apps Script 구현 추가 (2026-12-09)

위 로컬 전용 설명은 일반 Pages 접속에 해당합니다. Apps Script HTML 셸에서만 원격 어댑터를 선택하며, 학번/비밀번호 인증·서버 역할/소유권 검증·버전 충돌 검사·비공개 사진 저장을 구현했습니다. 명세는 `apps-script/PROTOCOL.md`, 설치는 `docs/APPS_SCRIPT_DEPLOY.md`를 참고하세요. 운영자 역할은 서버 DB에서 판정하고 예약 운영자 학번의 일반 가입은 차단합니다. 실시간 공간 동기화와 외부 도서 API는 연결하지 않았습니다.
