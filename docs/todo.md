# Implementation Plan (CN Fast Track)

## Phase 1: Setup & Logic (The Brain)
- [ ] Initialize Next.js 14 project (TS, Tailwind, ESLint).
- [ ] Install dependencies: `lucide-react`, `clsx`, `tailwind-merge`, `zustand`, `@radix-ui/react-*`.
- [ ] Create `lib/calculator.ts` and implement ALL formulas from Tech Spec.
- [ ] Create `store/useStore.ts` with Zustand + `persist` (localStorage).

## Phase 2: The Map (The Eyes)
- [ ] Install `@amap/amap-jsapi-loader`.
- [ ] Create `components/map/MapContainer.tsx`.
- [ ] Implement `AMap` loader with Security Config.
- [ ] Add "Pin Center" and "POI Search" logic (find Starbucks/Luckin nearby).

## Phase 3: The UI (The Face)
- [ ] Configure `shadcn/ui` components (Drawer, Slider, Switch, Card, Button).
- [ ] Build `BudgetInput` panel (Bottom Drawer style).
- [ ] Build `RiskDashboard` (Red/Green card showing Max Rent).
- [ ] Ensure Mobile responsiveness (Check viewport meta tags).

## Phase 4: AI & Intelligence (The Soul)
- [ ] Setup DeepSeek API Key in `.env.local`.
- [ ] Create `/api/consult` Route Handler.
- [ ] Implement the "Roast Me" (毒舌点评) button in the UI.

## Phase 5: Analytics (The Feedback)
- [ ] Add Baidu Tongji script to `layout.tsx` (Script component).
- [ ] Add event tracking to "Calculate" button.