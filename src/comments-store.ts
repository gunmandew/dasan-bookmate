import {remoteEnabled,remoteRpc,encodePhoto} from './remote';
import {canManagePost,canCommentOnPost} from './repositories';
import {canOperate,loadOperatorState,postCohort} from './operator';
import type {Post} from './data';
export type VisitorComments={visitorKey:string;nickname:string;post:Post};
export type PostComment={visitorOwned?:boolean;id:string;postId:string;author:string;authorId?:string;body:string;createdAt:number;photo?:Blob;photoId?:string;requestId?:string};
export const COMMENTS_DB='dasan-bookmate-comments-v1';
export function commentError(body:string,photo:boolean):string|null{if(body.length>2000)return '댓글은 2,000자까지 적을 수 있어요.';return !body.trim()&&!photo?'댓글 내용이나 사진을 넣어 주세요.':null}
export function photoFileError(file:{type:string;size:number}):string|null{if(!['image/jpeg','image/png','image/webp'].includes(file.type))return 'JPG, PNG, WebP 사진을 선택해 주세요.';return file.size<=0||file.size>10*1024*1024?'사진은 10MB 이하의 파일을 선택해 주세요.':null}

let connection:Promise<IDBDatabase>|undefined;
function openDB(){
 if(!connection){connection=new Promise<IDBDatabase>((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(new Error('이 브라우저에서 댓글 저장 공간을 사용할 수 없어요.'));return}
  const request=indexedDB.open(COMMENTS_DB,1);let failed=false;
  request.onupgradeneeded=()=>{const db=request.result;const comments=db.createObjectStore('comments',{keyPath:'id'});comments.createIndex('postId','postId');db.createObjectStore('deletedPosts',{keyPath:'id'})};
  request.onerror=()=>reject(request.error);request.onblocked=()=>{failed=true;reject(new Error('다른 탭을 닫고 다시 시도해 주세요.'))};
  request.onsuccess=()=>{const db=request.result;if(failed){db.close();return}db.onversionchange=()=>{db.close();connection=undefined};resolve(db)};
 });connection.catch(()=>{connection=undefined})}return connection;
}
export async function listComments(postId:string):Promise<PostComment[]>{
 const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction('comments','readonly');const req=tx.objectStore('comments').index('postId').getAll(postId);let result:PostComment[]=[];req.onsuccess=()=>{result=req.result};tx.oncomplete=()=>resolve(result.sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id)));tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error)});
}
export async function addComment(input:Omit<PostComment,'id'|'createdAt'>,visitor?:VisitorComments):Promise<PostComment>{
 const error=commentError(input.body,!!input.photo);if(error)throw new Error(error);
 if(!input.authorId||!(visitor?canVisitorComment(input.postId,visitor):canCommentOnPost(input.postId,input.authorId)))throw new Error('현재 이 게시글에 댓글을 남길 수 없어요.');
 const comment={...input,body:input.body.trim(),author:input.author.trim().slice(0,30)||'책숲지기',id:crypto.randomUUID(),createdAt:Date.now()};
 const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(['comments','deletedPosts'],'readwrite');let failure:unknown;const req=tx.objectStore('deletedPosts').get(input.postId);
 req.onsuccess=()=>{try{if(req.result)throw new Error('삭제된 게시글에는 댓글을 남길 수 없어요.');tx.objectStore('comments').add(comment)}catch(error){failure=error;tx.abort()}};
 tx.oncomplete=()=>resolve(comment);tx.onabort=()=>reject(failure||tx.error||new Error('댓글 저장이 취소됐어요.'));tx.onerror=()=>reject(tx.error)});
}
export function ownsComment(comment:PostComment,studentId:string,visitor?:VisitorComments){if(visitor)return remoteEnabled()?comment.visitorOwned===true:comment.authorId===visitor.visitorKey;return canOperate(studentId)||(comment.authorId??localStorage.getItem('dasan-bookmate-legacy-owner-v1'))===studentId}
export async function deleteComment(id:string,studentId:string,visitor?:VisitorComments){const db=await openDB();return new Promise<void>((resolve,reject)=>{const tx=db.transaction('comments','readwrite');let failure:unknown;const store=tx.objectStore('comments');const req=store.get(id);req.onsuccess=()=>{if(req.result&&(!ownsComment(req.result,studentId,visitor)||!(visitor?canVisitorComment(req.result.postId,visitor):canCommentOnPost(req.result.postId,studentId)))){failure=new Error('내 댓글만 삭제할 수 있어요.');tx.abort();return}store.delete(id)};tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure||tx.error);tx.onerror=()=>reject(tx.error)})}
async function purgePostComments(db:IDBDatabase,postId:string){
 return new Promise<void>((resolve,reject)=>{const tx=db.transaction(['comments','deletedPosts'],'readwrite');tx.objectStore('deletedPosts').put({id:postId});const cursor=tx.objectStore('comments').index('postId').openKeyCursor(IDBKeyRange.only(postId));cursor.onsuccess=()=>{const item=cursor.result;if(item){tx.objectStore('comments').delete(item.primaryKey);item.continue()}};tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error)});
}

export async function deletePostComments(postId:string,studentId:string){if(!canManagePost(postId,studentId))throw new Error('내 게시글의 댓글만 정리할 수 있어요.');if(!globalThis.indexedDB)return;await purgePostComments(await openDB(),postId)}
// Keep blobs intact until the shared post write succeeds. A failed write only
// rolls back the reservation, so photo comments never need to be reconstructed.
export async function deletePostWithComments(postId:string,studentId:string,commit:()=>Promise<void>){
 if(!canManagePost(postId,studentId))throw new Error('내 게시글만 삭제할 수 있어요.');
 if(!globalThis.indexedDB){await commit();return}
 const db=await openDB();const mark=(reserve:boolean)=>new Promise<void>((resolve,reject)=>{const tx=db.transaction('deletedPosts','readwrite');if(reserve)tx.objectStore('deletedPosts').put({id:postId,pending:true});else tx.objectStore('deletedPosts').delete(postId);tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error)});
 await mark(true);try{await commit()}catch(error){await mark(false);throw error}
 // If physical cleanup fails, the committed deletion and tombstone still hide
 // these retained blobs; no successful deletion is reported as a failed save.
 await purgePostComments(db,postId).catch(()=>{});
}

export async function prepareCommentPhoto(file:File):Promise<Blob>{
 const error=photoFileError(file);if(error)throw new Error(error);const url=URL.createObjectURL(file);
 try{const image=new Image();image.src=url;try{await image.decode()}catch{throw new Error('사진을 읽을 수 없어요. 다른 사진을 선택해 주세요.')}
  const width=image.naturalWidth,height=image.naturalHeight;if(!width||!height||width*height>40000000)throw new Error('사진 크기가 너무 커요. 더 작은 사진을 선택해 주세요.');
  const scale=Math.min(1,1280/Math.max(width,height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));const context=canvas.getContext('2d');if(!context)throw new Error('이 브라우저에서 사진을 처리할 수 없어요.');context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.85,.7,.5]){const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));if(blob&&blob.size<=1024*1024)return blob}throw new Error('사진을 줄이지 못했어요. 더 작은 사진을 선택해 주세요.');
 }finally{URL.revokeObjectURL(url)}
}
function canVisitorComment(postId:string,visitor:VisitorComments){const post=visitor.post;return post.id===postId&&post.type!=='memo'&&post.owner!=='sample'&&post.publicNotice!==false&&!loadOperatorState().cohorts.find(c=>c.id===postCohort(post))?.archived}
export interface CommentRepository{list(postId:string,visitor?:VisitorComments):Promise<PostComment[]>;add(input:Omit<PostComment,'id'|'createdAt'>,visitor?:VisitorComments):Promise<PostComment>;remove(id:string,studentId:string,visitor?:VisitorComments):Promise<void>;removeForPost(postId:string,studentId:string):Promise<void>;deleteWithPost(postId:string,studentId:string,commit:()=>Promise<void>):Promise<void>}
export const commentRepository:CommentRepository={list:(postId,visitor)=>remoteEnabled()?remoteRpc<PostComment[]>(visitor?'visitor.comments.list':'comments.list',{postId,visitorKey:visitor?.visitorKey},!!visitor):listComments(postId),add:async(input,visitor)=>remoteEnabled()?remoteRpc<PostComment>(visitor?'visitor.comments.add':'comments.add',{postId:input.postId,body:input.body,photo:input.photo?await encodePhoto(input.photo):undefined,requestId:input.requestId||crypto.randomUUID(),visitorKey:visitor?.visitorKey,nickname:visitor?.nickname},!!visitor):addComment(visitor?{...input,authorId:visitor.visitorKey}:input,visitor),remove:(id,studentId,visitor)=>remoteEnabled()?remoteRpc<void>(visitor?'visitor.comments.remove':'comments.remove',{id,visitorKey:visitor?.visitorKey},!!visitor):deleteComment(id,studentId,visitor),removeForPost:(postId,studentId)=>remoteEnabled()?remoteRpc<void>('comments.removeForPost',{postId}):deletePostComments(postId,studentId),deleteWithPost:(postId,studentId,commit)=>remoteEnabled()?commit():deletePostWithComments(postId,studentId,commit)};
