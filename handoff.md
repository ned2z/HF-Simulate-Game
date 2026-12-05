# ALPHA-9 TERMINAL — Handoff & Complete Study Guide

> **เอกสารสรุปการพัฒนา สถาปัตยกรรมระบบ โครงสร้าง Save Data และคู่มือนำขึ้น Git + Vercel**  
> โปรเจกต์: **ALPHA-9 TERMINAL** — เกม 3D จำลองการวางแผนเทรด **Option Strategy**, **Spot**, **Perpetual Futures** และการบริหารพอร์ตระดับ **Hedge Fund** ตลอด **50 วันทำการ**

> ⚠️ **Disclaimer (คำเตือนด้านการศึกษา)**: ข้อมูลราคาสินค้าโภคภัณฑ์ สกุลเงิน USD จำลอง เหตุการณ์ข่าวสารทั้ง 116 เหตุการณ์ และผลกำไร-ขาดทุนทั้งหมดในเกมนี้เป็น **สถานการณ์จำลอง 100%** สร้างขึ้นเพื่อการเรียนรู้เรื่อง Option Pricing, Portfolio Management และการควบคุมความเสี่ยงเท่านั้น ไม่ใช่ข้อมูลตลาดจริงและไม่ใช่คำแนะนำทางการเงิน

---

## 1. ภาพรวมโปรเจกต์ & Tech Stack

### จุดประสงค์หลัก
สร้างเกมจำลองสถานการณ์ (Turn-Based 3D Strategy Simulation) ที่สอนให้ผู้เล่นเข้าใจ:
1. **การอ่านข่าวเศรษฐกิจมหภาค & ผลกระทบลูกโซ่ข้ามตลาด** (Cross-Commodity Spillover)
2. **ความแตกต่างของเครื่องมือการเงิน 3 ประเภท** (`Spot 1x`, `Perpetual Futures 1x–10x`, `Options Call/Put & Multi-Leg Spreads`)
3. **การคำนวณราคาออปชันและค่า Greeks ตามทฤษฎี Black-Scholes-Merton** (`Delta`, `Gamma`, `Theta`, `Vega`, `IV Skew`, `IV Crush`)
4. **การจำกัดความเสี่ยงและบริหารพอร์ตแบบ Hedge Fund** (`NAV`, `High-Water Mark`, `Max Drawdown`, `Sharpe`, `Sortino`, `Calmar`, `95% Daily VaR`, `Win Rate`, `Profit Factor`)
5. **การตัดสินใจบริหารสถานะจริง** (`Buy`, `Sell`, `Set Strategy`, `Take Profit`, `Cut Loss`) ผ่านระบบโค้ชสอนเล่นเข้มข้น 5 วันแรก

### Technology Stack
| Layer | เทคโนโลยีที่ใช้ |
|---|---|
| **Framework** | Next.js `16.4.6` (App Router + Turbopack + Server Components) |
| **UI & Language** | React `19.2.6`, TypeScript `5.9.3`, Tailwind CSS `4.1.17` |
| **3D Graphics Engine** | Three.js (`three` + `@types/three`) |
| **Icons & Fonts** | `lucide-react`, `IBM Plex Sans Thai`, `JetBrains Mono` |
| **Database & ORM** | PostgreSQL (`pg`) + Drizzle ORM (`drizzle-orm`, `drizzle-kit`) |
| **Authentication & Security** | Node.js `crypto` (`scryptSync` + per-user random salt + `timingSafeEqual` + SHA-256 hashed `HttpOnly` cookie tokens) |

---

## 2. โครงสร้างโฟลเดอร์และไฟล์ทั้งหมด (Directory Map)

```text
.
├── .env.example                                  # ตัวอย่างตัวแปรสภาพแวดล้อมสำหรับ Git / Vercel
├── .gitignore                                    # กันไม่ให้ push .env, node_modules, .next ขึ้น Git
├── drizzle.config.json                           # คอนฟิก Drizzle Kit สำหรับ push schema
├── next.config.ts                                # คอนฟิก Next.js
├── handoff.md                                    # เอกสารฉบับนี้
├── public/
│   └── images/
│       ├── mentor-rinrada.png                    # ภาพตัวละครพี่เลี้ยง รินรดา (CRO)
│       ├── mentor-marcus.png                     # ภาพตัวละครพี่เลี้ยง มาร์คัส (Macro Head)
│       └── mentor-sora.png                       # ภาพตัวละครพี่เลี้ยง โซระ (Quant Lead)
└── src/
    ├── db/
    │   ├── index.ts                              # PostgreSQL Pool (รองรับทั้ง Local & Vercel SSL Pooling)
    │   └── schema.ts                             # Drizzle Schema (users, auth_sessions, game_sessions, game_save_slots, trade_logs, fund_leaderboard)
    ├── trade-system/                             # ★ ระบบ Trade System แยกอิสระจากตัวเกม ★
    │   ├── types.ts                              # นิยาม Type ทั้งหมดของตลาด, พอร์ต, ออปชัน, คำสั่งซื้อขาย
    │   ├── commodities.ts                        # สเปกสินค้า 10 ชนิด, Spillover Matrix, สีประจำสินค้า (ASSET_VISUAL_COLORS)
    │   ├── black-scholes.ts                      # สมการ Black-Scholes, Greeks, IV Smile/Skew, Option Chain, Payoff Simulator
    │   ├── news-catalog.ts                       # คลังข่าวจำลอง 116 เหตุการณ์ (15 ชุดลูกโซ่ 45 ข่าว + 71 ข่าวเดี่ยว)
    │   ├── price-engine.ts                       # เครื่องยนต์สุ่มข่าว, ผลกระทบลูกโซ่ข้ามวัน, แท่งเทียน OHLCV, IV & Funding
    │   ├── execution-engine.ts                   # ระบบส่งคำสั่ง Spot / Perp / Option / Multi-Leg / STRATEGY_CLOSE + ชำระราคา EOD
    │   ├── hedge-fund-metrics.ts                 # คำนวณ NAV, Drawdown, Sharpe, Sortino, Calmar, 95% VaR, Portfolio Greeks
    │   └── strategy-guidelines.ts                # สารานุกรม 8 กลยุทธ์ Option, เคส GOLD $1,000 USD, Smart Risk Coach
    ├── game-engine/                              # ★ ระบบเกม เนื้อเรื่อง การสอน สมาชิก และ Cloud Save ★
    │   ├── story-system.ts                       # พี่เลี้ยง 3 คน, ค่าพลัง 5 ด้าน, Affinity Tiers, สุ่มข่าวกระซิบใบ้ล่วงหน้า, ฉากจบ 50 วัน
    │   ├── tutorial-coach.ts                     # หลักสูตรสอนเล่น 5 วันแรก, สแกนความน่าจะเป็นจากข่าว, Action Debrief
    │   ├── session-service.ts                    # จัดการแคมเปญ 50 วัน, 3 ช่วงเวลา/วัน, ตรวจสิทธิ์เจ้าของเซฟ, Auto-Save Sync
    │   ├── auth-service.ts                       # สมัคร/ล็อกอิน Username+Password (scrypt), จัดการ HttpOnly Auth & Guest Cookies
    │   └── save-service.ts                       # จัดการ Cloud Save Slots (CRUD), โอนย้ายเซฟ Guest, Export/Import JSON
    ├── components/
    │   ├── game/
    │   │   ├── ThreeTradingFloorScene.tsx        # โลก 3D ห้องบัญชาการกองทุน (Three.js + Raycaster + แสงตามเวลา)
    │   │   ├── LiveScrollingTicker.tsx           # แถบราคาวิ่งต่อเนื่อง (Seamless Marquee + Live Micro-Tick)
    │   │   ├── AssetSelectorDropdown.tsx         # Drop-down เลือกสินค้าสไตล์แพลตฟอร์มเทรดจริง (ค้นหา/กรอง/Sparkline)
    │   │   ├── AssetStrategyDeck.tsx             # การ์ดกลยุทธ์หลายขาแยกตามสินค้าพร้อมกราฟ Payoff ย่อ
    │   │   ├── HedgeFundPortfolioBook.tsx        # สมุดคำสั่งระดับ Hedge Fund (แยกสี Asset + เส้นโยงขากลยุทธ์)
    │   │   ├── OrderOutcomeInspectorModal.tsx    # หน้าต่าง Order Info (Portal + Projected Path + What-If & IV Simulator)
    │   │   ├── GuidedTutorialSystem.tsx          # Startup Mode + Simulation/Time-Skip Guide + โค้ช 5 วัน + Action Debrief
    │   │   └── AccountSaveModal.tsx              # หน้าต่าง Login/Register + Cloud Save Slots Manager + JSON Backup
    │   └── terminal/
    │       ├── BloombergWorkstation.tsx          # คอนโทรลเลอร์หลักเชื่อม 3D Scene, Status Bar, Command Dock และ Modals
    │       ├── CandlestickChart.tsx              # กราฟแท่งเทียน OHLCV + SMA 7/20 + Sub-panel IV% + เส้น Strike/Liq
    │       ├── PayoffChart.tsx                   # กราฟจำลองกำไร-ขาดทุนวันหมดอายุ & กลางอายุ (At Expiry vs T+50% BS)
    │       ├── EquityDrawdownChart.tsx           # กราฟ Fund NAV vs Benchmark + Underwater Drawdown (%)
    │       ├── OptionLabAndGuide.tsx             # หน้าจอ Option Chain สด + คู่มือกลยุทธ์ & เคส GOLD $1,000 USD
    │       ├── MentorCareerModal.tsx             # เลานจ์พี่เลี้ยง + กระดานข่าวกระซิบ (ป้าย NEW กะพริบ + ปุ่มลบ)
    │       └── SettlementAndFinaleModals.tsx     # ใบสรุปผลหลังตลาดปิด (EOD Tear Sheet) & รายงานจบแคมเปญ 50 วัน
    └── app/
        ├── layout.tsx                            # โหลดฟอนต์ IBM Plex Sans Thai + JetBrains Mono & Metadata
        ├── globals.css                           # 4 ธีมสี Bloomberg + Keyframes (Marquee, Next Pulse, NEW Blink, Micro-Tick)
        ├── page.tsx                              # Server Component โหลด User, Cloud Saves, Active Session & Leaderboard
        └── api/
            ├── health/route.ts                   # Healthcheck ตรวจการเชื่อมต่อ PostgreSQL
            ├── trade-system/quote/route.ts       # API แยกอิสระสำหรับดึง Option Chain & Payoff Preview
            ├── session/route.ts                  # GET/POST โหลดหรือสร้างแคมเปญใหม่ (รองรับทั้ง Auth User & Guest)
            ├── session/[id]/trade/route.ts       # POST ส่งคำสั่งซื้อขายพร้อมตรวจสิทธิ์เจ้าของเซฟ
            ├── session/[id]/phase/route.ts       # POST เปลี่ยนช่วงเวลา, เร่งเวลา, กิจกรรม, เนื้อเรื่อง, ลบข่าวกระซิบ, ตั้งค่าจอ
            ├── auth/register/route.ts            # POST สมัคร Username + Password & โอนเซฟ Guest
            ├── auth/login/route.ts               # POST เข้าสู่ระบบ & โหลดเซฟล่าสุด
            ├── auth/logout/route.ts              # POST ออกจากระบบ & ล้าง Cookie/DB Token
            ├── auth/me/route.ts                  # GET ตรวจสถานะล็อกอินปัจจุบัน + รายการ Save Slots
            ├── saves/route.ts                    # GET รายการเซฟ / POST สร้าง-ทับ Save Slot / Import JSON Backup
            └── saves/[slotId]/route.ts           # POST โหลด Save Slot / DELETE ลบช่องเซฟ
```

---

## 3. สถาปัตยกรรมระบบ Trade System (แยกอิสระจากตัวเกม)

โมดูลทั้งหมดใน `src/trade-system/` ออกแบบเป็น Pure TypeScript Logic ที่ไม่ผูกติดกับ UI หรือฐานข้อมูล สามารถนำไปใช้ทดสอบ Backtest หรือต่อยอดเป็นบริการ API แยกได้ทันที

### 3.1 สินค้าโภคภัณฑ์ 10 ชนิด (สกุลเงินจำลอง USDF)
| Code | ชื่อสินค้า | กลุ่ม (Sector) | ราคาเริ่มต้น | Base Annual IV | สีประจำสินค้า |
|---|---|---|---:|---:|---|
| `GOLD` | ทองคำ | โลหะมีค่า / Safe Haven | `$1,000` | `18%` | `#F59E0B` |
| `OIL` | น้ำมันดิบ | พลังงานหลัก | `$80` | `34%` | `#F97316` |
| `RICE` | ข้าวสารตลาดโลก | ธัญพืชหลัก | `$450` | `24%` | `#10B981` |
| `COCOA` | โกโก้ | สินค้าเกษตรเขตร้อน (Softs) | `$750` | `42%` | `#E879F9` |
| `CORN` | ข้าวโพดเลี้ยงสัตว์ | ธัญพืช / เชื้อเพลิงชีวภาพ | `$220` | `26%` | `#FACC15` |
| `NATGAS` | ก๊าซธรรมชาติ | พลังงานไฟฟ้า / ปิโตรเคมี | `$40` | `54%` | `#06B6D4` |
| `SILVER` | แร่เงิน | โลหะมีค่ากึ่งอุตสาหกรรม | `$120` | `31%` | `#CBD5E1` |
| `COPPER` | ทองแดง | โลหะอุตสาหกรรม | `$400` | `27%` | `#FB7185` |
| `WHEAT` | ข้าวสาลี | ธัญพืชยุทธศาสตร์ | `$260` | `30%` | `#A3E635` |
| `COFFEE` | กาแฟอาราบิก้า | Softs / โลจิสติกส์ | `$310` | `35%` | `#A78BFA` |

### 3.2 ความเชื่อมโยงข้ามตลาด (Cross-Commodity Spillover Matrix)
ใน `resolveDailyMarketClose()` (`src/trade-system/price-engine.ts`):
- เมื่อข่าวปล่อยช่วง `PRE_OPEN` / `MARKET_OPEN` ระบบจะให้ตลาดรับรู้เบื้องต้นแบบ **Pre-settlement whisper (~12% ของ drift และ ~35% ของ IV shift)**
- เมื่อผู้เล่นกด **ปิดตลาด (`POST_CLOSE`)** แรงกระแทกพื้นฐานอีก **88%** จะสะท้อนเข้าแท่งเทียนจริง พร้อมส่งต่อแรงกระเพื่อมไปยังสินค้าที่เกี่ยวข้องตาม `CROSS_COMMODITY_SPILLOVER` (เช่น `NATGAS` พุ่ง → ต้นทุนปุ๋ยกระทบ `CORN / WHEAT / RICE`, `OIL` พุ่ง → ดีมานด์เอทานอลดึง `CORN`, `GOLD ↔ SILVER`) ผสมกับสัญญาณรบกวนแบบ Box-Muller Gaussian Noise (`~0.58 × dailySigma`) และ Mean Reversion ของ IV

### 3.3 ระบบคำนวณ Option (Black-Scholes-Merton)
ไฟล์ `src/trade-system/black-scholes.ts`:
- ใช้ **Abramowitz & Stegun approximation** สำหรับฟังก์ชันแจกแจงปกติสะสม $N(x)$
- คำนวณราคาและ Greeks ต่อหน่วยครบ 4 ค่า: `Delta (Δ)`, `Gamma (Γ)`, `Theta (Θ ต่อวันทำการ, ฐาน 252 วัน/ปี)`, `Vega (ต่อ +1% IV)`
- จำลอง **Volatility Smile / Skew** (`getStrikeSkewedVol`) ให้ Strike ปีกนอก (OTM/ITM ไกล) มีค่า IV สูงกว่า ATM เล็กน้อยเหมือนตลาดจริง
- กำหนด Bid/Ask Spread ระดับสถาบัน (`±0.8%` ของ Fair Value)

### 3.4 กลยุทธ์หลายขา (8 Multi-Leg Strategy Templates) & การเชื่อมโยง (`strategyGroupId`)
1. `PROTECTIVE_PUT` (ถือ Spot + ซื้อ OTM Put)
2. `COLLAR` (ถือ Spot + ซื้อ OTM Put + ขาย OTM Call)
3. `COVERED_CALL` (ถือ Spot + ขาย OTM Call)
4. `BULL_CALL_SPREAD` (ซื้อ ATM Call + ขาย OTM Call)
5. `BEAR_PUT_SPREAD` (ซื้อ ATM Put + ขาย OTM Put)
6. `LONG_STRADDLE` (ซื้อ ATM Call + ซื้อ ATM Put)
7. `LONG_STRANGLE` (ซื้อ OTM Call + ซื้อ OTM Put)
8. `IRON_CONDOR` (ขายกรอบใน Put/Call + ซื้อปีกนอก Put/Call กันความเสี่ยง)

> **Smart Spot Binding & Group Linking**: เมื่อเปิดกลยุทธ์ที่ต้องใช้ Spot (`PROTECTIVE_PUT`, `COLLAR`, `COVERED_CALL`) ระบบจะตรวจหา Spot ที่ยังไม่ได้ผูกกลุ่มในพอร์ตก่อนแล้วดึงมาผูก `strategyGroupId` เดียวกัน (ซื้อเพิ่มเฉพาะหน่วยที่ขาด) พร้อมบันทึก `entryUnderlyingPrice` และ `entryImpliedVol` ทำให้ใน **Hedge Fund Order Book** แสดงเส้นวงจรเชื่อมโยงทุกขาเข้าด้วยกัน และสามารถกด **Take Profit / Cut Loss ยกชุด (`STRATEGY_CLOSE`)** หรือเปิด **`Order Info`** ได้แม่นยำ

---

## 4. สถาปัตยกรรมระบบ Game Engine, พี่เลี้ยง และระบบสอนเล่น

### 4.1 วงจร 3 ช่วงเวลาในแต่ละวัน (Turn-Based 50 Days)
1. **`PRE_OPEN` (ก่อนตลาดเปิด)**: สุ่มข่าวเช้า 2 ข่าว (ให้ความสำคัญกับข่าวลูกโซ่ที่ครบกำหนดวันก่อน), สุ่มข่าวกระซิบตามค่า Affinity ของพี่เลี้ยง, ผู้เล่นทำกิจกรรมพัฒนาตนเอง (1 ครั้ง/วัน) และวางแผนเปิด/ปิดออเดอร์
2. **`MARKET_OPEN` (ตลาดเปิดทำการ)**: ปล่อยข่าวด่วนระหว่างวันเพิ่ม 1 ข่าว, แถบ Ticker เพิ่มความถี่ Micro-Tick, ผู้เล่นปรับออเดอร์ครั้งสุดท้าย
3. **`POST_CLOSE` (หลังตลาดปิด)**: เฉลยราคาปิด OHLCV, ชำระค่า Funding Rate ของ Perp, ตรวจ Liquidation (เทียบ High/Low/Close), ชำระราคา Option ที่หมดอายุ (`expiryDay <= currentDay`), บันทึก `navHistory` snapshot, และแสดง **EOD Settlement Tear Sheet**
4. **`COMPLETED` (จบ Day 50)**: ประเมินอันดับกองทุน (`S+`, `S`, `A`, `B`, `C`, `D`), บทสรุปจากพี่เลี้ยงที่สนิทที่สุด, และบันทึกคะแนนเข้า `fund_leaderboard`

### 4.2 ระบบพี่เลี้ยง (Mentor Affinity & Foresight Whispers)
- **รินรดา (Rinrada — CRO)**: ลดค่าธรรมเนียมสูงสุด `40%` ตาม `riskDiscipline`, สุ่มเตือนพอร์ตไร้ประกันขาลง
- **มาร์คัส (Marcus — Macro Head)**: เมื่อ `macroInsight >= 22` ปลดล็อกตัวเลขคาดการณ์แรงข่าว; สุ่ม **กระซิบใบ้เหตุการณ์ล่วงหน้า 1–2 วัน** โดยไปเพิ่มเหตุการณ์จริงลงใน `market.scheduledChains` ทำให้ข่าวเกิดจริงในวันถัดไป!
- **โซระ (Sora — Volatility Quant)**: เมื่อ `quantSkill >= 22` ปลดล็อกสัญญาณกลยุทธ์แนะนำ; สุ่มสแกนสินค้าที่ `IV` แพง/ถูกผิดปกติ
- **ระดับความสนิท (`getAffinityTierInfo`)**:
  - Level 1 (`<24`): โอกาสใบ้ข่าว `20%`
  - Level 2 (`24–41`): โอกาสใบ้ข่าว `48%`
  - Level 3 (`42–64`): โอกาสใบ้ข่าว `72%`
  - Level 4 (`65+`): โอกาสใบ้ข่าว `90%`
- กระดานข่าวกระซิบแสดงป้าย **`NEW • ล่าสุด` กะพริบ** และมีปุ่ม **`ลบ` (`DISMISS_WHISPER`)** บันทึกลงฐานข้อมูลถาวร

### 4.3 ระบบสอนเล่นเข้มข้น 5 วันแรก (`tutorial-coach.ts`)
- หน้าต่างเริ่มเกม (`StartupModeModal`) อธิบายคำเตือนสถานการณ์จำลอง 100%, **Guide ระบบ Simulated & การกดปุ่ม Next ข้ามเวลา**, และให้เลือกโหมด `Guided 5-Day Bootcamp` vs `Free Play` (พร้อมลิงก์เข้าสู่ระบบเพื่อโหลดเซฟต่อ)
- คำนวณ **กรอบราคาคาดการณ์ 5 วัน (1-SD Expected Move)** และ **แถบเปอร์เซ็นต์ความน่าจะเป็น (ขึ้น / ในกรอบ / ลง)** พร้อมแนะนำครบทั้ง `Buy`, `Sell`, `Set Strategy`, `Take Profit`, และ `Cut Loss`
- แสดง **Pop-up Action Debrief** อธิบายผลลัพธ์และแผน TP/SL ทุกครั้งที่ผู้เล่นส่งคำสั่ง (เมื่อเปิดโหมดสอนอัตโนมัติ)

---

## 5. การออกแบบฐานข้อมูล & Game Save Data (ให้เล่นต่อเนื่องเมื่อปิดเกม)

### 5.1 Entity-Relationship Diagram (PostgreSQL)

```text
┌─────────────────────┐        1 : N        ┌──────────────────────────┐
│        users        │────────────────────▶│      auth_sessions       │
├─────────────────────┤                     ├──────────────────────────┤
│ id (PK)             │                     │ token_hash (PK, SHA-256) │
│ username (UNIQUE)   │                     │ user_id (FK -> users)    │
│ display_name        │                     │ expires_at (30 days)     │
│ password_hash       │                     │ created_at               │
│ created_at          │                     └──────────────────────────┘
│ updated_at          │
└──────────┬──────────┘
           │
           ├──────────── 1 : N ────────────▶┌──────────────────────────┐
           │                                │      game_sessions       │ (Active Live Save)
           │                                ├──────────────────────────┤
           │                                │ id (PK, SES_...)         │
           │                                │ user_id (FK, nullable)   │
           │                                │ schema_version (int = 1) │
           │                                │ save_slot_name           │
           │                                │ current_day, phase       │
           │                                │ cash_usd, high_water_mark│
           │                                │ market_state_json (JSONB)│
           │                                │ portfolio_state_json     │
           │                                │ story_state_json (JSONB) │
           │                                │ terminal_config_json     │
           │                                │ updated_at               │
           │                                └────────────┬─────────────┘
           │                                             │ 1 : N (session_id)
           │                                             ▼
           │                                ┌──────────────────────────┐
           │                                │        trade_logs        │ (Audit Blotter)
           │                                └──────────────────────────┘
           │
           ├──────────── 1 : N ────────────▶┌──────────────────────────┐
           │                                │     game_save_slots      │ (Cloud Checkpoints)
           │                                ├──────────────────────────┤
           │                                │ id (PK, AUTO_ / SAV_...) │
           │                                │ user_id (FK -> users)    │
           │                                │ slot_label, is_auto_save │
           │                                │ schema_version (int = 1) │
           │                                │ nav_usd, total_return_pct│ (Pre-computed KPIs
           │                                │ max_drawdown_pct, sharpe │  for fast listing!)
           │                                │ open_positions_count     │
           │                                │ *_state_json (4 JSONB)   │
           │                                │ saved_at                 │
           │                                └──────────────────────────┘
           │
           └──────────── 1 : N (nullable) ─▶┌──────────────────────────┐
                                            │     fund_leaderboard     │
                                            └──────────────────────────┘
```

### 5.2 กลไกเล่นต่อเนื่อง 3 ชั้น (3-Tier Save Continuity Architecture)
เพื่อให้ผู้เล่น **ปิดแท็บ ปิดเบราว์เซอร์ รีสตาร์ตเครื่อง หรือย้ายไปเล่นบนมือถือ/คอมอีกเครื่อง** แล้วเล่นต่อได้ทันทีโดยไม่เสียความคืบหน้า:

1. **ชั้นที่ 1 — Guest Seamless Continuity (ยังไม่ได้สมัครสมาชิก)**
   - ทันทีที่เล่น ระบบสร้างแถวใน `game_sessions` (`user_id = NULL`) และฝัง Cookie `alpha9_guest_sid` (`HttpOnly`, อายุ 30 วัน) + สำรอง ID ไว้ใน `localStorage` (`alpha9_last_guest_sid`)
   - เมื่อปิดเบราว์เซอร์แล้วเปิดใหม่ในเครื่องเดิม Server Component (`src/app/page.tsx`) จะอ่าน Cookie และโหลดพอร์ตเดิมกลับมาทันที
2. **ชั้นที่ 2 — Account Auto-Save (สมัครด้วย Username + Password)**
   - เมื่อ Guest สมัครบัญชี (`POST /api/auth/register`) สามารถเลือก **โอนย้ายพอร์ตที่กำลังเล่นอยู่ (`claimGuestSessionForUser`)** เข้าบัญชีได้ทันที
   - ทุกครั้งที่ส่งคำสั่งซื้อขาย, เปลี่ยนช่วงเวลา, เร่งเวลา, ทำกิจกรรมพี่เลี้ยง หรือตอบเนื้อเรื่อง ระบบจะอัปเดตทั้ง `game_sessions` และซิงก์ช่อง **`AUTO-SAVE` (`AUTO_<userId>`)** ใน `game_save_slots` อัตโนมัติ
   - การยืนยันตัวตนใช้ Cookie `alpha9_auth_token` (`HttpOnly`, `SameSite=Lax`, `Secure` บน HTTPS/Vercel, อายุ 30 วัน) โดยเก็บเฉพาะค่าแฮช **SHA-256** ในตาราง `auth_sessions` → **ไม่เก็บ Plaintext Token และไม่พึ่งหน่วยความจำ RAM ของเซิร์ฟเวอร์** (ทำงานได้ 100% บน Vercel Serverless)
3. **ชั้นที่ 3 — Manual Cloud Save Slots & Portable JSON Backup**
   - ผู้เล่นที่ล็อกอินสามารถสร้างจุดเซฟตั้งชื่อเองได้สูงสุด **10 ช่อง** (`ก่อนข่าวใหญ่ Day 5`, `ทดลอง Iron Condor`) พร้อม **โหลดเล่นต่อ (Load)**, **บันทึกทับ (Overwrite)**, และ **ลบ (Delete)**
   - ตาราง `game_save_slots` เก็บคอลัมน์ Metadata (`nav_usd`, `total_return_pct`, `max_drawdown_pct`, `open_positions_count`) แยกออกจากก้อน JSONB ทำให้หน้าลิสต์เซฟโหลดเร็วมากโดยไม่ต้องดึงข้อมูล OHLCV/News ทั้งก้อนมาคำนวณใหม่
   - รองรับ **Export / Import ไฟล์ `.json` (`format: "ALPHA9_SAVE_BACKUP"`)** พร้อมฟิลด์ `schemaVersion` สำหรับรองรับการ Migration ในอนาคตเมื่ออัปเดตเวอร์ชันเกม

### 5.3 ความปลอดภัยของรหัสผ่านและการแยกสิทธิ์ข้อมูล
- **Password Hashing**: `crypto.scryptSync(password, random16ByteSalt, 64)` เก็บในรูปแบบ `scrypt:<saltHex>:<hashHex>` และตรวจสอบด้วย `crypto.timingSafeEqual()` เพื่อป้องกัน Timing Attack
- **Ownership Isolation**:
  - `GET /api/session` หากล็อกอินอยู่จะอ่านได้เฉพาะ `game_sessions` ที่มี `user_id = currentUser.id`
  - `POST /api/session/[id]/trade` และ `POST /api/session/[id]/phase` ตรวจว่าหาก `row.userId !== null` และไม่ตรงกับ `currentUser.id` จะคืน `HTTP 403 Forbidden` ทันที
  - `/api/saves` และ `/api/saves/[slotId]` บังคับตรวจ `userId` ทุกคำสั่ง

---

## 6. เอกสาร API Reference

| Method | Endpoint | คำอธิบาย | Auth |
|---|---|---|---|
| `GET` | `/api/health` | ตรวจสถานะเซิร์ฟเวอร์และ DB (`select 1`) | Public |
| `GET` | `/api/trade-system/quote` | คำนวณ Option Chain & Payoff preview (`?asset=GOLD&dte=10&template=PROTECTIVE_PUT&qty=1`) | Public |
| `GET` | `/api/session` | โหลดเซสชันล่าสุดของผู้ใช้ (หรือ Guest cookie) + saves + leaderboard | Optional |
| `POST` | `/api/session` | สร้างแคมเปญ 50 วันรอบใหม่ (`playerName`, `fundName`, `starterPreset`, `playMode`) | Optional |
| `POST` | `/api/session/[id]/trade` | ส่งคำสั่ง `SPOT`, `PERP_OPEN`, `PERP_CLOSE`, `OPTION_OPEN`, `OPTION_CLOSE`, `STRATEGY_TEMPLATE`, `STRATEGY_CLOSE` | Owner / Guest |
| `POST` | `/api/session/[id]/phase` | ส่ง Action: `ADVANCE_PHASE`, `FAST_FORWARD_DAYS`, `DAILY_ACTION`, `STORY_CHOICE`, `UPDATE_CONFIG`, `DISMISS_WHISPER` | Owner / Guest |
| `GET` | `/api/auth/me` | ตรวจสถานะผู้ใช้ปัจจุบันและรายการ Cloud Save Slots | Optional |
| `POST` | `/api/auth/register` | สมัครบัญชีใหม่ (`username`, `password`, `guestSessionId`, `keepCurrentProgress`) | Public |
| `POST` | `/api/auth/login` | เข้าสู่ระบบ (`username`, `password`, `guestSessionId`, `saveCurrentGuestToAccount`) | Public |
| `POST` | `/api/auth/logout` | เพิกถอน token ใน DB และล้าง Cookie | Optional |
| `GET` | `/api/saves` | ดึงรายการ Cloud Save Slots ของบัญชีที่ล็อกอิน | **Required (401)** |
| `POST` | `/api/saves` | สร้าง/ทับ Save Slot หรือ `action: "IMPORT_BACKUP"` นำเข้าไฟล์ JSON | **Required (401)** |
| `POST` | `/api/saves/[slotId]` | โหลด Save Slot กลับมาเป็น Active Session เพื่อเล่นต่อ | **Required (401)** |
| `DELETE` | `/api/saves/[slotId]` | ลบช่องเซฟแบบ Manual (ห้ามลบช่อง `AUTO-SAVE` หลัก) | **Required (401)** |

---

## 7. แผนและขั้นตอนการนำขึ้น Git + Vercel + Cloud PostgreSQL

> **หมายเหตุสำคัญสำหรับ Vercel**: Vercel เป็น **Serverless Platform** ไม่มี PostgreSQL ในเครื่องและห้ามเก็บไฟล์ Save ลงดิสก์ (ephemeral filesystem) ดังนั้นต้องเชื่อมต่อกับ **Managed Cloud PostgreSQL** ที่มี Connection Pooling เช่น **Neon** (แนะนำ ใช้งานร่วมกับ Vercel Marketplace ได้ดีที่สุด มี Free Tier), **Supabase**, หรือ **Prisma Postgres**

### ขั้นตอนที่ 1: เตรียมและอัปโหลดโค้ดขึ้น GitHub
ตรวจสอบก่อนว่าไฟล์ `.gitignore` มีอยู่แล้ว (มี `.env`, `node_modules`, `.next` เรียบร้อย) และ **ห้าม commit ไฟล์ `.env` ขึ้น Git เด็ดขาด**

```bash
# 1. สร้าง Git repo และตรวจสถานะ (ต้องไม่เห็น .env ในรายการ)
git init
git status

# 2. Commit โค้ดครั้งแรก
git add .
git commit -m "feat: initial release of ALPHA-9 3D Option Strategy Hedge Fund Simulator with Cloud Save"

# 3. เชื่อมไปยัง GitHub Repository ของคุณ (สร้าง repo เปล่าบน github.com ก่อน)
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/alpha9-option-terminal.git
git push -u origin main
```

### ขั้นตอนที่ 2: สร้างฐานข้อมูล Cloud PostgreSQL (แนะนำ: Neon บน Vercel)
1. ไปที่ [vercel.com](https://vercel.com) → **Add New → Project** → เลือก Import repo `alpha9-option-terminal` จาก GitHub
2. (วิธีที่ง่ายที่สุด) ในหน้า Vercel Project ไปที่แท็บ **Storage** → **Create Database** → เลือก **Neon (Serverless Postgres)** (หรือสมัครที่ [neon.tech](https://neon.tech) / [supabase.com](https://supabase.com) แล้วคัดลอก **Pooled Connection String**)
3. ตั้งค่า **Environment Variables** ใน Vercel (`Project Settings → Environment Variables`):
   - `DATABASE_URL` = `postgresql://USER:PASSWORD@HOST-pooler.region.aws.neon.tech/neondb?sslmode=require`
   - `DATABASE_SSL` = `true` (optional แต่แนะนำเพื่อความแน่นอน — ไฟล์ `src/db/index.ts` รองรับ SSL และจำกัด `max: 5` connection/instance อัตโนมัติเมื่อ `VERCEL === "1"`)

### ขั้นตอนที่ 3: Push โครงสร้างตารางฐานข้อมูล (Drizzle Schema) ขึ้น Cloud DB
จากเครื่องของคุณ รันคำสั่งต่อไปนี้โดยใช้ URL ของ Cloud PostgreSQL (แนะนำใช้ Direct/Unpooled URL ตอน push schema ถ้ามี หรือ Pooled URL ก็ได้):

```bash
# 1. Push schema ขึ้น Cloud DB
npx drizzle-kit push --url="postgresql://USER:PASSWORD@HOST.region.aws.neon.tech/neondb?sslmode=require"

# 2. (ทางเลือก) Seed ข้อมูลคู่แข่งกองทุนพี่เลี้ยง 3 อันดับลง fund_leaderboard
psql "postgresql://USER:PASSWORD@HOST.region.aws.neon.tech/neondb?sslmode=require" -c "
INSERT INTO fund_leaderboard (session_id, player_name, fund_name, final_nav_usd, total_return_pct, max_drawdown_pct, sharpe_ratio, ending_rank, completed_days)
VALUES
  ('BENCH_SORA', 'Sora (Quant Lead)', 'GAMMA CONVEXITY DESK', 134800, 34.80, 6.40, 2.35, 'S+', 50),
  ('BENCH_MARCUS', 'Marcus (Macro Head)', 'SUPER-CYCLE MACRO FUND', 124500, 24.50, 11.20, 1.78, 'S', 50),
  ('BENCH_RINRADA', 'Rinrada (CRO)', 'FORTRESS COLLAR PORTFOLIO', 116200, 16.20, 4.10, 2.10, 'S', 50);
"
```

### ขั้นตอนที่ 4: ตั้งค่า Build & Deploy บน Vercel
- **Framework Preset**: `Next.js` (ตรวจจับอัตโนมัติ)
- **Build Command**: `npm run build`
- **Install Command**: `npm install`
- **Node.js Version**: `20.x` หรือ `22.x`
- กด **Deploy** แล้วทดสอบลิงก์ Production:
  1. เปิด `https://<your-app>.vercel.app/api/health` → ต้องได้ `{"ok":true}`
  2. เปิดหน้าแรก → ตรวจว่าฉาก 3D Three.js โหลดลื่น + หน้าต่าง `StartupModeModal` แสดงขึ้น
  3. ทดสอบสมัครบัญชี `Username + Password` → เปิดกลยุทธ์ 1 ชุด → ปิดแท็บแล้วเปิดใหม่ → ต้องเข้าสู่ระบบและเห็นพอร์ตเดิมต่อได้ทันที!
  4. ทดสอบเปิดบน Browser อื่น (หรือโหมด Incognito) → ล็อกอินด้วย `Username + Password` เดิม → ต้องโหลดเซฟต่อเนื่องจาก Cloud ได้ทันที!

### ขั้นตอนที่ 5: Checklist ความปลอดภัย & Production Operations
- [ ] **Git Workflow**: ใช้ branch `dev` / `feature/*` แล้วเปิด Pull Request เข้า `main` เพื่อให้ Vercel สร้าง **Preview Deployment** อัตโนมัติก่อนขึ้น Production
- [ ] **Schema Migration Strategy**: เมื่อเริ่มมีผู้เล่นจริง ควรเปลี่ยนจาก `drizzle-kit push` เป็น `npx drizzle-kit generate` + `npx drizzle-kit migrate` เพื่อเก็บประวัติ migration ย้อนกลับได้ และอัปเดต `SAVE_SCHEMA_VERSION` เมื่อเปลี่ยนโครงสร้าง JSONB
- [ ] **Rate Limiting (แนะนำเพิ่มเติมเมื่อเปิดสาธารณะ)**: เพิ่ม Upstash Redis / Vercel Firewall Rate Limit ให้ `/api/auth/login` และ `/api/auth/register` (เช่น 10 req/นาที/IP) เพื่อป้องกัน brute-force password
- [ ] **Database Auto-Backup**: เปิด Point-in-Time Recovery (PITR) หรือ Daily Snapshot บน Neon/Supabase
- [ ] **Cleanup Guest Sessions เก่า**: ตั้ง Cron Job (Vercel Cron) ลบ `game_sessions` ที่ `user_id IS NULL` และไม่ได้อัปเดตเกิน 30 วัน เพื่อประหยัดพื้นที่ฐานข้อมูล

---

## 8. การรันพัฒนาบนเครื่อง (Local Development & Validation Commands)

```bash
# ติดตั้ง dependencies
npm install

# อัปเดต schema ลง PostgreSQL ในเครื่อง
npx drizzle-kit push

# รันโหมดพัฒนา
npm run dev

# ชุดคำสั่งตรวจสอบคุณภาพโค้ดก่อน Push ขึ้น Git
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run build
```

---

## 9. บันทึกปัญหาที่พบและการแก้ไข (Lessons Learned)

1. **React Rules of Hooks ใน `OrderOutcomeInspectorModal`**
   - *ปัญหา*: เดิมมีคำสั่ง `if (!bundle) return null;` ก่อน `useMemo(...)` ทำให้เวลาเปิดหน้าต่าง `Order Info` เกิด runtime crash
   - *วิธีแก้*: แยก Outer Guard Component (`OrderOutcomeInspectorModal`) ที่ตรวจเงื่อนไขและ return `null` ก่อน render `OrderOutcomeInspectorInner` พร้อมกำหนด `key` เพื่อรีเซ็ต slider state อัตโนมัติเมื่อเปลี่ยนออเดอร์
2. **Modal ถูกตัดขอบจาก CSS `transform` (`animate-game-window`)**
   - *ปัญหา*: element ที่ใช้ `position: fixed` เมื่ออยู่ภายใน parent ที่มี CSS `transform` จะอ้างอิงขอบของ parent แทน viewport
   - *วิธีแก้*: แสดง `OrderOutcomeInspectorModal` และ `AccountSaveModal` ผ่าน `ReactDOM.createPortal(..., document.body)` ระดับ `z-[70]`–`z-[75]` และปรับ keyframe สิ้นสุดเป็น `transform: none`
3. **คลิกบน Pop-up แล้วทะลุไปโดนวัตถุ 3D Three.js ด้านหลัง**
   - *ปัญหา*: `window.addEventListener("pointerup")` ของ Three.js ทำงานแม้คลิกเริ่มบน HTML UI
   - *วิธีแก้*: เพิ่มการตรวจ `ev.target === renderer.domElement`, flag `startedOnCanvas`, prop `isUiBlocked` เมื่อเปิด modal ใดๆ และใส่ `onPointerDown={(e) => e.stopPropagation()}` บนทุก HUD/Modal
4. **การผูกกลุ่มคำสั่ง Multi-Leg Strategy**
   - *ปัญหา*: เดิมเมื่อเปิด `PROTECTIVE_PUT` ขา Spot กับ Put แยกกันอยู่ในพอร์ต ทำให้ดูยากว่ามาจากกลยุทธ์เดียวกัน
   - *วิธีแก้*: เพิ่ม `strategyGroupId`, `strategyTemplateId`, `strategyNameTh`, `entryUnderlyingPrice`, `entryImpliedVol` ในทั้ง `SpotPosition` และ `OptionPosition` พร้อมรองรับ `STRATEGY_CLOSE` และการวาดเส้นเชื่อมโยง (Circuit Rails) ใน `HedgeFundPortfolioBook`
5. **การแยกความสับสนของข้อความข่าวกระซิบพี่เลี้ยง**
   - *วิธีแก้*: เพิ่มป้าย `NEW • ล่าสุด` กะพริบ (`.animate-new-blink`) ให้ข้อความใหม่ และเพิ่ม endpoint `DISMISS_WHISPER` สำหรับลบข้อความเก่าออกจาก DB ถาวรเมื่อทำออเดอร์แล้ว

---

## 10. แนวทางต่อยอดในอนาคต (Future Roadmap สำหรับศึกษาต่อ)

- **Forgot Password / Email Recovery & OAuth**: ต่อยอดเพิ่ม Email verification หรือ Google/GitHub Login ผ่าน Auth.js / Clerk
- **Custom Multi-Leg Builder**: ให้ผู้เล่นเลือกผสมขา Call/Put หลาย Strike และหลายวันหมดอายุ (Calendar Spread, Diagonal Spread, Butterfly) เองได้อิสระ
- **Greeks Sensitivity Surface (3D Volatility Surface)**: ใช้ Three.js วาดพื้นผิว 3D Implied Volatility (Strike × DTE × IV%) กลางห้องโฮโลแกรม
- **Replay Mode & Post-Mortem Review**: ย้อนดูประวัติการตัดสินใจครบ 50 วันคู่กับข่าวที่เกิดขึ้นแต่ละวัน เพื่อประเมินจุดเข้า-ออก (Entry/Exit Attribution)
- **Multiplayer Seasonal Tournament**: จัดแข่งบริหารกองทุน 50 วันด้วย Seed ข่าวชุดเดียวกันทุกสัปดาห์เพื่อเทียบ Sharpe Ratio บนกระดานอันดับโลก
