import type {Post} from './data';
export const MAX_POST_PHOTO_BYTES=1024*1024;
export type PostPhotoUpload={base64:string;mime:string};
type PhotoPost=Pick<Post,'photoDataUrl'|'photoId'|'clearPhoto'>&{type?:Post['type']};
function rasterMime(bytes:Uint8Array):string|undefined{
 if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))return 'image/png';
 if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
 if(bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'image/webp';
}
export function validatePostPhotoDataUrl(value:unknown):string|undefined{
 if(typeof value!=='string'||value.length>1398150)return;
 const match=/^data:(image\/(?:jpeg|png|webp));base64,((?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?)$/.exec(value);if(!match)return;
 try{const raw=atob(match[2]);if(!raw.length||raw.length>MAX_POST_PHOTO_BYTES)return;const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));if(rasterMime(bytes)===match[1])return value}catch{return}
}
export function postPhotoUpload(dataUrl:string):PostPhotoUpload{
 const safe=validatePostPhotoDataUrl(dataUrl);if(!safe)throw new Error('1MiB 이하의 JPG, PNG, WebP 사진만 사용할 수 있어요.');
 const end=safe.indexOf(';base64,');return{mime:safe.slice(5,end),base64:safe.slice(end+8)};
}
export function localPostPhoto(post:PhotoPost){return post.type==='memo'||post.clearPhoto?undefined:validatePostPhotoDataUrl(post.photoDataUrl)}
async function blobDataUrl(photo:Blob){
 if(!photo.size||photo.size>MAX_POST_PHOTO_BYTES)throw new Error('사진은 1MiB 이하여야 해요.');
 const bytes=new Uint8Array(await photo.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 const value=`data:${photo.type};base64,${btoa(binary)}`;if(!validatePostPhotoDataUrl(value))throw new Error('사진 파일 형식을 확인해 주세요.');return value;
}
export async function readPostPhoto(file:File):Promise<string>{const {prepareCommentPhoto}=await import('./comments-store');return blobDataUrl(await prepareCommentPhoto(file))}
export async function resolvePostPhoto(post:PhotoPost,visitor=false):Promise<string|undefined>{
 if(post.type==='memo'||post.clearPhoto)return;const local=localPostPhoto(post);if(local)return local;if(!post.photoId)return;
 const {getRemotePhoto,remoteEnabled}=await import('./remote');if(!remoteEnabled())return;return blobDataUrl(await getRemotePhoto(post.photoId,visitor));
}

