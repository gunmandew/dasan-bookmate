import {describe,it,expect} from 'vitest';
import {validatePostPhotoDataUrl,postPhotoUpload,localPostPhoto,MAX_POST_PHOTO_BYTES} from '../src/post-photos';
const png='data:image/png;base64,iVBORw0KGgo=';
describe('post photo raster boundary',()=>{
 it('accepts verified raster data only and exposes uploads without URLs',()=>{expect(validatePostPhotoDataUrl(png)).toBe(png);expect(postPhotoUpload(png)).toEqual({mime:'image/png',base64:'iVBORw0KGgo='});expect(MAX_POST_PHOTO_BYTES).toBe(1048576)});
 it('rejects URLs, SVG, MIME spoofing, malformed base64 and oversized data',()=>{for(const value of ['https://example.com/photo.png','data:image/svg+xml;base64,PHN2Zy8+','data:image/jpeg;base64,iVBORw0KGgo=','data:image/png;base64,bad!',`data:image/png;base64,${'A'.repeat(1398108)}`,undefined])expect(validatePostPhotoDataUrl(value)).toBeUndefined();expect(()=>postPhotoUpload('javascript:bad')).toThrow()});
 it('never renders a memo photo or unverified local content',()=>{expect(localPostPhoto({type:'memo',photoDataUrl:png})).toBeUndefined();expect(localPostPhoto({type:'reading',photoDataUrl:png})).toBe(png);expect(localPostPhoto({type:'reading',photoDataUrl:'https://example.com/a'})).toBeUndefined()});
});
