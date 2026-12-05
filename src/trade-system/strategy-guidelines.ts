import {
  buildOptionQuote,
  getStrikeStep,
  roundToStrike,
  SimulatedLeg,
} from "./black-scholes";
import {
  ActiveDispatchedNews,
  CommodityCode,
  MarketSystemState,
  PortfolioState,
  StrategyTemplateId,
} from "./types";

export interface StrategyGuideEntry {
  id: StrategyTemplateId;
  code: string;
  nameTh: string;
  nameEn: string;
  badgeTh: string;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  marketViewTh: string;
  whenToUseTh: string;
  legsSummaryTh: string[];
  maxProfitTh: string;
  maxLossTh: string;
  greeksNoteTh: string;
  gold1000ExampleTh: string;
}

export const STRATEGY_GUIDELINES: Record<StrategyTemplateId, StrategyGuideEntry> =
  {
    PROTECTIVE_PUT: {
      id: "PROTECTIVE_PUT",
      code: "PROT-PUT",
      nameTh: "Protective Put (ซื้อพุทประกันพอร์ตขาลง)",
      nameEn: "Protective Put / Married Put",
      badgeTh: "จำกัดขาดทุน • ไม่จำกัดกำไร",
      difficulty: "BEGINNER",
      marketViewTh: "ถือของระยะกลาง-ยาว แต่กังวลข่าวร้ายกดราคาดิ่งแรงชั่วคราว",
      whenToUseTh:
        "ใช้เมื่อคุณถือ Spot อยู่แล้ว (หรือกำลังจะซื้อ Spot เช่น GOLD $1,000) และต้องการล็อกผลขาดทุนสูงสุดให้ชัดเจนเหมือนทำประกันภัยรถยนต์",
      legsSummaryTh: [
        "ขาที่ 1: ถือครอง หรือ ซื้อ Spot สินค้าอ้างอิง (ถ้ามี Spot ในพอร์ตครบแล้ว ระบบจะซื้อเฉพาะ Put ให้โดยอัตโนมัติ!)",
        "ขาที่ 2: ซื้อ LONG PUT ที่ราคาใช้สิทธิ์ต่ำกว่าราคาตลาดเล็กน้อย (OTM ~5%)",
      ],
      maxProfitTh: "ไม่จำกัด (Unlimited Upside หักค่าเบี้ยประกัน Put เล็กน้อย)",
      maxLossTh:
        "จำกัดชัดเจน = (ราคาต้นทุน Spot - Strike ของ Put) + ค่าพรีเมียม Put ที่จ่ายไป",
      greeksNoteTh:
        "Delta เป็นบวก (+0.65 ถึง +0.80), Vega เป็นบวก (ได้เปรียบเวลาตลาดแพนิกค่า IV พุ่ง!), เสียค่าเสื่อมเวลา Theta เล็กน้อยแลกความอุ่นใจ",
      gold1000ExampleTh:
        "ถือ GOLD 1 หน่วย ($1,000) + ซื้อ Put Strike $950 จ่ายพรีเมียม ~$14 -> ต่อให้ทองคำถล่มเหลือ $700 คุณใช้สิทธิ์ขายที่ $950 ขาดทุนสูงสุดหยุดนิ่งแค่ -$64 (-6.4%) เท่านั้น!",
    },
    COLLAR: {
      id: "COLLAR",
      code: "COLLAR",
      nameTh: "Protective Collar (ล้อมกรอบจำกัดความเสี่ยงต้นทุนต่ำ)",
      nameEn: "Zero/Low-Cost Collar",
      badgeTh: "ประหยัดค่าประกัน • ล็อกกรอบบน-ล่าง",
      difficulty: "INTERMEDIATE",
      marketViewTh: "ค่อยๆ ปรับขึ้นหรือผันผวนสูง ต้องการป้องกันขาลงโดยไม่อยากจ่ายค่า Put แพง",
      whenToUseTh:
        "เหมาะมากเมื่อถือ GOLD $1,000 ตอนค่าความผันผวน (IV) แพง! เราขาย OTM Call ด้านบนเพื่อเอาเงินค่าพรีเมียมมาจ่ายค่าซื้อ OTM Put ด้านล่าง",
      legsSummaryTh: [
        "ขาที่ 1: ถือครอง หรือ ซื้อ Spot สินค้าอ้างอิง",
        "ขาที่ 2: ซื้อ LONG PUT นอกเงิน (OTM ล่าง) เพื่อกั้นพื้นขาดทุน",
        "ขาที่ 3: ขาย SHORT CALL นอกเงิน (OTM บน) เพื่อรับพรีเมียมมาช่วยจ่ายค่า Put",
      ],
      maxProfitTh: "จำกัดที่ (Strike ของ Call - ต้นทุน Spot) +/- พรีเมียมสุทธิ",
      maxLossTh: "จำกัดที่ (ต้นทุน Spot - Strike ของ Put) +/- พรีเมียมสุทธิ",
      greeksNoteTh:
        "Vega และ Theta หักล้างกันเกือบเป็นศูนย์! ไม่เจ็บตัวจากเวลาเดินผ่าน (Zero/Low Theta bleed) เป็นท่าโปรดของสถาบันการเงิน",
      gold1000ExampleTh:
        "ถือ GOLD $1,000 + ซื้อ Put Strike $950 (จ่าย $14) + ขาย Call Strike $1,050 (รับเงิน $15) -> รับเงินสดสุทธิ +$1! ขาดทุนสูงสุดไม่เกิน -$49 และกำไรสูงสุดล็อกไว้ที่ +$51",
    },
    COVERED_CALL: {
      id: "COVERED_CALL",
      code: "COV-CALL",
      nameTh: "Covered Call (ถือของพร้อมขายคอลเก็บค่าเช่า)",
      nameEn: "Buy-Write / Covered Call",
      badgeTh: "สร้างกระแสเงินสด • ลดต้นทุนถือครอง",
      difficulty: "BEGINNER",
      marketViewTh: "ไซด์เวย์หรือปรับขึ้นช้าๆ ไม่คิดว่าราคาจะพุ่งทะลุแนวต้านแรง",
      whenToUseTh:
        "ใช้เมื่อมี Spot อยู่ในมือแล้วตลาดเริ่มซึมหรือค่า IV สูง การขาย OTM Call ช่วยสร้างรายได้ค่าพรีเมียมเข้าพอร์ตและลดต้นทุนเฉลี่ย",
      legsSummaryTh: [
        "ขาที่ 1: ถือครอง หรือ ซื้อ Spot สินค้าอ้างอิงเป็นหลักประกันเต็มจำนวน",
        "ขาที่ 2: ขาย SHORT CALL ที่ราคาใช้สิทธิ์สูงกว่าราคาปัจจุบัน (OTM บน)",
      ],
      maxProfitTh: "(Strike ของ Call - ต้นทุน Spot) + ค่าพรีเมียม Call ที่ได้รับ",
      maxLossTh:
        "กันชนขาลงได้เท่ากับค่าพรีเมียมที่รับมา (แต่ถ้าราคาร่วงหนักเกินค่าพรีเมียม ยังขาดทุนตาม Spot ได้!)",
      greeksNoteTh:
        "Theta เป็นบวก (+Theta ได้เงินทุกวันที่เวลาผ่านไป), Vega เป็นลบ (ได้เปรียบเมื่อ IV ลดลง)",
      gold1000ExampleTh:
        "ถือ GOLD $1,000 + ขาย Call Strike $1,050 รับเงินสดทันที $15 -> ลดต้นทุนทองคำเหลือ $985 (กันชนขาลงได้ 1.5% แต่ไม่ได้จำกัดขาดทุนก้อนใหญ่เหมือน Protective Put)",
    },
    BULL_CALL_SPREAD: {
      id: "BULL_CALL_SPREAD",
      code: "BULL-SPRD",
      nameTh: "Bull Call Spread (เก็งขาขึ้นแบบจำกัดงบและลดพิษ IV)",
      nameEn: "Vertical Debit Call Spread",
      badgeTh: "เก็งขาขึ้น • ประหยัดงบ • ความเสี่ยงคงที่",
      difficulty: "BEGINNER",
      marketViewTh: "มั่นใจข่าวบวกดันราคาขึ้นในระดับเป้าหมายชัดเจน",
      whenToUseTh:
        "ใช้แทนการซื้อ Call เดี่ยวเมื่อค่าพรีเมียมแพง! การขาย Call ตัวไกลช่วยลดต้นทุนค่าเข้าสถานะลง 30%-45% และไม่ต้องกลัวโดนบังคับล้างพอร์ตแบบ Perp",
      legsSummaryTh: [
        "ขาที่ 1: ซื้อ LONG CALL ที่ใกล้ราคาตลาด (ATM)",
        "ขาที่ 2: ขาย SHORT CALL ที่ราคาสูงขึ้นไป (OTM บน) วันหมดอายุเดียวกัน",
      ],
      maxProfitTh: "(ส่วนต่างราคา Strike ทั้งสองขา - ค่าพรีเมียมสุทธิที่จ่าย) × จำนวนหน่วย",
      maxLossTh: "จำกัดแค่ 'ค่าพรีเมียมสุทธิที่จ่ายไปตอนเริ่ม' เท่านั้น 100%",
      greeksNoteTh:
        "Delta เป็นบวก, ลดผลกระทบด้านลบของ Theta และ IV Crush ได้ดีกว่าซื้อ Call ขาเดียวมาก",
      gold1000ExampleTh:
        "แทนที่จะใช้เงิน $1,000 ซื้อทองคำเต็มก้อน ใช้เงินเพียง ~$18 ซื้อ Call $1,000 ขาย Call $1,050 เพื่อลุ้นกำไรสูงสุด $32 (คิดเป็น ROI >170% บนเงินที่วาง) และขาดทุนสูงสุดหยุดแค่ $18!",
    },
    BEAR_PUT_SPREAD: {
      id: "BEAR_PUT_SPREAD",
      code: "BEAR-SPRD",
      nameTh: "Bear Put Spread (เก็งขาลงอย่างมีเพดานความเสี่ยง)",
      nameEn: "Vertical Debit Put Spread",
      badgeTh: "เก็งขาลง • ไม่เสี่ยงโดนลากล้างพอร์ต",
      difficulty: "BEGINNER",
      marketViewTh: "คาดว่าราคาจะปรับตัวลงจากข่าวลบ อุปทานล้น หรือฟองสบู่แตก",
      whenToUseTh:
        "ปลอดภัยกว่าการเปิด Short Perp ในตลาดโภคภัณฑ์ที่อาจเกิด Short Squeeze สวนทางกะทันหัน เพราะรู้ยอดขาดทุนสูงสุดตั้งแต่วินาทีแรกที่กดคำสั่ง",
      legsSummaryTh: [
        "ขาที่ 1: ซื้อ LONG PUT ที่ใกล้ราคาตลาด (ATM)",
        "ขาที่ 2: ขาย SHORT PUT ที่ราคาต่ำลงไป (OTM ล่าง) วันหมดอายุเดียวกัน",
      ],
      maxProfitTh: "(ส่วนต่างราคา Strike ทั้งสองขา - ค่าพรีเมียมสุทธิที่จ่าย) × จำนวนหน่วย",
      maxLossTh: "จำกัดแค่ 'ค่าพรีเมียมสุทธิที่จ่ายไป' ต่อให้ราคาพุ่งสวนขึ้นฟ้าก็ไม่โดน Margin Call!",
      greeksNoteTh: "Delta เป็นลบ (-Delta ทำกำไรเมื่อราคาสินค้าปรับตัวลดลง)",
      gold1000ExampleTh:
        "เมื่อธนาคารกลางขึ้นดอกเบี้ยแรง ซื้อ Put $1,000 ขาย Put $950 จ่ายสุทธิ ~$17 ลุ้นทำกำไรสูงสุด $33 หากทองย่อลงแตะ $950",
    },
    LONG_STRADDLE: {
      id: "LONG_STRADDLE",
      code: "STRADDLE",
      nameTh: "Long Straddle (ดักข่าวใหญ่ระเบิดได้ทั้งขึ้นและลง)",
      nameEn: "ATM Long Straddle (Volatility Play)",
      badgeTh: "เก็งความผันผวนแรง • ไม่ต้องทายทิศ",
      difficulty: "INTERMEDIATE",
      marketViewTh:
        "กำลังจะมีเหตุการณ์ชี้ชะตา (ประชุมฉุกเฉิน, พายุเฮอริเคน, วิกฤตธนาคาร) ที่ราคาจะวิ่งแรงมาก แต่ไม่แน่ใจว่าจะพุ่งขึ้นหรือดิ่งลง!",
      whenToUseTh:
        "เข้าซื้อเมื่อค่า IV ยังไม่แพงเกินไป และคาดว่าราคาจริงจะกระโดดแรงเกินกว่าผลรวมค่าพรีเมียมทั้งสองฝั่ง",
      legsSummaryTh: [
        "ขาที่ 1: ซื้อ LONG CALL ที่ราคาใกล้ตลาด (ATM)",
        "ขาที่ 2: ซื้อ LONG PUT ที่ราคา Strike เดียวกันและวันหมดอายุเดียวกัน",
      ],
      maxProfitTh: "ไม่จำกัดในฝั่งขาขึ้น และทำกำไรมหาศาลในฝั่งขาลงหากราคาวิ่งแรงทะลุจุดคุ้มทุน",
      maxLossTh:
        "จำกัดที่ผลรวมค่าพรีเมียม (Call + Put) โดยจะขาดทุนหนักหากตลาดนิ่งสนิทไม่ขยับไปไหน!",
      greeksNoteTh:
        "Delta เริ่มต้นใกล้ 0 (Delta-Neutral!), Gamma และ Vega เป็นบวกสูงมาก (+Vega), แต่โดนหักค่าเสื่อมเวลา Theta สองขาทุกวัน",
      gold1000ExampleTh:
        "ซื้อทั้ง Call $1,000 และ Put $1,000 รวมจ่าย $46 -> ถ้าทองพุ่งไป $1,080 หรือดิ่งไป $920 คุณกำไรทันที ~$34 ไม่ว่าจะออกหน้าไหน!",
    },
    LONG_STRANGLE: {
      id: "LONG_STRANGLE",
      code: "STRANGLE",
      nameTh: "Long Strangle (ดักระเบิดสองทางแบบประหยัดพรีเมียม)",
      nameEn: "OTM Long Strangle",
      badgeTh: "ต้นทุนต่ำกว่า Straddle • ดักวิกฤตสุดขั้ว",
      difficulty: "INTERMEDIATE",
      marketViewTh: "คาดการณ์โอกาสเกิดหงส์ดำ (Tail Risk / Extreme Move) สองทาง",
      whenToUseTh:
        "คล้าย Straddle แต่เลือกซื้อ OTM Call และ OTM Put คนละ Strike ทำให้จ่ายค่าตั๋วถูกลงเกือบครึ่ง แต่ราคาต้องวิ่งแรงกว่าเดิมจึงจะเข้าเขตกำไร",
      legsSummaryTh: [
        "ขาที่ 1: ซื้อ LONG CALL นอกเงิน (OTM บน)",
        "ขาที่ 2: ซื้อ LONG PUT นอกเงิน (OTM ล่าง)",
      ],
      maxProfitTh: "ไม่จำกัดเมื่อเกิดการกระชากหลุดกรอบอย่างรุนแรง",
      maxLossTh: "จำกัดที่ผลรวมค่าพรีเมียม OTM ทั้งสองขา (น้อยกว่า Straddle)",
      greeksNoteTh: "Delta ใกล้ 0, Vega เป็นบวกสูง ได้กำไรดีเมื่อค่าความผันผวนตลาดระเบิดขึ้น",
      gold1000ExampleTh:
        "ซื้อ Call $1,025 + ซื้อ Put $975 ใช้ทุนต่ำลงครึ่งหนึ่ง เหมาะดักข่าวภูมิรัฐศาสตร์รุนแรง",
    },
    IRON_CONDOR: {
      id: "IRON_CONDOR",
      code: "CONDOR",
      nameTh: "Iron Condor (กางปีกกินค่าเวลาในตลาดไร้เทรนด์)",
      nameEn: "Short Iron Condor (Defined-Risk Theta Harvest)",
      badgeTh: "กินค่าเสื่อมเวลา Theta • จำกัดความเสี่ยงทั้งสองฝั่ง",
      difficulty: "ADVANCED",
      marketViewTh:
        "ตลาดรับรู้ข่าวใหญ่ไปหมดแล้ว คาดว่าราคาจะแกว่งตัวสงบในกรอบและค่าความผันผวน (IV) กำลังจะปรับลดลง",
      whenToUseTh:
        "เป็นกลยุทธ์หากินหลักของ Volatility Desk ยามตลาดนิ่ง! รับเงินพรีเมียมล่วงหน้าโดยมีขาซื้อปีกนอกคอยล็อกเพดานขาดทุนสูงสุดไว้ทั้งบนและล่าง",
      legsSummaryTh: [
        "ฝั่งล่าง (Put Credit Spread): ขาย OTM Put ใกล้ + ซื้อ OTM Put ไกลกันเหนียว",
        "ฝั่งบน (Call Credit Spread): ขาย OTM Call ใกล้ + ซื้อ OTM Call ไกลกันเหนียว",
      ],
      maxProfitTh: "เท่ากับ 'ค่าพรีเมียมรับสุทธิ' หากวันหมดอายุราคาปิดอยู่ระหว่างกรอบใน",
      maxLossTh: "จำกัดที่ (ความกว้างของปีก Spread - พรีเมียมรับสุทธิ) ไม่วันล้างพอร์ตเกินเพดาน!",
      greeksNoteTh:
        "Theta เป็นบวก (+Theta รับเงินค่าเวลาทุกวัน), Vega เป็นลบ (-Vega กำไรทันทีเมื่อ IV หดตัวลง!)",
      gold1000ExampleTh:
        "เมื่อทองคำพักฐานนิ่งแถว $1,000 กางกรอบรับพรีเมียมช่วง $950–$1,050 พร้อมซื้อประกันปีกนอกที่ $925 และ $1,075",
    },
  };

export const INSTRUMENT_COMPARISON_GUIDE = [
  {
    instrument: "SPOT (ตลาดส่งมอบจริง)",
    leverage: "1x (ไม่มีเลเวอเรจ)",
    liquidationRisk: "ไม่มีวันโดนบังคับล้างพอร์ต (ตราบเท่าที่ราคาไม่เป็นศูนย์)",
    timeCost: "ไม่มีวันหมดอายุ • ไม่มีค่า Funding รายวัน",
    bestForTh:
      "สะสมสินทรัพย์พื้นฐานระยะกลาง-ยาว ใช้เป็นสินทรัพย์หลักประกันทำ Covered Call หรือ Collar",
  },
  {
    instrument: "PERP (สัญญาฟิวเจอร์สไร้กำหนดอายุ)",
    leverage: "1x – 10x (ปรับได้)",
    liquidationRisk:
      "สูงหากใช้เลเวอเรจเกินตัว! ถ้าราคาวิ่งสวนแตะจุด Liquidation จะสูญเสีย Margin ทั้งก้อนทันที",
    timeCost:
      "มีอัตรา Funding Rate รายวัน (ตลาดกระทิงฝั่ง Long จ่ายฝั่ง Short / ตลาดหมีฝั่ง Short จ่ายฝั่ง Long)",
    bestForTh:
      "เก็งกำไรทิศทางระยะสั้นที่มั่นใจสูง หรือเปิด Short 1x เพื่อล็อกมูลค่าพอร์ตชั่วคราว (Delta Hedge)",
  },
  {
    instrument: "OPTION (ออปชัน Call / Put & Spreads)",
    leverage: "Convexity (อัตราทดตามสมการ Black-Scholes)",
    liquidationRisk:
      "ฝั่งซื้อ (Long Option / Debit Spread) ไม่มีวันโดนบังคับล้างพอร์ต ขาดทุนสูงสุดไม่เกินค่าพรีเมียม!",
    timeCost:
      "มีวันหมดอายุและค่าเสื่อมเวลา (Theta) • อ่อนไหวต่อความผันผวน (Vega / IV)",
    bestForTh:
      "จำกัดความเสี่ยงพอร์ต (Protective Put / Collar), ทำกำไรจากความผันผวน (Straddle), หรือเก็บค่าเวลาเมื่อตลาดนิ่ง (Iron Condor)",
  },
];

export interface Gold1000ScenarioComparison {
  id: string;
  titleTh: string;
  templateId?: StrategyTemplateId;
  upfrontCostLabel: string;
  pnlIfCrashMinus15Pct: number; // Gold drops $1,000 -> $850
  pnlIfDipMinus5Pct: number; // Gold drops $1,000 -> $950
  pnlIfFlat: number; // Gold stays $1,000
  pnlIfRallyPlus5Pct: number; // Gold rises $1,000 -> $1,050
  pnlIfSurgePlus15Pct: number; // Gold surges $1,000 -> $1,150
  verdictTh: string;
}

export const GOLD_1000_RISK_CASE_STUDY: Gold1000ScenarioComparison[] = [
  {
    id: "UNHEDGED_SPOT",
    titleTh: "1. ถือ Spot GOLD $1,000 เพียวๆ (ไม่จำกัดความเสี่ยง)",
    upfrontCostLabel: "จ่าย $1,000 ซื้อทองคำ (ค่าประกัน $0)",
    pnlIfCrashMinus15Pct: -150,
    pnlIfDipMinus5Pct: -50,
    pnlIfFlat: 0,
    pnlIfRallyPlus5Pct: 50,
    pnlIfSurgePlus15Pct: 150,
    verdictTh:
      "รับผลได้-เสียเต็ม 100% หากเกิดวิกฤตสภาพคล่องหรือดอกเบี้ยพุ่งทำให้ทองร่วง -15% พอร์ตจะเกิด Drawdown ทันที -$150",
  },
  {
    id: "PROTECTIVE_PUT_CASE",
    titleTh: "2. Protective Put (ถือ GOLD $1,000 + ซื้อ Put Strike $975)",
    templateId: "PROTECTIVE_PUT",
    upfrontCostLabel: "ค่าเบี้ยประกัน Put ประมาณ ~$14 (1.4%)",
    pnlIfCrashMinus15Pct: -39,
    pnlIfDipMinus5Pct: -39,
    pnlIfFlat: -14,
    pnlIfRallyPlus5Pct: 36,
    pnlIfSurgePlus15Pct: 136,
    verdictTh:
      "แนะนำอันดับ 1 สำหรับมือใหม่หัดคุมความเสี่ยง! ต่อให้ทองดิ่งเหว -15% ขาดทุนสูงสุดถูกล็อกไว้ที่ -$39 (-3.9%) แต่ถ้าทองพุ่งแรงยังได้กำไรเกือบเต็มเม็ดเต็มหน่วย!",
  },
  {
    id: "COLLAR_CASE",
    titleTh: "3. Zero-Cost Collar (ถือ GOLD $1,000 + ซื้อ Put $975 + ขาย Call $1,025)",
    templateId: "COLLAR",
    upfrontCostLabel: "พรีเมียมหักล้างกัน จ่ายสุทธิใกล้ $0!",
    pnlIfCrashMinus15Pct: -25,
    pnlIfDipMinus5Pct: -25,
    pnlIfFlat: 0,
    pnlIfRallyPlus5Pct: 25,
    pnlIfSurgePlus15Pct: 25,
    verdictTh:
      "ท่าไม้ตายระดับ Hedge Fund เมื่อต้องการประหยัดค่าเบี้ยประกัน! เอาเงินจากการขาย Call $1,025 มาจ่ายค่า Put $975 ล็อกกรอบผลลัพธ์ไว้ในโซนปลอดภัย [-$25 ถึง +$25]",
  },
  {
    id: "COVERED_CALL_CASE",
    titleTh: "4. Covered Call (ถือ GOLD $1,000 + ขาย Call Strike $1,025)",
    templateId: "COVERED_CALL",
    upfrontCostLabel: "รับเงินสดพรีเมียมเข้าพอร์ตทันที +$14",
    pnlIfCrashMinus15Pct: -136,
    pnlIfDipMinus5Pct: -36,
    pnlIfFlat: 14,
    pnlIfRallyPlus5Pct: 39,
    pnlIfSurgePlus15Pct: 39,
    verdictTh:
      "เหมาะกับตลาดนิ่งเพื่อสร้างรายได้เสริม +$14 แต่ระวัง! มันช่วยซับแรงกระแทกขาลงได้แค่ $14 เท่านั้น ไม่สามารถป้องกันวิกฤตตลาดถล่มหนักได้",
  },
];

/**
 * Generates concrete simulated legs for any of the 8 Strategy Templates on any asset
 * so both the Option Lab Payoff Chart and the Execution Engine use identical strikes & pricing.
 */
export function buildTemplateSimulatedLegs(params: {
  templateId: StrategyTemplateId;
  asset: CommodityCode;
  spotPrice: number;
  baseIv: number;
  riskFreeRate: number;
  currentDay: number;
  daysToExpiry: number;
  quantity: number;
  includeUnderlyingSpot?: boolean;
}): SimulatedLeg[] {
  const {
    templateId,
    asset,
    spotPrice,
    baseIv,
    riskFreeRate,
    currentDay,
    daysToExpiry,
    quantity,
    includeUnderlyingSpot = true,
  } = params;

  const step = getStrikeStep(spotPrice);
  const atm = roundToStrike(spotPrice, step);
  const otmPut1 = Math.max(step, atm - step);
  const otmPut2 = Math.max(step, atm - step * 2);
  const otmCall1 = atm + step;
  const otmCall2 = atm + step * 2;

  const quote = (strike: number, right: "CALL" | "PUT") =>
    buildOptionQuote({
      asset,
      spotPrice,
      baseIv,
      riskFreeRate,
      currentDay,
      daysToExpiry,
      strike,
      right,
    });

  const legs: SimulatedLeg[] = [];

  switch (templateId) {
    case "PROTECTIVE_PUT": {
      if (includeUnderlyingSpot) {
        legs.push({
          kind: "SPOT",
          side: "LONG",
          quantity,
          entryPrice: spotPrice,
        });
      }
      const p = quote(otmPut1, "PUT");
      legs.push({
        kind: "OPTION",
        side: "LONG",
        right: "PUT",
        strike: otmPut1,
        daysToExpiry,
        quantity,
        entryPrice: p.askPrice,
      });
      break;
    }
    case "COLLAR": {
      if (includeUnderlyingSpot) {
        legs.push({
          kind: "SPOT",
          side: "LONG",
          quantity,
          entryPrice: spotPrice,
        });
      }
      const p = quote(otmPut1, "PUT");
      const c = quote(otmCall1, "CALL");
      legs.push(
        {
          kind: "OPTION",
          side: "LONG",
          right: "PUT",
          strike: otmPut1,
          daysToExpiry,
          quantity,
          entryPrice: p.askPrice,
        },
        {
          kind: "OPTION",
          side: "SHORT",
          right: "CALL",
          strike: otmCall1,
          daysToExpiry,
          quantity,
          entryPrice: c.bidPrice,
        }
      );
      break;
    }
    case "COVERED_CALL": {
      if (includeUnderlyingSpot) {
        legs.push({
          kind: "SPOT",
          side: "LONG",
          quantity,
          entryPrice: spotPrice,
        });
      }
      const c = quote(otmCall1, "CALL");
      legs.push({
        kind: "OPTION",
        side: "SHORT",
        right: "CALL",
        strike: otmCall1,
        daysToExpiry,
        quantity,
        entryPrice: c.bidPrice,
      });
      break;
    }
    case "BULL_CALL_SPREAD": {
      const cBuy = quote(atm, "CALL");
      const cSell = quote(otmCall2, "CALL");
      legs.push(
        {
          kind: "OPTION",
          side: "LONG",
          right: "CALL",
          strike: atm,
          daysToExpiry,
          quantity,
          entryPrice: cBuy.askPrice,
        },
        {
          kind: "OPTION",
          side: "SHORT",
          right: "CALL",
          strike: otmCall2,
          daysToExpiry,
          quantity,
          entryPrice: cSell.bidPrice,
        }
      );
      break;
    }
    case "BEAR_PUT_SPREAD": {
      const pBuy = quote(atm, "PUT");
      const pSell = quote(otmPut2, "PUT");
      legs.push(
        {
          kind: "OPTION",
          side: "LONG",
          right: "PUT",
          strike: atm,
          daysToExpiry,
          quantity,
          entryPrice: pBuy.askPrice,
        },
        {
          kind: "OPTION",
          side: "SHORT",
          right: "PUT",
          strike: otmPut2,
          daysToExpiry,
          quantity,
          entryPrice: pSell.bidPrice,
        }
      );
      break;
    }
    case "LONG_STRADDLE": {
      const c = quote(atm, "CALL");
      const p = quote(atm, "PUT");
      legs.push(
        {
          kind: "OPTION",
          side: "LONG",
          right: "CALL",
          strike: atm,
          daysToExpiry,
          quantity,
          entryPrice: c.askPrice,
        },
        {
          kind: "OPTION",
          side: "LONG",
          right: "PUT",
          strike: atm,
          daysToExpiry,
          quantity,
          entryPrice: p.askPrice,
        }
      );
      break;
    }
    case "LONG_STRANGLE": {
      const c = quote(otmCall1, "CALL");
      const p = quote(otmPut1, "PUT");
      legs.push(
        {
          kind: "OPTION",
          side: "LONG",
          right: "CALL",
          strike: otmCall1,
          daysToExpiry,
          quantity,
          entryPrice: c.askPrice,
        },
        {
          kind: "OPTION",
          side: "LONG",
          right: "PUT",
          strike: otmPut1,
          daysToExpiry,
          quantity,
          entryPrice: p.askPrice,
        }
      );
      break;
    }
    case "IRON_CONDOR": {
      const pSell = quote(otmPut1, "PUT");
      const pBuy = quote(otmPut2, "PUT");
      const cSell = quote(otmCall1, "CALL");
      const cBuy = quote(otmCall2, "CALL");
      legs.push(
        {
          kind: "OPTION",
          side: "SHORT",
          right: "PUT",
          strike: otmPut1,
          daysToExpiry,
          quantity,
          entryPrice: pSell.bidPrice,
        },
        {
          kind: "OPTION",
          side: "LONG",
          right: "PUT",
          strike: otmPut2,
          daysToExpiry,
          quantity,
          entryPrice: pBuy.askPrice,
        },
        {
          kind: "OPTION",
          side: "SHORT",
          right: "CALL",
          strike: otmCall1,
          daysToExpiry,
          quantity,
          entryPrice: cSell.bidPrice,
        },
        {
          kind: "OPTION",
          side: "LONG",
          right: "CALL",
          strike: otmCall2,
          daysToExpiry,
          quantity,
          entryPrice: cBuy.askPrice,
        }
      );
      break;
    }
  }

  return legs;
}

export interface SmartCoachTip {
  severity: "INFO" | "WARNING" | "OPPORTUNITY";
  mentorSpeaker: "RINRADA" | "MARCUS" | "SORA";
  titleTh: string;
  messageTh: string;
  suggestedAsset?: CommodityCode;
  suggestedStrategy?: StrategyTemplateId;
}

/**
 * Contextual real-time coach analyzing player's current holdings & active news!
 */
export function generateSmartPortfolioAdvice(params: {
  portfolio: PortfolioState;
  market: MarketSystemState;
  currentDay: number;
}): SmartCoachTip[] {
  const { portfolio, market, currentDay } = params;
  const tips: SmartCoachTip[] = [];

  // 1. Check for unhedged Spot positions (like holding GOLD $1,000+ without a Protective Put!)
  for (const sp of portfolio.spots) {
    const hasPutHedge = portfolio.options.some(
      (op) =>
        op.asset === sp.asset &&
        op.right === "PUT" &&
        op.side === "LONG" &&
        op.expiryDay > currentDay
    );
    const valUsd = sp.quantity * market.feeds[sp.asset].spotPrice;
    if (!hasPutHedge && valUsd >= 800) {
      tips.push({
        severity: "WARNING",
        mentorSpeaker: "RINRADA",
        titleTh: `ตรวจพบสถานะ Spot ${sp.asset} ($${valUsd.toLocaleString()}) ยังไม่ได้ทำประกันขาลง!`,
        messageTh: `รินรดา (CRO): คุณถือครอง ${sp.asset} มูลค่า $${valUsd.toFixed(
          0
        )} แบบเปิดหน้าความเสี่ยง 100% หากมีข่าวลบกะทันหันจะกระทบ Max Drawdown ของกองทุน แนะนำกดใช้กลยุทธ์ Protective Put หรือ Collar เพื่อจำกัดขาดทุนสูงสุดค่ะ`,
        suggestedAsset: sp.asset,
        suggestedStrategy: "PROTECTIVE_PUT",
      });
    }
  }

  // 2. Check for high-leverage Perps (>5x)
  for (const pp of portfolio.perps) {
    if (pp.leverage >= 6) {
      tips.push({
        severity: "WARNING",
        mentorSpeaker: "RINRADA",
        titleTh: `เตือนเลเวอเรจสูง (${pp.leverage}x) ในสัญญา ${pp.asset} PERP`,
        messageTh: `รินรดา (CRO): จุดบังคับล้างพอร์ต (Liquidation) ของคุณอยู่ที่ $${pp.liquidationPrice.toFixed(
          2
        )} หากสินค้าแกว่งแรงจากข่าวลูกโซ่ คุณอาจเสียเงินประกันทั้งก้อน ลองเปลี่ยนมาใช้ Bull Call / Bear Put Spread เพื่อไม่ให้โดนล้างพอร์ตระหว่างทาง`,
        suggestedAsset: pp.asset,
        suggestedStrategy:
          pp.side === "LONG" ? "BULL_CALL_SPREAD" : "BEAR_PUT_SPREAD",
      });
    }
  }

  // 3. Check options nearing expiration (1-2 days left)
  const expiringSoon = portfolio.options.filter(
    (op) => op.expiryDay - currentDay <= 2 && op.expiryDay - currentDay >= 0
  );
  if (expiringSoon.length > 0) {
    const first = expiringSoon[0];
    tips.push({
      severity: "INFO",
      mentorSpeaker: "SORA",
      titleTh: `สัญญา Option ${first.asset} (${first.right} $${first.strike}) กำลังจะหมดอายุใน ${
        first.expiryDay - currentDay
      } วัน`,
      messageTh: `โซระ (Quant): ช่วง 2 วันสุดท้ายก่อนหมดอายุ อัตราเสื่อมเวลา (Theta Decay) และความไว Gamma จะพุ่งสูงสุด! หากมีกำไรแล้วสามารถกดปิดสถานะล็อกกำไรก่อนวันหมดอายุได้เลยนะ`,
      suggestedAsset: first.asset,
    });
  }

  // 4. Opportunity from today's highest-severity news
  const topNews: ActiveDispatchedNews | undefined = market.activeNewsToday[0];
  if (topNews && topNews.directImpacts.length > 0) {
    const mainImp = topNews.directImpacts[0];
    tips.push({
      severity: "OPPORTUNITY",
      mentorSpeaker: "MARCUS",
      titleTh: `จับตาข่าวด่วน [${topNews.terminalCode}] กระทบ ${mainImp.asset}`,
      messageTh: `มาร์คัส (Macro): "${topNews.headlineTh}" — ${topNews.educationalHintTh}`,
      suggestedAsset: mainImp.asset,
      suggestedStrategy: topNews.recommendedStrategyId ?? "BULL_CALL_SPREAD",
    });
  }

  return tips.slice(0, 3);
}
