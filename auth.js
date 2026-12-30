(() => {
  const SUPABASE_URL='https://nkeqagtgxcmturwjcpxk.supabase.co';
  const SUPABASE_KEY='sb_publishable_eqUvm0iq-xqPOydYCX6hUg_mE0qnd1p';
  const LOGIN_PAGE='login.html',page=location.pathname.split('/').pop()||'index.html';
  if(page===LOGIN_PAGE||page==='admin.html')return;
  const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
  if(!client){location.replace(LOGIN_PAGE+'?next='+encodeURIComponent(page+location.search+location.hash));return;}
  window.zmaxSupabase=client;
  const goLogin=()=>location.replace(LOGIN_PAGE+'?next='+encodeURIComponent(page+location.search+location.hash));
  client.auth.getSession().then(({data,error})=>{
    if(error||!data?.session)goLogin();else{window.zmaxUser=data.session.user;addGlobalMenu();}
  }).catch(goLogin);
  client.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_OUT'||!session)goLogin();
    else if(session.user){window.zmaxUser=session.user;addGlobalMenu();}
  });
  const links=[['خانه','index.html'],['سیگنال‌ها','signals.html'],['نقشه حرارتی','heatmap.html'],['داشبورد بازار','market-dashboard.html'],['چارت آنلاین','chart.html'],['استراتژی‌ها','strategies.html'],['واچ‌لیست','watchlist.html'],['تقویم اقتصادی','economic-calendar.html'],['آزمایشگاه بک‌تست','backtest-lab.html'],['هشدارها','alerts.html'],['مدیریت ریسک','risk-management.html'],['معاملات دمو','demo-trading.html'],['ژورنال معاملاتی','journal.html'],['آکادمی آموزش','academy.html']];
  function addGlobalMenu(){
    if(document.getElementById('zmaxAccountMenuLink'))return;
    const nav=document.getElementById('mainNav');
    if(nav){const a=document.createElement('a');a.id='zmaxAccountMenuLink';a.href='account.html';a.textContent='حساب کاربری';nav.appendChild(a);return;}
    const style=document.createElement('style');
    style.textContent='#zmaxGlobalMenu{position:fixed;z-index:11000;top:14px;left:14px;direction:rtl;font-family:Vazirmatn,sans-serif}#zmaxGlobalMenuBtn{width:43px;height:43px;border:1px solid #c5a45b88;border-radius:10px;background:#0a192b;color:#f2d99c;font-size:23px;cursor:pointer;box-shadow:0 6px 20px #0005}#zmaxGlobalMenuPanel{position:absolute;top:50px;left:0;width:260px;max-width:calc(100vw - 28px);max-height:75vh;overflow:auto;padding:9px;border:1px solid #c5a45b66;border-radius:12px;background:#0b1727;box-shadow:0 15px 40px #0009}#zmaxGlobalMenuPanel[hidden]{display:none}#zmaxGlobalMenuPanel a{display:block;padding:10px 12px;color:#e8edf5;text-decoration:none;font-size:12px;border-bottom:1px solid #ffffff12}#zmaxGlobalMenuPanel a:last-child{border:0;color:#f0d28b;font-weight:800}';
    document.head.appendChild(style);
    const wrap=document.createElement('div');wrap.id='zmaxGlobalMenu';
    const button=document.createElement('button');button.id='zmaxGlobalMenuBtn';button.type='button';button.textContent='☰';button.setAttribute('aria-label','باز کردن منوی سایت');button.setAttribute('aria-expanded','false');
    const panel=document.createElement('nav');panel.id='zmaxGlobalMenuPanel';panel.hidden=true;
    links.forEach(([label,url])=>{const a=document.createElement('a');a.href=url;a.textContent=label;panel.appendChild(a);});
    const account=document.createElement('a');account.id='zmaxAccountMenuLink';account.href='account.html';account.textContent='حساب کاربری';panel.appendChild(account);
    button.addEventListener('click',()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));});
    document.addEventListener('click',e=>{if(!wrap.contains(e.target)){panel.hidden=true;button.setAttribute('aria-expanded','false');}});
    wrap.append(button,panel);document.body.appendChild(wrap);
  }
})();