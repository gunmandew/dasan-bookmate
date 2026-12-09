import {it,expect} from 'vitest';
import {encodeDatabaseRows,decodeDatabaseRows} from '../apps-script/gas';
import {createMemoryHost,createBookmateBackend,passwordCrypto} from '../apps-script/backend';
it('round trips chunked logical records without exposing credentials to formula evaluation',()=>{const h=createMemoryHost({crypto:{password:passwordCrypto.hash,hash:passwordCrypto.hash}});createBookmateBackend(h).setup_({name:'=owner',password:'password1234'});const d=h.inspect()!;d.settings.site.descriptions.board='책'.repeat(80000);const rows=encodeDatabaseRows(d);expect(rows.every(r=>String(r[3]).length<=35000)).toBe(true);expect(decodeDatabaseRows(rows)).toEqual(d);expect(()=>decodeDatabaseRows(rows.filter((_,i)=>i!==rows.length-1))).toThrow();});

