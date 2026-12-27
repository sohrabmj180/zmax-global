const $ = (id) => document.getElementById(id);
const nav = $('mainNav');
$('menuToggle').addEventListener('click', () => nav.classList.toggle('open'));
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
$('year').textContent = new Date().getFullYear();

let activeSymbol = 'OANDA:XAUUSD';
function loadChart(symbol) {
  activeSymbol = symbol;
  const host = $('tradingview_chart');
  host.innerHTML = '';
  if (window.TradingView) {
    new TradingView.widget({
      autosize: true, symbol, interval: '60', timezone: 'Etc/UTC', theme: 'dark',
      style: '1', locale: 'en', enable_publishing: false, allow_symbol_change: true,
      hide_side_toolbar: false, withdateranges: true, details: true, hotlist: true,
      calendar: false, container_id: 'tradingview_chart'
    });
  } else {
    host.innerHTML = '<div class="chart-fallback">TradingView بارگذاری نشد. اتصال اینترنت را بررسی کنید.</div>';
  }
}
loadChart(activeSymbol);
$('symbolSelect').addEventListener('change', e => {
  document.querySelectorAll('.market-card').forEach(c => c.classList.toggle('selected', c.dataset.symbol === e.target.value));
  loadChart(e.target.value);
});
document.querySelectorAll('.market-card').forEach(card => card.addEventListener('click', () => {
  $('symbolSelect').value = card.dataset.symbol;
  document.querySelectorAll('.market-card').forEach(c => c.classList.toggle('selected', c === card));
  loadChart(card.dataset.symbol);
}));

function loadWatchlist() {
  const items = JSON.parse(localStorage.getItem('zmax_watchlist') || '["XAUUSD","BTCUSDT"]');
  $('watchList').innerHTML = '';
  items.forEach(item => {
    const li = document.createElement('li');
    const name = document.createElement('span'); name.textContent = item;
    const del = document.createElement('button'); del.textContent = '×'; del.setAttribute('aria-label','حذف ' + item);
    del.addEventListener('click', () => { saveWatchlist(items.filter(x => x !== item)); });
    li.append(name, del); $('watchList').appendChild(li);
  });
}
function saveWatchlist(items) { localStorage.setItem('zmax_watchlist', JSON.stringify(items)); loadWatchlist(); }
$('addWatch').addEventListener('click', () => {
  const val = $('watchInput').value.trim().toUpperCase().replace(/[^A-Z0-9._-]/g,'');
  if (!val) return;
  const items = JSON.parse(localStorage.getItem('zmax_watchlist') || '["XAUUSD","BTCUSDT"]');
  if (!items.includes(val)) saveWatchlist([...items, val]);
  $('watchInput').value = '';
});
$('watchInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('addWatch').click(); });
loadWatchlist();

$('openJournal').addEventListener('click', () => $('journalPanel').classList.remove('hidden'));
$('closeJournal').addEventListener('click', () => $('journalPanel').classList.add('hidden'));
function renderTrades() {
  const trades = JSON.parse(localStorage.getItem('zmax_trades') || '[]');
  $('tradeHistory').innerHTML = trades.length ? '' : '<p>هنوز معامله‌ای ثبت نشده است.</p>';
  trades.forEach(t => {
    const row = document.createElement('div'); row.className = 'trade-item';
    row.textContent = `${t.date} · ${t.symbol} · ${t.result} · ${t.note}`;
    $('tradeHistory').appendChild(row);
  });
}
$('saveTrade').addEventListener('click', () => {
  const symbol = $('tradeSymbol').value.trim().toUpperCase();
  if (!symbol) { $('tradeSymbol').focus(); return; }
  const trades = JSON.parse(localStorage.getItem('zmax_trades') || '[]');
  trades.unshift({symbol, result:$('tradeResult').value, note:$('tradeNote').value.trim(), date:new Date().toLocaleDateString('fa-IR')});
  localStorage.setItem('zmax_trades', JSON.stringify(trades.slice(0,50)));
  $('tradeSymbol').value = ''; $('tradeNote').value = ''; renderTrades();
});
renderTrades();

function calcRisk() {
  const capital = Math.max(0, Number($('capital').value) || 0);
  const pct = Math.min(100, Math.max(0, Number($('riskPercent').value) || 0));
  $('riskAmount').textContent = '$' + (capital * pct / 100).toFixed(2);
}
$('capital').addEventListener('input', calcRisk);
$('riskPercent').addEventListener('input', calcRisk);
