(() => {
  const SUPABASE_URL = 'https://nkeqagtgxcmturwjcpxk.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_eqUvm0iq-xqPOydYCX6hUg_mE0qnd1p';
  const LOGIN_PAGE = 'login.html';
  const page = location.pathname.split('/').pop() || 'index.html';
  if (page === LOGIN_PAGE || page === 'admin.html') return;
  const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);
  if (!client) {
    location.replace(LOGIN_PAGE + '?next=' + encodeURIComponent(page + location.search + location.hash));
    return;
  }
  window.zmaxSupabase = client;
  const goLogin = () => location.replace(LOGIN_PAGE + '?next=' + encodeURIComponent(page + location.search + location.hash));
  client.auth.getSession().then(({ data, error }) => {
    if (error || !data?.session) goLogin();
    else addAccountControl(data.session.user);
  }).catch(goLogin);
  client.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session) goLogin();
    else if (session.user) addAccountControl(session.user);
  });
  function addAccountControl(user) {
    if (document.getElementById('zmaxAccountControl')) return;
    const meta = user.user_metadata || {};
    const firstName = String(meta.first_name || '').trim();
    const lastName = String(meta.last_name || '').trim();
    const style = document.createElement('style');
    style.textContent = `
      #zmaxAccountControl{position:fixed;z-index:10000;left:12px;top:50%;transform:translateY(-50%);direction:rtl;font-family:Vazirmatn,sans-serif}
      #zmaxAccountToggle{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 9px;border:1px solid #c5a45b88;border-radius:14px;background:#0a192b;color:#f4dca5;box-shadow:0 8px 28px #0006;cursor:pointer;font:600 11px Vazirmatn,sans-serif}
      #zmaxAccountToggle .zmax-user-icon{width:28px;height:28px;border:1px solid #c5a45b88;border-radius:50%;display:grid;place-items:center;font-size:15px}
      #zmaxAccountToggle .zmax-account-label{writing-mode:vertical-rl;letter-spacing:.3px}
      #zmaxAccountPanel{position:fixed;left:62px;top:50%;transform:translateY(-50%);width:min(280px,calc(100vw - 86px));padding:17px;border:1px solid #c5a45b66;border-radius:15px;background:#0b1727;color:#edf2f7;box-shadow:0 18px 55px #0009;direction:rtl}
      #zmaxAccountPanel[hidden]{display:none}
      #zmaxAccountPanel .zmax-panel-title{font-size:14px;font-weight:800;color:#e3c477;margin-bottom:12px}
      #zmaxAccountPanel .zmax-profile-row{padding:9px 0;border-bottom:1px solid #ffffff14}
      #zmaxAccountPanel .zmax-profile-row small{display:block;color:#91a0b5;font-size:10px;margin-bottom:3px}
      #zmaxAccountPanel .zmax-profile-row b{display:block;color:#f4f6fa;font-size:12px;overflow-wrap:anywhere}
      #zmaxAccountPanel .zmax-logout{width:100%;margin-top:14px;padding:10px;border:0;border-radius:9px;background:#a94444;color:#fff;font:700 12px Vazirmatn,sans-serif;cursor:pointer}
      #zmaxAccountPanel .zmax-logout:disabled{opacity:.6}
      @media(max-width:600px){#zmaxAccountControl{left:8px}#zmaxAccountToggle{padding:10px 7px}#zmaxAccountPanel{left:53px;width:min(260px,calc(100vw - 70px))}}
    `;
    document.head.appendChild(style);
    const wrap=document.createElement('aside');wrap.id='zmaxAccountControl';
    const toggle=document.createElement('button');toggle.id='zmaxAccountToggle';toggle.type='button';
    toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','zmaxAccountPanel');
    toggle.innerHTML='<span class="zmax-user-icon">♙</span><span class="zmax-account-label">حساب کاربری</span>';
    const panel=document.createElement('section');panel.id='zmaxAccountPanel';panel.hidden=true;
    const row=(label,value)=>{const item=document.createElement('div');item.className='zmax-profile-row';const small=document.createElement('small');small.textContent=label;const bold=document.createElement('b');bold.textContent=value||'ثبت نشده';item.append(small,bold);return item;};
    const title=document.createElement('div');title.className='zmax-panel-title';title.textContent='اطلاعات حساب کاربری';
    const logout=document.createElement('button');logout.className='zmax-logout';logout.type='button';logout.textContent='خروج از حساب کاربری';
    logout.addEventListener('click',async()=>{logout.disabled=true;logout.textContent='در حال خروج...';const {error}=await client.auth.signOut();if(error){logout.disabled=false;logout.textContent='خطا در خروج؛ دوباره تلاش کن';}else location.replace(LOGIN_PAGE);});
    const firstRow=row('نام',firstName),lastRow=row('نام خانوادگی',lastName);
    panel.append(title,firstRow,lastRow,row('ایمیل',user.email));
    if(!firstName || !lastName){
      const edit=document.createElement('div');edit.style.marginTop='12px';
      const hint=document.createElement('small');hint.textContent='برای تکمیل پروفایل، نام و نام خانوادگی را وارد کن.';hint.style.cssText='display:block;color:#d9bd7a;font-size:10px;margin-bottom:7px';
      const firstInput=document.createElement('input');firstInput.type='text';firstInput.placeholder='نام';firstInput.value=firstName;firstInput.autocomplete='given-name';
      const lastInput=document.createElement('input');lastInput.type='text';lastInput.placeholder='نام خانوادگی';lastInput.value=lastName;lastInput.autocomplete='family-name';
      [firstInput,lastInput].forEach(input=>input.style.cssText='display:block;width:100%;margin:6px 0;padding:9px;border:1px solid #34465d;border-radius:8px;background:#071321;color:#fff;font:12px Vazirmatn,sans-serif');
      const save=document.createElement('button');save.type='button';save.textContent='ذخیره نام و نام خانوادگی';save.style.cssText='width:100%;margin-top:5px;padding:9px;border:0;border-radius:8px;background:#c5a45b;color:#101827;font:700 11px Vazirmatn,sans-serif';
      save.addEventListener('click',async()=>{
        const f=firstInput.value.trim(),l=lastInput.value.trim();
        if(!f||!l){hint.textContent='هر دو فیلد نام و نام خانوادگی را تکمیل کن.';return;}
        save.disabled=true;save.textContent='در حال ذخیره...';
        const {data,error}=await client.auth.updateUser({data:{first_name:f,last_name:l,full_name:(f+' '+l).trim()}});
        if(error){hint.textContent='ذخیره انجام نشد: '+error.message;save.disabled=false;save.textContent='ذخیره نام و نام خانوادگی';return;}
        firstRow.querySelector('b').textContent=f;lastRow.querySelector('b').textContent=l;
        edit.remove();
      });
      edit.append(hint,firstInput,lastInput,save);panel.append(edit);
    }
    panel.append(logout);
    toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));});
    document.addEventListener('click',event=>{if(!wrap.contains(event.target)){panel.hidden=true;toggle.setAttribute('aria-expanded','false');}});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'){panel.hidden=true;toggle.setAttribute('aria-expanded','false');}});
    wrap.append(toggle,panel);document.body.appendChild(wrap);
  }
})();
