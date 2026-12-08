import type {Post} from './data';
export const validMemoPage=(page:unknown):page is number=>typeof page==='number'&&Number.isSafeInteger(page)&&page>=1&&page<=100000;
export function memoInputError(page:string,quote:string,required=false){if(required&&!page.trim())return '메모를 남길 쪽수를 입력해 주세요.';if(page.trim()&&(!/^\d+$/.test(page.trim())||!validMemoPage(Number(page))))return '쪽수는 1~100,000 사이의 정수로 입력해 주세요.';if(quote.length>200)return '인상 깊은 문장은 200자까지 적을 수 있어요.';return null}
export type MemoGroup={page:number;posts:Post[]};
export function groupBookMemos(posts:Post[]):MemoGroup[]{const groups=new Map<number,Post[]>();for(const p of posts){if(!['reading','mission','memo'].includes(p.type)||!validMemoPage(p.pageNumber))continue;const group=groups.get(p.pageNumber)??[];group.push(p);groups.set(p.pageNumber,group)}return [...groups].sort((a,b)=>a[0]-b[0]).map(([page,items])=>({page,posts:[...items].sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id))}))}
export function visibleMemoGroups(groups:MemoGroup[],limit:number|undefined,all:boolean,opened?:number){return groups.filter(g=>all||!validMemoPage(limit)||g.page<=limit).map(g=>({...g,revealed:all||validMemoPage(limit)||g.page===opened}))}
export function memoColor(author:string){let hash=0;for(const c of author)hash=(hash*31+c.charCodeAt(0))|0;return ['#8b6254','#5b7d67','#637d9a','#9b7650','#8c6d8d','#668a87'][Math.abs(hash)%6]}
export const memoReadKey=(cohortId:string,bookTitle:string)=>`${cohortId}:${bookTitle.normalize('NFKC').trim().toLocaleLowerCase()}`;
