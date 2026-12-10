import { createFileRoute } from '@tanstack/react-router';
import { secrets } from 'base44:runtime';
import { requireUserRoute } from '@/lib/auth-middleware';

export const Route = createFileRoute('/api/inquiry-alert')({server:{middleware:[requireUserRoute],handlers:{POST:async ({request,context})=>{
  if(context.user.role !== 'admin') return Response.json({error:'Forbidden'},{status:403});
  const {id}=await request.json();
  if(typeof id !== 'string' || !id || id.length>100) return Response.json({error:'Invalid inquiry'},{status:400});
  const sid=secrets.get('TWILIO_ACCOUNT_SID'), token=secrets.get('TWILIO_AUTH_TOKEN'), from=secrets.get('TWILIO_FROM_NUMBER');
  if(!sid || !token || !from) return Response.json({queued:false,skipped:'Text alerts are not configured'});
  const {name,email,message}=await context.getBase44().entities.ProjectInquiry.get(id);
  const text=`New project inquiry\nFrom: ${name}\nEmail: ${email}\n\n${message}`;
  const parts=text.match(/[\s\S]{1,700}/gu);
  for(const [i,part] of parts.entries()){
    const result=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,{method:'POST',headers:{Authorization:`Basic ${btoa(`${sid}:${token}`)}`},body:new URLSearchParams({From:from,To:'+14022760583',Body:parts.length===1?part:`(${i+1}/${parts.length}) ${part}`})});
    if(!result.ok) return Response.json({error:'SMS provider did not accept the alert',part:i+1},{status:502});
  }
  return Response.json({queued:true});
}}}});