import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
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
  const batch:Record<string,string>={};
  for(const s of requested) batch[s]="/quote?symbol="+encodeURIComponent(map[s]);
  const response=await fetch("https://api.twelvedata.com/batch?apikey="+encodeURIComponent(apiKey),{
   method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(batch)
  });
  const result=await response.json();
  if(!response.ok) throw new Error(result.message||"خطا در دریافت داده از Twelve Data");
  const quotes:Record<string,unknown>={};
  for(const symbol of requested){
   const item=result[symbol];
   const q=item?.data||item;
   const price=Number(q?.close||q?.price);
   if(Number.isFinite(price)&&price>0) quotes[symbol]={price,change:Number(q.percent_change||0),spread:0,datetime:q.datetime||null};
  }
  if(Object.keys(quotes).length){
   const {error}=await supabase.rpc("demo_sync_quotes",{p_quotes:quotes});
   if(error) throw new Error("قیمت دریافت شد اما بروزرسانی معاملات ناموفق بود: "+error.message);
  }
  return new Response(JSON.stringify({quotes,unsupported:["UKOIL","NAS100","US30"].filter(s=>body.symbols?.includes(s))}),{headers:{...corsHeaders,"Content-Type":"application/json"}});
 } catch(e) {
  return new Response(JSON.stringify({error:e instanceof Error?e.message:"خطای دریافت قیمت"}),{status:400,headers:{...corsHeaders,"Content-Type":"application/json"}});
 }
});