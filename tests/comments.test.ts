import {expect,it} from 'vitest';
import {commentError,photoFileError} from '../src/comments-store';
import {commentRepository} from '../src/comments-store';
import {localMembers,localLibrary} from '../src/repositories';
import {vi} from 'vitest';
it('allows text or a photo and rejects empty and oversized comments',()=>{
 expect(commentError('',false)).toBeTruthy();expect(commentError('   ',false)).toBeTruthy();expect(commentError('책이 좋아요',false)).toBeNull();expect(commentError('',true)).toBeNull();expect(commentError('a'.repeat(2001),true)).toBeTruthy();
});
it('rejects deleting another members post photos before touching IndexedDB',async()=>{
 const values=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v)});
 try{const a=await localMembers.enter({studentId:'10101',name:'가상 하나',nickname:'하나'});const state=await localLibrary.load(a);state.posts.push({id:'protected',owner:'local',ownerId:a.studentId,author:'하나',week:1,type:'reading',title:'원래 글',body:'본문',createdAt:1000});await localLibrary.save(a.studentId,state);await expect(commentRepository.removeForPost('protected','10102')).rejects.toThrow('내 게시글');expect((await localLibrary.load(a)).posts.some(p=>p.id==='protected')).toBe(true)}finally{vi.unstubAllGlobals()}
});
it('accepts supported photos up to 10MB and rejects other and empty files',()=>{
 expect(photoFileError({type:'image/png',size:10*1024*1024})).toBeNull();expect(photoFileError({type:'image/jpeg',size:1024})).toBeNull();expect(photoFileError({type:'image/webp',size:1024})).toBeNull();expect(photoFileError({type:'image/svg+xml',size:100})).toBeTruthy();expect(photoFileError({type:'image/png',size:0})).toBeTruthy();expect(photoFileError({type:'image/png',size:10*1024*1024+1})).toBeTruthy();
});
