# Apps Script RPC contract

Transport: HTMLService shell sets window.__BOOKMATE_REMOTE__=true before loading the existing HTTPS JS/CSS assets. The app uses global bookmate(request) RPC. Internal helpers end in underscore; editor-visible initializeBookmate/resetStudentPassword wrappers independently verify Google script ownership before acting. Response {ok:true,data} or {ok:false,error:{code,message}}. No CORS shortcut or direct unauthenticated JSON endpoint.
Request {action:string,token?:string,payload?:object,requestId?:string}. All Date values are millisecond numbers. All data JSON-serializable, no Blob in RPC.

- auth.enter {studentId,name,nickname,password,inviteCode?} -> {member:{studentId,name,nickname,role:'student'|'operator'},token,expiresAt}. An unused ID requires a matching unexpired invitation to create a student, existing ID verifies password/name; reserved admin ID cannot self-register. PBKDF2-HMAC-SHA256 600000+ unique salt, never persist plaintext. Throttle failures. Never log request payloads or secrets.
- An operator calls `invite.issue {studentId}` to obtain `{code}`. Each code is valid for 24 hours and is consumed when registration succeeds. Reissuing replaces the previous code.
- A signed-in reader calls `presence.sync {x,z,yaw,color,seatId,reading,bookTitle}` to receive the active peers in the 3D room. The server supplies nicknames and opaque IDs. Entries expire after 45 seconds.
- Student responses use opaque identifiers for other authors and include only the caller's own cohort membership. Operators receive the roster used for reports.
- auth.current {} -> member (AUTH_EXPIRED on invalid/expired token). auth.leave {} revokes token.
- member.update {nickname} -> member. Profile update does not require password again; role never client writable.
- member.list {} -> Member[] operator-only.
- auth.password {oldPassword,newPassword} -> new auth envelope, revoke old tokens.
- library.load {} -> {state:State,revision:number}. Only caller personal sessions/active/preferences; posts+guestbook are shared. No sample data in production.
- library.shared {} -> {posts:Post[],guestbook:Guest[],settings:OperatorState}.
- library.save {personal:State,expectedRevision:number,posts:{put:Post[],remove:{id,revision}[]},guestbook:{put:Guest[],remove:{id,revision}[]}} -> {state:State,revision:number}. personal ignores posts/guestbook fields. Post and Guest carry optional revision numeric when read; put expected revision is row.revision (0 or absent for creation). Reject stale revisions and foreign/archived/notice changes by students. Actor ownership/author/cohort/type are server-validated; preserve foreign rows and snapshot authors. Changes and personal reading-end memo are atomic. Merge historical ended sessions, do not resurrect completed active sessions. Auto-enroll only reading/mission changes, never memo/comment. Do not delete absent rows outside explicit remove lists.
- operator.load {} -> OperatorState. operator.save {settings} -> settings operator-only. cohort.join {cohortId} -> settings.
- comments.list {postId} -> {id,postId,author,authorId,body,createdAt,photoId?}[] (authenticated; no memo comments). comments.add {postId,body,photo?:{base64,mime},requestId} -> same metadata. Idempotent request ID, max compressed photo 1MiB, allow verified JPEG/PNG/WebP magic only, no SVG. Server sets author. comments.remove {id} and comments.removeForPost {postId} -> null. Enforce author/operator/archive rules.
- photo.get {id:photoId} -> {base64,mime} after verifying live comment/post and current member access. Store private Drive files; never publish files/folders or expose OAuth tokens. Read thumbnails on demand.
- report.collect {cohortId,includeSamples} -> report model below, operator-only; full server report data includes relevant comments, never password hashes/tokens.

Report model: {cohort,createdAt,posts,students,sessions,includeSamples,comments:[{id,postId,author,authorId,body,createdAt,photoId?}],bookMemos:Post[]}. posts excludes all memo types and is cohort filtered. bookMemos includes all memo posts whose normalized bookTitle equals selected cohort.bookTitle, across scopes/cohorts, deduplicated by ID. Legacy memo book title fallback comes from original cohort. students/sessions may exist for compatibility but exported report intentionally omits operational summaries/completion/submission tables. Report order: notices (notice and legacy prompt), per-week reading with comments, mission with comments, selected-book memo appendix last. Photos hydrated by client photo.get if report requests them.

Storage: private Google Sheet logical DB records, chunk JSON at <=35000 chars per cell; authenticated access only. Atomic Sheets batchUpdate under script lock, no silent whole-client snapshot replacement. Private Drive root for photos organized by cohort. Token hashes stored with expiry, not plaintext bearer tokens. Owner-only setup initializes resources and reserved admin with separately configured secret password. Provide protected resetPassword_ for operator account recovery. Roll back orphan upload files on failed metadata writes and remove files after successful comment/post deletion.

## Post photo and marathon extensions

`posts.put[].photoUpload={base64,mime}` attaches a verified compressed raster <=1MiB. `clearPhoto:true` removes it; omission preserves the old photo. Stored Post exposes only photoId (private Drive), never base64 or transient flags. A foreign photoId cannot be attached. Replacement/deletion cleanup follows metadata commit; failed uploads roll back. `photo.get` resolves live post and comment photos only after auth. Client reuses canonical acknowledged rows to avoid uploading a draft again. Local mode uses validated photoDataUrl.

`marathon.list {}` is authenticated and read-only: `{rows:[{id,nickname,koriId?,seconds,isMe}],startDay,endDay,asOf}`. Operators excluded, opaque IDs for peers, no raw student ID/session details. Seoul Monday-Sunday totals; active session capped at last persisted checkpoint. Fetch on panel mount only. Guest authors are resolved to current member nickname/name on read without rewriting old snapshots.
# 공개 글의 방문자 댓글

`visitor.comments.list` (`postId`, `visitorKey`), `visitor.comments.add` (`postId`, `visitorKey`, `nickname`, `body`, `requestId`, 선택 `photo`), `visitor.comments.remove` (`id`, `visitorKey`)는 로그인 토큰 없이 호출할 수 있습니다. 기존 영구 방문자 키를 사용하며 쓰기/읽기 속도 제한이 적용됩니다.

원글이 현재 공개 상태(`owner !== 'sample' && publicNotice !== false`)이고 메모가 아닐 때만 접근할 수 있습니다. 비공개 또는 삭제된 원글은 `NOT_FOUND`, 메모는 `FORBIDDEN`, 보관 기수의 쓰기는 `ARCHIVED`로 거절합니다. 삭제는 해당 방문자 브라우저가 작성한 댓글에만 허용합니다. 회원용 `comments.*`와 `photo.get`은 기존 인증을 유지합니다.

방문자에게 반환하는 댓글은 `id`, `postId`, `author`, `body`, `createdAt`, 선택 `photoId`, `visitorOwned`입니다. 내부 작성자 ID/학번은 제외합니다. 댓글 사진은 `visitor.photo`로 읽으며 매번 원글의 공개 여부를 확인합니다. 공개 글을 비공개로 전환하면 댓글 사진도 방문자에게 제공하지 않습니다.

`comments.add`와 같은 방식으로 `requestId`를 유지하여 재시도합니다. 동일 작성자/요청 ID/내용은 같은 댓글을 반환하며, 다른 내용 또는 이미 삭제된 댓글의 재시도는 `CONFLICT`입니다. 기존 사진 검증과 업로드 실패 시 정리 동작도 동일합니다.
