/**
 * CryptoPulse — live cryptocurrency market dashboard.
 *
 * Data source: Binance public API (no key required, great CORS support,
 * 1200 req/min free). We combine live pricing + klines (candles) from
 * Binance with a static metadata map for coin names and icons.
 */

(() => {
    'use strict';

    // =============== CONFIG ===============
    const BINANCE = 'https://api.binance.com/api/v3';
    const ICON_CDN = 'https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/32/color';
    const REFRESH_MS = 45_000;
    const STORAGE_KEY = 'cryptopulse_state_v2';

    // Top ~40 coins with metadata. Rank = approximate market-cap rank.
    // Stablecoins (USDT, USDC, DAI, FDUSD, etc.) are intentionally excluded.
    const COINS = [
        { rank: 1,  sym: 'BTC',   name: 'Bitcoin',          pair: 'BTCUSDT',  icon: 'btc' },
        { rank: 2,  sym: 'ETH',   name: 'Ethereum',         pair: 'ETHUSDT',  icon: 'eth' },
        { rank: 3,  sym: 'BNB',   name: 'BNB',              pair: 'BNBUSDT',  icon: 'bnb' },
        { rank: 4,  sym: 'SOL',   name: 'Solana',           pair: 'SOLUSDT',  icon: 'sol' },
        { rank: 5,  sym: 'XRP',   name: 'XRP',              pair: 'XRPUSDT',  icon: 'xrp' },
        { rank: 6,  sym: 'ADA',   name: 'Cardano',          pair: 'ADAUSDT',  icon: 'ada' },
        { rank: 7,  sym: 'DOGE',  name: 'Dogecoin',         pair: 'DOGEUSDT', icon: 'doge' },
        { rank: 8,  sym: 'AVAX',  name: 'Avalanche',        pair: 'AVAXUSDT', icon: 'avax' },
        { rank: 9,  sym: 'TRX',   name: 'TRON',             pair: 'TRXUSDT',  icon: 'trx' },
        { rank: 10, sym: 'LINK',  name: 'Chainlink',        pair: 'LINKUSDT', icon: 'link' },
        { rank: 11, sym: 'DOT',   name: 'Polkadot',         pair: 'DOTUSDT',  icon: 'dot' },
        { rank: 12, sym: 'MATIC', name: 'Polygon',          pair: 'MATICUSDT',icon: 'matic' },
        { rank: 13, sym: 'LTC',   name: 'Litecoin',         pair: 'LTCUSDT',  icon: 'ltc' },
        { rank: 14, sym: 'SHIB',  name: 'Shiba Inu',        pair: 'SHIBUSDT', icon: 'shib' },
        { rank: 15, sym: 'BCH',   name: 'Bitcoin Cash',     pair: 'BCHUSDT',  icon: 'bch' },
        { rank: 16, sym: 'NEAR',  name: 'NEAR Protocol',    pair: 'NEARUSDT', icon: 'near' },
        { rank: 17, sym: 'UNI',   name: 'Uniswap',          pair: 'UNIUSDT',  icon: 'uni' },
        { rank: 18, sym: 'ICP',   name: 'Internet Computer',pair: 'ICPUSDT',  icon: 'icp' },
        { rank: 19, sym: 'APT',   name: 'Aptos',            pair: 'APTUSDT',  icon: 'apt' },
        { rank: 20, sym: 'ETC',   name: 'Ethereum Classic', pair: 'ETCUSDT',  icon: 'etc' },
        { rank: 21, sym: 'ATOM',  name: 'Cosmos',           pair: 'ATOMUSDT', icon: 'atom' },
        { rank: 22, sym: 'FIL',   name: 'Filecoin',         pair: 'FILUSDT',  icon: 'fil' },
        { rank: 23, sym: 'HBAR',  name: 'Hedera',           pair: 'HBARUSDT', icon: 'hbar' },
        { rank: 24, sym: 'ARB',   name: 'Arbitrum',         pair: 'ARBUSDT',  icon: 'arb' },
        { rank: 25, sym: 'OP',    name: 'Optimism',         pair: 'OPUSDT',   icon: 'op' },
        { rank: 26, sym: 'VET',   name: 'VeChain',          pair: 'VETUSDT',  icon: 'vet' },
        { rank: 27, sym: 'INJ',   name: 'Injective',        pair: 'INJUSDT',  icon: 'inj' },
        { rank: 28, sym: 'XLM',   name: 'Stellar',          pair: 'XLMUSDT',  icon: 'xlm' },
        { rank: 29, sym: 'AAVE',  name: 'Aave',             pair: 'AAVEUSDT', icon: 'aave' },
        { rank: 30, sym: 'MKR',   name: 'Maker',            pair: 'MKRUSDT',  icon: 'mkr' },
        { rank: 31, sym: 'ALGO',  name: 'Algorand',         pair: 'ALGOUSDT', icon: 'algo' },
        { rank: 32, sym: 'GRT',   name: 'The Graph',        pair: 'GRTUSDT',  icon: 'grt' },
        { rank: 33, sym: 'SAND',  name: 'The Sandbox',      pair: 'SANDUSDT', icon: 'sand' },
        { rank: 34, sym: 'AXS',   name: 'Axie Infinity',    pair: 'AXSUSDT',  icon: 'axs' },
        { rank: 35, sym: 'MANA',  name: 'Decentraland',     pair: 'MANAUSDT', icon: 'mana' },
        { rank: 36, sym: 'EOS',   name: 'EOS',              pair: 'EOSUSDT',  icon: 'eos' },
        { rank: 37, sym: 'XTZ',   name: 'Tezos',            pair: 'XTZUSDT',  icon: 'xtz' },
        { rank: 38, sym: 'CHZ',   name: 'Chiliz',           pair: 'CHZUSDT',  icon: 'chz' },
        { rank: 39, sym: 'FTM',   name: 'Fantom',           pair: 'FTMUSDT',  icon: 'ftm' },
        { rank: 40, sym: 'ZEC',   name: 'Zcash',            pair: 'ZECUSDT',  icon: 'zec' },
    ];

    // =============== STATE ===============
    let tickers = [];
    let prevPrices = new Map();
    let chartInstance = null;
    let refreshTimer = null;
    let selectedCoin = null;
    let currentRangeDays = 7;

    const defaults = { watchlist: [], sort: { key: 'mcap', dir: 'desc' }, view: 'all' };
    let persisted = loadPersisted();
    let searchQuery = '';
    let currentView = persisted.view;

    function loadPersisted() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? { ...defaults, ...JSON.parse(raw) } : { ...defaults };
        } catch { return { ...defaults }; }
    }
    function savePersisted() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted)); } catch {}
    }

    // =============== DOM HELPERS ===============
    const $  = s => document.querySelector(s);
    const $$ = s => [...document.querySelectorAll(s)];

    function setStatus(text, loading = false) {
        $('#statusText').textContent = text;
        $('#statusIndicator').classList.toggle('is-loading', loading);
    }

    let toastTimer;
    function toast(msg) {
        const el = $('#toast');
        el.textContent = msg;
        el.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.hidden = true; }, 2500);
    }

    // =============== FORMATTERS ===============
    const fmtUSD = (n, opts = {}) => {
        if (n == null || isNaN(n)) return '—';
        if (Math.abs(n) >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
        if (Math.abs(n) >= 1e9)  return '$' + (n / 1e9).toFixed(2) + 'B';
        if (Math.abs(n) >= 1e6)  return '$' + (n / 1e6).toFixed(2) + 'M';
        if (Math.abs(n) >= 1)    return '$' + n.toLocaleString('en-US', { maximumFractionDigits: opts.precise ? 4 : 2 });
        if (Math.abs(n) >= 0.01) return '$' + n.toFixed(4);
        return '$' + n.toFixed(8);
    };
    const fmtPct = n => n == null || isNaN(n) ? '—' : (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
    const changeClass = n => n == null ? 'flat' : (n > 0 ? 'up' : (n < 0 ? 'down' : 'flat'));

    function updateDate() {
        const opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
        $('#currentDate').textContent = new Date().toLocaleDateString('en-GB', opts).toUpperCase();
    }

    // =============== API ===============
    async function fetchJSON(url, { timeoutMs = 10_000 } = {}) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), timeoutMs);
        try {
            const res = await fetch(url, { signal: ctrl.signal });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return await res.json();
        } finally {
            clearTimeout(t);
        }
    }

    async function fetchTickers() {
        const symbolsParam = encodeURIComponent(JSON.stringify(COINS.map(c => c.pair)));
        return fetchJSON(`${BINANCE}/ticker/24hr?symbols=${symbolsParam}`);
    }

    async function fetch7dKlines(pair) {
        return fetchJSON(`${BINANCE}/klines?symbol=${pair}&interval=1h&limit=168`);
    }

    async function fetchRangeKlines(pair, days) {
        let interval, limit;
        if      (days <= 1)   { interval = '15m'; limit = 96; }
        else if (days <= 7)   { interval = '1h';  limit = 168; }
        else if (days <= 30)  { interval = '4h';  limit = Math.ceil(days * 6); }
        else if (days <= 90)  { interval = '12h'; limit = Math.ceil(days * 2); }
        else                  { interval = '1d';  limit = days; }
        return fetchJSON(`${BINANCE}/klines?symbol=${pair}&interval=${interval}&limit=${limit}`);
    }

    // =============== DATA LOADING ===============
    async function loadAll(firstLoad = false) {
        setStatus('Updating…', true);
        try {
            const data = await fetchTickers();
            const byPair = Object.fromEntries(data.map(t => [t.symbol, t]));

            tickers = COINS.map(meta => {
                const t = byPair[meta.pair];
                if (!t) return null;
                return {
                    meta,
                    price: parseFloat(t.lastPrice),
                    change24h: parseFloat(t.priceChangePercent),
                    high: parseFloat(t.highPrice),
                    low: parseFloat(t.lowPrice),
                    volume: parseFloat(t.quoteVolume),
                    change7d: null,
                    klines7d: null,
                };
            }).filter(Boolean);

            // Preserve existing 7d data across refreshes
            if (window._prevTickers) {
                tickers.forEach(t => {
                    const prev = window._prevTickers.find(p => p.meta.sym === t.meta.sym);
                    if (prev) { t.change7d = prev.change7d; t.klines7d = prev.klines7d; }
                });
            }
            window._prevTickers = tickers;

            renderGlobalStats();
            renderMarkets();
            renderTicker();
            setStatus('Live');

            if (firstLoad) loadSparklines();
        } catch (err) {
            console.error('loadAll failed:', err);
            setStatus('Offline');
            if (!tickers.length) {
                $('#marketsBody').innerHTML = `
                    <tr><td colspan="9" style="padding:48px 16px;text-align:center;">
                        <div class="empty-state">
                            <h3>Can't reach the data feed</h3>
                            <p>${escapeHtml(err.message)}. We'll try again in ${REFRESH_MS/1000}s.</p>
                        </div>
                    </td></tr>`;
            }
            toast('Connection failed — ' + err.message);
        }
    }

    async function loadSparklines() {
        const results = await Promise.allSettled(
            tickers.map(t => fetch7dKlines(t.meta.pair))
        );
        results.forEach((r, i) => {
            if (r.status !== 'fulfilled') return;
            const prices = r.value.map(k => parseFloat(k[4]));
            tickers[i].klines7d = prices;
            if (prices.length > 1) {
                const first = prices[0], last = prices[prices.length - 1];
                tickers[i].change7d = ((last - first) / first) * 100;
            }
        });
        renderMarkets();
        renderTicker();
    }

    // =============== RENDER: GLOBAL STATS ===============
    function renderGlobalStats() {
        const totalVol = tickers.reduce((sum, t) => sum + (t.volume || 0), 0);
        const btc = tickers.find(t => t.meta.sym === 'BTC');
        const eth = tickers.find(t => t.meta.sym === 'ETH');

        $('#statMarketCap').textContent = btc ? fmtUSD(btc.price) : '—';
        const changeEl = $('#statMarketCapChange');
        if (btc) {
            changeEl.textContent = fmtPct(btc.change24h) + ' · 24h';
            changeEl.className = 'stat-change ' + changeClass(btc.change24h);
        }

        $('#statVolume').textContent = fmtUSD(totalVol);
        $('#statDominance').textContent = eth ? fmtUSD(eth.price) : '—';
        $('#statActiveCoins').textContent = tickers.length.toString();

        // Relabel the four stat blocks to reflect what we're actually showing
        const blocks = $$('.stat-block');
        const labels = ['Bitcoin Price', 'Total Volume (24h)', 'Ethereum Price', 'Assets Tracked'];
        blocks.forEach((b, i) => {
            const lab = b.querySelector('.stat-label');
            if (lab && labels[i]) lab.textContent = labels[i];
        });
    }

    // =============== RENDER: TICKER ===============
    function renderTicker() {
        const top = tickers.slice(0, 20);
        const items = top.map(t => `
            <span class="ticker-item">
                <span class="ticker-symbol">${t.meta.sym}</span>
                <span class="ticker-price">${fmtUSD(t.price)}</span>
                <span class="ticker-change ${changeClass(t.change24h)}">${fmtPct(t.change24h)}</span>
            </span>
        `).join('');
        $('#ticker').innerHTML = items + items;
    }

    // =============== RENDER: MARKETS ===============
    function getFiltered() {
        let list = [...tickers];

        if (currentView === 'watchlist') {
            list = list.filter(t => persisted.watchlist.includes(t.meta.sym));
        } else if (currentView === 'gainers') {
            list = [...tickers].filter(t => t.change24h != null)
                .sort((a, b) => b.change24h - a.change24h).slice(0, 20);
        } else if (currentView === 'losers') {
            list = [...tickers].filter(t => t.change24h != null)
                .sort((a, b) => a.change24h - b.change24h).slice(0, 20);
        }

        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            list = list.filter(t =>
                t.meta.name.toLowerCase().includes(q) ||
                t.meta.sym.toLowerCase().includes(q)
            );
        }

        if (currentView === 'all' || currentView === 'watchlist') {
            const { key, dir } = persisted.sort;
            const getValue = {
                price: t => t.price,
                change24h: t => t.change24h,
                change7d: t => t.change7d,
                mcap: t => -t.meta.rank,
                volume: t => t.volume,
            }[key];
            if (getValue) {
                list.sort((a, b) => {
                    const av = getValue(a) ?? -Infinity;
                    const bv = getValue(b) ?? -Infinity;
                    return dir === 'desc' ? bv - av : av - bv;
                });
            }
        }
        return list;
    }

    function renderMarkets() {
        const body = $('#marketsBody');
        const list = getFiltered();

        $('#watchlistCount').textContent = persisted.watchlist.length;

        if (!list.length) {
            const msg = currentView === 'watchlist'
                ? 'Click the star next to any coin to add it to your watchlist.'
                : (searchQuery ? `No matches for "${searchQuery}".` : 'No data.');
            body.innerHTML = `<tr><td colspan="9"><div class="empty-state"><h3>Nothing here</h3><p>${escapeHtml(msg)}</p></div></td></tr>`;
            return;
        }

        body.innerHTML = list.map(t => {
            const prev = prevPrices.get(t.meta.sym);
            let flashClass = '';
            if (prev != null && prev !== t.price) {
                flashClass = t.price > prev ? 'flash-up' : 'flash-down';
            }
            prevPrices.set(t.meta.sym, t.price);

            const starred = persisted.watchlist.includes(t.meta.sym);
            const spark = renderSparkline(t.klines7d, t.change7d);

            return `
                <tr class="${flashClass}" data-coin-sym="${t.meta.sym}">
                    <td class="col-watch">
                        <button class="watch-btn ${starred ? 'is-starred' : ''}" data-star="${t.meta.sym}" aria-label="${starred ? 'Remove from watchlist' : 'Add to watchlist'}">${starred ? '★' : '☆'}</button>
                    </td>
                    <td class="col-rank">${t.meta.rank}</td>
                    <td class="col-name">
                        <div class="coin-cell">
                            <img class="coin-icon" src="${ICON_CDN}/${t.meta.icon}.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
                            <div class="coin-name-block">
                                <span class="coin-name">${escapeHtml(t.meta.name)}</span>
                                <span class="coin-symbol">${t.meta.sym}</span>
                            </div>
                        </div>
                    </td>
                    <td class="cell-price">${fmtUSD(t.price, { precise: t.price < 10 })}</td>
                    <td><span class="cell-change ${changeClass(t.change24h)}">${fmtPct(t.change24h)}</span></td>
                    <td class="hide-sm"><span class="cell-change ${changeClass(t.change7d)}">${fmtPct(t.change7d)}</span></td>
                    <td class="cell-mcap hide-sm">#${t.meta.rank}</td>
                    <td class="cell-volume hide-md">${fmtUSD(t.volume)}</td>
                    <td class="col-spark hide-sm">${spark}</td>
                </tr>
            `;
        }).join('');

        $$('.sortable').forEach(th => {
            th.classList.remove('is-sorted', 'asc');
            if (th.dataset.sort === persisted.sort.key) {
                th.classList.add('is-sorted');
                if (persisted.sort.dir === 'asc') th.classList.add('asc');
            }
        });

        $$('.watch-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                toggleWatchlist(btn.dataset.star);
            });
        });

        $$('#marketsBody tr[data-coin-sym]').forEach(row => {
            row.addEventListener('click', () => openCoinDetail(row.dataset.coinSym));
        });
    }

    // =============== SPARKLINE ===============
    function renderSparkline(prices, change7d) {
        if (!prices || prices.length < 2) {
            return `<svg class="sparkline" viewBox="0 0 120 36"><line x1="2" y1="18" x2="118" y2="18" stroke="#2a2a30" stroke-width="1" stroke-dasharray="2,2"/></svg>`;
        }
        const w = 120, h = 36, pad = 2;
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        const range = max - min || 1;
        const step = (w - pad * 2) / (prices.length - 1);
        const points = prices.map((p, i) => {
            const x = pad + i * step;
            const y = pad + (h - pad * 2) * (1 - (p - min) / range);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');
        const color = change7d > 0 ? '#7dd87d' : (change7d < 0 ? '#e57373' : '#a8a29a');
        return `<svg class="sparkline" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
            <polyline fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" points="${points}"/>
        </svg>`;
    }

    // =============== WATCHLIST ===============
    function toggleWatchlist(sym) {
        const i = persisted.watchlist.indexOf(sym);
        if (i === -1) {
            persisted.watchlist.push(sym);
            toast('Added to watchlist');
        } else {
            persisted.watchlist.splice(i, 1);
            toast('Removed from watchlist');
        }
        savePersisted();
        renderMarkets();
    }

    // =============== DETAIL MODAL ===============
    function openCoinDetail(sym) {
        const t = tickers.find(x => x.meta.sym === sym);
        if (!t) return;
        selectedCoin = t;

        $('#modalIcon').src = `${ICON_CDN}/${t.meta.icon}.png`;
        $('#modalCoinName').textContent = t.meta.name;
        $('#modalSymbol').textContent = t.meta.sym;
        $('#modalPrice').textContent = fmtUSD(t.price, { precise: t.price < 10 });

        const changeEl = $('#modalChange');
        changeEl.textContent = fmtPct(t.change24h);
        changeEl.className = 'modal-change ' + changeClass(t.change24h);

        $('#modalMcap').textContent = '#' + t.meta.rank;
        $('#modalVolume').textContent = fmtUSD(t.volume);
        $('#modalSupply').textContent = fmtUSD(t.high);
        $('#modalAth').textContent = fmtUSD(t.low);

        const modalLabels = $$('.modal-grid .stat-label');
        const labels = ['Rank', 'Volume (24h)', '24h High', '24h Low'];
        modalLabels.forEach((el, i) => { if (labels[i]) el.textContent = labels[i]; });

        $('#modalBackdrop').hidden = false;
        document.body.style.overflow = 'hidden';
        loadChart(t.meta.pair, currentRangeDays);
    }

    function closeCoinDetail() {
        $('#modalBackdrop').hidden = true;
        document.body.style.overflow = '';
        if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
        selectedCoin = null;
    }

    async function loadChart(pair, days) {
        $('#chartLoading').hidden = false;
        $('#chartLoading').textContent = 'Loading chart…';
        try {
            const klines = await fetchRangeKlines(pair, days);
            const prices = klines.map(k => [k[0], parseFloat(k[4])]);
            renderChart(prices, days);
        } catch (err) {
            $('#chartLoading').hidden = false;
            $('#chartLoading').textContent = 'Chart unavailable — ' + err.message;
        }
    }

    function renderChart(prices, days) {
        if (chartInstance) chartInstance.destroy();
        const ctx = $('#modalChart').getContext('2d');
        const labels = prices.map(p => p[0]);
        const values = prices.map(p => p[1]);

        const first = values[0], last = values[values.length - 1];
        const positive = last >= first;
        const stroke = positive ? '#7dd87d' : '#e57373';

        const gradient = ctx.createLinearGradient(0, 0, 0, 280);
        gradient.addColorStop(0, stroke + '33');
        gradient.addColorStop(1, stroke + '00');

        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    data: values,
                    borderColor: stroke,
                    backgroundColor: gradient,
                    borderWidth: 1.8,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    pointHoverBackgroundColor: stroke,
                    pointHoverBorderColor: '#0b0b0d',
                    pointHoverBorderWidth: 2,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { intersect: false, mode: 'index' },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#141418',
                        titleColor: '#a8a29a',
                        bodyColor: '#f5f2ed',
                        borderColor: '#2a2a30',
                        borderWidth: 1,
                        padding: 12,
                        titleFont: { family: 'JetBrains Mono', size: 11, weight: '500' },
                        bodyFont: { family: 'JetBrains Mono', size: 13, weight: '500' },
                        displayColors: false,
                        callbacks: {
                            title: ctx => {
                                const d = new Date(ctx[0].label);
                                return days <= 1
                                    ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
                                    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
                            },
                            label: ctx => fmtUSD(ctx.parsed.y, { precise: ctx.parsed.y < 10 }),
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        grid: { display: false },
                        ticks: {
                            color: '#57534a',
                            font: { family: 'JetBrains Mono', size: 10 },
                            maxTicksLimit: 6,
                            callback: v => {
                                const d = new Date(v);
                                if (days <= 1) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
                                if (days <= 30) return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
                                return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
                            }
                        }
                    },
                    y: {
                        grid: { color: '#1e1e24', drawTicks: false },
                        border: { display: false },
                        ticks: {
                            color: '#57534a',
                            font: { family: 'JetBrains Mono', size: 10 },
                            maxTicksLimit: 5,
                            padding: 8,
                            callback: v => fmtUSD(v, { precise: v < 10 }),
                        }
                    }
                }
            }
        });
        $('#chartLoading').hidden = true;
    }

    // =============== EVENTS ===============
    function bindEvents() {
        $('#searchInput').addEventListener('input', e => {
            searchQuery = e.target.value.trim();
            renderMarkets();
        });

        $$('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                $$('.tab').forEach(t => t.classList.remove('is-active'));
                tab.classList.add('is-active');
                currentView = tab.dataset.view;
                persisted.view = currentView;
                savePersisted();
                renderMarkets();
            });
        });
        // Apply persisted tab
        $$('.tab').forEach(t => {
            t.classList.toggle('is-active', t.dataset.view === currentView);
        });

        $$('.sortable').forEach(th => {
            th.addEventListener('click', () => {
                const key = th.dataset.sort;
                if (persisted.sort.key === key) {
                    persisted.sort.dir = persisted.sort.dir === 'desc' ? 'asc' : 'desc';
                } else {
                    persisted.sort.key = key;
                    persisted.sort.dir = 'desc';
                }
                savePersisted();
                renderMarkets();
            });
        });

        $('#modalClose').addEventListener('click', closeCoinDetail);
        $('#modalBackdrop').addEventListener('click', e => {
            if (e.target === $('#modalBackdrop')) closeCoinDetail();
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !$('#modalBackdrop').hidden) closeCoinDetail();
        });

        $$('.range-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                $$('.range-btn').forEach(b => b.classList.remove('is-active'));
                btn.classList.add('is-active');
                currentRangeDays = Number(btn.dataset.days);
                if (selectedCoin) loadChart(selectedCoin.meta.pair, currentRangeDays);
            });
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // =============== INIT ===============
    function scheduleRefresh() {
        if (refreshTimer) clearInterval(refreshTimer);
        refreshTimer = setInterval(() => loadAll(false), REFRESH_MS);
    }

    async function init() {
        updateDate();
        setInterval(updateDate, 60_000);
        bindEvents();
        await loadAll(true);
        scheduleRefresh();
    }

    init();
})();
