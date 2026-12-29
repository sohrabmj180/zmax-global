import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const symbols: Record<string, string> = {
  XAUUSD: "XAU/USD",
  XAGUSD: "XAG/USD",
  BTCUSD: "BTC/USD",
  ETHUSD: "ETH/USD",
  EURUSD: "EUR/USD",
  GBPUSD: "GBP/USD",
  AUDUSD: "AUD/USD"
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) throw new Error("برای دریافت قیمت ابتدا وارد حساب شو.");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authorization } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("نشست کاربر معتبر نیست.");

    const apiKey = Deno.env.get("TWELVE_DATA_API_KEY");
    if (!apiKey) throw new Error("Secret با نام TWELVE_DATA_API_KEY پیدا نشد.");

    const body = await req.json();
    const requested: string[] = Array.isArray(body.symbols)
      ? [...new Set(body.symbols.filter((s: unknown): s is string => typeof s === "string" && !!symbols[s]))]
      : [];

    if (!requested.length) throw new Error("هیچ نماد پشتیبانی‌شده‌ای ارسال نشده است.");

    const batch: Record<string, { url: string }> = {};
    for (const key of requested) {
      batch[key] = { url: "/quote?symbol=" + encodeURIComponent(symbols[key]) };
    }

    const response = await fetch("https://api.twelvedata.com/batch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "apikey " + apiKey
      },
      body: JSON.stringify(batch)
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.message || "Twelve Data HTTP " + response.status);
    }

    const resultMap = payload.data || payload;
    const quotes: Record<string, { price: number; change: number; spread: number; datetime: string | null }> = {};
    const errors: string[] = [];

    for (const key of requested) {
      const item = resultMap[key];
      const q = item?.response?.data || item?.response || item?.data || item;
      if (item?.status === "error" || q?.status === "error" || q?.code) {
        errors.push(key + ": " + (q?.message || item?.message || "داده موجود نیست"));
        continue;
      }

      const price = Number(q?.close || q?.price);
      if (Number.isFinite(price) && price > 0) {
        quotes[key] = {
          price,
          change: Number(q?.percent_change || 0),
          spread: 0,
          datetime: q?.datetime || null
        };
      } else {
        errors.push(key + ": پاسخ قیمت معتبر نبود");
      }
    }

    if (Object.keys(quotes).length) {
      const { error } = await supabase.rpc("demo_sync_quotes", { p_quotes: quotes });
      if (error) throw new Error("قیمت دریافت شد اما همگام‌سازی معاملات ناموفق بود: " + error.message);
    }

    return new Response(JSON.stringify({
      quotes,
      errors,
      unsupported: ["UKOIL", "NAS100", "US30"].filter(s => body.symbols?.includes(s))
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : "خطای ناشناخته در دریافت قیمت"
    }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});