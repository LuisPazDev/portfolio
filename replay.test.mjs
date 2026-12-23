import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deliver, start, retry, receipt } from './replay.mjs';
test("lost confirmation and 40 retries create only one record",()=>{
 let state=start();
 assert.equal(state.confirmed,false);
 for(let n=0;n<40;n++)state=retry(state);
 assert.equal(state.confirmed,true);
 assert.equal(state.attempts,41);
 assert.deepEqual(state.records,[receipt]);
});
test("same ID with a different total is blocked",()=>{
 const {records}=start();
 assert.throws(()=>deliver(records,{...receipt,cents:100}),/Conflicting/);
 assert.deepEqual(records,[receipt]);
});
test("equal price on a new order is a separate sale",()=>{
 assert.equal(deliver(start().records,{...receipt,id:"ES-1043"}).records.length,2);
});
