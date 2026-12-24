import {classify} from './logic.mjs';
export const samples=[
'vendor,document,cents,revision\nElm Bikes,INV-101,12550,1\nRiver Co,INV-102,34000,1\nElm Bikes,INV-101,12550,1\n,INV-103,9900,1\nRiver Co,INV-102,35000,2',
'document,revision,vendor,cents\nINV-102,2,River Co,35000\nINV-101,1,Elm Bikes,12550\nINV-102,1,River Co,34000\nINV-103,1,,9900\nINV-101,1,Elm Bikes,12550',
'cents,document,vendor,revision\n12550,INV-101,Elm Bikes,1\n500,INV-101,Oak Goods,1\n500,INV-101,Oak Goods,1\ninvalid,INV-7,Elm Bikes,1'
];
// Fixtures use unquoted fields. Reject unsupported layouts instead of guessing.
export function invoices(text,approve=new Set()){
 const [header,...lines]=text.trim().split(/\r?\n/);
 const fields=header.split(',');
 if([...fields].sort().join()!=='cents,document,revision,vendor'||text.includes('"'))throw Error('Unsupported CSV layout');
 const groups=new Map(),events=[];
 for(const line of lines){
  const values=line.split(',').map(x=>x.trim());
  const {vendor,document,cents,revision}=Object.fromEntries(fields.map((k,i)=>[k,values[i]]));
  const item=[vendor||'',document||'',cents||'',revision||''];
  if(values.length!==4||!vendor||!document||![cents,revision].every(x=>/^[1-9]\d*$/.test(x)&&Number.isSafeInteger(+x))){
   events.push([...item,'Held: missing or invalid field']);continue
  }
  const key=JSON.stringify([vendor,document]);
  if(!groups.has(key))groups.set(key,new Map());
  const revisions=groups.get(key);
  if(!revisions.has(+revision))revisions.set(+revision,new Set());
  const amounts=revisions.get(+revision);
  if(amounts.has(+cents))events.push([...item,'Skipped: exact repeat']);
  amounts.add(+cents)
 }
 let total=0;
 for(const [key,revs] of groups){
  let posted=0;
  for(const [rev,values] of [...revs].sort(([a],[b])=>a-b)){
   const amount=[...values][0];
   let reason='Held: conflicting amounts';
   if(values.size===1){
    reason=rev===1?'Posted':approve.has(JSON.stringify([...JSON.parse(key),rev,amount,posted]))&&rev===2&&posted?'Replacement approved':'Held: review revision';
    if(!reason.startsWith('Held'))posted=amount
   }
   events.push([...JSON.parse(key),[...values].join(' / '),rev,reason])
  }
  total+=posted
 }
 if(!Number.isSafeInteger(total))throw Error('Total exceeds safe range');
 return {total,events}
}
export function contacts(rows){
 const unique=new Map();
 for(const row of rows){
  const previous=unique.get(row[0]);
  if(previous&&JSON.stringify(previous)!==JSON.stringify(row))throw Error('Source ID conflict');
  unique.set(row[0],row)
 }
 return classify([...unique.values()])
}
