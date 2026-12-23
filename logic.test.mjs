import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {review,classify,csv} from './logic.mjs';
const input=JSON.parse(fs.readFileSync('contacts.json','utf8'));
const rows=classify(input);
test('five submissions, two posted, two held, one repeat',()=>{
 const state=review();
 assert.equal(state.total,46550);
 assert.deepEqual(state.rows.map(r=>r.status),['Posted','Posted','Skipped','Held','Held']);
});
for(const corrected of [true,false])for(const replace of [true,false]){
 test('replay keeps one entry per invoice, repair='+corrected+', replacement='+replace,()=>{
 const expected=46550+(corrected?9900:0)+(replace?1000:0);
 const state=review({corrected,replace,repeat:true});
 assert.equal(state.total,expected);
 assert.equal(state.ledger.length,corrected?3:2);
 assert.deepEqual(state.ledger,review({corrected,replace}).ledger);
 });
}
test('download and working sample match',()=>{
 const lines=fs.readFileSync('sample.csv','utf8').trimEnd().split(/\r?\n/).slice(1);
 assert.deepEqual(lines.map(line=>line.split(',')),input);
});
test('preserve rows and source IDs',()=>{
 assert.deepEqual(rows.map(x=>x.id),input.map(x=>x[0]));
 assert.equal(rows.filter(x=>x.status==='Passed').length,15);
 assert.deepEqual(rows.filter(x=>x.status==='Review').map(x=>x.id),
 ['0002','0003','0007','0008','0011','0012','0015','0018','0020']);
});
test('group shared email without merging contacts',()=>{
 assert.equal(rows[6].reason,'Shared email');assert.equal(rows[7].reason,'Shared email');
 assert.equal(rows[0].email,'user1@example.org');assert.equal(rows[0].name,'Agent 1');
});
test('reject repeated source IDs',()=>assert.throws(()=>classify([...input,input[0]])));
test('quote CSV fields',()=>assert.equal(csv([['a,b','a"b']]),'"a,b","a""b"\r\n'));
