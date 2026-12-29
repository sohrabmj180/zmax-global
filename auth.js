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
    const style = document.createElement('style');
    style.textContent = '#zmaxAccountControl{position:fixed;z-index:9998;left:14px;bottom:14px;display:flex;align-items:center;gap:9px;padding:8px 11px;border:1px solid #c5a45b66;border-radius:999px;background:#081321ed;color:#f5f0e5;font:12px Vazirmatn, sans-serif;box-shadow:0 8px 28px #0005;direction:rtl}#zmaxAccountControl span{max-width:145px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#zmaxAccountControl button{border:0;border-radius:999px;padding:6px 10px;background:#c5a45b;color:#111827;font:700 11px Vazirmatn,sans-serif}';
    document.head.appendChild(style);
    const wrap = document.createElement('div');
    wrap.id = 'zmaxAccountControl';
    const label = document.createElement('span');
    label.textContent = user.email || 'حساب کاربری';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'خروج';
    button.addEventListener('click', async () => {
      button.disabled = true;
      const { error } = await client.auth.signOut();
      if (error) { button.disabled = false; button.textContent = 'خطا'; }
      else location.replace(LOGIN_PAGE);
    });
    wrap.append(label, button);
    document.body.appendChild(wrap);
  }
})();