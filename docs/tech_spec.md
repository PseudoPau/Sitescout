# Technical Specification (CN Edition)

## 1. Data Models (Local-First)
  

```typescript

// Persisted in LocalStorage via Zustand

interface AppState {

  history: UserInput[];

  currentSettings: UserInput;

  addHistory: (entry: UserInput) => void;

  updateSettings: (settings: Partial<UserInput>) => void;

  resetSettings: () => void;

}

  

interface UserInput {

  id: string; // UUID v4

  timestamp: number;

  // Core Inputs

  businessType: string; // e.g., "咖啡馆"

  totalBudget: number; // e.g., 300000

  hasTransferFee: boolean; // 20% budget freeze if true

  equipmentTier: 'Level1' | 'Level2' | 'Level3' | 'Level4';

  cityTier: number; // 1.2 (Tier 1), 1.0 (Tier 2), 0.6 (Tier 3)

  // Location Data

  location?: {

    lat: number;

    lng: number;

    address?: string;

    city?: string; // e.g., "Shanghai"

  };

  

  // Advanced Inputs (Defaults provided if user skips)

  area: number;        // Default: 50 (sqm)

  laborCount: number;  // Default: 2 (people)

  ticketPrice: number; // Default: 35 (CNY)

  margin: number;      // Default: 0.65 (65%)

}


```

## 2. External Services Implementation

### Map: AMap (Gaode)

- **Library:** `@amap/amap-jsapi-loader`
    
- **Security:** Must configure `window._AMapSecurityConfig = { securityJsCode: '...' }` before loading the script.
    
- **Plugins:** `AMap.PlaceSearch` (POI), `AMap.Geolocation`, `AMap.Geocoder` (Reverse Geocoding).
    
- **Logic:**
    
    1. Load Map (Dark Mode / Industrial Style).
        
    2. Center Pin is fixed; Map drags under the pin.
        
    3. On `dragend`, fetch center coordinates -> Get POIs -> Calculate "Brand Radar".
        

### AI: DeepSeek-V3

- **Route:** `/api/consult` (Next.js Route Handler).
    
- **Client:** `openai` npm package.
    
- **Config:** - `baseURL`: `https://api.deepseek.com`
    
    - `apiKey`: `process.env.DEEPSEEK_API_KEY`
        
- **System Prompt:** "你是一个严厉的商业地产风险评估师..." (Refer to PRD).
    

## 3. The Math Engine (Strict Formulas)

### Constants (Default Assumptions)

- `BASE_LABOR_COST`: 6000 (CNY/Month per person)
    
- `UTILITIES_FACTOR`: 1.3 (Rent covers only ~70% of spatial costs)
    

### L2: Sunk Cost (沉没成本)

- **Decor:** `(15000 * cityTier) + (input.area * 2000 * cityTier)`
    
    - _Correction:_ If `hasTransferFee` is true, Decor cost * 0.3.
        
- **Equipment:** - Base: L1=4w, L2=10w, L3=20w, L4=35w.
    
- **Defense:**
    
    - `TransferBuffer` = TotalBudget * 0.2 (Only if hasTransferFee is true).
        
    - `Deposit` = Fixed 30,000.
        

### L3: Survival (房租红线)

- `Liquidity = TotalBudget - (Decor + Equip + Defense)`
    
- `MonthlyLabor` = `input.laborCount * BASE_LABOR_COST`
    
- `MaxRentMonth = (Liquidity / 6) - MonthlyLabor` (Assume 6 months runway)
    
- `MaxRentPerDay = (MaxRentMonth / 30 / input.area) / UTILITIES_FACTOR`
    
    - _Note:_ The result must be clamped: if < 0, return 0 (Bankruptcy).
        

### L4: Traffic Funnel (流量通缉令)

- `DailyFixedCost = (MaxRentMonth / 30) + (MonthlyLabor / 30) + (Utilities)`
    
- `ProfitPerCustomer = input.ticketPrice * input.margin`
    
- `NeedPeople = DailyFixedCost / (ProfitPerCustomer * 0.9 * CaptureRate)`
    
    - _CaptureRate:_ Tier S=2.5%, Tier A=1.5%, Tier B=0.8%.
        

## 4. Directory Structure

```
/app
  /api/consult       # DeepSeek proxy
  /components/map    # Gaode Map Container
  /components/panel  # Budget Input & Result Drawer
  /lib/calculator.ts # Pure Math Logic
  /lib/constants.ts  # City tiers, equipment defaults
  /store/useStore.ts # Zustand State
```