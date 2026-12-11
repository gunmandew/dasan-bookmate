import {it,expect,vi} from 'vitest';
import {createGasHost_,encodeDatabaseRows,decodeDatabaseRows} from '../apps-script/gas';
import {createMemoryHost,createBookmateBackend,passwordCrypto} from '../apps-script/backend';
it('reuses the open sheet and only rewrites the manifest and changed token rows',()=>{
 const memory=createMemoryHost({crypto:{password:passwordCrypto.hash,hash:passwordCrypto.hash}});
 createBookmateBackend(memory).setup_({name:'Owner',password:'owner-password'});
 const db=memory.inspect()!;
 const original=encodeDatabaseRows(db);
 const sheet={getLastRow:vi.fn(()=>original.length),getRange:vi.fn(()=>({getValues:()=>original})),getSheetId:()=>9,getMaxRows:()=>100};
 const openById=vi.fn(()=>({getSheets:()=>[sheet]}));
 const batchUpdate=vi.fn();
 vi.stubGlobal('SpreadsheetApp',{openById});
 vi.stubGlobal('PropertiesService',{getScriptProperties:()=>({getProperty:()=>'db'})});
 vi.stubGlobal('Sheets',{Spreadsheets:{batchUpdate}});
 try {
  const host=createGasHost_();
  expect(host.read()).toEqual(db);
  db.tokens.push({hash:'hashed-token',studentId:'20250105',expiresAt:1000});
  host.write(db);
  expect(openById).toHaveBeenCalledTimes(1);
  expect(sheet.getLastRow).toHaveBeenCalledTimes(1);
  const requests=batchUpdate.mock.calls[0][0].requests;
  expect(requests.map((r:any)=>r.updateCells.range.startRowIndex)).toEqual([0,original.length]);
  db.tokens=[];
  host.write(db);
  const deletion=batchUpdate.mock.calls[1][0].requests.at(-1).updateCells;
  expect(deletion.range.endRowIndex-deletion.range.startRowIndex).toBe(1);
  expect(deletion.rows).toEqual([]);
 }finally{vi.unstubAllGlobals()}
});
it('round trips chunked logical records without exposing credentials to formula evaluation',()=>{const h=createMemoryHost({crypto:{password:passwordCrypto.hash,hash:passwordCrypto.hash}});createBookmateBackend(h).setup_({name:'=owner',password:'password1234'});const d=h.inspect()!;d.settings.site.descriptions.board='책'.repeat(80000);const rows=encodeDatabaseRows(d);expect(rows.every(r=>String(r[3]).length<=35000)).toBe(true);expect(decodeDatabaseRows(rows)).toEqual(d);expect(()=>decodeDatabaseRows(rows.filter((_,i)=>i!==rows.length-1))).toThrow();});

