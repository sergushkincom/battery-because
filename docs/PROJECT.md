# Because — project passport

Because is a console for owners and operators of grid-scale battery storage in Europe.

**Promise:** every number comes with a reason.

An algorithm trades a battery across day-ahead, intraday and balancing markets. The product shows the state and the reason, not a bare revenue figure. A number without a reason scares people. A number with a reason builds trust.

## Who it is for

One product, two working modes, the same book.

| Person | What they need | Theme |
|---|---|---|
| Battery owner, fund analyst, municipal portfolio manager | Am I earning, and if not, why? How does that compare with the plan and with the market? Can I report it and plan maintenance without an email chain? | Light, the default |
| Operator | What needs me now, and what did the system do alone? Approve, reject, or override, and leave a trace. | Dark when the role is Operator; the header toggle keeps either theme |

The role switcher changes the landing screen and the wording. It does not change the numbers.

## Problems and goals

The owner hands the battery to an algorithm and gets a revenue number back. The goals of v1:

- Answer "am I earning, and if not, why?"
- Compare the result with the plan and with a market benchmark.
- Explain a change in revenue as a factor breakdown, in plain language, with the figures behind it.
- Make autonomy explicit: the system acts, a person must approve, or the system never acts alone.
- Keep an approval queue and an audit log.
- Let someone schedule maintenance without email.
- Show where a new asset is in go-live.
- Export an investor, board, or internal report as PDF or CSV.
- Give the operator a queue that starts with actions.

## Product principles

- Explain why revenue is what it is. Named states, never a confidence percentage.
- Show where the system acts and where a human decides. Acts alone, needs approval, or never alone.
- Every action leaves an audit trail: actor, reason, and a state (executed, approved, rejected, expired, reverted, failed).

## Screens

| Screen | Route | What it is for |
|---|---|---|
| Portfolio | `/` | Dispatch board: the open decision first, then one strip of revenue, versus plan, versus the market benchmark, and energy. Each figure names where it comes from. The chart is grey revenue against plan, with one colour on the days that name the miss. Asset table with a named state, a compact vs-plan delta, search, and sortable columns. |
| Assets | `/assets` | The same assets as a searchable, filterable grid, with footer totals. |
| Markets | `/markets` | Day-ahead and intraday prices, plus capacity prices, for one country on the 15-minute clock. |
| Asset day | `/assets/[id]` | What the battery did on one day: revenue calendar, a volumetric battery whose liquid follows state of charge, Play the day, 15-minute dispatch with All / Charge / Discharge / Disagreement filters, reserves, availability, weather, and the day story. Previous and Next step through the current filter. |
| Why | `/assets/[id]/why` | Why revenue changed. A bridge that builds left to right, each bar tied to its driver, and plain-language sentences. Suggested questions only; there is no free chat. |
| Control | `/assets/[id]/control` | Autonomy matrix, pending approvals, a maintenance window with its forecast impact, and time-boxed overrides. |
| Audit log | `/log` and `/assets/[id]/log` | Chronological trace, filterable, exportable as CSV. |
| Reports | `/reports` and `/reports/[period]` | Month or quarter, for an investor, a board, or internal use. PDF, CSV, and a copyable summary. |
| Attention | `/ops` | Operator default. Approvals, alerts, assets under plan, then what the system already did. |
| Go-live | `/assets/[id]/journey` | Onboarding stepper. Tajo Sur is blocked at prequalification, waiting on the DSO. |

Shareable state lives in the URL: role, portfolio, period, locale, and date.

## Data

All data is seeded mock data. There is no live market feed and no environment variable.

- Seed `20261119`. The book is 90 days and **ends 19 Nov 2026**. Demo clock starts at 14:05 Europe/Berlin that day. Intervals after 14:00 are marked delayed.
- Resolution is 15 minutes. Prices exist for DE, PL, IT, ES and PT. Display is in the asset's zone.
- Portfolios: Kestrel Fund I (Lechfeld 1, Oderbruch, Puglia Nord, Tajo Sur) and Stadtwerk Elbe (Elbmarsch, Havelland). Tajo Sur is not trading.
- Money is integer euro cents. Energy is kWh, power is kW, prices are €/MWh. Formatting toggles `en-GB` and `de-DE`.
- Prices follow weather regimes. Dispatch respects state of charge, efficiency, the daily cycle cap, and outages.
- The week of 13–19 Nov 2026 is cloudy and windy, so spreads are flat. Lechfeld 1 has an inverter fault on 17–18 Nov. That is the "why did revenue fall?" story.
- Explanations are rule-based templates in `lib/explain`. `explain()` returns the bridge and the sentences together, so a model can replace the templates later. Tests require the bridge to sum to actual minus baseline, and every number in the sentences to come from that computation.
- Approvals, rule edits, overrides, maintenance windows, and the manager's note are stored in this browser. **Reset demo** restores the seed.

## Design system

Dense B2B console. Not a marketing page.

- Type: IBM Plex Sans for the interface, IBM Plex Mono for money, power, and time. Tabular figures. Body 13px.
- Colour, the Volt palette: electric violet for actions and the revenue series, orange for attention and outages, teal for charge, orange for discharge. A dark navigation in both themes (the sidebar carries the `.dark` scope). Price up and price down are labelled as well as coloured. No mint.
- Tokens come in three semantic layers: background (`background`, `surface`, `card`, `muted`), text (`foreground`, `muted-foreground`) and border (`border`, `border-strong`). Status colours (up, down, attention) are only for real states, never decoration.
- Spacing is a 4px grid. Every table uses one pattern and one row height (`--row`, 36px).
- One primary action per view; the other actions are ghost buttons.
- Floorplan: sidebar, a 48px top bar with ⌘K search (pages, assets, reports), the page header, then the canvas. A 32px footer sits under the canvas on every screen, with links to the README, the repository, and the author. The canvas scrolls above it, so the row stays on screen and does not cover the page.
- Icons draw a 1.1px line at every size, inside a fixed box so a motion does not shift the layout.
- Radius 8px on cards, 6px on controls, full round on status chips. Opaque surfaces, 1px borders and a very light card shadow. No blur, no glass, no gradient on the chrome.
- Type scale: page title 22/28 semibold (Reports 24/32), section title 15/22 semibold, labels 12 medium muted, body 13. KPI figures 26px mono.
- Controls: one height (32px), one border, a quiet hover and a 3px ring (`--ring-width`) on keyboard focus. The period switch is a segmented control; selects use one chevron.
- Status chips carry a coloured dot and a word. Every text and background pair holds WCAG AA in both themes.
- A machine-made number carries a short source label in words: "from plan", "from forecast", "from bid", or "from hindsight". Click or keyboard focus opens an opaque popover. Metered numbers say "settled meters" or "metered discharge" and have no popover. Confidence inside the popover is a named state.
- Motion: 120–220ms ease-out for hover, focus, tabs and new panels. Portfolio revenue, versus plan, versus the market benchmark, and discharged energy count up once from zero when the card enters the view, then the reason line slides in. Navigation and status icons play once on hover or focus, and again when that item's status changes: on plan, below plan, needs approval, maintenance, and the sidebar. The needs-attention mark nudges once when it appears and does not loop. Reduced motion leaves the icons still and shows the finished figures. CSS first; the `motion` library only where an element moves between places (the report audience underline), under `MotionConfig reducedMotion="user"`. On an approval, Approve collapses the buttons into an "Approved by …" row: the check draws once, and the status chip washes to its new colour. Reject opens the reason with a height and opacity transition. Reduced motion shows the finished row, the drawn check, and the new chip.
- No Geist.
- Light theme for owners. Dark theme for operators. Both are complete.
- References, restyled onto these tokens: shadcn/ui (component primitives), ReUI (data grid, filters, timeline, trace), Twenty (density and the app shell), affectUI (named states and approve / reject).

## Stack, scripts, checks

Next.js 16.4.6 (patched), TypeScript strict, Tailwind CSS, Recharts, Motion, react-pdf. Vitest for the book and the explainer. Playwright for smoke (screens, CSV, PDF, skip link). Live at https://because.sergushkin.dev on Cloudflare Pages, static only, build command `npm run build`, output directory `out`. No env vars. The previous Pages and Vercel deployments stay for now. No server code.

```bash
npm i
npm run data    # writes lib/mock/data/summary.json; the app also generates in memory
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
npm run check:static
npm run check:cost
npm run test:e2e
npm run check:names
```

GitHub Actions runs the name check, lint, typecheck, unit tests, `npm run data`, the production build, and Playwright. A separate cost-guard workflow fails a pull request if `middleware.ts` or `proxy.ts`, `force-dynamic` rendering, or unguarded image optimisation appears.

## Status

v1 is the prototype on this branch.

Done:

- Portfolio, asset day, why-bridge, autonomy and approvals, maintenance window, audit log, reports (PDF and CSV), operator queue, go-live stepper, markets.
- The Why bridge builds one bar at a time from the left, with a thin connector drawing in between neighbours. Hover or keyboard focus on a bar or its driver row highlights the pair. Reduced motion shows the finished chart at once.
- Portfolio revenue, versus plan, versus the market benchmark, and discharged energy count up from zero the first time the card is in view. The reason line slides in when the count stops. Reduced motion shows the finished figures.
- Light and dark themes, EN/DE number formats, keyboard skip link, empty and error states, stale-data state ("Data delayed — last telemetry 14:05").
- UI pass (Nov 2026): app shell with icons and a mobile menu; a header that stays on one line from phone to desktop; the same five tabs on every asset page; a calendar with weekdays and months; any quarter-hour on the dispatch chart can be picked; tables scroll inside their card on a phone.
- Reports redesign (Nov 2026): Reports follow the console rules. The list is one dense table: revenue, vs plan, share of plan, vs benchmark, availability, incidents and a per-day bar strip, with partial periods marked. A report has a page header with one primary action (Export PDF), audience tabs with a sliding underline, one card of key figures, revenue per day against plan, the bridge as a table on the shared row height with bars on a zero line, and summary, assets, incidents and the manager's note in a side column. The report's explanation covers the selected portfolio only.
- Volt palette and console rules (Nov 2026): new tokens in both themes, a dark navigation, a 48px top bar with ⌘K search, one table row height everywhere, a 3px focus ring and 1.1px icon lines.
- Seeded book, explainer, and tests that the explanation numbers match the computed data.
- README screenshots and a short GIF of the timeline and the "why revenue changed" flow. The pictures are the dark theme and include the footer.
- CI, MIT license (Denys Sergushkin / sergushkincom).
- Portfolio's revenue reason now explains the selected portfolio only. Before, `portfolioExplain` passed no asset scope, so Stadtwerk Elbe and Kestrel Fund I both showed the whole book's change (for example −€194,012 over 7 days instead of −€35,610 and −€158,402).
- Approvals: one Approve button. It covers that one request, and the audit log says the standing rule stays Needs approval. Before, Approve and Approve once did the same thing.
- Approvals: Approve collapses the buttons into "Approved by …" with a check that draws itself, and the status chip washes to Approved. Reject eases the reason open. Reduced motion snaps to the finished state.
- Portfolio figures on a phone (under 768px): Open decisions leads at full width, then the four figures in a compact 2×2 strip (20px figures, 12px padding, every reason shown in full). The first screen shows the decision and all figures, and the chart starts right under them.
- A thin footer on every screen links to the README, the repository, and the author. It follows the page theme and stays under the canvas while the page scrolls.
- Maintenance start and end, and the pause-until override, use a 24-hour clock in the asset's zone. Europe/Berlin for the German assets. The stored instant is the same wall time as before. A US browser shows 17:30, not 5:30 PM. An end that is not after the start is rejected and is not written to the audit log. Reset demo still clears it.
- Navigation and status icons play a short motion on hover, focus, and when that status changes. The needs-attention mark nudges once when it appears. Reduced motion keeps every icon still.
- The console is prerendered. Role, portfolio, period, locale, date, audience and the other shareable fields are applied in the browser, so a visit reads a static file.
- Static export on Cloudflare Pages. `npm run build` writes `out/`. No server runtime. The live demo is https://because.sergushkin.dev. The previous Pages and Vercel deployments stay up for now.
- Machine-made figures carry a source label in words: the plan, the morning forecast, a bid's expected range, a refused bid, the maintenance-window forecast, and the hindsight benchmark. Click or keyboard focus opens how that number was made: the inputs, when the demo book produced it, a named confidence, and a link to the Why view. Settled revenue, energy, availability, and market prices have no popover. Confidence is a named state (Firm, Partial, Forward, Morning book, Open, Closed, Refused, Hindsight, Decided).
- The asset table marks the sorted column with `aria-sort` and a chevron. Search sits with the country and state filters, and Reset filters appears in the bar and in the empty state. Live rows show a compact vs-plan delta under revenue, such as −€80k on Lechfeld 1 over the last seven days.
- Accessibility pass (Dec 2026): keyboard focus stays visible on the search field and the report day chart; body links are underlined; control borders meet 3:1; the class theme now drives the dark contrast pairs that Tailwind `dark:` had left on the OS preference; country switches are 24px targets with `aria-current`; the phone menu exposes expanded state and closes on Escape. The author link is https://sergushkin.dev.
- Cost guard in CI refuses middleware, proxy, `force-dynamic`, and image optimisation that is not turned off.
- Asset day dispatch: All / Charge / Discharge / Disagreement sits above the 24-hour chart. A filter keeps matching 15-minute bars and dims the rest. Disagreement is a quarter-hour whose settled action (charge, discharge, or hold) differed from the morning forecast. Previous and Next on the decision card step through the matching quarter-hours. Arrow keys do the same while focus is in the dispatch card. Reduced motion skips the dim transition.
- Table headers, asset links, Show data and the footer links have a tap area of at least 24px. They look the same.
- The top bar fits at every width. The role switcher used to run off the right edge at 768 to 941px, 1024 to 1131px and 1280 to 1416px. The clock now shows from 1440px and the wide search field from 1180px. On a tablet (768 to 1023px) the period and the number format sit in the sidebar.
- Every screen has its own page title, such as "Assets · Because" or "Lechfeld 1: Why revenue changed · Because". The portfolio keeps the product title.
- Asset day: a large battery shows state of charge as liquid. Play the day steps through the quarter-hours and the liquid follows the charge, with a short slosh when the level moves. Clicking the chart, or Previous and Next, sets the same quarter-hour. Reduced motion keeps the fill and drops the slosh.
- Portfolio is a dispatch board. The open decision sits in its own panel with one primary action. Revenue, vs plan, vs market, and energy share one strip. The chart is grey revenue against the plan; orange marks only the days availability is the reason. When the miss is the market, the chart stays grey and the cause word is the highlight. Machine-made figures say where they come from, in words.

The live demo is [https://because.sergushkin.dev](https://because.sergushkin.dev). The previous Pages and Vercel deployments stay up for now.

## Known gaps / next ideas

- Data grid, filters, timeline, and approval trace follow the ReUI and affectUI patterns but are built on these tokens. The free registry blocks were not imported, so the console would not pick up a second theme.
- Questions are a fixed set of intents. An LLM can sit behind `explain()` later; it is not wired up.
- No real market data, no multi-user auth, no email alerts.
- The site is a static export. There is no server to refresh the book or send mail. New data has to be computed at build time or in the browser.
- The market benchmark is energy arbitrage with perfect hindsight, then 80%. It does not include capacity revenue, so a capacity-heavy day can sit "above market" and still miss the plan.
- The source label reads the seeded book. The popover says the run is that demo book, not a live model. A future day has no settled Why bridge, so its link opens the latest settled window for the same asset.

## Rules

- License: MIT. Copyright 2026 Denys Sergushkin (sergushkincom).
- Never name the real company this concept is inspired by. Never name an optimiser brand outside the competitor table in the README. CI enforces that with `npm run check:names`.
- One change per PR.
- The owner merges. Agents open the PR and stop.
