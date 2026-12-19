// DELTA DEUTSCH ACADEMY — Common password / 24-hour app access
// Required Supabase secrets: APP_COMMON_PASSWORD, APP_SESSION_SECRET
// Private Storage bucket: academy-apps
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const APP_FILES: Record<string, string> = {
  "wordbook": "wordbook/German-A1-Wordbook-v2(1).html",
  "email-studio": "email-studio/Delta_A1_Email_Writing_Studio_Pro(3).html",
  "grammar-master": "grammar-master/DELTA_DEUTSCH_ACADEMY_German_A1_Master_Book_v8.html",
  "word-racer": "word-racer/Delta_German_Word_Racer_v5(2).html",
  "self-introduction": "DELTA_GERMAN_SELF_INTRODUCTION_GAME/DELTA_GERMAN_SELF_INTRODUCTION_GAME.html",
};
const enc = (v: Uint8Array) => btoa(String.fromCharCode(...v)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const dec = (v: string) => Uint8Array.from(atob(v.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const te = new TextEncoder();
async function hmac(data: string, secret: string) {
  const key = await crypto.subtle.importKey("raw",te.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC",key,te.encode(data)));
}
async function makeToken(secret: string) {
  const payload=enc(te.encode(JSON.stringify({exp:Date.now()+24*60*60*1000,scope:"academy-apps"})));
  return payload+"."+enc(await hmac(payload,secret));
}
async function validToken(token: string, secret: string) {
  try {
    const [payload,signature]=token.split(".");
    if(!payload||!signature)return false;
    const key=await crypto.subtle.importKey("raw",te.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    const ok=await crypto.subtle.verify("HMAC",key,dec(signature),te.encode(payload));
    if(!ok)return false;
    const data=JSON.parse(new TextDecoder().decode(dec(payload)));
    return data.scope==="academy-apps" && Number(data.exp)>Date.now();
  } catch { return false; }
}
function same(a: string,b: string) {
  const aa=te.encode(a),bb=te.encode(b);let diff=aa.length^bb.length;
  for(let i=0;i<Math.max(aa.length,bb.length);i++)diff|=(aa[i]||0)^(bb[i]||0);
  return diff===0;
}
Deno.serve(async (req) => {
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  const json=(body: unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
  if(req.method!=="POST")return json({error:"Method not allowed"},405);
  try {
    const body=await req.json();
    const action=String(body.action||"");
    const commonPassword=Deno.env.get("APP_COMMON_PASSWORD")||"";
    const sessionSecret=Deno.env.get("APP_SESSION_SECRET")||"";
    if(!commonPassword||!sessionSecret)return json({error:"Access service is not configured yet."},503);
    if(action==="login") {
      if(typeof body.password!=="string"||!same(body.password,commonPassword))return json({error:"পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।"},401);
      const token=await makeToken(sessionSecret);
      return json({token,expiresAt:Date.now()+24*60*60*1000});
    }
    if(action==="open") {
      if(typeof body.token!=="string"||!await validToken(body.token,sessionSecret))return json({error:"২৪ ঘণ্টার অ্যাক্সেস শেষ। আবার পাসওয়ার্ড দিন।"},401);
      const app=String(body.app||"");
      const path=APP_FILES[app];
      if(!path)return json({error:"এই অ্যাপটি তালিকাভুক্ত নয়।"},404);
      const supabase=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const {data,error}=await supabase.storage.from("academy-apps").createSignedUrl(path,24*60*60,{download:false});
      if(error||!data?.signedUrl)return json({error:"Storage file পাওয়া যায়নি: "+path+". academy-apps bucket-এর এই exact folder ও filename যাচাই করুন. "+(error?.message||"")},404);
      return json({url:data.signedUrl,expiresAt:Date.now()+24*60*60*1000});
    }
    return json({error:"Unknown action"},400);
  } catch(e) { return json({error:e instanceof Error?e.message:"Unexpected server error"},500); }
});