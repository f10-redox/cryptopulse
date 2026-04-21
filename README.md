# ◉ CryptoPulse

**A live cryptocurrency market dashboard** — zero dependencies, zero build step. Open the file, watch the markets move.

![No Build](https://img.shields.io/badge/build-none_required-brightgreen)
![Vanilla JS](https://img.shields.io/badge/vanilla-JavaScript-yellow)
![API](https://img.shields.io/badge/API-Binance-f0b90b)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

---

## ✨ What it does

Pulls real-time data from the Binance public API and renders a fully-featured market dashboard in the browser — no backend, no tooling, no API key, no rate-limit headaches.

- 📈 **Live price ticker** — scrolls across the top
- 📊 **40-asset market table** with inline 7-day SVG sparklines
- 🔍 **Deep-dive modal** per coin with an interactive Chart.js price history (24h → 1y)
- ⭐ **Watchlist** — starred coins persist in `localStorage`
- 🔎 **Search & sort** — by price, 24h change, 7d change, rank, volume
- 🏷️ **Smart tabs** — All / Watchlist / Top Gainers / Top Losers
- ⚡ **Price-flash animations** — cells briefly glow green/red when values change
- 🔄 **Auto-refresh** every 45 seconds
- 📱 **Fully responsive** — works on mobile, tablet, and desktop

---

## 🚀 Running it

```bash
git clone https://github.com/<your-username>/cryptopulse.git
cd cryptopulse
```

**Just open `index.html` in any modern browser.** No build step, no server, no npm.

Or serve it locally:
```bash
python -m http.server 8000   # then visit http://localhost:8000
```

### Live demo

Deploy it free in 60 seconds on **GitHub Pages** (Settings → Pages → Source: `main` branch → Save).

---

## 🛠️ Tech

| Layer | Stack |
|-------|-------|
| Logic | Vanilla JavaScript (ES2020+) — no frameworks |
| Markup | Semantic HTML5 |
| Styling | Modern CSS — custom properties, grid, CSS-only animations |
| Charts | [Chart.js 4](https://www.chartjs.org/) via CDN (one `<script>` tag) |
| Sparklines | Hand-rendered inline SVG polylines |
| Icons | Crypto icons CDN via JSDelivr |
| Data | [Binance Spot public API](https://binance-docs.github.io/apidocs/spot/en/) — no key required |
| Typography | Fraunces (serif) · Manrope (sans) · JetBrains Mono (numerics) |
| Persistence | `localStorage` for watchlist, sort, and tab state |

**Total dependencies:** 1 script tag for Chart.js. That's it.

---

## 📁 Structure

```
cryptopulse/
├── index.html    # Markup, modal, ticker
├── style.css     # Dark editorial aesthetic
├── app.js        # Data, rendering, charts, interactions
└── README.md
```

---

## 🧠 Design & engineering notes

**Aesthetic.** Editorial financial terminal — deep charcoal background, serif display type (Fraunces), monospace for numerics (JetBrains Mono), warm gold accents. Green for up, coral for down. Clear typographic hierarchy, generous whitespace, no gimmicks.

**Data source choice.** Binance's public Spot API was chosen over alternatives because:
- No API key required, no registration
- 1,200 requests/minute rate limit (generous)
- Reliable CORS headers — works from any origin including `file://`
- Single batched endpoint for 40 pairs in one request

**Batched requests.** The `GET /ticker/24hr?symbols=[...]` endpoint returns all 40 tickers in a single call, so the dashboard makes only **1 HTTP request per 45-second refresh cycle** instead of 40. 7-day sparkline data is fetched once on startup (40 parallel requests) and cached in memory across refresh cycles.

**Flash animations.** On every refresh, previous prices are compared against the new set via a `Map<symbol, price>`. Rows that changed are briefly tinted green or red via a CSS keyframe animation — no JavaScript animation loop needed.

**Sparklines.** Inline SVG polylines, hand-computed from the 7-day kline (candle) series returned by Binance. Keeping them out of Chart.js avoids instantiating 40 chart objects in the DOM.

**Chart intervals.** The detail modal picks a sensible candle interval based on the requested range: 15-minute candles for 24h, hourly for 7d, 4-hourly for 30d, 12-hourly for 90d, daily for 1y. This keeps each chart's point count manageable and fast to render.

**Sort & filter state** persists to `localStorage`, so reloads preserve the user's view.

**Graceful failure.** Every API call is wrapped in a timeout-aware `fetchJSON` helper. Failures surface as a visible message in the table and a toast — not a silent stuck spinner.

---

## 🧭 API endpoints used

| Endpoint | Purpose |
|----------|---------|
| `GET /api/v3/ticker/24hr?symbols=[…]` | Live prices + 24h stats, batched |
| `GET /api/v3/klines?symbol=…&interval=…&limit=…` | Historical candles for sparklines and modal chart |

---

## 🗺️ Roadmap

- [ ] Multi-currency support (EUR, GBP, JPY)
- [ ] Price alerts (browser notifications when a threshold is hit)
- [ ] Portfolio mode — enter holdings, track P&L
- [ ] Correlation heatmap across watchlist
- [ ] WebSocket streaming for true sub-second updates
- [ ] Order-book depth visualisation

---

## 📄 License

MIT. Market data courtesy of Binance. Not investment advice.
