import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { sendInquiry } from '@/lib/send-inquiry';
export default function ContactForm(){
 const send=useServerFn(sendInquiry);
 const submit=useMutation({mutationFn:data=>send({data})});
 const [invalid,setInvalid]=useState('');
 function handleSubmit(event){event.preventDefault();if(submit.isPending)return;const fields=Object.fromEntries(new FormData(event.currentTarget));if(!fields.name.trim()||!fields.message.trim()){setInvalid('Please enter your name and a few words about your project.');return;}setInvalid('');submit.mutate(fields);}
 return <section id="contact" className="border-t py-10" style={{borderColor:'var(--line)'}}><div className="meta"><span className="barline"/>04 / CONTACT</div><div className="sectitle"><h2>Tell me about your project<span>.</span></h2></div>
 {submit.isSuccess?<div role="status" data-reference={submit.data.id}><h3 className="text-xl">Thanks for getting in touch.</h3><p>Your inquiry has been received.</p></div>:<form onSubmit={handleSubmit} className="grid max-w-3xl gap-5 sm:grid-cols-2">
 {['name','email'].map(key=><label key={key} className="grid gap-2 text-sm">{key==='name'?'Your name':'Email address'}<input name={key} autoComplete={key} type={key==='name'?'text':'email'} required maxLength={key==='name'?100:254} className="rounded-sm border border-neutral-700 bg-neutral-900 px-3 py-3"/></label>)}
 <label className="grid gap-2 text-sm sm:col-span-2">Project details<textarea name="message" required maxLength={4000} rows={4} placeholder="What would you like to build, redesign, or check?" className="rounded-sm border border-neutral-700 bg-neutral-900 px-3 py-3"/></label>
 {(invalid||submit.isError)&&<p role="alert" className="sm:col-span-2">{invalid||'Your inquiry could not be submitted. Please try again.'}</p>}
 <button type="submit" disabled={submit.isPending} className="primary w-fit disabled:opacity-60">{submit.isPending?'Sending…':'Send inquiry'}<ArrowUpRight size={16}/></button></form>}</section>;
}import { createClient } from "npm:@supabase/supabase-js@2";
import { createClientFromRequest } from "npm:@base44/sdk";

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_KEY")!
  );

  const { table, action, payload } = await req.json();

  if (action === "select") {
    const { data, error } = await supabase.from(table).select("*");
    if (error) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ data });
  }

  if (action === "insert") {
    const { data, error } = await supabase.from(table).insert(payload).select();
    if (error) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ data });
  }

  return Response.json({ error: "Invalid action" }, { status: 400 });
});
