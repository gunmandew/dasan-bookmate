import type {Post} from './data';
import type {Cohort} from './operator';
import {normalizeIsbn,httpsBookUrl} from './cohort-books';
export const bookKey=(title:string)=>title.normalize('NFKC').trim().toLocaleLowerCase();
export const isBookPost=(post:Post)=>['reading','mission','memo'].includes(post.type);
export function postBookTitle(post:Post,cohorts:Cohort[]){return post.bookTitle?.trim()||(post.scope==='library'?'':cohorts.find(c=>c.id===(post.cohortId||'cohort-default'))?.bookTitle.trim())||'도서 미지정'}
export type MemoBook=Cohort&{count:number;mine:boolean};
export function memoBooks(posts:Post[],cohorts:Cohort[],studentId:string){const books=new Map<string,MemoBook>();const add=(title:string,metadata:Partial<Cohort>,mine=false)=>{const id=bookKey(title);if(!id)return;const old=books.get(id);books.set(id,{id,title,bookTitle:title,requiredWeeks:[],participantIds:[],archived:false,...old,bookIsbn:old?.bookIsbn||normalizeIsbn(metadata.bookIsbn),bookCoverUrl:old?.bookCoverUrl||httpsBookUrl(metadata.bookCoverUrl),bookSourceUrl:old?.bookSourceUrl||httpsBookUrl(metadata.bookSourceUrl),bookAuthor:old?.bookAuthor||metadata.bookAuthor,count:old?.count||0,mine:!!old?.mine||mine})};for(const c of cohorts)if(c.bookTitle.trim())add(c.bookTitle.trim(),c,c.participantIds.includes(studentId));for(const p of posts.filter(isBookPost)){const title=postBookTitle(p,cohorts);add(title,p,p.ownerId===studentId);books.get(bookKey(title))!.count++}return [...books.values()]}
