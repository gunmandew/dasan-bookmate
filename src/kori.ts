export const KORI_PORTRAITS=[
 {
  "id": "kori-homework-right",
  "label": "과제"
 },
 {
  "id": "kori-hello",
  "label": "인사"
 },
 {
  "id": "kori-notice",
  "label": "알림"
 },
 {
  "id": "kori-like",
  "label": "좋아"
 },
 {
  "id": "kori-look",
  "label": "멀리보기"
 },
 {
  "id": "kori-cute",
  "label": "애교"
 },
 {
  "id": "kori-happy",
  "label": "신나"
 },
 {
  "id": "kori-fighting",
  "label": "파이팅"
 },
 {
  "id": "kori-wink",
  "label": "윙크"
 },
 {
  "id": "kori-observe",
  "label": "관찰"
 },
 {
  "id": "kori-surprise",
  "label": "놀람"
 },
 {
  "id": "kori-cheer",
  "label": "응원"
 },
 {
  "id": "kori-pompom",
  "label": "응원단"
 },
 {
  "id": "kori-school",
  "label": "등교"
 },
 {
  "id": "kori-celebrate",
  "label": "축하"
 },
 {
  "id": "kori-meal",
  "label": "식사"
 },
 {
  "id": "kori-reading",
  "label": "독서"
 },
 {
  "id": "kori-study",
  "label": "공부"
 },
 {
  "id": "kori-doodle",
  "label": "끄적끄적"
 },
 {
  "id": "kori-homework",
  "label": "열공"
 }
] as const;
export function validKoriId(value:unknown):value is string{return typeof value==='string'&&KORI_PORTRAITS.some(p=>p.id===value)}
export function randomKoriId(exclude?:string){const choices=KORI_PORTRAITS.filter(p=>p.id!==exclude);return choices[Math.floor(Math.random()*choices.length)].id}
export function koriPortrait(id?:string){return KORI_PORTRAITS.find(p=>p.id===id)??KORI_PORTRAITS.find(p=>p.id==='kori-reading')!}
