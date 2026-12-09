import type {Post} from './data';
export const memoAuthorKey=(post:Post)=>post.ownerId?'id:'+post.ownerId:'name:'+post.author;
const palette=['#658474','#a47560','#657fa0','#98769a','#aa8750','#5b8c91','#a36e7d','#808954'];
function hash(value:string){let n=2166136261;for(const c of value)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0}
// Seeded assignment stays stable on refresh and avoids collisions within a page.
export function pageMemoColors(posts:Post[]){const result=new Map<string,string>(),used=new Set<string>();for(const post of [...posts].sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id))){const key=memoAuthorKey(post);if(result.has(key))continue;const seed=hash(key);let color:string|undefined;for(let i=0;i<palette.length;i++){const candidate=palette[(seed+i)%palette.length];if(!used.has(candidate)){color=candidate;break}}if(!color){let hue=seed%360;do{color=`hsl(${hue.toFixed(2)} 34% 44%)`;hue=(hue+137.51)%360}while(used.has(color))}used.add(color);result.set(key,color)}return result}
