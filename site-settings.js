import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://nkeqagtgxcmturwjcpxk.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_eqUvm0iq-xqPOydYCX6hUg_mE0qnd1p';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

function safeHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function addStyles() {
  if (document.getElementById('zmax-public-settings-style')) return;
  const style = document.createElement('style');
  style.id = 'zmax-public-settings-style';
  style.textContent = `
    .zmax-announcement{display:none;position:relative;z-index:20;padding:11px 16px;text-align:center;background:linear-gradient(90deg,#172b47,#243c5b);color:#fff;border-bottom:1px solid rgba(231,189,103,.35);font-size:13px;line-height:1.9}
    .zmax-announcement.is-visible{display:block}.zmax-announcement-inner{max-width:1180px;margin:auto}.zmax-announcement strong{color:#e7bd67;margin-left:6px}
    .zmax-contact-links{position:fixed;z-index:50;bottom:18px;left:16px;display:flex;gap:8px;flex-wrap:wrap}
    .zmax-contact-links a{display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:8px 13px;border:1px solid rgba(231,189,103,.5);border-radius:24px;background:#0b1a2e;color:#f4f5f8;text-decoration:none;font-family:inherit;font-size:11px;font-weight:600;line-height:1.5;box-shadow:0 6px 22px #0005}
    .zmax-contact-links a:hover{background:#19304d;border-color:#e7bd67}
    @media(max-width:600px){.zmax-announcement{font-size:11px;padding:9px 12px}.zmax-contact-links{left:10px;bottom:10px;gap:6px}.zmax-contact-links a{font-size:10px;padding:7px 10px;min-height:34px}}
  `;
  document.head.appendChild(style);
}

function renderSettings(settings) {
  addStyles();
  const header = document.querySelector('header');
  if (settings.announcement_enabled && settings.announcement_text) {
    const banner = document.createElement('aside');
    banner.className = 'zmax-announcement is-visible';
    banner.setAttribute('role', 'status');
    const inner = document.createElement('div');
    inner.className = 'zmax-announcement-inner';
    const label = document.createElement('strong');
    label.textContent = 'اطلاعیه ZMAX:';
    const message = document.createElement('span');
    message.textContent = settings.announcement_text;
    inner.append(label, message);
    banner.appendChild(inner);
    if (header) header.insertAdjacentElement('afterend', banner);
    else document.body.prepend(banner);
  }

  const links = [];
  const telegram = safeHttps(settings.telegram_url);
  const support = safeHttps(settings.support_url);
  if (telegram) links.push({ href: telegram, label: 'کانال تلگرام ↗' });
  if (support) links.push({ href: support, label: 'پشتیبانی ↗' });
  if (links.length) {
    const nav = document.createElement('nav');
    nav.className = 'zmax-contact-links';
    nav.setAttribute('aria-label', 'راه‌های ارتباطی ZMAX');
    links.forEach(item => {
      const a = document.createElement('a');
      a.href = item.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = item.label;
      nav.appendChild(a);
    });
    document.body.appendChild(nav);
  }
}

async function init() {
  try {
    const { data, error } = await supabase.rpc('public_get_site_settings');
    if (error) throw error;
    if (data && typeof data === 'object') renderSettings(data);
  } catch (error) {
    console.info('ZMAX public settings are not available yet.', error.message);
  }
}
init();
