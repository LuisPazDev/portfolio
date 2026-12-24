const inquiry = document.querySelector('#inquiry')
if(inquiry){
 inquiry.hidden=false
 const es=document.documentElement.lang==='es'
 const notice=inquiry.querySelector('[role=status]')
 const submit=inquiry.querySelector('button')
 let id, last
 inquiry.addEventListener('submit',async event=>{
  event.preventDefault()
  if(submit.disabled)return
  const data=Object.fromEntries(new FormData(inquiry))
  data.message=data.message.trim()
  data.email=data.email.trim()
  if(data.message.length<15){notice.textContent=es?'Escribe al menos 15 caracteres.':'Please use at least 15 characters.';return}
  const signature=JSON.stringify(data)
  if(signature!==last){id=crypto.randomUUID();last=signature}
  data.id=id
  data.locale=es?'es':'en'
  data.consent=data.consent==='on'
  submit.disabled=true
  notice.textContent=es?'Enviando…':'Sending…'
  try{
   const r=await fetch('https://luispazdev-contact.spiritedblackbird32.chatgpt.site/inquiries',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
   if(!r.ok||!(await r.json()).accepted)throw Error()
   notice.textContent=(es?'Consulta recibida. Referencia ':'Inquiry received. Reference ')+id.slice(0,8)
   if(inquiry.elements.message.value.trim()===data.message&&inquiry.elements.email.value.trim()===data.email)inquiry.reset()
   last=null
  }catch{
   notice.textContent=es?'No se confirmó la recepción. Conservamos tu texto aquí. Reintenta o usa LinkedIn.':'Receipt unconfirmed. Your draft is still here. Retry or use LinkedIn.'
  }finally{submit.disabled=false}
 })
}
