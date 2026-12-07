# Eksporia

**A screener for export-oriented stocks on the Indonesia Stock Exchange (IDX / BEI).**
Which listed companies earn their money abroad, where they sell, and how their share price
moves with the commodity and the rupiah behind them.

> 🇮🇩 Eksporia adalah screener saham-saham BEI yang berorientasi ekspor: berapa porsi
> pendapatan ekspornya, ke negara mana, dan seberapa erat harga sahamnya mengikuti harga
> komoditas dan kurs rupiah. Situs tersedia dalam Bahasa Indonesia dan Inggris.

This repository is a **showcase**: screenshots and a write-up of the project. The source code
lives in a private repository, and the site itself is currently in a private preview.

![Eksporia homepage](screenshots/home-id.png)

---

## What it does

**Screener.** 26 IDX exporters across coal (9), nickel (8), palm oil (7) and pulp & paper (2).
Each company's export share of revenue and its main destination countries come
from its audited FY2025 financial statements, with a link to the source for every figure.
Filter by sector, sort by export share, and search by ticker, name, product or country.

**Exporters Index.** An equal-weight index of all covered stocks, rebalanced daily, charted
against the IHSG (Jakarta Composite).

**Company pages.** Price, a chart of the stock against its main commodity (both rebased to 100,
one axis), revenue history, export destinations and the notes behind each number.

![Company page: Indo Tambangraya Megah](screenshots/company-id.png)

**What-if calculator.** Two sliders, commodity price and USD/IDR, show the expected move in the
share price, from a two-factor regression on the last 36 months of monthly returns. Presets
like "coal +10%" or "rupiah weakens 5%" make it quick to explore.

**Commodities.** Coal (Newcastle), CPO, nickel, copper, tin and pulp, with each linked stock's
beta and correlation to its commodity, so you can see which stocks really track their raw
material and which don't.

![Commodities page](screenshots/commodities-en.png)

**Bilingual.** Every page exists in Indonesian (default) and English, with a one-click ID | EN
switch that remembers your choice. Numbers and dates follow the reader's locale
(`Rp 24.800`, `2,5%` in Indonesian; `Rp 24,800`, `2.5%` in English).

**Works on phones.** Layouts hold down to 320px wide.

<p align="center"><img src="screenshots/mobile-id.png" alt="Company page on a phone" width="320"></p>

---

## Data and method

| What | Source |
|---|---|
| Export share, destinations | Companies' audited FY2025 annual reports, hand-collected, every figure linked to its source |
| Stock prices, IHSG | End-of-day prices (licensed IDX data feed being arranged before public launch) |
| USD/IDR | Daily reference rate via the Frankfurter API |
| Coal, CPO, nickel, copper, tin | IMF monthly averages via FRED |
| Pulp | US producer price index for wood pulp (BLS), via FRED |
| News | Headline, publisher and link only, tagged to tickers by name matching |

- Charts compare series **rebased to 100 on a single axis**, never dual axes.
- Beta, correlation and the what-if model use **36 months of monthly returns**.
- Prices are cached server-side; a failed refresh keeps the last good copy on screen.
- Not investment advice.

## Built with

- **Next.js 15** (App Router, server components) and **TypeScript**
- **Tailwind CSS v4**
- Hand-written SVG charts (no chart library)
- i18n through `/id` and `/en` routes, middleware and a cookie
- A data layer behind one interface, so the JSON source can be swapped for Supabase without touching pages
- Deployed on **Netlify**

## Screenshots

| | |
|---|---|
| ![Homepage (Indonesian)](screenshots/home-id.png) | ![Homepage (English)](screenshots/home-en.png) |
| ![Company page](screenshots/company-id.png) | ![Commodities](screenshots/commodities-en.png) |

---

Made by [RichieBrilliantLay](https://github.com/RichieBrilliantLay).
