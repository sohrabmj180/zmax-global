import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://nkeqagtgxcmturwjcpxk.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_eqUvm0iq-xqPOydYCX6hUg_mE0qnd1p';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = id => document.getElementById(id);
let isSignUp = false;
let currentUser = null;
let currentImageUrl = null;

function message(id, text, isError = false) {
  const el = $(id);
  el.textContent = text || '';
  el.classList.toggle('error', isError);
}
function showApp(user) {
  currentUser = user;
  $('authCard').classList.add('hidden');
  $('journalApp').classList.remove('hidden');
  $('userEmail').textContent = user.email || '';
  loadTrades();
  loadVipStatus();
}

async function loadVipStatus(){
  const statusEl=$('vipStatusText'),expiryEl=$('vipExpiryText');
  if(!statusEl)return;
  statusEl.textContent='در حال بررسی وضعیت اشتراک...';
  expiryEl.textContent='';
  const {data,error}=await supabase.rpc('my_vip_status');
  if(error){
    statusEl.textContent='سامانه اشتراک VIP هنوز راه‌اندازی نشده است.';
    return;
  }
  if(data?.is_active){
    statusEl.textContent='اشتراک VIP شما فعال است.';
    statusEl.classList.add('vip-active-text');
    expiryEl.textContent=data.expires_at?'اعتبار تا: '+formatDate(data.expires_at):'';
  }else{
    statusEl.textContent='در حال حاضر اشتراک VIP فعالی برای این حساب ثبت نشده است.';
    statusEl.classList.remove('vip-active-text');
    expiryEl.textContent='برای دریافت اشتراک با پشتیبانی ZMAX در ارتباط باش.';
  }
}

function showAuth() {
  currentUser = null;
  $('journalApp').classList.add('hidden');
  $('authCard').classList.remove('hidden');
}
function setAuthMode() {
  $('authTitle').textContent = isSignUp ? 'ساخت حساب کاربری' : 'ورود به حساب کاربری';
  $('authSubmit').textContent = isSignUp ? 'ثبت‌نام' : 'ورود';
  $('authSwitch').textContent = isSignUp ? 'قبلاً حساب ساخته‌ای؟ وارد شو' : 'حساب نداری؟ ثبت‌نام کن';
  $('authPassword').autocomplete = isSignUp ? 'new-password' : 'current-password';
}
$('authSwitch').addEventListener('click', () => {
  isSignUp = !isSignUp;
  setAuthMode();
  message('authMessage', '');
});
$('authForm').addEventListener('submit', async event => {
  event.preventDefault();
  const email = $('authEmail').value.trim();
  const password = $('authPassword').value;
  $('authSubmit').disabled = true;
  message('authMessage', isSignUp ? 'در حال ساخت حساب...' : 'در حال ورود...');
  try {
    const result = isSignUp
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href.split('#')[0] } })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (isSignUp && !result.data.session) {
      message('authMessage', 'حساب ساخته شد. اگر تأیید ایمیل فعال باشد، لینک تأیید را از ایمیلت باز کن؛ سپس به همین صفحه برگرد و وارد شو.');
    } else if (result.data.user) {
      message('authMessage', '');
      showApp(result.data.user);
    }
  } catch (error) {
    message('authMessage', error.message || 'ورود یا ثبت‌نام ناموفق بود.', true);
  } finally {
    $('authSubmit').disabled = false;
  }
});
$('signOut').addEventListener('click', async () => {
  await supabase.auth.signOut();
  showAuth();
});
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) showApp(session.user);
  else if (!currentUser) showAuth();
});

function getChecked(name) {
  return [...document.querySelectorAll('input[name="' + name + '"]:checked')].map(el => el.value);
}
function numeric(id) {
  const value = $(id).value.trim();
  return value === '' ? null : Number(value);
}
function clearPreview() {
  if (currentImageUrl) URL.revokeObjectURL(currentImageUrl);
  currentImageUrl = null;
  $('imagePreview').replaceChildren();
}
$('tradeImage').addEventListener('change', () => {
  clearPreview();
  const file = $('tradeImage').files[0];
  if (!file) return;
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    message('tradeMessage', 'فقط JPG، PNG یا WEBP تا حجم ۵ مگابایت مجاز است.', true);
    $('tradeImage').value = '';
    return;
  }
  currentImageUrl = URL.createObjectURL(file);
  const img = document.createElement('img');
  img.src = currentImageUrl;
  img.alt = 'پیش‌نمایش تصویر معامله';
  $('imagePreview').append(img);
});
$('resetTrade').addEventListener('click', () => {
  setTimeout(() => { clearPreview(); message('tradeMessage',''); }, 0);
});
async function uploadTradeImage(file) {
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = currentUser.id + '/' + crypto.randomUUID() + '.' + ext;
  const { error } = await supabase.storage.from('journal-images').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}
$('tradeForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser) return;
  const symbol = $('symbol').value.trim().toUpperCase();
  if (!symbol) return;
  const file = $('tradeImage').files[0];
  if (file && (file.size > 5 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type))) {
    message('tradeMessage', 'فرمت یا حجم تصویر مجاز نیست.', true);
    return;
  }
  $('saveTrade').disabled = true;
  message('tradeMessage', 'در حال ذخیره معامله...');
  let imagePath = null;
  try {
    if (file) imagePath = await uploadTradeImage(file);
    const payload = {
      user_id: currentUser.id,
      symbol,
      direction: $('direction').value || null,
      entry_price: numeric('entryPrice'),
      exit_price: numeric('exitPrice'),
      stop_loss: numeric('stopLoss'),
      take_profit: numeric('takeProfit'),
      lot_size: numeric('lotSize'),
      risk_percent: numeric('riskPercent'),
      result: $('result').value,
      profit_loss: numeric('profitLoss'),
      strategy: $('strategy').value.trim() || null,
      before_trade: $('beforeTrade').value.trim() || null,
      after_trade: $('afterTrade').value.trim() || null,
      emotions: getChecked('emotion'),
      mistakes: getChecked('mistake'),
      lesson: $('lesson').value.trim() || null,
      notes: $('notes').value.trim() || null,
      image_path: imagePath,
      trade_date: $('tradeDate').value ? new Date($('tradeDate').value).toISOString() : new Date().toISOString()
    };
    const { error } = await supabase.from('trade_journals').insert(payload);
    if (error) throw error;
    $('tradeForm').reset();
    clearPreview();
    message('tradeMessage', 'معامله با موفقیت ذخیره شد.');
    await loadTrades();
  } catch (error) {
    message('tradeMessage', error.message || 'ذخیره معامله ناموفق بود.', true);
  } finally {
    $('saveTrade').disabled = false;
  }
});

function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('fa-IR', { dateStyle: 'medium', timeStyle: 'short' });
}
async function loadTrades() {
  if (!currentUser) return;
  $('tradeList').textContent = 'در حال دریافت معاملات...';
  const { data, error } = await supabase.from('trade_journals').select('*').order('trade_date', { ascending: false });
  if (error) {
    $('tradeList').textContent = 'خطا در دریافت اطلاعات: ' + error.message;
    return;
  }
  const trades = data || [];
  const wins = trades.filter(t => t.result === 'سود').length;
  const losses = trades.filter(t => t.result === 'ضرر').length;
  $('statTotal').textContent = trades.length.toLocaleString('fa-IR');
  $('statWins').textContent = wins.toLocaleString('fa-IR');
  $('statLosses').textContent = losses.toLocaleString('fa-IR');
  $('statRate').textContent = (wins + losses ? Math.round(wins / (wins + losses) * 100) : 0).toLocaleString('fa-IR') + '٪';
  const list = $('tradeList');
  list.replaceChildren();
  if (!trades.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'هنوز معامله‌ای ثبت نکرده‌ای. اولین معامله‌ات را از فرم بالا ثبت کن.';
    list.append(empty);
    return;
  }
  for (const trade of trades) {
    const card = document.createElement('article');
    card.className = 'trade-item';
    const top = document.createElement('div');
    top.className = 'trade-top';
    const title = document.createElement('strong');
    title.textContent = trade.symbol + (trade.direction ? ' · ' + trade.direction : '');
    const result = document.createElement('span');
    result.className = 'trade-meta';
    result.textContent = trade.result || '—';
    top.append(title, result);
    const meta = document.createElement('div');
    meta.className = 'trade-meta';
    meta.textContent = formatDate(trade.trade_date) + (trade.strategy ? ' · ' + trade.strategy : '');
    const details = document.createElement('div');
    details.className = 'trade-details';
    [['ورود',trade.entry_price],['خروج',trade.exit_price],['SL',trade.stop_loss],['TP',trade.take_profit],['سود/زیان',trade.profit_loss]].forEach(([label,value]) => {
      if (value !== null && value !== undefined) {
        const chip = document.createElement('span');
        chip.textContent = label + ': ' + value;
        details.append(chip);
      }
    });
    card.append(top, meta, details);
    if (trade.before_trade || trade.after_trade || trade.lesson || trade.notes) {
      const extra = document.createElement('p');
      extra.className = 'trade-meta';
      extra.textContent = [trade.before_trade, trade.after_trade, trade.lesson, trade.notes].filter(Boolean).join(' · ');
      card.append(extra);
    }
    if (trade.emotions?.length || trade.mistakes?.length) {
      const tags = document.createElement('p');
      tags.className = 'trade-meta';
      tags.textContent = [...(trade.emotions || []), ...(trade.mistakes || [])].join(' · ');
      card.append(tags);
    }
    if (trade.image_path) {
      const { data: signed } = await supabase.storage.from('journal-images').createSignedUrl(trade.image_path, 3600);
      if (signed?.signedUrl) {
        const img = document.createElement('img');
        img.className = 'trade-image';
        img.src = signed.signedUrl;
        img.alt = 'تصویر معامله ' + trade.symbol;
        card.append(img);
      }
    }
    const actions = document.createElement('div');
    actions.className = 'trade-actions';
    const del = document.createElement('button');
    del.className = 'danger-btn';
    del.type = 'button';
    del.textContent = 'حذف معامله';
    del.addEventListener('click', async () => {
      if (!confirm('این معامله برای همیشه حذف شود؟')) return;
      const { error: deleteError } = await supabase.from('trade_journals').delete().eq('id', trade.id);
      if (deleteError) {
        alert('حذف انجام نشد: ' + deleteError.message);
        return;
      }
      if (trade.image_path) await supabase.storage.from('journal-images').remove([trade.image_path]);
      loadTrades();
    });
    actions.append(del);
    card.append(actions);
    list.append(card);
  }
}
$('refreshTrades').addEventListener('click', loadTrades);

const { data: sessionData } = await supabase.auth.getSession();
if (sessionData.session?.user) showApp(sessionData.session.user);
else showAuth();
setAuthMode();
