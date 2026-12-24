import {samples,invoices,contacts} from './batches.mjs';
import {usd,csv} from './logic.mjs';
const get=id=>document.getElementById(id);
const say=s=>get('status').textContent=s;
function node(parent,tag,label=''){
 const n=document.createElement(tag);n.textContent=label;parent.append(n);return n
}
function action(label,fn,parent=get('controls')){
 const b=node(parent,'button',label);b.onclick=()=>{try{fn()}catch{say('Unable to complete this step. Check local storage and reload.')}};return b
}
function card(name,body){
 const a=node(get('results'),'article');node(a,'strong',name);node(a,'p',body);return a
}
function reset(){get('results').replaceChildren()}
function intro(title,brief){get('title').textContent=title;get('brief').textContent=brief}
function download(name,rows){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv(rows.map(row=>row.map(v=>/^[\s]*[=+@-]/.test(String(v))?"'"+v:v)))],{type:'text/csv'}));a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function sync(){
 intro('Did the order get through?', 'Send order A twice. You should see two attempts but only one $98 order. Change the amount to see a conflict, or send B to add a separate sale. This browser simulation is independent of the WooCommerce and Tryton test.');
 const key='lpd.sync.1',read=()=>JSON.parse(localStorage.getItem(key)||'[]');
 function render(){
  reset();const history=read(),records=new Map();
  for(const [id,cents] of history)if(!records.has(id))records.set(id,cents);
  say(records.size+' saved · '+usd([...records.values()].reduce((a,b)=>a+b,0))+' · '+history.length+' attempts');
  for(const [id,cents,result] of history.reverse())card(id+' · '+usd(cents),result)
 }
 function send(id,cents){
  const events=read(),old=events.find(e=>e[0]===id);
  const result=old?(old[1]===cents?'Already saved · confirmed':'Held · different amount'):id==='A'?'Saved · confirmation lost':'Saved · confirmed';
  events.push([id,cents,result]);localStorage.setItem(key,JSON.stringify(events));render()
 }
 action('Send A / retry',()=>send('A',9800));action('Change A to $99',()=>read().some(e=>e[0]==='A')?send('A',9900):say('Send A first.'));
 action('Send B for $98',()=>send('B',9800));action('Reset ledger',()=>{localStorage.removeItem(key);render()});render()
}
function inputFile(parent,label,validate){
 const tag=node(parent,'label',label);
 const field=node(tag,'input');field.type='file';field.accept='.csv,text/csv';
 field.onchange=async()=>{
  const file=field.files[0];if(!file)return;
  const route=location.hash;
  try{
   if(file.size>24000||!/\.csv$/i.test(file.name))throw Error();
   const text=await file.text();
   if(location.hash===route&&field.isConnected)validate(text.trim())
  }catch{if(field.isConnected)say('Cannot open this sample. Check file size, header and data. Previous results retained.')}
  field.value=''
 }
}
function bills(){
 intro('Check a batch before posting.', 'Choose a fictional CSV. Approve the revised River Co invoice to replace $340 with $350. The third file uses the same invoice number for two vendors.');
 const approved=new Set();let i=0,report;
 const editor=node(get('controls'),'details');
 node(editor,'summary','Review or correct a sample CSV');
 node(editor,'p','Fictional records only. Use unquoted vendor, document, cents and revision columns in any order. Limit 250 rows. Edits stay in this tab.');
 inputFile(editor,'Load fictional invoice CSV (24 KB maximum)',text=>{
  if(!text.includes('\n')||text.split('\n').length>251)throw Error();
  invoices(text,approved);samples[3]=text;i=3;render()
 });
 const area=node(editor,'textarea');area.setAttribute('aria-label','Fictional invoice CSV');area.value=samples[0];
 action('Check changes',()=>{
   const draft=area.value.trim();
   try{
    if(draft.length>24000||draft.split('\n').length>251||!draft.includes('\n'))throw Error();
    invoices(draft,approved);samples[3]=draft;i=3;render()
   }catch{say('Could not read the draft. Check the header and row limit. Previous results retained.')}
 },editor);
 function render(){
  reset();report=invoices(samples[i],approved);say('File '+(i+1)+' · Posted '+usd(report.total));
  area.value=samples[i];
  for(const [vendor,id,value,rev,reason] of report.events){
   const a=card((vendor||'Unknown vendor')+' · '+id,reason+' · '+(Number.isSafeInteger(+value)?usd(+value):value)+' · v'+rev);
   if(reason==='Held: review revision'&&rev===2&&report.events.some(e=>e[0]===vendor&&e[1]===id&&e[4]==='Posted'))
    action('Replace '+id+' for '+vendor,()=>{approved.add(JSON.stringify([vendor,id,rev,+value,+report.events.find(e=>e[0]===vendor&&e[1]===id&&e[4]==="Posted")[2]]));render()},a)
  }
 }
 for(const [n,label] of ['Original','Reordered','Two vendors'].entries())action(label,()=>{i=n;render()});
 action('Approve revision',()=>{if(i>1)return say('Use a replacement button on the relevant row.');approved.add(JSON.stringify(["River Co","INV-102",2,35000,34000]));render()});action('Reset approvals',()=>{approved.clear();render()});action('Replay',render);
 action('Download report',()=>download('invoice-review',[['vendor','document','cents','revision','result'],...report.events]));render()
}
async function crm(){
 intro('Review contacts before import.', 'Review shared addresses and similar names. Review flagged rows first. Keep each person separate or exclude them from the export. No records are merged.');
 let raw=await (await fetch('./contacts.json')).json();
 if(location.hash!=='#contacts')return;
 const original=raw;let people=contacts(raw),custom=false,temporary={};
 const key='lpd.people.1';
 const originalPhones=()=>new Map(original.map(r=>[r[0],'(214) 555-01'+r[0].slice(-2)]));
 let phones=originalPhones();
 const phone=id=>phones.get(id);
 const clean=id=>'+1'+phone(id).replace(/[^0-9]/g,'');
 const saved=()=>custom?temporary:JSON.parse(localStorage.getItem(key)||'{}');
 const save=data=>{if(custom)temporary=data;else localStorage.setItem(key,JSON.stringify(data))};
 const uploader=node(get('controls'),'details');
 node(uploader,'summary','Try another fictional contact batch');
 node(uploader,'p','Use id,name,email,company,phone in any order. Sample data only: example.org and fictional 214-555-01xx numbers. Up to 250 unquoted rows. These decisions last until you leave this view.');
 const template=()=>[original.map(r=>[...r,originalPhones().get(r[0])]),['id','name','email','company','phone']];
 action('Save contact sample',()=>{
   const [rows,header]=template();
   const a=document.createElement('a');a.download='fictional-contacts.csv';
   a.href=URL.createObjectURL(new Blob([[header,...rows].map(r=>r.join(',')).join('\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 },uploader);
 inputFile(uploader,'Load fictional contact CSV',text=>{
  const [head,...lines]=text.split(/\r?\n/),cols=head.split(',');
  if([...cols].sort().join()!=='company,email,id,name,phone'||!lines.length||lines.length>250||text.includes('"'))throw Error();
  const map=new Map();
  const rows=lines.map(line=>{
    const parts=line.split(',');
    const {id,name,email,company,phone}=Object.fromEntries(cols.map((k,i)=>[k,parts[i]]));
    if(parts.length!==5||!/^\d{1,12}$/.test(id)||!/^21455501\d{2}$/.test(phone.replace(/[^0-9]/g,''))||!/^[-()+ 0-9]+$/.test(phone)||email.trim()&&email.trim()!=="user12@"&&!/^[^@]+@example\.org$/i.test(email.trim())||map.has(id)&&map.get(id)!==phone)throw Error();
    map.set(id,phone);return [id,name,email,company]
  });
  const checked=contacts(rows);raw=rows;people=checked;phones=map;custom=true;temporary={};render()
 });
 action('Restore built-in sample',()=>{raw=original;people=contacts(raw);phones=originalPhones();custom=false;render()},uploader);
 let reviewOnly=false;
 const filter=action('Show flagged contacts',()=>{
  reviewOnly=!reviewOnly;
  filter.textContent=reviewOnly?'Show all contacts':'Show flagged contacts';
  filter.setAttribute('aria-pressed',String(reviewOnly));render()
 });
 function render(focus){
  reset();const decisions=saved();
  const ok=r=>r.status==='Passed'||decisions[r.id]===true;
  say(people.length+(people.length===1?' ID · ':' IDs · ')+people.filter(ok).length+' ready · '+people.filter(r=>r.status==='Review'&&!(r.id in decisions)).length+' unresolved');
  if(reviewOnly&&!people.some(r=>r.status==='Review'))card('No flagged contacts','Choose Show all contacts to see every record.');
  for(const r of people){
   if(reviewOnly&&r.status!=='Review')continue;
   const a=card(r.id+' · '+r.name,raw.find(x=>x[0]===r.id) .slice(1).concat(phone(r.id)).join(' / ')+'\n→ '+[r.name,r.email,r.company,clean(r.id)].join(' / '));
   node(a,'small',r.reason||'Passed');a.className=r.status==='Review'?'flagged':'passed';
   if(r.status==='Passed')continue;
   function set(value){if(value===null)delete decisions[r.id];else decisions[r.id]=value;save(decisions);render(r.id)}
   if(r.id in decisions)action(decisions[r.id]?'Undo keep':'Undo exclusion',()=>set(null),a);
   else{
    if(!/Missing|Check email/.test(r.reason))action('Keep separate',()=>set(true),a);
    action('Exclude',()=>set(false),a)
   }
   if(focus===r.id)a.querySelector('button').focus()
  }
 }
 action('Replay import',()=>{people=contacts([...raw,...raw]);render()});
 action('Download ready',()=>download('contacts',[['ID','Name','Email','Company','Phone'],...people.filter(r=>r.status==='Passed'||saved()[r.id]===true).map(r=>[r.id,r.name,r.email,r.company,clean(r.id)])]));
 action('Reset decisions',()=>{save({});render()});render()
}
async function show(){
 get('controls').replaceChildren();reset();say('Opening sample…');
 const route=location.hash||'#sync';
 for(const a of document.querySelectorAll('nav a'))if(a.hash===route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 try{await (route==='#contacts'?crm:route==='#invoices'?bills:sync)()}catch{say('Sample unavailable. Check browser storage and reload.')}
}
window.addEventListener('hashchange',show);show()
