const SUPABASE_URL='https://nkeqagtgxcmturwjcpxk.supabase.co';
const SUPABASE_KEY='sb_publishable_eqUvm0iq-xqPOydYCX6hUg_mE0qnd1p';
const $=id=>document.getElementById(id);
const sb=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
if(!sb){document.addEventListener('DOMContentLoaded',()=>{const m=$('authMessage');if(m){m.textContent='کتابخانه ورود بارگذاری نشد. اینترنت یا دسترسی به سرویس را بررسی و صفحه را دوباره بارگذاری کن.';m.classList.add('error')}});throw new Error('Supabase browser library is unavailable');}
const symbols=[['XAUUSD','طلا','OANDA:XAUUSD','XAU/USD'],['XAGUSD','نقره','OANDA:XAGUSD','XAG/USD'],['BTCUSD','بیت‌کوین','BITSTAMP:BTCUSD','BTC/USD'],['ETHUSD','اتریوم','BITSTAMP:ETHUSD','ETH/USD'],['EURUSD','یورو / دلار','FX:EURUSD','EUR/USD'],['GBPUSD','پوند / دلار','FX:GBPUSD','GBP/USD'],['AUDUSD','دلار استرالیا','FX:AUDUSD','AUD/USD'],['UKOIL','نفت برنت','TVC:UKOIL','BRENT'],['NAS100','نزدک ۱۰۰','TVC:NDX','NDX'],['US30','داوجونز','TVC:DJI','DJI']];
let user=null,signup=false,quotes={},positions=[],account=null,side='BUY',quoteTimer=null;
const money=n=>(Number(n)||0).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
const moneyLive=n=>(Number(n)||0).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:4,maximumFractionDigits:4});
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function msg(id,t,error=false){$(id).textContent=t;$(id).classList.toggle('error',error)}
function showAuth(){user=null;$('demoAuth').classList.remove('hidden');$('demoApp').classList.add('hidden');$('demoSignOut').classList.add('hidden')}
function showApp(u){user=u;$('demoAuth').classList.add('hidden');$('demoApp').classList.remove('hidden');$('demoSignOut').classList.remove('hidden');loadAccount();loadPositions();loadQuotes();if(quoteTimer)clearInterval(quoteTimer);quoteTimer=setInterval(loadQuotes,60000)}
function authNotice(message,error=false,allowResend=false){
 const el=$('authMessage');el.textContent=message;el.classList.toggle('error',error);
 let resend=$('resendConfirmEmail');if(resend)resend.remove();
 if(allowResend){resend=document.createElement('button');resend.id='resendConfirmEmail';resend.type='button';resend.className='demo-link';resend.textContent='ارسال مجدد ایمیل تأیید';resend.onclick=async()=>{const email=$('demoEmail').value.trim();if(!email){authNotice('ابتدا ایمیل را وارد کن.',true);return}resend.disabled=true;const {error}=await sb.auth.resend({type:'signup',email});if(error)authNotice('ارسال ایمیل انجام نشد: '+error.message,true,true);else authNotice('درخواست ارسال مجدد ثبت شد؛ صندوق ورودی و پوشه Spam را بررسی کن.',false,true)};el.insertAdjacentElement('afterend',resend)}
}
$('authToggle').onclick=()=>{signup=!signup;$('authHeading').textContent=signup?'ساخت حساب کاربری':'ورود به حساب کاربری';$('authSubmit').textContent=signup?'ثبت‌نام':'ورود به حساب';$('authToggle').textContent=signup?'قبلاً حساب ساخته‌ای؟ وارد شو':'حساب نداری؟ ثبت‌نام کن';authNotice('')};
$('demoAuthForm').onsubmit=async e=>{
 e.preventDefault();$('authSubmit').disabled=true;
 const email=$('demoEmail').value.trim(),password=$('demoPassword').value;
 try{
  const r=signup?await sb.auth.signUp({email,password,options:{emailRedirectTo:location.href.split('#')[0]}}):await sb.auth.signInWithPassword({email,password});
  if(r.error)throw r.error;
  if(r.data.session&&r.data.user){showApp(r.data.user);authNotice('')}
  else if(signup){authNotice('حساب ایجاد شد، اما تأیید ایمیل در Supabase فعال است. لینک ارسال‌شده به ایمیل را باز کن؛ سپس به همین صفحه برگرد و با همان ایمیل و رمز وارد شو. پوشه Spam را هم بررسی کن.',false,true)}
  else{authNotice('ورود کامل نشد؛ برای این حساب هنوز نشست ورود ایجاد نشده است. اگر ایمیل تأیید نشده، لینک تأیید را باز کن.',true,true)}
 }catch(e){
  const raw=String(e?.message||e);
  if(/already registered|user already exists/i.test(raw))authNotice('این ایمیل قبلاً حساب دارد. حالت ثبت‌نام را خاموش کن و از «ورود به حساب» استفاده کن.',true);
  else if(/email not confirmed/i.test(raw))authNotice('ایمیل این حساب هنوز تأیید نشده است. ایمیل تأیید را باز کن یا دوباره ارسالش کن.',true,true);
  else if(/invalid login credentials/i.test(raw))authNotice('ایمیل یا رمز عبور درست نیست. اگر قبلاً حساب ساخته‌ای، حالت ورود را انتخاب کن؛ ثبت‌نام دوباره لازم نیست.',true);
  else authNotice('خطای ورود: '+raw,true);
 }finally{$('authSubmit').disabled=false}
};
$('demoSignOut').onclick=async()=>{await sb.auth.signOut();if(quoteTimer)clearInterval(quoteTimer);showAuth()};
sb.auth.onAuthStateChange((event,s)=>{if(s?.user&&!user)showApp(s.user);else if(event==='SIGNED_OUT')showAuth()});
async function loadAccount(){const {data,error}=await sb.rpc('demo_get_account');if(error){msg('authMessage','ابتدا فایل SQL راه‌اندازی معاملات دمو را در Supabase اجرا کن: '+error.message,true);return}account=data;renderAccount()}
async function loadPositions(){const {data,error}=await sb.from('demo_positions').select('*').order('opened_at',{ascending:false});if(error){$('openPositions').innerHTML='<div class="demo-empty">جدول معاملات هنوز راه‌اندازی نشده است.</div>';return}positions=data||[];renderPositions()}
function renderAccount(){if(!account)return;const floating=positions.filter(p=>p.status==='open').reduce((a,p)=>a+Number(p.unrealized_pnl||0),0),equity=Number(account.balance)+floating;['balance','tradeBalance'].forEach(id=>$(id).textContent=money(account.balance));['equity','tradeEquity'].forEach(id=>$(id).textContent=money(equity));$('floating').textContent=moneyLive(floating);$('floating').className=floating>=0?'positive':'negative';const openTotal=positions.filter(p=>p.status==='open').length;$('openCount').textContent=openTotal.toLocaleString('fa-IR')+' معامله';$('positionsFloating').textContent=moneyLive(floating);$('positionsFloating').className=floating>=0?'positive':'negative'}
function renderPositions(){const open=positions.filter(p=>p.status==='open');$('openPositions').innerHTML=open.length?open.map(p=>{const s=symbols.find(x=>x[0]===p.symbol);const livePrice=Number(p.current_price||p.entry_price),delta=(livePrice-Number(p.entry_price))*(p.side==='BUY'?1:-1);return '<article class="demo-position"><div class="demo-position-head"><b>'+safe(s?.[1]||p.symbol)+' · <span class="'+(p.side==='BUY'?'positive':'negative')+'">'+p.side+' '+p.volume+'</span></b><b class="'+(Number(p.unrealized_pnl||0)>=0?'positive':'negative')+'">'+moneyLive(p.unrealized_pnl||0)+'</b></div><div class="demo-position-meta"><span>ورود: '+Number(p.entry_price).toFixed(5)+'</span><span>قیمت: '+livePrice.toFixed(5)+'</span><span>تغییر قیمت: '+(delta>=0?'+':'')+delta.toFixed(5)+'</span><span>SL: '+(p.stop_loss||'—')+'</span><span>TP: '+(p.take_profit||'—')+'</span></div><div class="demo-position-actions"><button class="close" data-close="'+p.id+'">بستن معامله</button></div></article>'}).join(''):'<div class="demo-empty">هنوز معامله بازی وجود ندارد.</div>';document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closePosition(b.dataset.close))}
function renderMarket(){const arr=symbols.map(s=>{const q=quotes[s[0]];return '<div class="demo-market-row" data-market-symbol="'+s[0]+'"><div class="demo-market-name"><span class="demo-asset-icon">'+s[0].slice(0,2)+'</span><span><b>'+s[1]+'</b><small>'+s[0]+'</small></span></div><div class="demo-market-price">'+(q?Number(q.price).toLocaleString('en-US',{maximumFractionDigits:5}):'—')+'</div><div class="demo-market-change '+(q?.change>=0?'positive':'negative')+'">'+(q?(q.change>=0?'+':'')+Number(q.change).toFixed(2)+'%':'بدون داده')+'</div></div>'}).join('');$('marketList').innerHTML=arr;document.querySelectorAll('[data-market-symbol]').forEach(row=>row.onclick=()=>openSymbol(row.dataset.marketSymbol))}
async function loadQuotes(){
 if(!user)return;
 $('marketList').innerHTML='<div class="demo-empty">در حال دریافت قیمت‌های بازار...</div>';
 $('feedStatus').textContent='در حال اتصال به فید...';
 try{
  const {data,error}=await sb.functions.invoke('demo-market-data',{body:{symbols:symbols.map(s=>s[0])}});
  if(error)throw new Error(error.message||'ارتباط با تابع بازار ناموفق بود');
  if(data?.error)throw new Error(data.error);
  const received=data?.quotes||{};
  const valid=Object.keys(received).filter(k=>Number(received[k]?.price)>0);
  if(!valid.length){
   const details=Array.isArray(data?.errors)?data.errors.join(' | '):'';
   throw new Error(details||'تابع پاسخ داد اما هیچ قیمت معتبری دریافت نشد. کلید API، اعتبار و دسترسی نمادها را بررسی می‌کنیم.');
  }
  quotes=received;
  renderMarket();
  await loadPositions();
  await loadAccount();
  $('feedStatus').textContent='فید متصل · '+valid.length+' نماد';
  $('quoteUpdated').textContent='آخرین بروزرسانی: '+new Date().toLocaleTimeString('fa-IR');
  const q=quotes[$('orderSymbol').value];
  $('orderQuote').textContent=q?Number(q.price).toLocaleString('en-US',{maximumFractionDigits:5}):'—';
  $('placeOrder').disabled=!q;
  $('placeOrder').textContent=q?'ثبت معامله '+side:'قیمت نماد در دسترس نیست';
  updateFloating();
  if(Array.isArray(data.errors)&&data.errors.length){
   $('feedStatus').textContent+=' · '+data.errors.length+' نماد بدون داده';
  }
 }catch(e){
  quotes={};
  renderMarket();
  $('feedStatus').textContent='خطا در اتصال فید';
  $('quoteUpdated').textContent='دریافت قیمت ناموفق بود';
  $('placeOrder').disabled=true;
  $('placeOrder').textContent='فید قیمت در دسترس نیست';
  const detail=String(e?.message||e||'خطای نامشخص').slice(0,450);
  $('marketList').innerHTML='<div class="demo-empty">خطای دریافت قیمت: '+detail.replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]))+'</div>';
  msg('orderMessage','اتصال قیمت آماده نیست: '+detail,true);
 }
}
function updateFloating(){for(const p of positions.filter(x=>x.status==='open')){const q=quotes[p.symbol];if(!q)continue;const change=(Number(q.price)-Number(p.entry_price))*(p.side==='BUY'?1:-1)*Number(p.volume)*contract(p.symbol);p.current_price=Number(q.price);p.unrealized_pnl=change;if((p.side==='BUY'&&p.stop_loss&&q.price<=p.stop_loss)||(p.side==='SELL'&&p.stop_loss&&q.price>=p.stop_loss)||(p.side==='BUY'&&p.take_profit&&q.price>=p.take_profit)||(p.side==='SELL'&&p.take_profit&&q.price<=p.take_profit)){closePosition(p.id,Number(q.price));return}}renderPositions();renderAccount()}
function contract(s){return ['XAUUSD'].includes(s)?100:['XAGUSD'].includes(s)?5000:['EURUSD','GBPUSD','AUDUSD'].includes(s)?100000:['UKOIL'].includes(s)?1000:1}
$('orderSymbol').onchange=()=>{const q=quotes[$('orderSymbol').value];$('orderQuote').textContent=q?Number(q.price).toLocaleString('en-US',{maximumFractionDigits:5}):'—';$('placeOrder').disabled=!q};
document.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{side=b.dataset.side;document.querySelectorAll('[data-side]').forEach(x=>x.classList.toggle('active',x===b));$('placeOrder').textContent='ثبت معامله '+side;$('orderForm').requestSubmit()});$('volumeMinus').onclick=()=>{$('orderVolume').value=Math.max(.01,Number($('orderVolume').value||.05)-.01).toFixed(2)};$('volumePlus').onclick=()=>{$('orderVolume').value=Math.min(10,Number($('orderVolume').value||.05)+.01).toFixed(2)};$('closeAllPositions').onclick=async()=>{const open=positions.filter(p=>p.status==='open');for(const p of open)await closePosition(p.id,Number(quotes[p.symbol]?.price||p.current_price||p.entry_price));await loadHistory()};
$('orderForm').onsubmit=async e=>{e.preventDefault();const sym=$('orderSymbol').value,q=quotes[sym],vol=Number($('orderVolume').value),sl=$('orderSL').value?Number($('orderSL').value):null,tp=$('orderTP').value?Number($('orderTP').value):null;if(!q||!Number.isFinite(vol)||vol<=0)return;const valid=side==='BUY'?(!sl||sl<q.price)&&(!tp||tp>q.price):(!sl||sl>q.price)&&(!tp||tp<q.price);if(!valid){msg('orderMessage','حد ضرر و حد سود با جهت معامله سازگار نیست.',true);return}$('placeOrder').disabled=true;try{const {error}=await sb.rpc('demo_open_trade',{p_symbol:sym,p_side:side,p_volume:vol,p_entry_price:Number(q.price),p_stop_loss:sl,p_take_profit:tp,p_spread:Number(q.spread||0)});if(error)throw error;msg('orderMessage','معامله دمو با موفقیت باز شد.');await loadPositions();updateFloating();switchTab('trade')}catch(e){msg('orderMessage',e.message,true)}finally{$('placeOrder').disabled=!quotes[sym]}};
async function closePosition(id,price){const p=positions.find(x=>x.id===id);if(!p||p.status!=='open')return;const q=quotes[p.symbol];const exit=price||Number(q?.price||p.current_price||p.entry_price);const {error}=await sb.rpc('demo_close_trade',{p_trade_id:id,p_exit_price:exit});if(error){msg('orderMessage',error.message,true);return}await loadAccount();await loadPositions();if($('tab-history').classList.contains('hidden')===false)loadHistory()}
async function loadHistory(){const {data,error}=await sb.from('demo_positions').select('*').eq('status','closed').order('closed_at',{ascending:false}).limit(200);if(error){$('historyList').innerHTML='<div class="demo-empty">'+safe(error.message)+'</div>';return}let rows=data||[];if($('historyFilter').value==='win')rows=rows.filter(x=>Number(x.realized_pnl)>=0);if($('historyFilter').value==='loss')rows=rows.filter(x=>Number(x.realized_pnl)<0);$('historyList').innerHTML=rows.length?rows.map(p=>'<article class="demo-history-item"><div class="demo-history-head"><b>'+safe(p.symbol)+' · '+p.side+' '+p.volume+'</b><b class="'+(p.realized_pnl>=0?'positive':'negative')+'">'+money(p.realized_pnl)+'</b></div><div class="demo-history-meta"><span>ورود '+p.entry_price+'</span><span>خروج '+p.exit_price+'</span><span>'+new Date(p.closed_at).toLocaleString('fa-IR')+'</span></div></article>').join(''):'<div class="demo-empty">معامله بسته‌شده‌ای ثبت نشده است.</div>'}
$('historyFilter').onchange=loadHistory;
function switchTab(name){document.querySelectorAll('.bottom-trading-nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));document.querySelectorAll('.demo-tab-panel').forEach(p=>p.classList.toggle('hidden',p.id!=='tab-'+name));if(name==='chart')loadChart();if(name==='history')loadHistory();if(name==='trade'){loadPositions();loadAccount()}}
document.querySelectorAll('.bottom-trading-nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));document.querySelectorAll('[data-tab-jump]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tabJump));
let chartInterval='5';
function loadChart(){
 const sym=$('chartSymbol').value;
 $('demoChart').innerHTML='<iframe title="TradingView chart" src="https://www.tradingview.com/widgetembed/?symbol='+encodeURIComponent(sym)+'&interval='+encodeURIComponent(chartInterval)+'&hidesidetoolbar=0&symboledit=1&saveimage=0&theme=dark&style=1&timezone=Etc%2FUTC&withdateranges=1&hideideas=1" loading="lazy"></iframe>';
 const map={'OANDA:XAUUSD':'XAUUSD','OANDA:XAGUSD':'XAGUSD','BITSTAMP:BTCUSD':'BTCUSD','BITSTAMP:ETHUSD':'ETHUSD','FX:EURUSD':'EURUSD','FX:GBPUSD':'GBPUSD','FX:AUDUSD':'AUDUSD','TVC:UKOIL':'UKOIL','TVC:NDX':'NAS100','TVC:DJI':'US30'};
 const code=map[sym]||'XAUUSD';$('orderSymbol').value=code;
 const s=symbols.find(x=>x[0]===code);$('chartCurrentSymbol').textContent=(s?s[1]:'طلا')+' / '+code;
 const q=quotes[code];$('orderQuote').textContent=q?Number(q.price).toLocaleString('en-US',{maximumFractionDigits:5}):'—';
}
$('chartSymbol').onchange=loadChart;
document.querySelectorAll('[data-interval]').forEach(b=>b.onclick=()=>{chartInterval=b.dataset.interval;document.querySelectorAll('[data-interval]').forEach(x=>x.classList.toggle('active',x===b));loadChart()});
function openSymbol(code){
 const optionMap={'XAUUSD':'OANDA:XAUUSD','XAGUSD':'OANDA:XAGUSD','BTCUSD':'BITSTAMP:BTCUSD','ETHUSD':'BITSTAMP:ETHUSD','EURUSD':'FX:EURUSD','GBPUSD':'FX:GBPUSD','AUDUSD':'FX:AUDUSD','UKOIL':'TVC:UKOIL','NAS100':'TVC:NDX','US30':'TVC:DJI'};
 $('chartSymbol').value=optionMap[code]||'OANDA:XAUUSD';switchTab('chart');
}
sb.auth.getSession().then(({data})=>{if(data.session)showApp(data.session.user);else showAuth()});
