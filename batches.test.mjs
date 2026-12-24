import test from 'node:test';
import assert from 'node:assert/strict';
import {samples,invoices,contacts} from './batches.mjs';
import {readFileSync} from 'node:fs';
const people=JSON.parse(readFileSync(new URL('./contacts.json',import.meta.url)));
test('reordered and repeated vendor invoices',()=>{
 for(const s of samples.slice(0,2)){
  assert.equal(invoices(s).total,46550);
  assert.equal(invoices(s+'\n'+s.split('\n').slice(1).join('\n'),new Set([JSON.stringify(['River Co','INV-102',2,35000,34000])])).total,47550)
 }
 assert.equal(invoices(samples[2]).total,13050);
 assert.equal(invoices(samples[2]+'\n501,INV-101,Oak Goods,1').total,12550);
 assert.throws(()=>invoices('bad'));
});
test('contact replay, leading zeros and conflicting IDs',()=>{
 const list=contacts([...people,...people]);
 assert.equal(list.length,24);assert.equal(list[0].id,'0001');
 assert.equal(list.filter(r=>r.status==='Review').length,9);
 assert.throws(()=>contacts([...people,['0001','Other','a@b.org','Org']]))
})

test('changing the baseline requires a new approval',()=>{
 const prior=new Set([JSON.stringify(['River Co','INV-102',2,35000,34000])]);
 assert.equal(invoices(samples[0].replace('34000','31000'),prior).total,43550)
})
