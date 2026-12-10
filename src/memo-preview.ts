import type {Post} from './data';
import {validMemoPage} from './exchange';
function score(value:string){let n=2166136261;for(const char of value){n^=char.charCodeAt(0);n=Math.imul(n,16777619)}n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);return(n^(n>>>16))>>>0}
export function memoPreviewCandidates(posts:Post[],limit?:number){if(limit!==undefined&&!validMemoPage(limit))return[];return [...new Map(posts.filter(p=>p.type==='memo'&&p.owner!=='sample'&&(limit===undefined||(validMemoPage(p.pageNumber)&&p.pageNumber!<=limit))).map(p=>[p.id,p])).values()]}
export function pickMemoPreview(posts:Post[],limit:number|undefined,seed:string){return memoPreviewCandidates(posts,limit).sort((a,b)=>score(seed+'|'+a.id)-score(seed+'|'+b.id)||a.id.localeCompare(b.id)).slice(0,6)}
