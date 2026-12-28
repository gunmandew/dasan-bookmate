import {createBookmateBackend,type BackendHost,type Database,passwordCrypto,RpcError} from './backend';
// Apps Script globals are provided by the V8 runtime, never by the browser bundle.
declare const SpreadsheetApp:any,Sheets:any,PropertiesService:any,Session:any,LockService:any,Utilities:any,CacheService:any,DriveApp:any,HtmlService:any,ScriptApp:any,ContentService:any;
const TABLES=['members','allowedStudents','invites','failures','personal','posts','postLikes','guestbook','comments','requests','garbagePhotos','settings','tokens'] as const;
export function encodeDatabaseRows(db:Database):[string,string,number,string][]{const rows:[string,string,number,string][]=[],counts:Record<string,number>={};for(const table of TABLES){const records=table==='settings'?[db.settings]:(db[table]??[]);counts[table]=records.length;records.forEach((record,index)=>{const json=JSON.stringify(record),chunks=Math.ceil(json.length/35000);for(let i=0;i<chunks;i++)rows.push([table,`${index}/${chunks}`,i,json.slice(i*35000,(i+1)*35000)])})}return[['meta','0/1',0,JSON.stringify({version:1,counts})],...rows]}
export function decodeDatabaseRows(rows:unknown[][]):Database{
 const metadata=rows.find(row=>row[0]==='meta');
 if(!metadata||typeof metadata[3]!=='string')throw Error('Missing database manifest');
 const manifest=JSON.parse(metadata[3]);
 if(manifest.version!==1)throw Error('Unsupported database version');
 const byRecord=new Map<string,unknown[][]>();
 for(const row of rows){
  const [table,label]=row;
  if(typeof table!=='string'||typeof label!=='string')continue;
  const slash=label.indexOf('/');
  if(slash<1)continue;
  const key=table+':'+label.slice(0,slash);
  const found=byRecord.get(key);
  if(found)found.push(row);
  else byRecord.set(key,[row]);
 }
 const db:any={version:1};
 for(const table of TABLES){
  const count=manifest.counts[table]??((table==='invites'||table==='allowedStudents'||table==='postLikes')?0:undefined);
  if(!Number.isSafeInteger(count)||count<0)throw Error('Invalid record count');
  const records:unknown[]=[];
  for(let i=0;i<count;i++){
   const chunks=byRecord.get(table+':'+i)??[];
   const total=Number(String(chunks[0]?.[1]).split('/')[1]);
   if(!Number.isSafeInteger(total)||total<1||chunks.length!==total)throw Error('Incomplete database record');
   chunks.sort((a,b)=>Number(a[2])-Number(b[2]));
   if(chunks.some((row,j)=>row[2]!==j||row[1]!==`${i}/${total}`||typeof row[3]!=='string'||row[3].length>35000))throw Error('Corrupt database record');
   records.push(JSON.parse(chunks.map(row=>row[3]).join('')));
  }
  db[table]=table==='settings'?records[0]:records;
 }
 if(!db.settings)throw Error('Missing settings');
 return db as Database;
}
const KEYS={sheet:'BOOKMATE_DATABASE_ID',folder:'BOOKMATE_PHOTO_ROOT_ID',owner:'BOOKMATE_OWNER_EMAIL',password:'BOOKMATE_INITIAL_PASSWORD',name:'BOOKMATE_OPERATOR_NAME',nickname:'BOOKMATE_OPERATOR_NICKNAME',resetStudent:'BOOKMATE_RESET_STUDENT_ID',resetPassword:'BOOKMATE_RESET_PASSWORD'};
function properties_(){return PropertiesService.getScriptProperties()}
function owner_(){const active=Session.getActiveUser().getEmail(),effective=Session.getEffectiveUser().getEmail(),configured=properties_().getProperty(KEYS.owner);if(!active||!effective||active!==effective||(configured&&active!==configured))throw Error('Only the script owner may run this helper');return effective}
function privateFile_(file:any){file.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);return file}
function photoFolder_(cohortId:string){const rootId=properties_().getProperty(KEYS.folder);if(!rootId)throw Error('Private photo storage is not configured');const root=DriveApp.getFolderById(rootId),safe=cohortId.replace(/[^a-zA-Z0-9_-]/g,'_');const folders=root.getFoldersByName(safe);return folders.hasNext()?folders.next():root.createFolder(safe)}
export function createGasHost_():BackendHost{
 let spreadsheetId:string|undefined;
 let sheet:any;
 let sheetGrid:{id:number;rowCount:number}|undefined;
 let previousRows:unknown[][]|undefined;
 const fetchGrid=()=>{
  const result=Sheets.Spreadsheets.get(spreadsheetId,{
   ranges:['A:D'],
   fields:'sheets(properties(sheetId,index,gridProperties(rowCount)),data(rowData(values(effectiveValue))))',
  });
  const first=result.sheets?.[0];
  const props=first?.properties;
  if(!props||(props.index??0)!==0||!Number.isSafeInteger(props.sheetId)||!Number.isSafeInteger(props.gridProperties?.rowCount))return;
  const gridRows=first.data?.[0]?.rowData;
  if(!Array.isArray(gridRows)||!gridRows.length)return;
  const values:unknown[][]=gridRows.map((row:{values?:{effectiveValue?:{numberValue?:number;stringValue?:string;boolValue?:boolean}}[]})=>
   Array.from({length:4},(_,column)=>{
    const cell=row.values?.[column]?.effectiveValue;
    return cell?.numberValue??cell?.stringValue??cell?.boolValue??'';
   }));
  while(values.length&&values[values.length-1].every(cell=>cell===''))values.pop();
  if(!values.some(row=>row[0]==='meta'))return;
  sheetGrid={id:props.sheetId,rowCount:props.gridProperties.rowCount};
  return values;
 };
 const getSheet=()=>{
  spreadsheetId??=properties_().getProperty(KEYS.sheet);
  if(!spreadsheetId)throw Error('Server is not configured');
  return sheet??=SpreadsheetApp.openById(spreadsheetId).getSheets()[0];
 };
 return{
 now:()=>Date.now(),crypto:passwordCrypto,
 randomBytes:n=>{const values:number[]=[];while(values.length<n){const uuid=Utilities.getUuid().replace(/-/g,'');for(let i=0;i<uuid.length&&values.length<n;i+=2)values.push(parseInt(uuid.slice(i,i+2),16))}return new Uint8Array(values)},
 assertOwner:owner_,
 withLock:(fn,waitMs=30000)=>{const lock=LockService.getScriptLock();if(!lock.tryLock(waitMs))throw new RpcError('BUSY','접속이 많아요. 잠시 뒤 다시 시도해 주세요.');try{return fn()}finally{lock.releaseLock()}},
 read:()=>{
  spreadsheetId??=properties_().getProperty(KEYS.sheet);
  if(!spreadsheetId)return null;
  let rows:unknown[][]|undefined;
  try{rows=fetchGrid()}catch{/* Keep the original read path available if the advanced API is unavailable. */}
  if(!rows){
   const sheet=getSheet(),last=sheet.getLastRow();
   rows=last?sheet.getRange(1,1,last,4).getValues() as unknown[][]:[];
  }
  previousRows=rows;
  return rows.length?decodeDatabaseRows(rows):null;
 },
 write:db=>{
  const rows=encodeDatabaseRows(db);
  const last=Math.max(rows.length,previousRows?.length??getSheet().getLastRow());
  const requests:any[]=[],sheetId=sheetGrid?.id??getSheet().getSheetId();
  const maxRows=sheetGrid?.rowCount??getSheet().getMaxRows();
  if(last>maxRows)requests.push({updateSheetProperties:{properties:{sheetId,gridProperties:{rowCount:last}},fields:'gridProperties.rowCount'}});
  const unchanged=(index:number)=>{
   const row=rows[index],before=previousRows?.[index];
   return !!row&&!!before&&row.every((value,column)=>value===before[column]);
  };
  for(let start=0;start<last;){
   if(unchanged(start)){start++;continue;}
   let end=start+1;
   while(end<last&&!unchanged(end))end++;
   requests.push({updateCells:{
    range:{sheetId,startRowIndex:start,endRowIndex:end,startColumnIndex:0,endColumnIndex:4},
    rows:rows.slice(start,end).map(row=>({values:row.map(value=>({userEnteredValue:typeof value==='number'?{numberValue:value}:{stringValue:value}}))})),
    fields:'userEnteredValue',
   }});
   start=end;
  }
  if(requests.length)Sheets.Spreadsheets.batchUpdate({requests},spreadsheetId);
  if(sheetGrid&&last>maxRows)sheetGrid.rowCount=last;
  previousRows=rows;
 },
 cacheGet:key=>CacheService.getScriptCache().get(key),cachePut:(key,value,ttlSeconds)=>CacheService.getScriptCache().put(key,value,ttlSeconds),
 decodeBase64:s=>new Uint8Array(Utilities.base64Decode(s).map((n:number)=>(n+256)%256)),
 encodeBase64:b=>Utilities.base64Encode(Array.from(b,n=>n>127?n-256:n)),
 createPhoto:(bytes,mime,cohortId)=>{const blob=Utilities.newBlob(Array.from(bytes,n=>n>127?n-256:n),mime,`photo-${Utilities.getUuid()}`);const file=photoFolder_(cohortId).createFile(blob);try{privateFile_(file);return file.getId()}catch(e){file.setTrashed(true);throw e}},
 readPhoto:id=>{const file=DriveApp.getFileById(id),blob=file.getBlob();return{bytes:new Uint8Array(blob.getBytes().map((n:number)=>(n+256)%256)),mime:blob.getContentType()}},
 deletePhoto:id=>{try{DriveApp.getFileById(id).setTrashed(true)}catch(e){if(!String(e).includes('No item with the given ID'))throw e}},
}}
// Sole public RPC entry: request.action is still checked by the core whitelist.
export function bookmate(request:any){return createBookmateBackend(createGasHost_()).bookmate(request)}
export function doGet(){
 const output=HtmlService.createHtmlOutputFromFile('Index').setTitle('다산의 서재');
 const url=ScriptApp.getService().getUrl();
 if(url)output.setContent(output.getContent().replace('<head>',`<head><script>window.__BOOKMATE_WEB_APP_URL__=${JSON.stringify(url)};</script>`));
 return output;
}
export function doPost(event:{postData?:{contents?:string}}){
 const leaseId=event?.postData?.contents;
 if(typeof leaseId==='string'&&leaseId.length===36)bookmate({action:'presence.leave',payload:{leaseId}});
 return ContentService.createTextOutput('');
}
// Run these ONLY in the Apps Script editor. Trailing underscores prevent google.script.run access.
export function setup_(){
 const owner=owner_(),props=properties_(),lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('Server busy');
 let spreadsheet:any,folder:any;
 try{
  if(props.getProperty(KEYS.sheet))throw Error('Already configured; use resetPassword_ for account recovery');
  const secret=props.getProperty(KEYS.password),name=props.getProperty(KEYS.name);
  if(!secret||secret.length<12||!name)throw Error('Set BOOKMATE_INITIAL_PASSWORD and BOOKMATE_OPERATOR_NAME in private Script Properties first');
  spreadsheet=SpreadsheetApp.create('Bookmate private database');folder=DriveApp.createFolder('Bookmate private photos');
  privateFile_(DriveApp.getFileById(spreadsheet.getId()));folder.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);
  props.setProperties({[KEYS.sheet]:spreadsheet.getId(),[KEYS.folder]:folder.getId(),[KEYS.owner]:owner});
  // The resource transaction already holds the script lock.
  const host=createGasHost_();host.withLock=fn=>fn();
  createBookmateBackend(host).setup_({name,nickname:props.getProperty(KEYS.nickname)||'',password:secret});
  props.deleteProperty(KEYS.password);return{configured:true};
 }catch(e){
  if(spreadsheet){props.deleteProperty(KEYS.sheet);DriveApp.getFileById(spreadsheet.getId()).setTrashed(true)}
  if(folder){props.deleteProperty(KEYS.folder);folder.setTrashed(true)}
  throw e;
 }finally{lock.releaseLock()}
}
export function resetPassword_(){owner_();const props=properties_(),secret=props.getProperty(KEYS.resetPassword),studentId=props.getProperty(KEYS.resetStudent)||'20250105';if(!secret)throw Error('Set BOOKMATE_RESET_PASSWORD and optionally BOOKMATE_RESET_STUDENT_ID in private Script Properties first');const result=createBookmateBackend(createGasHost_()).resetPassword_(studentId,secret);props.deleteProperty(KEYS.resetPassword);props.deleteProperty(KEYS.resetStudent);return result}

