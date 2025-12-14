# Implementation Plan (CN Fast Track)

## Phase 1: Setup & Logic (The Brain)
- [ ] Initialize Next.js 14 project (TS, Tailwind, ESLint).
- [ ] Install dependencies: `lucide-react`, `clsx`, `tailwind-merge`, `zustand`, `@radix-ui/react-*`.
- [ ] Setup `store/useStore.ts` with basic UserInput interface (Zustand).
- [ ] **Math L2:** Implement `calculateSunkCost` (Decor/Equip) in `lib/calculator.ts`.
- [ ] **Math L3:** Implement `calculateMaxRent` (Liquidity/Survival) in `lib/calculator.ts`.
- [ ] **Math L4:** Implement `calculateTrafficWarrant` (Breakeven) in `lib/calculator.ts`.
- [ ] Connect Store: Update `useStore.ts` to trigger these calculations when inputs change.

## Phase 2: The Map (The Eyes)
- [ ] Install `@amap/amap-jsapi-loader` and configure `securityJsCode`.
- [ ] **Basic Map:** Create `components/map/MapContainer.tsx` that just renders a dark-mode map (no logic yet).
- [ ] **Pin Interaction:** Add a fixed "Center Pin" UI overlay and implement `map.on('moveend')` to console log the center coordinates.
- [ ] **POI Service:** Implement a helper function `searchNearbyPOI(lat, lng)` using `AMap.PlaceSearch`.
- [ ] **Integration:** Connect Map `moveend` -> `searchNearbyPOI` -> Update Global Store (Brand Radar Tier).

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