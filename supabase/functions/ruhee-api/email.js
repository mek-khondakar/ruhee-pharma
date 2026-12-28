/* Optional transactional email. Keys and verified sender live only in Edge Function secrets. */
const validEmail=s=>typeof s==='string'&&s.length<=150&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s);
const safe=s=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,12000);
export function emailConfig(env){const key=env('RUHEE_BREVO_API_KEY'),sender=env('RUHEE_EMAIL_SENDER'),inbox=env('RUHEE_INBOX_EMAIL')||'ruheepharma7@gmail.com';return key&&validEmail(sender)&&validEmail(inbox)?{key,sender,inbox}:null}
export function buildEmails(event,reference,record,names,cfg){
 if(!cfg||!record||!['inquiry_received','request_received'].includes(event))return [];
 const enquiry=event==='inquiry_received',data=enquiry?record.record:record.payload;if(!data||!validEmail(data.email))return [];
 const subject='Ruhee Pharma | '+(enquiry?'New enquiry':'New quotation request')+' | '+reference;
 const lines=[subject,'Name: '+safe(data.name),'Email: '+safe(data.email),data.company?'Company: '+safe(data.company):'',data.topic?'Topic: '+safe(data.topic):'',...(data.items||[]).map(x=>safe(names.get(x.id)||x.id)+' × '+x.quantity),safe(data.message),'Review in the authorized Support inbox or Quotations workspace.'];
 const customer='Ruhee Pharma received your '+(enquiry?'enquiry':'quotation request')+'. Reference: '+reference+'. Our team will review it. This is not confirmation of a purchase or availability.';
 return [{kind:'business',to:cfg.inbox,subject,text:lines.filter(Boolean).join('\n'),replyTo:data.email},{kind:'customer',to:data.email,subject:'Ruhee Pharma | Request received | '+reference,text:customer}];
}
export async function deliverEmail(cfg,m,fetcher=fetch){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
 try{const response=await fetcher('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':cfg.key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({sender:{email:cfg.sender,name:'Ruhee Pharma'},to:[{email:m.to}],subject:m.subject,textContent:m.text,...(m.replyTo?{replyTo:{email:m.replyTo}}:{})}),signal:controller.signal});
 if(!response.ok)return {status:'failed',http:response.status};const data=await response.json();return typeof data.messageId==='string'?{status:'accepted',messageId:data.messageId.slice(0,250)}:{status:'unknown'}
 }catch{return {status:'unknown'}}finally{clearTimeout(timer)}
}
