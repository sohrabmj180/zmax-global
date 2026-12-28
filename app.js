
const $ = (id) => document.getElementById(id);

const nav = $('mainNav');
$('menuToggle').addEventListener('click', () => nav.classList.toggle('open'));
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
$('year').textContent = new Date().getFullYear();

const chartGroups = {
  forex: [
    ['EURUSD','یورو / دلار','FX:EURUSD'],['GBPUSD','پوند / دلار','FX:GBPUSD'],
    ['USDJPY','دلار / ین','FX:USDJPY'],['USDCHF','دلار / فرانک','FX:USDCHF'],
    ['USDCAD','دلار / دلار کانادا','FX:USDCAD'],['AUDUSD','دلار استرالیا / دلار','FX:AUDUSD'],
    ['NZDUSD','دلار نیوزیلند / دلار','FX:NZDUSD'],['EURGBP','یورو / پوند','FX:EURGBP'],
    ['EURJPY','یورو / ین','FX:EURJPY'],['EURCHF','یورو / فرانک','FX:EURCHF'],
    ['EURAUD','یورو / دلار استرالیا','FX:EURAUD'],['EURCAD','یورو / دلار کانادا','FX:EURCAD'],
    ['GBPJPY','پوند / ین','FX:GBPJPY'],['GBPCHF','پوند / فرانک','FX:GBPCHF'],
    ['GBPAUD','پوند / دلار استرالیا','FX:GBPAUD'],['GBPCAD','پوند / دلار کانادا','FX:GBPCAD'],
    ['AUDJPY','دلار استرالیا / ین','FX:AUDJPY'],['AUDCAD','دلار استرالیا / دلار کانادا','FX:AUDCAD'],
    ['AUDNZD','دلار استرالیا / دلار نیوزیلند','FX:AUDNZD'],['CADJPY','دلار کانادا / ین','FX:CADJPY'],
    ['CHFJPY','فرانک / ین','FX:CHFJPY'],['NZDJPY','دلار نیوزیلند / ین','FX:NZDJPY']
  ],
  metals: [['XAUUSD','طلای جهانی','OANDA:XAUUSD'],['XAGUSD','انس نقره','OANDA:XAGUSD']],
  crypto: [
    ['BTCUSDT','بیت‌کوین','BINANCE:BTCUSDT'],['ETHUSDT','اتریوم','BINANCE:ETHUSDT'],
    ['ZECUSDT','زی‌کش','BINANCE:ZECUSDT'],['BNBUSDT','بایننس‌کوین','BINANCE:BNBUSDT'],
    ['SOLUSDT','سولانا','BINANCE:SOLUSDT'],['XRPUSDT','ریپل','BINANCE:XRPUSDT'],
    ['ADAUSDT','کاردانو','BINANCE:ADAUSDT'],['DOGEUSDT','دوج‌کوین','BINANCE:DOGEUSDT'],
    ['TRXUSDT','ترون','BINANCE:TRXUSDT'],['LTCUSDT','لایت‌کوین','BINANCE:LTCUSDT'],
    ['BCHUSDT','بیت‌کوین‌کش','BINANCE:BCHUSDT'],['TONUSDT','تون‌کوین','BINANCE:TONUSDT']
  ],
  bourse: [
    ['NASDAQ100','نزدک ۱۰۰','TVC:NDX'],['DOWJONES','داوجونز ۳۰','TVC:DJI'],
    ['SP500','اس‌اندپی ۵۰۰','TVC:SPX'],
    ['AAPL','اپل','NASDAQ:AAPL'],['MSFT','مایکروسافت','NASDAQ:MSFT'],
    ['NVDA','انویدیا','NASDAQ:NVDA'],['AMZN','آمازون','NASDAQ:AMZN'],
    ['GOOGL','آلفابت (گوگل)','NASDAQ:GOOGL'],['META','متا','NASDAQ:META'],
    ['TSLA','تسلا','NASDAQ:TSLA'],['AVGO','برودکام','NASDAQ:AVGO'],
    ['JPM','جی‌پی مورگان','NYSE:JPM'],['WMT','والمارت','NASDAQ:WMT'],
    ['NFLX','نتفلیکس','NASDAQ:NFLX'],['AMD','ای‌ام‌دی','NASDAQ:AMD']
  ]
};

let activeGroup = 'forex';
let activeSymbol = 'FX:EURUSD';

function loadChart(symbol) {
  activeSymbol = symbol;
  const host = $('tradingview_chart');
  host.innerHTML = '';
  if (window.TradingView) {
    new TradingView.widget({
      autosize: true, symbol, interval: '60', timezone: 'Etc/UTC',
      theme: 'dark', style: '1', locale: 'en', enable_publishing: false,
      allow_symbol_change: true, hide_side_toolbar: false, withdateranges: true,
      details: true, hotlist: true, calendar: false, container_id: 'tradingview_chart'
    });
  } else {
    host.innerHTML = '<div class="chart-fallback">TradingView بارگذاری نشد. اتصال اینترنت را بررسی کنید.</div>';
  }
}

function chooseChartSymbol(symbol) {
  const item = chartGroups[activeGroup].find(x => x[2] === symbol) || chartGroups[activeGroup][0];
  if (!item) return;
  activeSymbol = item[2];
  $('symbolSelect').value = activeSymbol;
  loadChart(activeSymbol);
}

function renderChartGroup(group) {
  if (!chartGroups[group]) return;
  activeGroup = group;
  document.querySelectorAll('.chart-market-tab').forEach(tab => {
    const active = tab.dataset.chartGroup === group;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  const grid = $('chartSymbolGrid');
  const select = $('symbolSelect');
  if (grid) grid.innerHTML = '';
  select.innerHTML = '';
  chartGroups[group].forEach(item => {
    const option = document.createElement('option');
    option.value = item[2];
    option.textContent = item[1] + ' · ' + item[0];
    select.appendChild(option);
  });
  const preferred = chartGroups[group].some(x => x[2] === activeSymbol)
    ? activeSymbol : chartGroups[group][0][2];
  chooseChartSymbol(preferred);
}

document.querySelectorAll('.chart-market-tab').forEach(tab => {
  tab.addEventListener('click', () => renderChartGroup(tab.dataset.chartGroup));
});
$('symbolSelect').addEventListener('change', event => chooseChartSymbol(event.target.value));
renderChartGroup('forex');

async function loadMarketQuotes() {
  const status = $('marketDataStatus');
  try {
    const response = await fetch('https://nerkhara.com/api/v1/latest.json?v=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const payload = await response.json();
    const byId = new Map((Array.isArray(payload.items) ? payload.items : []).map(item => [item.id, item]));
    ['xau','gold-18k','usdt','btc','brent','xag'].forEach(id => {
      const item = byId.get(id);
      const card = document.querySelector('[data-market-id="' + id + '"]');
      if (!card) return;
      if (!item || item.price == null || item.stale) {
        card.classList.add('is-stale');
        card.querySelector('[data-price]').textContent = item && item.price != null ? 'داده قدیمی' : 'فعلاً ناموجود';
        card.querySelector('[data-time]').textContent = item && item.updated_utc ? formatMarketTime(item.updated_utc) : 'دریافت ناموفق';
        return;
      }
      card.classList.remove('is-stale');
      const price = Number(item.price);
      card.querySelector('[data-price]').textContent = Number.isFinite(price)
        ? price.toLocaleString('en-US', { maximumFractionDigits: item.unit === 'IRT' ? 0 : 2 }) : '—';
      card.querySelector('[data-unit]').textContent = item.unit === 'IRT'
        ? (id === 'gold-18k' ? 'تومان / گرم' : 'تومان')
        : (id === 'xau' || id === 'xag' ? 'دلار / اونس' : id === 'brent' ? 'دلار / بشکه' : item.unit);
      const change = card.querySelector('[data-change]');
      if (item.change_pct == null || !Number.isFinite(Number(item.change_pct))) {
        change.textContent = '—';
        change.className = 'live-market-change neutral';
      } else {
        const pct = Number(item.change_pct);
        change.textContent = (pct > 0 ? '+' : '') + pct.toFixed(2) + '%';
        change.className = 'live-market-change ' + (pct > 0 ? 'up' : pct < 0 ? 'down' : 'neutral');
      }
      card.querySelector('[data-time]').textContent = 'به‌روزرسانی: ' + formatMarketTime(item.updated_utc || payload.generated_utc);
    });
    const generated = payload.generated_utc ? formatMarketTime(payload.generated_utc) : '';
    status.innerHTML = '<i class="live-dot"></i> داده‌ها دریافت شد' + (generated ? ' · آخرین دریافت: ' + generated : '');
  } catch (error) {
    status.textContent = 'اتصال به منبع قیمت برقرار نشد؛ کمی بعد دوباره تلاش می‌کنیم.';
  }
}

function formatMarketTime(value) {
  if (!value) return '—';
  const normalized = /Z$|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z';
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' });
}

loadMarketQuotes();
setInterval(loadMarketQuotes, 60000);

function loadWatchlist() {
  const items = JSON.parse(localStorage.getItem('zmax_watchlist') || '["XAUUSD","BTCUSDT"]');
  $('watchList').innerHTML = '';

  items.forEach(item => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = item;

    const del = document.createElement('button');
    del.textContent = '×';
    del.setAttribute('aria-label', 'حذف ' + item);

    del.addEventListener('click', () => {
      saveWatchlist(items.filter(x => x !== item));
    });

    li.append(name, del);
    $('watchList').appendChild(li);
  });
}

function saveWatchlist(items) {
  localStorage.setItem('zmax_watchlist', JSON.stringify(items));
  loadWatchlist();
}

$('addWatch').addEventListener('click', () => {
  const val = $('watchInput').value.trim().toUpperCase().replace(/[^A-Z0-9._-]/g, '');
  if (!val) return;

  const items = JSON.parse(localStorage.getItem('zmax_watchlist') || '["XAUUSD","BTCUSDT"]');

  if (!items.includes(val)) saveWatchlist([...items, val]);
  $('watchInput').value = '';
});

$('watchInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('addWatch').click();
});

loadWatchlist();

$('openJournal').addEventListener('click', () =>
  $('journalPanel').classList.remove('hidden')
);

$('closeJournal').addEventListener('click', () =>
  $('journalPanel').classList.add('hidden')
);

function renderTrades() {
  const trades = JSON.parse(localStorage.getItem('zmax_trades') || '[]');
  $('tradeHistory').innerHTML = trades.length ? '' : '<p>هنوز معامله‌ای ثبت نشده است.</p>';

  trades.forEach(t => {
    const row = document.createElement('div');
    row.className = 'trade-item';
    row.textContent = `${t.date} · ${t.symbol} · ${t.result} · ${t.note}`;
    $('tradeHistory').appendChild(row);
  });
}

$('saveTrade').addEventListener('click', () => {
  const symbol = $('tradeSymbol').value.trim().toUpperCase();

  if (!symbol) {
    $('tradeSymbol').focus();
    return;
  }

  const trades = JSON.parse(localStorage.getItem('zmax_trades') || '[]');

  trades.unshift({
    symbol,
    result: $('tradeResult').value,
    note: $('tradeNote').value.trim(),
    date: new Date().toLocaleDateString('fa-IR')
  });

  localStorage.setItem('zmax_trades', JSON.stringify(trades.slice(0, 50)));

  $('tradeSymbol').value = '';
  $('tradeNote').value = '';
  renderTrades();
});

renderTrades();

function calcRisk() {
  const capital = Math.max(0, Number($('capital').value) || 0);
  const pct = Math.min(100, Math.max(0, Number($('riskPercent').value) || 0));
  $('riskAmount').textContent = '$' + (capital * pct / 100).toFixed(2);
}

$('capital').addEventListener('input', calcRisk);
$('riskPercent').addEventListener('input', calcRisk);


/* ==========================================================
   ZMAX READ-ONLY SIGNAL FEED
   Reads public output files from the original Gold-Signal bot.
   It never runs the strategy and never sends Telegram messages.
   ========================================================== */

(function initZmaxSignalFeed() {

  const BOT_ROOT = 'https://sohrabmj180.github.io/Gold-Signal/';
  const MAX_FRESH_MINUTES = 30;
  const REFRESH_MS = 60000;
  const GANN_LIVE_FROM = Date.parse('2026-12-26T00:00:00Z');

  const markets = [
    {
      key: 'gold',
      name: 'طلا',
      symbol: 'XAUUSD',
      signalFiles: [
        { file: 'signal.json', source: 'اردر نقدینگی', timeframe: 'M15' },
        { file: 'a2_gold_signal.json', source: 'الگوی A', timeframe: 'M5' }
      ],
      logFiles: ['liq_log.csv', 'a2_gold_log.csv'],
      errorFiles: ['error.json', 'error_a2_gold.json']
    },
    {
      key: 'us30',
      name: 'داوجونز',
      symbol: 'US30',
      signalFiles: [
        { file: 'a2_us30_signal.json', source: 'الگوی A', timeframe: 'M5' }
      ],
      logFiles: ['a2_us30_log.csv'],
      errorFiles: ['error_a2_us30.json']
    },
    {
      key: 'nas100',
      name: 'نزدک ۱۰۰',
      symbol: 'NASDAQ',
      signalFiles: [
        { file: 'a2_nas100_signal.json', source: 'الگوی A', timeframe: 'M5' }
      ],
      logFiles: ['a2_nas100_log.csv'],
      errorFiles: ['error_a2_nas100.json']
    },
    {
      key: 'brent',
      name: 'نفت برنت',
      symbol: 'UKOIL',
      signalFiles: [
        { file: 'gann_status.json', source: 'استراتژی گن', timeframe: 'M5', gann: true }
      ],
      logFiles: ['gann_trades.csv'],
      errorFiles: ['error_gann.json'],
      gann: true
    }
  ];

  const signalBody = document.getElementById('signalRows');
  const signalSection = document.getElementById('signals');

  if (!signalBody || !signalSection) return;

  const dashboard = document.createElement('div');
  dashboard.id = 'zmaxBotDashboard';
  dashboard.className = 'zmax-feed';

  const tableWrap = signalSection.querySelector('.table-wrap');

  if (tableWrap) {
    tableWrap.insertAdjacentElement('afterend', dashboard);
  } else {
    signalSection.appendChild(dashboard);
  }

  const style = document.createElement('style');

  style.textContent = [
    '.zmax-feed{margin-top:22px;color:var(--text)}',
    '.zmax-feed__head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:14px;flex-wrap:wrap}',
    '.zmax-feed__head h3{font-size:17px;margin:0;color:#f4f5f8}',
    '.zmax-feed__head p{font-size:10px;color:var(--muted);margin:3px 0 0}',
    '.zmax-feed__sync{font-size:10px;color:var(--muted)}',
    '.zmax-feed__grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}',
    '.zmax-feed__card{background:var(--bg2);border:1px solid var(--line);border-radius:4px;padding:15px;min-width:0}',
    '.zmax-feed__card.is-error{border-color:rgba(240,120,120,.45)}',
    '.zmax-feed__card.is-warn{border-color:rgba(231,189,103,.4)}',
    '.zmax-feed__card h4{font-size:13px;margin:0 0 8px}',
    '.zmax-feed__status{display:inline-block;font-size:9px;border-radius:3px;padding:3px 8px;background:#26354b;color:#c6d0df}',
    '.zmax-feed__status.ok{background:rgba(55,201,154,.12);color:var(--green)}',
    '.zmax-feed__status.error{background:rgba(240,120,120,.13);color:var(--red)}',
    '.zmax-feed__status.warn{background:rgba(231,189,103,.12);color:var(--gold)}',
    '.zmax-feed__metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:13px}',
    '.zmax-feed__metric{background:rgba(255,255,255,.035);padding:7px 4px;border-radius:3px;text-align:center}',
    '.zmax-feed__metric b{display:block;font:700 16px "DM Sans",sans-serif;color:#f4f5f8;direction:ltr}',
    '.zmax-feed__metric span{display:block;font-size:9px;color:var(--muted);white-space:nowrap}',
    '.zmax-feed__detail{font-size:10px;color:var(--muted);margin:10px 0 0;line-height:1.9;overflow-wrap:anywhere}',
    '.zmax-feed__detail strong{color:#dce2eb;font-weight:600}',
    '.zmax-feed__legend{font-size:10px;color:var(--muted);margin-top:12px;line-height:1.9}',
    '@media(max-width:900px){.zmax-feed__grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '@media(max-width:390px){.zmax-feed__grid{grid-template-columns:1fr}.zmax-feed__head h3{font-size:15px}}'
  ].join('');

  document.head.appendChild(style);

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(ch) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[ch];
    });
  }

  function getTime(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const n = value ? Date.parse(value) : NaN;
    return Number.isFinite(n) ? n : 0;
  }

  function formatDate(value) {
    const n = getTime(value);
    if (!n) return '—';

    return new Date(n).toLocaleString('fa-IR', {
      timeZone: 'Asia/Tehran',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatPrice(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';

    return n.toLocaleString('en-US', {
      maximumFractionDigits: 2
    });
  }

  // بررسی ساعت عادی معاملات نقدی بورس آمریکا
  function isUsCashMarketOpen() {
    const now = new Date();

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(now);

    const values = {};

    parts.forEach(part => {
      values[part.type] = part.value;
    });

    const weekday = values.weekday;
    const hour = Number(values.hour);
    const minute = Number(values.minute);

    const currentMinutes = hour * 60 + minute;

    const isWeekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday);

    const afterOpen = currentMinutes >= (9 * 60 + 30);
    const beforeClose = currentMinutes < (16 * 60);

    return isWeekday && afterOpen && beforeClose;
  }

  async function getJson(path) {
    try {
      const response = await fetch(
        BOT_ROOT + path + '?v=' + Date.now(),
        { cache: 'no-store' }
      );

      if (!response.ok) return null;

      return await response.json();
    } catch (_) {
      return null;
    }
  }

  async function getText(path) {
    try {
      const response = await fetch(
        BOT_ROOT + path + '?v=' + Date.now(),
        { cache: 'no-store' }
      );

      if (!response.ok) return '';

      return await response.text();
    } catch (_) {
      return '';
    }
  }

  function splitCsvLine(line) {
    const out = [];
    let value = '';
    let quoted = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];

      if (ch === '"' && quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } else if (ch === '"') {
        quoted = !quoted;
      } else if (ch === ',' && !quoted) {
        out.push(value);
        value = '';
      } else {
        value += ch;
      }
    }

    out.push(value);
    return out;
  }

  function parseCsv(text) {
    const lines = String(text || '')
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter(Boolean);

    if (lines.length < 2) return [];

    const headers = splitCsvLine(lines[0]).map(x => x.trim());

    return lines.slice(1).map(line => {
      const cells = splitCsvLine(line);
      const row = {};

      headers.forEach((h, i) => {
        row[h] = (cells[i] || '').trim();
      });

      return row;
    });
  }

  function normalizeGannRows(rows) {
    const byTrade = new Map();

    rows.forEach(row => {
      const id = row.trade;
      if (!id) return;

      if (!byTrade.has(id)) {
        byTrade.set(id, {
          created_utc: row.time_utc || '',
          side: row.side || '',
          status: '',
          tp_hit: 0,
          entry_time_utc: '',
          _state: ''
        });
      }

      const trade = byTrade.get(id);
      const hit = parseInt(row.tp_hit || '0', 10) || 0;

      if (hit > trade.tp_hit) trade.tp_hit = hit;
      if (row.event === 'ENTRY') trade.entry_time_utc = row.time_utc || '';

      trade._state = row.state || trade._state;

      if (
        getTime(row.time_utc) &&
        (!getTime(trade.created_utc) || getTime(row.time_utc) < getTime(trade.created_utc))
      ) {
        trade.created_utc = row.time_utc;
      }
    });

    return Array.from(byTrade.values())
      .filter(trade => getTime(trade.created_utc) >= GANN_LIVE_FROM)
      .map(trade => {
        const state = trade._state;

        if (state === 'STOP_LOSS') trade.status = 'SL';
        else if (state === 'CANCELLED' || state === 'INVALIDATED') trade.status = 'CANCELLED';
        else if (
          state === 'ACTIVE' ||
          state === 'WAITING_FOR_ENTRY' ||
          /^TP[1234]_HIT$/.test(state)
        ) {
          trade.status = 'OPEN';
        } else {
          trade.status = 'CLOSED';
        }

        delete trade._state;
        return trade;
      });
  }

  async function loadMarket(config) {

    const signalRequests = config.signalFiles.map(async item => ({
      config: item,
      data: await getJson(item.file)
    }));

    const logRequests = config.logFiles.map(async path => ({
      path,
      rows: parseCsv(await getText(path))
    }));

    const errorRequests = config.errorFiles.map(async path => ({
      path,
      data: await getJson(path)
    }));

    const results = await Promise.all([
      Promise.all(signalRequests),
      Promise.all(logRequests),
      Promise.all(errorRequests)
    ]);

    const signalDocs = results[0].filter(x => x.data);

    let logRows = results[1].flatMap(x => x.rows);

    const errors = results[2].filter(x => x.data);

    if (config.gann) {
      logRows = normalizeGannRows(logRows);
    }

    const latestSignalTime = signalDocs.reduce((latest, item) => {
      return Math.max(latest, getTime(item.data.generated_at));
    }, 0);

    const latestErrorTime = errors.reduce((latest, item) => {
      return Math.max(
        latest,
        getTime(item.data.time_utc || item.data.generated_at)
      );
    }, 0);

    const latestDoc = signalDocs.slice().sort((a, b) =>
      getTime(b.data.generated_at) - getTime(a.data.generated_at)
    )[0];

    const fresh =
      latestSignalTime > 0 &&
      (Date.now() - latestSignalTime) <= MAX_FRESH_MINUTES * 60000;

    const recentError =
      latestErrorTime > 0 &&
      latestErrorTime >= latestSignalTime;

    // بررسی وجود سیگنال معتبر و تازه
    const hasFreshActiveSignal = signalDocs.some(item => {
      const itemFresh =
        getTime(item.data.generated_at) > 0 &&
        (Date.now() - getTime(item.data.generated_at)) <= MAX_FRESH_MINUTES * 60000;

      if (!itemFresh) return false;

      return (item.data.signals || []).some(signal =>
        signal.status === 'ACTIVE' || signal.status === 'PENDING'
      );
    });

    let statusKey = 'ok';
    let statusLabel = 'متصل';
    let detail = '';

    const isUsIndex = config.key === 'us30' || config.key === 'nas100';

    // وضعیت ویژه نفت: حالت آزمایشی
    if (config.gann && latestDoc && latestDoc.data.mode !== 'LIVE') {

      statusKey = 'warn';
      statusLabel = 'حالت آزمایشی (Shadow)';

      detail =
        'این استراتژی هنوز در حالت آزمایشی است و سیگنال زنده برای نمایش عمومی محسوب نمی‌شود.';

    } else if (recentError) {

      statusKey = 'error';
      statusLabel = 'خطای منبع داده';

      const messages = errors
        .map(x => String(x.data.error || ''))
        .join(' ');

      if (/401|invalid api key/i.test(messages)) {
        detail = 'کلید دسترسی iTick نامعتبر است؛ اطلاعات قبلی این بازار به‌روز نشده است.';
      } else if (/no candles|returned no/i.test(messages)) {
        detail = 'منبع داده فعلاً کندل تازه‌ای برنگردانده است.';
      } else {
        detail =
          'اجرای اخیر ربات با خطا روبه‌رو شده است؛ داده‌های قدیمی نباید سیگنال زنده تلقی شوند.';
      }

    // برای شاخص‌ها، خارج از ساعت عادی بازار، بازار بسته است.
    } else if (isUsIndex && !isUsCashMarketOpen()) {

      statusKey = 'warn';
      statusLabel = 'بازار بسته';
      detail = 'بازار نقدی آمریکا در حال حاضر خارج از ساعت عادی معاملات است.';

    // اگر آخرین گزارش تازه ربات بازار را بسته اعلام کرده باشد.
    } else if (
      latestDoc &&
      fresh &&
      latestDoc.data.market_open === false
    ) {

      statusKey = 'warn';
      statusLabel = 'بازار بسته';
      detail = 'آخرین گزارش تازه ربات بسته بودن بازار را تأیید می‌کند.';

    } else if (!latestDoc) {

      statusKey = 'error';
      statusLabel = 'دریافت اطلاعات ناموفق';
      detail = 'فایل خروجی ربات در دسترس نیست.';

    } else if (!fresh) {

      statusKey = 'warn';
      statusLabel = 'اطلاعات قدیمی';
      detail = 'زمان آخرین خروجی ربات از محدوده تازگی تعیین‌شده بیشتر است.';

    } else if (
      isUsIndex &&
      !hasFreshActiveSignal
    ) {

      statusKey = 'ok';
      statusLabel = 'در انتظار سیگنال';
      detail = 'بازار باز است و در حال حاضر سیگنال فعالی از ربات دریافت نشده است.';

    } else if (
      latestDoc &&
      latestDoc.data.market_open === false
    ) {

      statusKey = 'warn';
      statusLabel = 'بازار بسته';
      detail = 'آخرین گزارش ربات بازار را بسته اعلام کرده است.';
    }

    const liveSignals = [];

    if (config.gann) {

      if (
        latestDoc &&
        fresh &&
        latestDoc.data.mode === 'LIVE'
      ) {
        (latestDoc.data.open_trades || []).forEach(trade => {
          liveSignals.push({
            side: trade.side,
            order: trade.entry,
            sl: trade.sl_now,
            tps: trade.tps || [],
            tp_hit: trade.tp_hit || 0,
            status: trade.state === 'WAITING_FOR_ENTRY' ? 'PENDING' : 'ACTIVE',
            created: latestDoc.data.generated_at,
            timeframe: 'M5',
            source: 'استراتژی گن'
          });
        });
      }

    } else {

      signalDocs.forEach(item => {

        const itemFresh =
          getTime(item.data.generated_at) > 0 &&
          (Date.now() - getTime(item.data.generated_at)) <= MAX_FRESH_MINUTES * 60000;

        if (!itemFresh) return;

        (item.data.signals || []).forEach(signal => {

          if (
            signal.status !== 'ACTIVE' &&
            signal.status !== 'PENDING'
          ) {
            return;
          }

          liveSignals.push({
            ...signal,
            timeframe: item.config.timeframe,
            source: item.config.source
          });

        });
      });
    }

    liveSignals.sort((a, b) =>
      getTime(b.created || b.entry_time) -
      getTime(a.created || a.entry_time)
    );

    const stats = {
      count: logRows.length,

      entered: logRows.filter(row =>
        Boolean(row.entry_time_utc)
      ).length,

      tp1: logRows.filter(row =>
        (parseInt(row.tp_hit || '0', 10) || 0) >= 1
      ).length,

      tp2: logRows.filter(row =>
        (parseInt(row.tp_hit || '0', 10) || 0) >= 2
      ).length,

      tp3: logRows.filter(row =>
        (parseInt(row.tp_hit || '0', 10) || 0) >= 3
      ).length,

      tp4: logRows.filter(row =>
        (parseInt(row.tp_hit || '0', 10) || 0) >= 4
      ).length,

      sl: logRows.filter(row =>
        row.status === 'SL'
      ).length,

      cancelled: logRows.filter(row =>
        row.status === 'CANCELLED'
      ).length
    };

    const lastLog = logRows.reduce((latest, row) => {
      return Math.max(latest, getTime(row.created_utc));
    }, 0);

    return {
      config,
      signalDocs,
      latestDoc,
      latestSignalTime,
      latestErrorTime,
      recentError,
      fresh,
      statusKey,
      statusLabel,
      detail,
      liveSignals,
      stats,
      lastLog
    };
  }

  function signalRow(market) {

    const signal = market.liveSignals[0];
    const config = market.config;

    if (!signal) {

      let message = market.statusLabel;

      if (market.statusLabel === 'متصل') {
        message = 'بدون سیگنال فعال';
      }

      return '<tr>' +
        '<td><b>' + escapeHtml(config.symbol) + '</b><small>' +
        escapeHtml(config.name) + '</small></td>' +

        '<td><span class="tag muted">' +
        escapeHtml(message) +
        '</span></td>' +

        '<td>—</td><td>—</td><td>—</td><td>—</td>' +

        '<td><span class="tag muted">' +
        escapeHtml(market.statusLabel) +
        '</span></td></tr>';
    }

    const side = signal.side === 'SELL' ? 'SELL' : 'BUY';
    const direction = side === 'SELL' ? 'فروش' : 'خرید';
    const directionClass = side === 'SELL' ? 'sell' : 'buy';

    const targets = Array.isArray(signal.tps) ? signal.tps : [];

    const tpText = targets.length
      ? targets.map(formatPrice).join(' / ')
      : '—';

    let state =
      signal.status === 'PENDING'
        ? 'در انتظار ورود'
        : 'ورود فعال';

    if ((parseInt(signal.tp_hit || '0', 10) || 0) > 0) {
      state = 'رسیده به TP' + signal.tp_hit;
    }

    return '<tr>' +

      '<td><b>' + escapeHtml(config.symbol) + '</b><small>' +
      escapeHtml(config.name + ' · ' + (signal.source || '')) +
      '</small></td>' +

      '<td><span class="tag ' + directionClass + '">' +
      direction +
      '</span></td>' +

      '<td>' + escapeHtml(signal.timeframe || '—') + '</td>' +

      '<td>' + escapeHtml(formatPrice(signal.order)) + '</td>' +

      '<td>' + escapeHtml(formatPrice(signal.sl)) + '</td>' +

      '<td>' + escapeHtml(tpText) + '</td>' +

      '<td><span class="tag ' + directionClass + '">' +
      escapeHtml(state) +
      '</span></td></tr>';
  }

  function renderCard(market) {

    const cfg = market.config;
    const stats = market.stats;

    const className =
      market.statusKey === 'error'
        ? 'is-error'
        : (market.statusKey === 'warn' ? 'is-warn' : '');

    const badgeClass =
      market.statusKey === 'error'
        ? 'error'
        : (market.statusKey === 'warn' ? 'warn' : 'ok');

    const refresh = market.latestSignalTime
      ? formatDate(market.latestSignalTime)
      : '—';

    let note = market.detail;

    if (
      !note &&
      market.latestDoc &&
      market.latestDoc.data.market_open === false
    ) {
      note = 'بازار در آخرین گزارش ربات بسته بوده است.';
    }

    if (
      cfg.gann &&
      market.latestDoc &&
      market.latestDoc.data.mode !== 'LIVE'
    ) {
      note +=
        ' تا زمان فعال‌شدن حالت LIVE، آمار معاملات زنده این بخش نمایش داده نمی‌شود.';
    }

    const metrics = [
      ['کل سیگنال', stats.count],
      ['ورود', stats.entered],
      ['TP1', stats.tp1],
      ['TP2', stats.tp2],
      ['TP3', stats.tp3],
      ['TP4', stats.tp4],
      ['حد ضرر', stats.sl],
      ['لغو', stats.cancelled]
    ];

    return '<article class="zmax-feed__card ' + className + '">' +

      '<h4>' +
      escapeHtml(cfg.name + ' · ' + cfg.symbol) +
      '</h4>' +

      '<span class="zmax-feed__status ' + badgeClass + '">' +
      escapeHtml(market.statusLabel) +
      '</span>' +

      '<div class="zmax-feed__metrics">' +

      metrics.map(item =>
        '<div class="zmax-feed__metric">' +
        '<b>' + escapeHtml(item[1]) + '</b>' +
        '<span>' + escapeHtml(item[0]) + '</span>' +
        '</div>'
      ).join('') +

      '</div>' +

      '<p class="zmax-feed__detail">' +

      'آخرین خروجی ربات: <strong>' +
      escapeHtml(refresh) +
      '</strong><br>' +

      'آخرین ثبت آماری: <strong>' +
      escapeHtml(market.lastLog ? formatDate(market.lastLog) : '—') +
      '</strong>' +

      (note ? '<br>' + escapeHtml(note) : '') +

      '</p></article>';
  }

  let isLoading = false;

  async function refreshFeed() {

    if (isLoading) return;

    isLoading = true;

    try {

      const results = await Promise.all(
        markets.map(loadMarket)
      );

      signalBody.innerHTML = results
        .map(signalRow)
        .join('');

      dashboard.innerHTML =

        '<div class="zmax-feed__head">' +

        '<div>' +
        '<h3>داشبورد آمار ربات تحلیلگر</h3>' +
        '<p>اطلاعات فقط‌خواندنی از خروجی سایت اصلی Gold-Signal دریافت می‌شود.</p>' +
        '</div>' +

        '<div class="zmax-feed__sync">' +
        'آخرین بررسی سایت: ' +

        escapeHtml(
          new Date().toLocaleTimeString('fa-IR', {
            timeZone: 'Asia/Tehran',
            hour: '2-digit',
            minute: '2-digit'
          })
        ) +

        '</div></div>' +

        '<div class="zmax-feed__grid">' +
        results.map(renderCard).join('') +
        '</div>' +

        '<div class="zmax-feed__legend">' +
        'آمار از فایل‌های ثبت‌شده خود ربات محاسبه می‌شود؛ TP1 تا TP4 تعداد سیگنال‌هایی هستند که حداقل به آن هدف رسیده‌اند. وضعیت «خطای منبع داده»، «اطلاعات قدیمی» و «Shadow» به معنی سیگنال زنده نیست.' +
        '</div>';

    } catch (_) {

      dashboard.innerHTML =
        '<div class="notice"><span>!</span><div>' +
        '<b>اتصال به منبع اطلاعات برقرار نشد</b>' +
        '<p>سایت جدید نتوانست خروجی عمومی ربات را بخواند. اتصال اینترنت را بررسی کنید.</p>' +
        '</div></div>';

    } finally {

      isLoading = false;

    }
  }

  refreshFeed();

  setInterval(refreshFeed, REFRESH_MS);

})();
