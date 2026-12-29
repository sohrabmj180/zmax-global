import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
const map: Record<string,string> = {
 XAUUSD:"XAU/USD", XAGUSD:"XAG/USD", BTCUSD:"BTC/USD", ETHUSD:"ETH/USD",
 EURUSD:"EUR/USD", GBPUSD:"GBP/USD", AUDUSD:"AUD/USD"
};
Deno.serve(async (req) => {
 if(req.method==="OPTIONS") return new Response("ok",{headers:corsHeaders});
 try {
  const auth=req.headers.get("Authorization");
  if(!auth) throw new Error("ورود به حساب لازم است.");
  const supabase=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:userError}=await supabase.auth.getUser();
  if(userError||!user) throw new Error("نشست کاربر معتبر نیست.");
  const apiKey=Deno.env.get("TWELVE_DATA_API_KEY");
  if(!apiKey) throw new Error("کلید Twelve Data هنوز در Secrets تابع ثبت نشده است.");
  const body=await req.json();
  const requested=Array.isArray(body.symbols)?body.symbols.filter((s:string)=>typeof s==="string"&&map[s]):[];
  const quotes:Record<string,unknown>={};
  await Promise.all(requested.map(async (symbol:string)=>{
   const url=new URL("https://api.twelvedata.com/quote");
   url.searchParams.set("symbol",map[symbol]);url.searchParams.set("apikey",apiKey);
   const res=await fetch(url);const data=await res.json();
   if(!res.ok||data.status==="error"||!data.close) return;
   quotes[symbol]={price:Number(data.close),change:Number(data.percent_change||0),spread:0,datetime:data.datetime||null};
  }));
  return new Response(JSON.stringify({quotes,unsupported:["UKOIL","NAS100","US30"].filter(s=>body.symbols?.includes(s))}),{headers:{...corsHeaders,"Content-Type":"application/json"}});
 } catch(e) {
  return new Response(JSON.stringify({error:e instanceof Error?e.message:"خطای دریافت قیمت"}),{status:400,headers:{...corsHeaders,"Content-Type":"application/json"}});
 }
});