import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const SUPABASE_URL='https://nkeqagtgxcmturwjcpxk.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_eqUvm0iq-xqPOydYCX6hUg_mE0qnd1p';
const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const BOT_ROOT='https://sohrabmj180.github.io/Gold-Signal/';
const $=id=>document.getElementById(id);
const configs=[
{key:'gold',name:'طلا',symbol:'XAUUSD',files:[['signal.json','اردر نقدینگی','M15'],['a2_gold_signal.json','الگوی A','M5']],logs:['liq_log.csv','a2_gold_log.csv'],errors:['error.json','error_a2_gold.json']},
{key:'us30',name:'داوجونز',symbol:'US30',files:[['a2_us30_signal.json','الگوی A','M5']],logs:['a2_us30_log.csv'],errors:['error_a2_us30.json']},
{key:'nas100',name:'نزدک ۱۰۰',symbol:'NASDAQ',files:[['a2_nas100_signal.json','الگوی A','M5']],logs:['a2_nas100_log.csv'],errors:['error_a2_nas100.json']},
{key:'brent',name:'نفت برنت',symbol:'UKOIL',files:[['gann_status.json','استراتژی گن','M5']],logs:['gann_trades.csv'],errors:['error_gann.json'],gann:true}
];
let user=null,markets=[],marketFeed=null,adminUsers=[],vipMembers=[];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=v=>{const n=Date.parse(v||'');return Number.isFinite(n)?n:0;};
const dateText=v=>stamp(v)?new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(v)):'—';
const fmt=v=>v===null||v===undefined||v===''?'—':Number(v).toLocaleString('en-US',{maximumFractionDigits:5});
async function getJson(path){try{const r=await fetch(BOT_ROOT+path+'?v='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error(r.status);return await r.json();}catch{return null;}}
async function getText(path){try{const r=await fetch(BOT_ROOT+path+'?v='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error(r.status);return await r.text();}catch{return '';}}
function parseCsv(text){if(!text)return [];const lines=text.trim().split(/\r?\n/);if(lines.length<2)return [];const heads=lines.shift().split(',').map(x=>x.trim());return lines.map(line=>{const cols=line.split(',');return Object.fromEntries(heads.map((h,i)=>[h,(cols[i]||'').trim()]));});}
async function loadBot(c){const [docs,logs,errors]=await Promise.all([Promise.all(c.files.map(async f=>({meta:f,data:await getJson(f[0])}))),Promise.all(c.logs.map(async p=>parseCsv(await getText(p)))).then(x=>x.flat()),Promise.all(c.errors.map(async p=>({path:p,data:await getJson(p)})))]);const available=docs.filter(x=>x.data);const latest=available.sort((a,b)=>stamp(b.data.generated_at)-stamp(a.data.generated_at))[0];const latestTime=latest?stamp(latest.data.generated_at):0;const errorDocs=errors.filter(x=>x.data);const errorTime=Math.max(0,...errorDocs.map(x=>stamp(x.data.time_utc||x.data.generated_at)));const fresh=!!latestTime&&(Date.now()-latestTime)<30*60000;const error=!!errorTime&&errorTime>=latestTime;let status='ok',label='متصل',detail='خروجی تازه دریافت شده است.';if(error){status='error';label='خطای منبع';detail=errorDocs.map(x=>x.data.error||'').filter(Boolean).join(' · ')||'خطای اخیر در خروجی ربات ثبت شده است.';}else if(c.gann&&latest&&latest.data.mode!=='LIVE'){status='warn';label='حالت آزمایشی';detail='استراتژی گن در حالت Shadow است و سیگنال زنده صادر نمی‌کند.';}else if(!latest){status='error';label='بدون اتصال';detail='فایل خروجی ربات دریافت نشد.';}else if(!fresh){status='warn';label='اطلاعات قدیمی';detail='آخرین خروجی بیش از ۳۰ دقیقه قبل ثبت شده است.';}else if(latest.data.market_open===false){status='warn';label='بازار بسته';detail='آخرین گزارش ربات بازار را بسته اعلام کرده است.';}const signals=[];if(c.gann&&latest&&fresh&&latest.data.mode==='LIVE'){(latest.data.open_trades||[]).forEach(t=>signals.push({side:t.side,order:t.entry,sl:t.sl_now,tps:t.tps||[],tp_hit:t.tp_hit||0,status:t.state==='WAITING_FOR_ENTRY'?'PENDING':'ACTIVE',created:latest.data.generated_at,source:'استراتژی گن',timeframe:'M5'}));}else{docs.forEach(d=>{if(!d.data||Date.now()-stamp(d.data.generated_at)>30*60000)return;(d.data.signals||[]).filter(s=>['ACTIVE','PENDING'].includes(s.status)).forEach(s=>signals.push({...s,source:d.meta[1],timeframe:d.meta[2]}));});}return {config:c,latest,latestTime,fresh,status,label,detail,signals,logs,errors:errorDocs};}
function renderBotRow(m){return '<div class="bot-row"><div class="bot-main"><b>'+esc(m.config.symbol)+' · '+esc(m.config.name)+'</b><small>'+esc(m.detail)+'</small></div><span class="status-pill '+m.status+'">'+esc(m.label)+'</span></div>';}
function renderBotCard(m){const log=m.logs;const counts=[['سوابق',log.length],['ورودها',log.filter(x=>x.entry_time_utc).length],['حد ضرر',log.filter(x=>x.status==='SL').length],['TP1',log.filter(x=>+(x.tp_hit||0)>=1).length],['TP2',log.filter(x=>+(x.tp_hit||0)>=2).length],['TP3',log.filter(x=>+(x.tp_hit||0)>=3).length]];return '<article class="bot-detail-card"><div class="detail-top"><b>'+esc(m.config.symbol)+' · '+esc(m.config.name)+'</b><span class="status-pill '+m.status+'">'+esc(m.label)+'</span></div><p class="detail-meta">'+esc(m.detail)+'<br>آخرین خروجی: '+dateText(m.latest?.generated_at)+'</p><div class="detail-stats">'+counts.map(x=>'<span>'+x[0]+'<b>'+x[1].toLocaleString('fa-IR')+'</b></span>').join('')+'</div></article>';}
function renderSignal(s,m){const sell=s.side==='SELL';return '<div class="signal-row"><div class="signal-row-top"><b>'+esc(m.config.symbol)+' · '+(sell?'فروش':'خرید')+'</b><span class="status-pill '+(s.status==='PENDING'?'warn':'ok')+'">'+(s.status==='PENDING'?'در انتظار ورود':'ورود فعال')+'</span></div><div class="signal-prices"><span>ورود <b>'+fmt(s.order)+'</b></span><span>SL <b class="sell">'+fmt(s.sl)+'</b></span><span>TPها <b>'+esc((s.tps||[]).map(fmt).join(' / ')||'—')+'</b></span></div><small class="detail-meta">'+esc(s.source||'')+' · '+esc(s.timeframe||'')+' · '+dateText(s.created||s.entry_time)+'</small></div>';}
function renderUsers(){
 const q=($('userSearch')?.value||'').trim().toLowerCase();
 const filtered=adminUsers.filter(u=>(u.email||'').toLowerCase().includes(q));
 $('userCount').textContent=filtered.length.toLocaleString('fa-IR')+' کاربر';
 $('userList').innerHTML=filtered.length?filtered.map(u=>'<article class="user-row"><div class="user-row-main"><b>'+esc(u.email||'بدون ایمیل')+'</b><small>عضویت: '+dateText(u.created_at)+' · آخرین ورود: '+dateText(u.last_sign_in_at)+'</small></div><span class="status-pill '+(u.app_role==='admin'?'ok':'warn')+'">'+(u.app_role==='admin'?'مدیر':'کاربر')+'</span></article>').join(''):'<div class="empty">کاربری با این مشخصات پیدا نشد.</div>';
}

function renderVipMembers(){
 const q=($('vipSearch')?.value||'').trim().toLowerCase();
 const filtered=vipMembers.filter(v=>(v.email||'').toLowerCase().includes(q));
 $('vipCount').textContent=filtered.length.toLocaleString('fa-IR')+' حساب';
 $('vipList').innerHTML=filtered.length?filtered.map(v=>{
  const active=!!v.is_active;
  const expiry=v.expires_at?dateText(v.expires_at):'بدون اشتراک';
  return '<article class="user-row vip-user-row"><div class="user-row-main"><b>'+esc(v.email||'بدون ایمیل')+'</b><small>وضعیت: '+(active?'فعال':'غیرفعال')+' · اعتبار تا: '+expiry+'</small></div><span class="status-pill '+(active?'ok':'warn')+'">'+(active?'VIP فعال':'عادی')+'</span><div class="vip-actions"><button class="refresh-btn" type="button" data-vip-grant="'+esc(v.user_id)+'">فعال‌سازی</button><button class="outline-btn" type="button" data-vip-revoke="'+esc(v.user_id)+'">لغو</button></div></article>';
 }).join(''):'<div class="empty">کاربری پیدا نشد.</div>';
 $('vipList').querySelectorAll('[data-vip-grant]').forEach(btn=>btn.addEventListener('click',()=>setVipMembership(btn.dataset.vipGrant,true)));
 $('vipList').querySelectorAll('[data-vip-revoke]').forEach(btn=>btn.addEventListener('click',()=>setVipMembership(btn.dataset.vipRevoke,false)));
}
async function loadVipMembers(){
 if(!user)return;
 $('vipMessage').textContent='در حال دریافت فهرست اشتراک‌ها...';
 $('vipList').innerHTML='<div class="loading">در حال بارگذاری...</div>';
 const {data,error}=await supabase.rpc('admin_list_vip_members');
 if(error){
  $('vipMessage').textContent='برای راه‌اندازی، فایل supabase/vip-membership-setup.sql را در Supabase اجرا کن. ('+error.message+')';
  $('vipList').innerHTML='<div class="empty">اطلاعات اشتراک هنوز راه‌اندازی نشده است.</div>';
  $('vipCount').textContent='—';
  return;
 }
 vipMembers=Array.isArray(data)?data:[];
 $('vipMessage').textContent='فهرست اشتراک‌ها دریافت شد.';
 renderVipMembers();
}
async function setVipMembership(userId,active){
 const days=Math.floor(Number($('vipDays').value)||30);
 if(active&&(days<1||days>3650)){ $('vipMessage').textContent='مدت اشتراک باید بین ۱ تا ۳۶۵۰ روز باشد.';return; }
 const btns=$('vipList').querySelectorAll('button');btns.forEach(b=>b.disabled=true);
 $('vipMessage').textContent=active?'در حال فعال‌سازی اشتراک...':'در حال لغو اشتراک...';
 const {error}=await supabase.rpc('admin_set_vip_membership',{p_user_id:userId,p_days:days,p_active:active});
 btns.forEach(b=>b.disabled=false);
 if(error){$('vipMessage').textContent='عملیات انجام نشد: '+error.message;return;}
 $('vipMessage').textContent=active?'اشتراک VIP فعال شد.':'اشتراک VIP لغو شد.';
 await loadVipMembers();
}

let siteSettingsLoaded=false;
async function loadSiteSettings(){
 if(!user)return;
 $('settingsMessage').textContent='در حال دریافت تنظیمات...';
 const {data,error}=await supabase.rpc('admin_get_site_settings');
 if(error){$('settingsMessage').textContent='ابتدا فایل supabase/admin-settings-setup.sql را در Supabase اجرا کن. ('+error.message+')';return;}
 const v=data||{};
 $('settingAnnouncementEnabled').value=String(!!v.announcement_enabled);
 $('settingAnnouncementText').value=v.announcement_text||'';
 $('settingTelegramUrl').value=v.telegram_url||'';
 $('settingSupportUrl').value=v.support_url||'';
 $('settingsMessage').textContent='تنظیمات دریافت شد.';
 siteSettingsLoaded=true;
}
async function saveSiteSettings(){
 const btn=$('saveSiteSettings');
 btn.disabled=true;$('settingsMessage').textContent='در حال ذخیره...';
 const payload={
  p_announcement_enabled:$('settingAnnouncementEnabled').value==='true',
  p_announcement_text:$('settingAnnouncementText').value.trim(),
  p_telegram_url:$('settingTelegramUrl').value.trim(),
  p_support_url:$('settingSupportUrl').value.trim()
 };
 const {error}=await supabase.rpc('admin_save_site_settings',payload);
 btn.disabled=false;
 if(error){$('settingsMessage').textContent='ذخیره انجام نشد: '+error.message;return;}
 $('settingsMessage').textContent='تنظیمات با موفقیت ذخیره شد.';
 siteSettingsLoaded=true;
}
async function loadUsers(){
 if(!user)return;
 $('userMessage').textContent='در حال دریافت فهرست کاربران...';
 $('userList').innerHTML='<div class="loading">در حال بارگذاری...</div>';
 const {data,error}=await supabase.rpc('admin_list_users');
 if(error){
  $('userMessage').textContent='اتصال فهرست کاربران هنوز راه‌اندازی نشده است. فایل supabase/admin-users-setup.sql را یک‌بار در SQL Editor اجرا کن. ('+error.message+')';
  $('userList').innerHTML='<div class="empty">فهرست کاربران هنوز فعال نشده است.</div>';
  $('userCount').textContent='—';
  return;
 }
 adminUsers=Array.isArray(data)?data:[];
 $('userMessage').textContent='فهرست کاربران با موفقیت دریافت شد.';
 renderUsers();
}

function getHistoryRows(){
 return markets.flatMap(m=>m.logs.map(x=>({m,x}))).sort((a,b)=>stamp(b.x.created_utc||b.x.created_at||b.x.entry_time_utc)-stamp(a.x.created_utc||a.x.created_at||a.x.entry_time_utc));
}
function filteredHistoryRows(){
 const q=($('historySearch')?.value||'').trim().toLowerCase();
 const days=$('historyPeriod')?.value||'all';
 const cutoff=days==='all'?0:Date.now()-Number(days)*86400000;
 return getHistoryRows().filter(({m,x})=>{
  const date=stamp(x.created_utc||x.created_at||x.entry_time_utc);
  const symbol=(m.config.symbol+' '+m.config.name).toLowerCase();
  const status=String(x.status||'').toUpperCase();
  const wanted=$('historyStatus')?.value||'all';
  const statusMatch=wanted==='all'||(wanted==='TP'?/^TP[1-4]$/.test(status):status===wanted);
  return (!q||symbol.includes(q))&&(!cutoff||(date&&date>=cutoff))&&statusMatch;
 });
}
function renderSignalHistory(){
 const allRows=getHistoryRows();
 const rows=filteredHistoryRows();
 const wins=allRows.filter(({x})=>/^TP[1-4]$/.test(String(x.status||'').toUpperCase())).length;
 const losses=allRows.filter(({x})=>String(x.status||'').toUpperCase()==='SL').length;
 const decided=wins+losses;
 $('historyCount').textContent=rows.length.toLocaleString('fa-IR')+' از '+allRows.length.toLocaleString('fa-IR')+' سابقه';
 $('historyTotal').textContent=allRows.length.toLocaleString('fa-IR');
 $('historyWins').textContent=wins.toLocaleString('fa-IR');
 $('historyLosses').textContent=losses.toLocaleString('fa-IR');
 $('historyWinRate').textContent=decided?((wins/decided)*100).toLocaleString('fa-IR',{maximumFractionDigits:1})+'٪':'—';
 $('signalHistory').innerHTML=rows.length?rows.slice(0,100).map(({m,x})=>{
  const side=(x.side||'').toUpperCase(),status=(x.status||'—').toUpperCase();
  const statusFa=({TP1:'هدف ۱',TP2:'هدف ۲',TP3:'هدف ۳',TP4:'هدف ۴',SL:'حد ضرر',CANCELLED:'لغو شده',ENDED:'بسته شده',ACTIVE:'فعال',PENDING:'در انتظار'})[status]||status;
  const statusClass=['TP1','TP2','TP3','TP4','ENDED'].includes(status)?'ok':['SL','CANCELLED'].includes(status)?'error':'warn';
  const date=x.created_utc||x.created_at||x.entry_time_utc;
  const entry=x.order||x.entry||x.entry_price;
  const stop=x.sl||x.stop_loss;
  const hit=Number(x.tp_hit||0);
  return '<article class="history-row"><div class="history-main"><b>'+esc(m.config.symbol)+' · '+(side==='SELL'?'فروش':side==='BUY'?'خرید':'—')+'</b><small>'+dateText(date)+' · شناسه '+esc(x.id??'—')+'</small></div><div class="history-values"><span>ورود <b>'+fmt(entry)+'</b></span><span>حد ضرر <b>'+fmt(stop)+'</b></span><span>اهداف <b>'+hit.toLocaleString('fa-IR')+'</b></span></div><span class="status-pill '+statusClass+'">'+esc(statusFa)+'</span></article>';
 }).join(''):'<div class="empty">با این فیلتر سابقه‌ای پیدا نشد.</div>';
}
function exportSignalHistory(){
 const rows=filteredHistoryRows();
 const headers=['symbol','side','created_at','entry','stop_loss','status','tp_hit'];
 const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const lines=[headers.join(','),...rows.map(({m,x})=>[m.config.symbol,x.side,x.created_utc||x.created_at||x.entry_time_utc,x.order||x.entry||x.entry_price,x.sl||x.stop_loss,x.status,x.tp_hit].map(quote).join(','))];
 const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='zmax-signal-history.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function renderMarketCards(){const items=marketFeed?.items||[];$('marketDetails').innerHTML=items.length?items.map(x=>'<article class="market-card"><b>'+esc(x.name?.fa||x.id)+'</b><div class="market-price">'+fmt(x.price)+' <small>'+esc(x.unit||'')+'</small></div><div class="market-meta"><span>منبع: '+esc(x.source||'—')+'</span><span class="status-pill '+(x.stale?'warn':'ok')+'">'+(x.stale?'قدیمی':'تازه')+'</span></div><div class="market-meta"><span>زمان: '+dateText(x.updated_utc)+'</span><span>منابع: '+esc(x.sources??'—')+'</span></div></article>').join(''):'<div class="empty">فید قیمت بازار در دسترس نیست.</div>';}
function render(){const connected=markets.filter(x=>x.status==='ok').length,signals=markets.reduce((n,x)=>n+x.signals.length,0),items=marketFeed?.items||[];$('statConnected').textContent=connected.toLocaleString('fa-IR')+' / ۴';$('statSignals').textContent=signals.toLocaleString('fa-IR');$('statMarkets').textContent=items.filter(x=>x.price!==null&&x.price!==undefined).length.toLocaleString('fa-IR');$('statUpdated').textContent=dateText(marketFeed?.fetched_utc);$('overviewBots').innerHTML=markets.map(renderBotRow).join('');$('botDetails').innerHTML=markets.map(renderBotCard).join('');const all=markets.flatMap(m=>m.signals.map(s=>({s,m})));$('overviewSignals').innerHTML=all.length?all.slice(0,4).map(x=>renderSignal(x.s,x.m)).join(''):'<div class="empty">در حال حاضر سیگنال فعال و تازه‌ای وجود ندارد.</div>';$('signalDetails').innerHTML=all.length?all.map(x=>renderSignal(x.s,x.m)).join(''):'<div class="empty">سیگنال فعال یا در انتظار ورود دریافت نشد.</div>';renderSignalHistory();renderMarketCards();$('lastRefresh').textContent='آخرین بررسی: '+dateText(new Date().toISOString());}
async function refresh(){if(!user)return;$('connectionState').textContent='در حال بروزرسانی';markets=await Promise.all(configs.map(loadBot));try{const r=await fetch('./market-data.json?v='+Date.now(),{cache:'no-store'});marketFeed=r.ok?await r.json():null;}catch{marketFeed=null;}render();$('connectionState').textContent='متصل';$('connectionState').className='connection-state online';}
function showLogin(msg=''){$('loginPanel').hidden=false;$('deniedPanel').hidden=true;$('adminApp').hidden=true;$('logoutBtn').hidden=true;$('loginMessage').textContent=msg;$('connectionState').textContent='خروج از حساب';$('connectionState').className='connection-state offline';}
function showDenied(){$('loginPanel').hidden=true;$('deniedPanel').hidden=false;$('adminApp').hidden=true;$('logoutBtn').hidden=false;$('connectionState').textContent='نقش مدیر تأیید نشد';$('connectionState').className='connection-state offline';}
async function authorize(session){const u=session?.user;if(!u){showLogin();return;}if(u.app_metadata?.role!=='admin'){user=null;showDenied();return;}user=u;$('loginPanel').hidden=true;$('deniedPanel').hidden=true;$('adminApp').hidden=false;$('logoutBtn').hidden=false;$('adminUserEmail').textContent=u.email||'مدیر';$('connectionState').textContent='دسترسی مدیر تأیید شد';$('connectionState').className='connection-state online';await refresh();}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();$('loginBtn').disabled=true;$('loginMessage').textContent='در حال بررسی حساب...';try{const {data,error}=await supabase.auth.signInWithPassword({email:$('adminEmail').value.trim(),password:$('adminPassword').value});if(error)throw error;await authorize(data.session);}catch(err){$('loginMessage').textContent=err.message||'ورود ناموفق بود.';}finally{$('loginBtn').disabled=false;}});
async function logout(){user=null;await supabase.auth.signOut();showLogin('از حساب خارج شدی.');}
$('logoutBtn').addEventListener('click',logout);$('deniedLogout').addEventListener('click',logout);$('refreshAll').addEventListener('click',refresh);$('refreshUsers').addEventListener('click',loadUsers);$('userSearch').addEventListener('input',renderUsers);$('historySearch').addEventListener('input',renderSignalHistory);$('historyPeriod').addEventListener('change',renderSignalHistory);$('historyStatus').addEventListener('change',renderSignalHistory);$('exportHistory').addEventListener('click',exportSignalHistory);$('saveSiteSettings').addEventListener('click',saveSiteSettings);$('refreshVip').addEventListener('click',loadVipMembers);$('vipSearch').addEventListener('input',renderVipMembers);

document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.tab-panel').forEach(x=>x.hidden=x.id!=='tab-'+b.dataset.tab);if(b.dataset.tab==='users'&&user&&!adminUsers.length)loadUsers();if(b.dataset.tab==='settings'&&user&&!siteSettingsLoaded)loadSiteSettings();if(b.dataset.tab==='vip'&&user)loadVipMembers();}));
document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>document.querySelector('[data-tab="'+b.dataset.goto+'"]').click()));
supabase.auth.onAuthStateChange((_event,session)=>{if(session?.user)authorize(session);else if(!user)showLogin();});
const {data:{session}}=await supabase.auth.getSession();await authorize(session);
setInterval(()=>{if(user&& !$('adminApp').hidden)refresh();},60000);
