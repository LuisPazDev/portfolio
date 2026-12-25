// Project previews. All copy and routes are local to this release.
(() => {
  const base = new URL('.', document.currentScript.src);
  const root = document.querySelector('[data-projects28]');
  if (!root || root.dataset.ready) return;
  const es = root.dataset.projects28 === 'es';
  const tr = (en, spanish) => es ? spanish : en;
  const projects = [
["Commerce Hub","hub","hub","https://luispazdev-business.spiritedblackbird32.chatgpt.site/commerce","Retry an order and reconcile the invoice.","Reintenta el pedido y concilia la factura."],
["FlowDesk CRM","flow","flow","https://luispazdev-business.spiritedblackbird32.chatgpt.site/flowdesk","Assign a lead, quote the job and export it.","Asigna una consulta, cotiza y exporta."],
["ForgeDesk","forge","forge","https://luispazdev-forgedesk.spiritedblackbird32.chatgpt.site/","See why 23 pieces cost more per unit than 22.","Descubre por qué cada pieza cuesta más al pasar de 22 a 23."],
["Lone Star Home Services","star","star","https://luispazdev-business.spiritedblackbird32.chatgpt.site/lone-star","Reserve a visit and find it in FlowDesk.","Reserva una visita y encuéntrala en FlowDesk."],
['EasyShoes','easyshoes','retail','../easyshoes-fe/', 'Return a pair and check stock by size.', 'Devuelve un par y comprueba las existencias por talla.'],
['PizzApp','pizzapp','kitchen','../pizzapp/', 'Track a pickup order from kitchen to counter.', 'Sigue un pedido desde la cocina hasta la entrega.'],
['Texas Weather','weather','weather','../weatherdashboard/', 'Compare readings from four Texas stations.', 'Compara los datos de cuatro estaciones de Texas.']
];
  const count = projects.length;
  const url = path => new URL(path,base).href;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const label = tr('Featured projects','Proyectos destacados');
  const el = (tag,cls,text) => {
    const n=document.createElement(tag);
    n.className=cls;
    if(text) n.textContent=text;
    return n;
  };
  const btn = (title,icon,action) => {
    const b=el('button','control28',icon);
    b.type='button';
    b.setAttribute('aria-label',title);
    b.title=title;
    b.addEventListener('click',action);
    return b;
  };
  const top=el('div','toolbar28');
  const number=el('span','number28');
  const nav=el('div','nav28');
  const toggle=btn('','',()=>{ paused=!paused; if(!paused) hover=false; schedule(); });
  const back=btn(tr('Previous project','Proyecto anterior'),'←',()=>show(index-1,true));
  const next=btn(tr('Next project','Proyecto siguiente'),'→',()=>show(index+1,true));
  top.append(el('span','eyebrow28',label),number,toggle);
  const stage=el('div','stage28');
  const tabs=el('div','dots28');
  const dots=projects.map(([name],i)=>btn(name,'',()=>show(i,true)));
  tabs.append(...dots);
  nav.append(back,tabs,next);
  const slides=projects.map(([name,img,slug,demo,en,spanish],i)=>{
    const slide=el('div','slide28');
    slide.hidden=true;
    slide.setAttribute('role','group');
    slide.setAttribute('aria-label',(i+1)+' / '+count+' · '+name);
    const photo=el('img','shot28');
    photo.alt=tr(name+' preview','Vista de '+name);
    photo.decoding='async';
    photo.draggable=false;
    photo.fetchPriority=i===0?'high':'low';
    photo.src=url(img+'.jpg');
    const details=el('div','details28');
    const title=el('strong','name28',name);
    const line=el('span','copy28',tr(en,spanish));
    const actions=el('div','links28');
    const open=el('a','demo28',tr('Open demo ↗','Abrir demo ↗'));
    open.href=url(demo);
    const read=el('a','case28',tr('Case study →','Ver caso →'));
    read.href=url(slug+(es?'-es':'')+'.html');
    for(const a of [open,read]) a.setAttribute('aria-label',a.textContent+' · '+name);
    actions.append(open,read);
    details.append(title,line,actions);
    slide.append(photo,details);
    return slide;
  });
  stage.append(...slides);
  const notice=el('span','announce28');
  notice.setAttribute('role','status');
  root.setAttribute('role','region');
  root.setAttribute('aria-label',label);
  root.setAttribute('aria-roledescription',tr('carousel','carrusel'));
  root.replaceChildren(top,stage,nav,notice);
  root.dataset.ready='true';
  let index=0,timer,paused=motion.matches,hover=false,visible=true,touch=null;
  function schedule(){
    clearTimeout(timer);
    toggle.textContent=paused?'▶':'Ⅱ';
    toggle.title=paused?tr('Play slideshow','Iniciar rotación'):tr('Pause slideshow','Pausar rotación');
    toggle.setAttribute('aria-label',toggle.title);
    if(!paused && !hover && visible && !document.hidden && !touch)
      timer=setTimeout(()=>show(index+1,false),6000);
  }
  function show(i,manual){
    index=(i+count)%count;
    if(manual) paused=true;
    slides.forEach((s,k)=>{
      s.hidden=k!==index;
      dots[k].setAttribute('aria-current',String(k===index));
    });
    number.textContent='0'+(index+1)+' / 06';
    if(manual) notice.textContent=slides[index].getAttribute('aria-label');
    schedule();
  }
  root.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey) return;
    e.preventDefault();
    const inSlide=stage.contains(e.target);
    show(index+(e.key==='ArrowRight'?1:-1),true);
    if(inSlide||tabs.contains(e.target)) dots[index].focus({preventScroll:true});
  });
  root.addEventListener('focusin',e=>{
    if(e.target!==toggle){paused=true;schedule();}else{clearTimeout(timer);}
  });
  toggle.addEventListener('blur',schedule);
  root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule();}});
  root.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;schedule();}});
  stage.addEventListener('touchstart',e=>{
    touch=e.touches.length===1?e.touches[0]:null;
    schedule();
  },{passive:true});
  stage.addEventListener('touchend',e=>{
    const start=touch;
    touch=null;
    if(start){
      const dx=e.changedTouches[0].clientX-start.clientX;
      const dy=e.changedTouches[0].clientY-start.clientY;
      if(Math.abs(dx)>42 && Math.abs(dx)>1.5*Math.abs(dy)) return show(index-Math.sign(dx),true);
      if(Math.abs(dy)<10) paused=true;
    }
    schedule();
  },{passive:true});
  stage.addEventListener('touchcancel',()=>{touch=null;schedule();});
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',()=>{if(motion.matches) paused=true;schedule();});
  if('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;schedule();
  }).observe(root);
  show(0,false);
})();
