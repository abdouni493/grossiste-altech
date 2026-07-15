# CLAUDE.md — Project conventions for Suppirette → Grossiste

This is a wholesale (grossiste) store-management app, originally a retail app ("Belle Cosmétiques"
→ "Suppirette"). Single-user, bilingual **Français / العربية (RTL)**, currency DA (Algeria).
Read this file before making changes — it encodes the conventions the whole codebase depends on.

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + TypeScript + Vite 5 |
| State | Zustand 4 with `persist` middleware → localStorage keys `cosmetics-*` |
| Backend | Tiny Express server (`server/index.js`, port 4000) → flat file `server/data.json` |
| Styling | TailwindCSS 3, custom "wood" design tokens (`card-wood`, `input-wood`, `bg-wood-*`…) |
| UI/UX | Framer Motion, lucide-react, react-hot-toast |
| Forms | react-hook-form + Zod |
| Charts | Recharts |
| Printing | react-to-print (hidden `ref` div), JsBarcode (EAN-13) |
| Dates | date-fns |

Run: `npm run dev` (frontend :5173) + `node server/index.js` (API :4000). `run-suppirette.bat`
automates it on Windows. Verify with `npm run typecheck` and `npm run build`.

## Dual persistence rule (IMPORTANT — offline-tolerant)

Every store writes to **both** localStorage (zustand `persist`) **and** the Express server via the
generic REST client in `src/utils/api.ts` (`/api/{table}` + `/api/{table}/:id`). `App.tsx` calls
each store's `loadFromServer()` at mount.

Rules for every store mutation:
1. **Call the api method of your OWN table.** `useSalesStore.addSale` → `api.createSale`, never
   `api.getSales()` or `api.createProduct`. Mixing tables corrupts `server/data.json` (a Sale gets
   inserted into the `products` array). This class of bug was fixed in Prompt 0 — don't reintroduce.
2. **`add*` → `api.create*`; `update*`/`delete*`/payment mutations → `api.update*`/`api.delete*`.**
3. **The server `upsert` replaces the WHOLE record** with the request body. So `update*` must send
   the FULL merged entity (read it back from state after `set()`), not a partial patch. Otherwise
   fields get dropped. Same for nested mutations (payments, advances): persist the full parent.
4. **Offline-tolerant:** apply the local zustand `set()` FIRST, then `try/await` the api call and
   only `console.error` on failure — never `throw`. localStorage is the fallback source of truth,
   so the UI must keep working with the server stopped.

`meta` table: shared `{ brands: string[], categories: string[] }` lists live server-side at
`GET/POST /api/meta`. `useProductStore.loadFromServer` merges server meta ∪ locally persisted lists
∪ brands/categories derived from loaded products (union, deduped). `addBrand`/`addCategory` push
the updated lists via `api.updateMeta`.

## i18n rule (breaks the build if violated)

`src/i18n/translations.ts` exports `fr` (object) and `ar: Record<TranslationKey, string>`, where
`TranslationKey = keyof typeof fr`. **Every new UI string must be added to BOTH `fr` and `ar`** —
adding a key to only `fr` makes `ar` incomplete and TypeScript fails. Write real Arabic, not a
French placeholder. Use the `useI18n()` hook / `t('key')`.

## Module system rule

A "module" (nav entry + permission-gated page) is wired in four places — add all four:
1. `ModuleKey` union in `src/types/index.ts`.
2. `NAV_ITEMS` in `src/components/layout/navConfig.ts` (`{ key, path, labelKey, icon, color }`).
3. A route in `src/App.tsx`.
4. A server table in the `tables` array in `server/index.js` (+ default DB shape) if it persists.

`PermissionsModal` iterates `NAV_ITEMS`, so any module added there **automatically** appears in the
Workers permissions editor. Gate page actions with `moduleEnabled()` / the permission helpers.

Sidebar order (target): Dashboard · Stock · Achats · POS · **Ventes → Bons de Commande** · Clients ·
Fournisseurs · Ouvriers · Dépenses · Caisse · **Analyse → Rapports** · Paramètres.

## Print pattern

react-to-print with a hidden `ref` div: keep a `printRef`, render the print component off-screen,
and trigger with `setTimeout(() => handlePrint(), 80)` so the ref is populated before printing.
Shared print templates live in `src/components/shared/` (`InvoicePrint`, `VersementPrint`,
`BonCommandePrint`). They read store settings (logo, name, NIF/NIS/Article/RC fiscal footer).

## Wholesale domain conventions

- **3 sale prices per product:** `priceDetail` (Prix 1), `priceGros` (Prix 2), `priceRevendeur`
  (Prix 3). `purchasePrice` unchanged. `PriceTier = 1 | 2 | 3`. Use
  `getPriceForTier(product, tier)` from `src/utils/helpers.ts` everywhere — never a raw field, and
  the legacy `salePrice` field no longer exists.
- **Clients carry `priceTier`** (default 1) → their sales default to that tier automatically.
- `SaleLine`/`Sale` and `BonCommandeLine`/`BonCommande` record the `priceTier` used.
- Tier badge colors come from the shared `tierTone` helper; tier labels from i18n
  (`tierDetail`/`tierGros`/`tierRevendeur`).

## Reusable UI (don't rebuild)

`src/components/ui/`: `Modal`, `ConfirmDialog`, `Button`, `Input`/`Select`/`Textarea`, `Badge`,
`StatCard`, `PageHeader`, `SearchInput`, `EmptyState`, `ViewToggle`.
`src/components/shared/`: `PaymentModal`, `InvoicePrint`, `BarcodeGenerator`.
Analytics engine: `src/utils/calculations.ts` (clientStats, dashboardStats, productSalesAnalysis,
categoryBreakdown, tierBreakdown, deadStockAnalysis…). Extend it; don't duplicate its logic.
Do not introduce new UI libraries — reuse these + the wood design tokens.
