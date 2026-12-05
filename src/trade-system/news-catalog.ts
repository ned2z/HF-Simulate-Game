import {
  CommodityCode,
  NewsEventDefinition,
  StrategyTemplateId,
} from "./types";

/**
 * 15 Multi-Stage Chained Events (3 steps each = 45 chained events)
 * Simulating real-world cascading market regimes without naming real countries/entities.
 */
const CHAINED_NEWS_EVENTS: NewsEventDefinition[] = [
  // CHAIN 01: Maritime Strait Crisis (OIL, NATGAS, WHEAT, GOLD)
  {
    id: "CH01_S1",
    terminalCode: "GEO-STRT-1A",
    category: "GEOPOLITICS",
    severity: "HIGH",
    headlineTh: "ตรวจพบกองเรือลาดตระเวนใกล้ช่องแคบขนส่งพลังงานยุทธศาสตร์",
    summaryTh:
      "บริษัทเดินเรือพาณิชย์รายงานการซ้อมรบกะทันหันบริเวณช่องแคบหลักที่ใช้ลำเลียงน้ำมันดิบและก๊าซ LNG กว่า 20% ของโลก เบี้ยประกันภัยทางทะเลเริ่มขยับขึ้น",
    educationalHintTh:
      "ช่วงเริ่มต้นความตึงเครียด ค่าความผันผวน (IV) มักพุ่งขึ้นพร้อมทิศทางขาขึ้นของ OIL และ GOLD การใช้ Bull Call Spread ช่วยเก็งกำไรขาขึ้นโดยจำกัดต้นทุนค่าพรีเมียม",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "OIL", priceDriftPct: 4.2, ivShiftPct: 0.07, rationaleTh: "ความเสี่ยงอุปทานขนส่งทางทะเลชะงัก" },
      { asset: "NATGAS", priceDriftPct: 3.5, ivShiftPct: 0.08, rationaleTh: "เรือบรรทุก LNG ชะลอการเดินเรือ" },
      { asset: "GOLD", priceDriftPct: 2.1, ivShiftPct: 0.04, rationaleTh: "แรงซื้อสินทรัพย์ปลอดภัย" },
    ],
    chainId: "CHAIN_STRAIT_CRISIS",
    chainStep: 1,
    nextEventId: "CH01_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.9,
  },
  {
    id: "CH01_S2",
    terminalCode: "GEO-STRT-1B",
    category: "GEOPOLITICS",
    severity: "CRITICAL",
    headlineTh: "กลุ่มประกันภัยทางทะเลระงับความคุ้มครองเรือผ่านช่องแคบชั่วคราว",
    summaryTh:
      "กองเรือบรรทุกน้ำมันและธัญพืชต้องอ้อมแหลมทางใต้ ใช้เวลาเดินทางเพิ่ม 14 วัน ส่งผลให้ค่าระวางเรือพุ่งทะยานและเกิดภาวะขาดแคลนพลังงานระยะสั้น",
    educationalHintTh:
      "ข่าวรุนแรงระดับวิกฤตดันราคา OIL, WHEAT และ COFFEE ที่พึ่งพาการเดินเรือ แต่ระวัง IV สูงจัด! หากถือ Spot กำไรอยู่ ควรเริ่มพิจารณา Collar เพื่อล็อกกำไร",
    recommendedStrategyId: "COLLAR",
    directImpacts: [
      { asset: "OIL", priceDriftPct: 6.8, ivShiftPct: 0.1, rationaleTh: "เส้นทางลำเลียงพลังงานตึงตัวรุนแรง" },
      { asset: "WHEAT", priceDriftPct: 4.4, ivShiftPct: 0.06, rationaleTh: "เรือบรรทุกธัญพืชติดค้าง" },
      { asset: "COFFEE", priceDriftPct: 3.1, ivShiftPct: 0.05, rationaleTh: "ตู้คอนเทนเนอร์ขาดแคลน" },
      { asset: "GOLD", priceDriftPct: 2.8, ivShiftPct: 0.04, rationaleTh: "กองทุนแห่ถือทองคำป้องกันความเสี่ยง" },
    ],
    chainId: "CHAIN_STRAIT_CRISIS",
    chainStep: 2,
    nextEventId: "CH01_S3",
    nextEventDelayDays: 2,
    nextEventProbability: 0.88,
  },
  {
    id: "CH01_S3",
    terminalCode: "GEO-STRT-1C",
    category: "GEOPOLITICS",
    severity: "HIGH",
    headlineTh: "บรรลุข้อตกลงเปิดระเบียงเดินเรือปลอดภัยภายใต้ผู้สังเกตการณ์สากล",
    summaryTh:
      "คณะผู้แทนทุกฝ่ายลงนามเปิดทางเดินเรือพาณิชย์อีกครั้ง เรือบรรทุกน้ำมันเริ่มทยอยเคลื่อนขบวน ทำให้นักเก็งกำไรเทขายทำกำไรสินทรัพย์พลังงานอย่างรวดเร็ว",
    educationalHintTh:
      "ตัวอย่างคลาสสิกของ 'IV Crush'! เมื่อวิกฤตคลี่คลายทั้งราคาและค่าความผันผวนของ OIL จะดิ่งลงพร้อมกัน คนที่ซื้อ Call แพงๆ บนยอดดอยจะขาดทุนสองเด้ง แต่ Bear Put Spread จะได้เปรียบ",
    recommendedStrategyId: "BEAR_PUT_SPREAD",
    directImpacts: [
      { asset: "OIL", priceDriftPct: -5.6, ivShiftPct: -0.11, rationaleTh: "แรงคลายกังวลอุปทานและ IV Crush" },
      { asset: "NATGAS", priceDriftPct: -4.8, ivShiftPct: -0.1, rationaleTh: "เรือ LNG กลับมาส่งมอบตามปกติ" },
      { asset: "GOLD", priceDriftPct: -1.9, ivShiftPct: -0.04, rationaleTh: "เงินไหลออกจากสินทรัพย์ปลอดภัย" },
    ],
    chainId: "CHAIN_STRAIT_CRISIS",
    chainStep: 3,
  },

  // CHAIN 02: Monsoon Failure & Staple Rice Export Curb (RICE, WHEAT, CORN)
  {
    id: "CH02_S1",
    terminalCode: "WX-MONS-2A",
    category: "WEATHER",
    severity: "MEDIUM",
    headlineTh: "ศูนย์อุตุนิยมวิทยาเตือนฝนฤดูมรสุมต่ำกว่าค่าเฉลี่ย 35% ในลุ่มน้ำหลัก",
    summaryTh:
      "ระดับน้ำในเขื่อนชลประทานสำหรับนาข้าวรอบปีลดต่ำสุดในรอบทศวรรษ เกษตรกรชะลอการปักดำและเริ่มกักเก็บเมล็ดพันธุ์",
    educationalHintTh:
      "สัญญาณเตือนภัยแล้งระยะต้นของ RICE มักค่อยๆ ดันราคาขึ้นในขณะที่ IV ยังไม่แพง เหมาะแก่การสะสม Spot คู่กับ Protective Put หรือซื้อ Call ระยะกลาง",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "RICE", priceDriftPct: 3.4, ivShiftPct: 0.05, rationaleTh: "คาดการณ์ผลผลิตข้าวนาปีลดลง" },
      { asset: "CORN", priceDriftPct: 1.5, ivShiftPct: 0.02, rationaleTh: "แรงซื้อธัญพืชทดแทนล่วงหน้า" },
    ],
    chainId: "CHAIN_MONSOON_RICE",
    chainStep: 1,
    nextEventId: "CH02_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH02_S2",
    terminalCode: "POL-RICE-2B",
    category: "SUPPLY_CHAIN",
    severity: "CRITICAL",
    headlineTh: "กลุ่มผู้ส่งออกข้าวอันดับหนึ่งประกาศระงับส่งออกข้าวขาวชั่วคราวเพื่อสกัดเงินเฟ้อในประเทศ",
    summaryTh:
      "มาตรการจำกัดโควตาส่งออกมีผลทันที ทำให้ผู้นำเข้าอาหารทั่วโลกต้องเร่งประมูลซื้อข้าวสารและข้าวสาลีทดแทนอย่างตื่นตระหนก",
    educationalHintTh:
      "มาตรการห้ามส่งออกสร้าง Supply Shock ทันทีในตลาด RICE และลามไป WHEAT! หากถือข้าวอยู่แล้ว สามารถขาย OTM Call (Covered Call) เมื่อราคาพุ่งแรงเพื่อกินค่าพรีเมียมก้อนโต",
    recommendedStrategyId: "COVERED_CALL",
    directImpacts: [
      { asset: "RICE", priceDriftPct: 7.2, ivShiftPct: 0.11, rationaleTh: "อุปทานตลาดโลกหายไปเฉียบพลัน" },
      { asset: "WHEAT", priceDriftPct: 3.8, ivShiftPct: 0.05, rationaleTh: "อุปสงค์ธัญพืชทดแทนพุ่งสูง" },
      { asset: "CORN", priceDriftPct: 2.6, ivShiftPct: 0.04, rationaleTh: "โรงงานอาหารสัตว์เร่งสำรองวัตถุดิบ" },
    ],
    chainId: "CHAIN_MONSOON_RICE",
    chainStep: 2,
    nextEventId: "CH02_S3",
    nextEventDelayDays: 3,
    nextEventProbability: 0.8,
  },
  {
    id: "CH02_S3",
    terminalCode: "POL-RICE-2C",
    category: "INVENTORY",
    severity: "MEDIUM",
    headlineTh: "คลังสำรองอาหารสากลระบายสต็อกข้าวฉุกเฉิน 2 ล้านตันเข้าสู่ตลาดประมูล",
    summaryTh:
      "การระบายสต็อกยุทธศาสตร์ร่วมกับพายุฝนปลายฤดูที่เข้ามาเติมเขื่อนช่วยลดความตึงเครียดของราคาอาหารโลก",
    educationalHintTh:
      "เมื่อภาครัฐระบายสต็อก ตลาดมักเข้าสู่กรอบพักฐานและค่า IV ลดลง กลยุทธ์ Iron Condor หรือ Protective Put ช่วยรักษาผลกำไรสะสมได้ดี",
    recommendedStrategyId: "PROTECTIVE_PUT",
    directImpacts: [
      { asset: "RICE", priceDriftPct: -4.1, ivShiftPct: -0.07, rationaleTh: "อุปทานจากคลังสำรองเข้าถ่วงดุลตลาด" },
      { asset: "WHEAT", priceDriftPct: -2.0, ivShiftPct: -0.03, rationaleTh: "แรงซื้อตื่นตระหนกชะลอตัว" },
    ],
    chainId: "CHAIN_MONSOON_RICE",
    chainStep: 3,
  },

  // CHAIN 03: Central Bank Inflation Shock -> Regional Bank Stress -> Rate Pivot (GOLD, SILVER, COPPER)
  {
    id: "CH03_S1",
    terminalCode: "MAC-CPI-3A",
    category: "MONETARY",
    severity: "HIGH",
    headlineTh: "เงินเฟ้อพื้นฐานพุ่งเกินคาด! ธนาคารกลางหลักส่งสัญญาณขึ้นดอกเบี้ยแรงต่อเนื่อง",
    summaryTh:
      "อัตราผลตอบแทนพันธบัตรระยะสั้นพุ่งทำจุดสูงสุดใหม่ ค่าเงินดอลลาร์แข็งค่ากดดันราคาทองคำและโลหะอุตสาหกรรมในระยะสั้น",
    educationalHintTh:
      "ดอกเบี้ยขาขึ้นและ USD แข็งค่าเป็นลบต่อ GOLD และ SILVER ในจังหวะแรก หากถือทองคำ $1,000 อยู่ การซื้อ Protective Put ช่วยจำกัดความเสียหายโดยไม่ต้องขายของหลักทิ้ง",
    recommendedStrategyId: "PROTECTIVE_PUT",
    directImpacts: [
      { asset: "GOLD", priceDriftPct: -3.2, ivShiftPct: 0.04, rationaleTh: "Real Yield พุ่งกดดันสินทรัพย์ไม่มีดอกเบี้ย" },
      { asset: "SILVER", priceDriftPct: -4.5, ivShiftPct: 0.06, rationaleTh: "แรงเทขายโลหะมีค่าควบคู่ความกังวลเศรษฐกิจชะลอ" },
      { asset: "COPPER", priceDriftPct: -2.8, ivShiftPct: 0.04, rationaleTh: "ต้นทุนการเงินภาคอุตสาหกรรมสูงขึ้น" },
    ],
    chainId: "CHAIN_MONETARY_PIVOT",
    chainStep: 1,
    nextEventId: "CH03_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.88,
  },
  {
    id: "CH03_S2",
    terminalCode: "MAC-BNK-3B",
    category: "MONETARY",
    severity: "CRITICAL",
    headlineTh: "สถาบันการเงินขนาดกลางหลายแห่งเผชิญวิกฤตสภาพคล่องจากพอร์ตพันธบัตรขาดทุน!",
    summaryTh:
      "ผลข้างเคียงจากการขึ้นดอกเบี้ยเร็วเกินไปทำให้ผู้ฝากเงินแห่ถอนสภาพคล่อง ตลาดคาดการณ์ว่าธนาคารกลางอาจต้องกลับลำอัดฉีดเงินฉุกเฉิน",
    educationalHintTh:
      "จุดเปลี่ยนสำคัญของมหภาค! ความกลัวระบบการเงินทำให้ GOLD กลับตัวพุ่งแรงสวนทางกับสินทรัพย์เสี่ยง (OIL, COPPER) นี่คือจังหวะทองของ Long Call หรือ Long Straddle",
    recommendedStrategyId: "LONG_STRADDLE",
    directImpacts: [
      { asset: "GOLD", priceDriftPct: 5.8, ivShiftPct: 0.09, rationaleTh: "แรงซื้อหนีตายเข้าทองคำฐานะสินทรัพย์ไร้ความเสี่ยงคู่สัญญา" },
      { asset: "SILVER", priceDriftPct: 4.9, ivShiftPct: 0.08, rationaleTh: "วิ่งตามทองคำด้วยค่า Beta ที่สูงกว่า" },
      { asset: "OIL", priceDriftPct: -3.4, ivShiftPct: 0.05, rationaleTh: "กังวลสินเชื่อหดตัวกระทบอุปสงค์น้ำมัน" },
      { asset: "COPPER", priceDriftPct: -2.5, ivShiftPct: 0.04, rationaleTh: "ความกังวลภาคอสังหาริมทรัพย์ชะลอตัว" },
    ],
    chainId: "CHAIN_MONETARY_PIVOT",
    chainStep: 2,
    nextEventId: "CH03_S3",
    nextEventDelayDays: 2,
    nextEventProbability: 0.9,
  },
  {
    id: "CH03_S3",
    terminalCode: "MAC-PIV-3C",
    category: "MONETARY",
    severity: "HIGH",
    headlineTh: "ธนาคารกลางหลักเปิดหน้าต่างสินเชื่อพิเศษพร้อมส่งสัญญาณระงับการขึ้นดอกเบี้ย",
    summaryTh:
      "สภาพคล่องไหลกลับเข้าตลาดการเงิน ดอลลาร์อ่อนค่าลงหนุนทั้งโลหะมีค่าและสินค้าโภคภัณฑ์อุตสาหกรรมฟื้นตัวพร้อมเพรียง",
    educationalHintTh:
      "เมื่อสภาพคล่องกลับมาและดอลลาร์อ่อนค่า ทั้ง GOLD, SILVER และ COPPER มักปรับขึ้นต่อแต่ค่า IV จะเริ่มลดลง การทำ Bull Call Spread จึงคุ้มค่ากว่าซื้อ Call เดี่ยว",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "GOLD", priceDriftPct: 2.6, ivShiftPct: -0.03, rationaleTh: "ดอกเบี้ยแท้จริงอ่อนตัวหนุนทองคำ" },
      { asset: "SILVER", priceDriftPct: 3.8, ivShiftPct: -0.02, rationaleTh: "ได้แรงหนุนทั้งฝั่งการเงินและอุตสาหกรรม" },
      { asset: "COPPER", priceDriftPct: 3.4, ivShiftPct: -0.03, rationaleTh: "ความเชื่อมั่นเศรษฐกิจฟื้นตัว" },
    ],
    chainId: "CHAIN_MONETARY_PIVOT",
    chainStep: 3,
  },

  // CHAIN 04: Tropical Cocoa Pod Disease & Short Squeeze (COCOA, COFFEE)
  {
    id: "CH04_S1",
    terminalCode: "AGR-COC-4A",
    category: "WEATHER",
    severity: "HIGH",
    headlineTh: "ฝนตกหนักผิดฤดูทำโรคเชื้อราฝักดำระบาดในเขตปลูกโกโก้หลักฝั่งตะวันตก",
    summaryTh:
      "ผู้ตรวจประเมินไร่โกโก้รายงานความเสียหายต่อต้นโกโก้อายุมาก คาดยอดส่งมอบเข้าท่าเรือเดือนหน้าลดลงกว่า 22%",
    educationalHintTh:
      "COCOA มีความผันผวนพื้นฐานสูงมาก เมื่อเกิดโรคระบาดต้นไม้ซึ่งปลูกทดแทนต้องใช้เวลาหลายปี ราคามักเป็นเทรนด์ขาขึ้นรุนแรง",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "COCOA", priceDriftPct: 5.5, ivShiftPct: 0.08, rationaleTh: "ผลผลิตฝักโกโก้เสียหายเชิงโครงสร้าง" },
      { asset: "COFFEE", priceDriftPct: 1.8, ivShiftPct: 0.03, rationaleTh: "แรงเก็งกำไรกลุ่มสินค้าเกษตรเขตร้อน" },
    ],
    chainId: "CHAIN_COCOA_SQUEEZE",
    chainStep: 1,
    nextEventId: "CH04_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH04_S2",
    terminalCode: "MKT-COC-4B",
    category: "INVENTORY",
    severity: "CRITICAL",
    headlineTh: "เกิดภาวะบีบซื้อคืน (Short Squeeze) ในตลาดโกโก้! โรงงานช็อกโกแลตเร่งซื้อทุกราคา",
    summaryTh:
      "ผู้ค้าคนกลางที่เปิดสถานะ Short Hedge ไว้ถูกเรียกหลักประกันเพิ่ม (Margin Call) จนต้องซื้อสัญญาคืนกลางอากาศ ดันราคาและ IV พุ่งทะลุเพดาน",
    educationalHintTh:
      "คำเตือนสำคัญ! ห้ามเปลือยหน้าขาย (Naked Short Call) หรือ Short Perp เลเวอเรจสูงในสินค้าเกิด Short Squeeze เด็ดขาด เพราะอาจโดนบังคับล้างพอร์ตได้ในวันเดียว",
    recommendedStrategyId: "COLLAR",
    directImpacts: [
      { asset: "COCOA", priceDriftPct: 8.6, ivShiftPct: 0.14, rationaleTh: "แรงบังคับซื้อคืนสัญญาจากฝั่ง Short" },
    ],
    chainId: "CHAIN_COCOA_SQUEEZE",
    chainStep: 2,
    nextEventId: "CH04_S3",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH04_S3",
    terminalCode: "MKT-COC-4C",
    category: "INDUSTRIAL",
    severity: "HIGH",
    headlineTh: "ยอดบดแปรรูปโกโก้รายไตรมาสหดตัวแรงหลังผู้ผลิตขนมปรับสูตรลดสัดส่วนโกโก้แท้",
    summaryTh:
      "ราคาที่สูงเกินไปเริ่มทำลายอุปสงค์ (Demand Destruction) กอปรกับตลาดอนุพันธ์ปรับเพิ่มอัตราหลักประกัน ทำให้นักเก็งกำไรเทขายทำกำไร",
    educationalHintTh:
      "วลีอมตะของตลาดโภคภัณฑ์: 'ของแพงจะรักษาของแพงเอง (High prices cure high prices)' การใช้ Bear Put Spread ช่วยจับจังหวะพักฐานโดยไม่เสี่ยงโดนลากสวน",
    recommendedStrategyId: "BEAR_PUT_SPREAD",
    directImpacts: [
      { asset: "COCOA", priceDriftPct: -6.4, ivShiftPct: -0.1, rationaleTh: "อุปสงค์ภาคอุตสาหกรรมหดตัวจากราคาสูงจัด" },
    ],
    chainId: "CHAIN_COCOA_SQUEEZE",
    chainStep: 3,
  },

  // CHAIN 05: Polar Vortex Freeze & Fertilizer Spillover (NATGAS, WHEAT, CORN, RICE)
  {
    id: "CH05_S1",
    terminalCode: "WX-VORT-5A",
    category: "WEATHER",
    severity: "HIGH",
    headlineTh: "แบบจำลองสภาพอากาศชี้กระแสลมวนขั้วโลกกำลังเคลื่อนตัวถล่มทวีปตอนเหนือ",
    summaryTh:
      "อุณหภูมิคาดว่าจะดิ่งลงต่ำกว่าจุดเยือกแข็งรุนแรงภายใน 72 ชั่วโมง โรงไฟฟ้าเร่งสำรองก๊าซธรรมชาติเพื่อผลิตความร้อน",
    educationalHintTh:
      "NATGAS ตอบสนองต่อพยากรณ์อากาศรุนแรงที่สุดในโลก การวางกลยุทธ์ Long Straddle หรือ Bull Call Spread ก่อนพายุเข้าช่วยให้ควบคุมความเสี่ยงได้ดี",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "NATGAS", priceDriftPct: 7.4, ivShiftPct: 0.12, rationaleTh: "อุปสงค์ทำความร้อนพุ่งฉับพลัน" },
      { asset: "OIL", priceDriftPct: 2.2, ivShiftPct: 0.03, rationaleTh: "การใช้น้ำมันเตาทำความร้อนทดแทน" },
    ],
    chainId: "CHAIN_POLAR_VORTEX",
    chainStep: 1,
    nextEventId: "CH05_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.86,
  },
  {
    id: "CH05_S2",
    terminalCode: "ENG-FRZ-5B",
    category: "ENERGY",
    severity: "CRITICAL",
    headlineTh: "หัวหลุมเจาะก๊าซเป็นน้ำแข็ง (Freeze-off)! โรงงานปุ๋ยไนโตรเจนต้องหยุดเดินเครื่องชั่วคราว",
    summaryTh:
      "ไม่เพียงก๊าซธรรมชาติขาดแคลน แต่โรงงานผลิตแอมโมเนียและปุ๋ยยูเรียต้องลดกำลังผลิต ส่งผลกระทบต่อเนื่องไปยังต้นทุนข้าวโพด ข้าวสาลี และข้าวสาร",
    educationalHintTh:
      "สังเกตความเชื่อมโยงข้ามตลาด! ก๊าซแพง -> ปุ๋ยแพง -> ต้นทุน CORN, WHEAT, RICE ขยับขึ้นตาม นี่คือหัวใจของการบริหารพอร์ต Macro Hedge Fund",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "NATGAS", priceDriftPct: 8.2, ivShiftPct: 0.11, rationaleTh: "กำลังผลิตก๊าซสะดุดจากหลุมเจาะแข็งตัว" },
      { asset: "WHEAT", priceDriftPct: 3.9, ivShiftPct: 0.05, rationaleTh: "ความเสี่ยงต้นอ่อนข้าวสาลีฤดูหนาวเสียหาย + ปุ๋ยแพง" },
      { asset: "CORN", priceDriftPct: 2.8, ivShiftPct: 0.04, rationaleTh: "ต้นทุนปุ๋ยไนโตรเจนพุ่งสูง" },
      { asset: "RICE", priceDriftPct: 1.9, ivShiftPct: 0.03, rationaleTh: "แรงกดดันต้นทุนเพาะปลูกรอบใหม่" },
    ],
    chainId: "CHAIN_POLAR_VORTEX",
    chainStep: 2,
    nextEventId: "CH05_S3",
    nextEventDelayDays: 2,
    nextEventProbability: 0.9,
  },
  {
    id: "CH05_S3",
    terminalCode: "WX-THAW-5C",
    category: "WEATHER",
    severity: "HIGH",
    headlineTh: "มวลอากาศอุ่นพัดเข้าแทนที่เร็วกว่าคาด หัวหลุมก๊าซกลับมาเดินเครื่องเต็มพิกัด",
    summaryTh:
      "พยากรณ์อากาศ 10 วันข้างหน้าปรับเป็นอบอุ่นกว่าปกติ ทำให้นักเก็งกำไรเทขายสัญญาก๊าซธรรมชาติอย่างหนักหลังพ้นจุดพีค",
    educationalHintTh:
      "NATGAS ขึ้นเร็วลงแรงเสมอหลังพ้นพายุหนาว ผู้ที่ถือกำไรก้อนโตควรปิดทำกำไรหรือใช้ Bear Put Spread ดักจังหวะย่อตัว",
    recommendedStrategyId: "BEAR_PUT_SPREAD",
    directImpacts: [
      { asset: "NATGAS", priceDriftPct: -8.5, ivShiftPct: -0.14, rationaleTh: "อุปสงค์ความร้อนลดฮวบพร้อมกำลังผลิตฟื้นตัว" },
    ],
    chainId: "CHAIN_POLAR_VORTEX",
    chainStep: 3,
  },

  // CHAIN 06: Copper Mine Strike & Grid Stimulus (COPPER, SILVER)
  {
    id: "CH06_S1",
    terminalCode: "IND-COP-6A",
    category: "SUPPLY_CHAIN",
    severity: "MEDIUM",
    headlineTh: "การเจรจาค่าจ้างในกลุ่มเหมืองทองแดงขนาดใหญ่ซีกโลกใต้ส่อแววล้มเหลว",
    summaryTh:
      "สหภาพแรงงานเหมืองแร่ซึ่งครองสัดส่วนอุปทานทองแดง 9% ของโลกขู่ลงมติหยุดงานประท้วงในสัปดาห์นี้",
    educationalHintTh:
      "ก่อนผลโหวตประท้วงชัดเจน ตลาดมีความไม่แน่นอนสองทาง กลยุทธ์ Long Strangle หรือ Bull Call Spread บน COPPER ให้สัดส่วนผลตอบแทนต่อความเสี่ยงที่ดี",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "COPPER", priceDriftPct: 3.1, ivShiftPct: 0.05, rationaleTh: "ความกังวลอุปทานหัวแร่ทองแดงตึงตัว" },
      { asset: "SILVER", priceDriftPct: 1.6, ivShiftPct: 0.03, rationaleTh: "แร่เงินเป็นผลพลอยได้สำคัญจากเหมืองทองแดง" },
    ],
    chainId: "CHAIN_COPPER_STRIKE",
    chainStep: 1,
    nextEventId: "CH06_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH06_S2",
    terminalCode: "IND-COP-6B",
    category: "SUPPLY_CHAIN",
    severity: "HIGH",
    headlineTh: "คนงานเหมืองทองแดงประกาศหยุดงานไม่มีกำหนด ปิดถนนขนส่งแร่สู่ท่าเรือ!",
    summaryTh:
      "โรงถลุงแร่ต้องลดค่าธรรมเนียมสกัดแร่ลงต่ำสุดเป็นประวัติการณ์ สต็อกทองแดงในคลังตลาดโลกลดฮวบต่อเนื่อง",
    educationalHintTh:
      "การหยุดชะงักทั้งเหมืองและท่าเรือหนุนราคาทั้ง COPPER และ SILVER ที่ได้จากการถลุงร่วมกัน",
    recommendedStrategyId: "COVERED_CALL",
    directImpacts: [
      { asset: "COPPER", priceDriftPct: 5.4, ivShiftPct: 0.07, rationaleTh: "การส่งมอบทองแดงบริสุทธิ์หยุดชะงัก" },
      { asset: "SILVER", priceDriftPct: 2.9, ivShiftPct: 0.04, rationaleTh: "อุปทานแร่เงินพลอยได้หดตัวตาม" },
    ],
    chainId: "CHAIN_COPPER_STRIKE",
    chainStep: 2,
    nextEventId: "CH06_S3",
    nextEventDelayDays: 3,
    nextEventProbability: 0.82,
  },
  {
    id: "CH06_S3",
    terminalCode: "IND-COP-6C",
    category: "SUPPLY_CHAIN",
    severity: "MEDIUM",
    headlineTh: "ผู้บริหารเหมืองบรรลุข้อตกลงโบนัสฉบับใหม่ คนงานทยอยกลับเข้ากะผลิต",
    summaryTh:
      "ขบวนรถบรรทุกแร่เริ่มกลับมาเดินรถสู่ท่าเรืออีกครั้ง ลดแรงกดดันด้านอุปทานระยะสั้นลง",
    educationalHintTh:
      "เมื่อข่าวดีฝั่งอุปทานกลับมา ราคา COPPER มักย่อตัวกลับหาค่าเฉลี่ย ควรใช้ Protective Put หรือปิดสถานะเก็งกำไรระยะสั้น",
    recommendedStrategyId: "PROTECTIVE_PUT",
    directImpacts: [
      { asset: "COPPER", priceDriftPct: -3.5, ivShiftPct: -0.06, rationaleTh: "เหมืองกลับมาเดินเครื่องตามปกติ" },
    ],
    chainId: "CHAIN_COPPER_STRIKE",
    chainStep: 3,
  },

  // CHAIN 07: Energy Producer Alliance Cut -> Quota Cheating (OIL, CORN)
  {
    id: "CH07_S1",
    terminalCode: "ENG-ALL-7A",
    category: "ENERGY",
    severity: "HIGH",
    headlineTh: "กลุ่มพันธมิตรผู้ส่งออกน้ำมันนัดประชุมด่วนนอกรอบ ท่ามกลางข่าวลือลดกำลังผลิตก้อนใหญ่",
    summaryTh:
      "แหล่งข่าววงในเผยผู้ผลิตรายหลักต้องการพยุงราคาน้ำมันให้อยู่เหนือระดับสมดุลการคลัง ตลาดออปชันเร่งไล่ซื้อทั้ง Call และ Put ก่อนแถลงการณ์",
    educationalHintTh:
      "ก่อนผลการประชุมใหญ่ที่ตลาดไม่รู้ว่าจะลดจริงหรือเสียงแตก กลยุทธ์ Long Straddle ช่วยทำกำไรจากการเคลื่อนไหวแรงได้ทั้งสองฝั่ง!",
    recommendedStrategyId: "LONG_STRADDLE",
    directImpacts: [
      { asset: "OIL", priceDriftPct: 2.8, ivShiftPct: 0.09, rationaleTh: "ตลาดสะสมสถานะรับมติประชุมฉุกเฉิน" },
    ],
    chainId: "CHAIN_OIL_ALLIANCE",
    chainStep: 1,
    nextEventId: "CH07_S2",
    nextEventDelayDays: 1,
    nextEventProbability: 0.9,
  },
  {
    id: "CH07_S2",
    terminalCode: "ENG-ALL-7B",
    category: "ENERGY",
    severity: "HIGH",
    headlineTh: "มติเอกฉันท์! กลุ่มพันธมิตรพลังงานหั่นกำลังผลิตอาสาเพิ่มอีก 1.5 ล้านบาร์เรลต่อวัน",
    summaryTh:
      "การลดอุปทานเกินความคาดหมายของนักวิเคราะห์ ดันราคาน้ำมันดิบพุ่งแรงและดึงราคาข้าวโพดขึ้นตามจากความคุ้มค่าการผลิตเอทานอล",
    educationalHintTh:
      "เมื่อ OIL พุ่งแรง CORN มักได้อานิสงส์เชิงบวกจากความต้องการเชื้อเพลิงชีวภาพ (Ethanol) เป็นจังหวะขยายผลกำไรข้ามกลุ่มสินค้า",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "OIL", priceDriftPct: 5.7, ivShiftPct: -0.03, rationaleTh: "ลดกำลังผลิตจริงเกินคาดการณ์" },
      { asset: "CORN", priceDriftPct: 2.4, ivShiftPct: 0.03, rationaleTh: "ส่วนต่างกำไรโรงกลั่นเอทานอลดีขึ้น" },
    ],
    chainId: "CHAIN_OIL_ALLIANCE",
    chainStep: 2,
    nextEventId: "CH07_S3",
    nextEventDelayDays: 3,
    nextEventProbability: 0.78,
  },
  {
    id: "CH07_S3",
    terminalCode: "ENG-ALL-7C",
    category: "INVENTORY",
    severity: "HIGH",
    headlineTh: "ข้อมูลดาวเทียมติดตามเรือแฉสมาชิกบางรายแอบส่งออกน้ำมันเกินโควตาที่ตกลงไว้!",
    summaryTh:
      "ความไม่ลงรอยเรื่องวินัยการผลิตทำให้นักลงทุนกังวลว่าจะเกิดสงครามแย่งชิงส่วนแบ่งตลาดรอบใหม่",
    educationalHintTh:
      "วินัยโควตาที่สั่นคลอนมักเปลี่ยนเทรนด์ OIL อย่างรวดเร็วจากบวกเป็นลบ Bear Put Spread ช่วยทำกำไรขาลงด้วยความเสี่ยงจำกัด",
    recommendedStrategyId: "BEAR_PUT_SPREAD",
    directImpacts: [
      { asset: "OIL", priceDriftPct: -4.9, ivShiftPct: 0.05, rationaleTh: "ความกังวลสงครามราคาจากการผลิตเกินโควตา" },
    ],
    chainId: "CHAIN_OIL_ALLIANCE",
    chainStep: 3,
  },

  // CHAIN 08: Highland Coffee Frost Scare (COFFEE, COCOA)
  {
    id: "CH08_S1",
    terminalCode: "WX-COFF-8A",
    category: "WEATHER",
    severity: "HIGH",
    headlineTh: "เตือนภัยมวลอากาศเย็นจัดมุ่งหน้าสู่เขตที่ราบสูงปลูกกาแฟอาราบิก้าซีกโลกใต้!",
    summaryTh:
      "เทรดเดอร์จับตาอุณหภูมิช่วงเช้ามืด หากเกิดน้ำค้างแข็ง (Black Frost) จะทำลายตาดอกกาแฟสำหรับผลผลิตถึงสองฤดูกาล",
    educationalHintTh:
      "ข่าวพยากรณ์น้ำค้างแข็งทำให้ IV ของ COFFEE พุ่งทันที ใช้ Bull Call Spread เพื่อไม่ต้องแบกรับต้นทุน Vega ที่แพงเกินไปหากอากาศอุ่นขึ้นกะทันหัน",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "COFFEE", priceDriftPct: 5.2, ivShiftPct: 0.1, rationaleTh: "ความเสี่ยงน้ำค้างแข็งทำลายสวนกาแฟ" },
    ],
    chainId: "CHAIN_COFFEE_FROST",
    chainStep: 1,
    nextEventId: "CH08_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH08_S2",
    terminalCode: "WX-COFF-8B",
    category: "WEATHER",
    severity: "CRITICAL",
    headlineTh: "ยืนยันเกิดน้ำค้างแข็งรุนแรงในหุบเขาหลัก! ใบต้นกาแฟไหม้เกรียมกว่า 18% ของพื้นที่",
    summaryTh:
      "สหกรณ์ผู้ปลูกกาแฟปรับลดคาดการณ์ผลผลิตลงทันที ขณะที่สต็อกในคลังรับรองต่ำสุดในรอบ 20 ปี",
    educationalHintTh:
      "ความเสียหายจริงยืนยันขาขึ้นของ COFFEE หากมี Spot ในมือ การทำ Collar ช่วยล็อกกำไรก้อนงามพร้อมกันความผันผวนย้อนกลับ",
    recommendedStrategyId: "COLLAR",
    directImpacts: [
      { asset: "COFFEE", priceDriftPct: 7.5, ivShiftPct: 0.08, rationaleTh: "ความเสียหายจริงต่อต้นกาแฟยืนต้น" },
      { asset: "COCOA", priceDriftPct: 2.1, ivShiftPct: 0.03, rationaleTh: "กองทุนสินค้าเกษตรเพิ่มน้ำหนักกลุ่ม Softs" },
    ],
    chainId: "CHAIN_COFFEE_FROST",
    chainStep: 2,
    nextEventId: "CH08_S3",
    nextEventDelayDays: 3,
    nextEventProbability: 0.8,
  },
  {
    id: "CH08_S3",
    terminalCode: "INV-COFF-8C",
    category: "SUPPLY_CHAIN",
    severity: "MEDIUM",
    headlineTh: "ผู้ส่งออกเร่งระบายสต็อกเก่าจากโกดังในประเทศออกสู่ตลาดโลกเพื่อรับราคาสูงสุด",
    summaryTh:
      "ค่าเงินท้องถิ่นของแหล่งผลิตอ่อนค่าจูงใจให้เกษตรกรเทขายสต็อกคงค้างออกมา ช่วยชะลอความร้อนแรงของราคาตลาดโลก",
    educationalHintTh:
      "เมื่อราคาเริ่มนิ่งในกรอบบนหลังซึมซับข่าวร้ายหมดแล้ว Covered Call หรือ Iron Condor จะเก็บค่าเสื่อมเวลา (Theta) ได้ดีเยี่ยม",
    recommendedStrategyId: "IRON_CONDOR",
    directImpacts: [
      { asset: "COFFEE", priceDriftPct: -3.2, ivShiftPct: -0.08, rationaleTh: "แรงขายทำกำไรสต็อกเก่าจากแหล่งผลิต" },
    ],
    chainId: "CHAIN_COFFEE_FROST",
    chainStep: 3,
  },

  // CHAIN 09: Clean-Tech Solar Megaproject & Silver Deficit (SILVER, COPPER, GOLD)
  {
    id: "CH09_S1",
    terminalCode: "IND-SOL-9A",
    category: "INDUSTRIAL",
    severity: "MEDIUM",
    headlineTh: "กลุ่มเศรษฐกิจหลักอนุมัติงบอุดหนุนเมกะโปรเจกต์โซลาร์ฟาร์มและกริดอัจฉริยะ",
    summaryTh:
      "เทคโนโลยีเซลล์แสงอาทิตย์รุ่นใหม่ใช้ผงแร่เงินนำไฟฟ้าเพิ่มขึ้น 25% ต่อเมกะวัตต์ พร้อมต้องเดินสายส่งทองแดงขนาดใหญ่",
    educationalHintTh:
      "อุปสงค์เชิงโครงสร้างหนุน SILVER และ COPPER อย่างมั่นคง การสะสม Spot ควบคู่ขาย OTM Call หรือทำ Bull Call Spread ให้ผลตอบแทนสม่ำเสมอ",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "SILVER", priceDriftPct: 3.9, ivShiftPct: 0.05, rationaleTh: "ความต้องการผงเงินผลิตแผงโซลาร์พุ่งสูง" },
      { asset: "COPPER", priceDriftPct: 3.3, ivShiftPct: 0.04, rationaleTh: "งบขยายโครงข่ายสายส่งไฟฟ้าแรงสูง" },
    ],
    chainId: "CHAIN_SOLAR_SILVER",
    chainStep: 1,
    nextEventId: "CH09_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.84,
  },
  {
    id: "CH09_S2",
    terminalCode: "INV-SLV-9B",
    category: "INVENTORY",
    severity: "HIGH",
    headlineTh: "สถาบันวิจัยโลหะมีค่าชี้ตลาดแร่เงินขาดดุลติดต่อกันเป็นปีที่ 4 สต็อกพร้อมส่งมอบร่อยหรอ!",
    summaryTh:
      "โรงงานอิเล็กทรอนิกส์และโซลาร์เซลล์แย่งซื้อแร่เงินแท่งแข่งกับกองทุน ETF ดันอัตราส่วนราคา Silver ต่อ Gold พุ่งแคบลงอย่างรวดเร็ว",
    educationalHintTh:
      "ยามเกิดภาวะขาดดุลส่งมอบจริง SILVER มักวิ่งแซงหน้า GOLD เป็นโอกาสทำ Relative Value หรือถือ Long Call บน SILVER",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "SILVER", priceDriftPct: 6.1, ivShiftPct: 0.08, rationaleTh: "สต็อกแร่เงินส่งมอบจริงตึงตัวหนัก" },
      { asset: "GOLD", priceDriftPct: 1.8, ivShiftPct: 0.02, rationaleTh: "แรงหนุนตามกลุ่มโลหะมีค่า" },
    ],
    chainId: "CHAIN_SOLAR_SILVER",
    chainStep: 2,
    nextEventId: "CH09_S3",
    nextEventDelayDays: 3,
    nextEventProbability: 0.75,
  },
  {
    id: "CH09_S3",
    terminalCode: "IND-SLV-9C",
    category: "INDUSTRIAL",
    severity: "MEDIUM",
    headlineTh: "คลังรีไซเคิลเศษโลหะอิเล็กทรอนิกส์เพิ่มปริมาณหลอมแร่เงินเข้าสู่ตลาดหลังราคาพุ่งแรง",
    summaryTh:
      "อุปทานจากการรีไซเคิลช่วยบรรเทาภาวะตึงตัวระยะสั้น ตลาดกลับมาเคลื่อนไหวตามปัจจัยดอกเบี้ยมหภาคปกติ",
    educationalHintTh:
      "ล็อกกำไรด้วย Protective Put หรือลดเลเวอเรจฝั่ง Perp เพื่อรักษาระดับ Drawdown ของกองทุน",
    recommendedStrategyId: "PROTECTIVE_PUT",
    directImpacts: [
      { asset: "SILVER", priceDriftPct: -2.7, ivShiftPct: -0.05, rationaleTh: "อุปทานรีไซเคิลเข้าเสริมตลาด" },
    ],
    chainId: "CHAIN_SOLAR_SILVER",
    chainStep: 3,
  },

  // CHAIN 10: Temperate Dust Bowl Drought (CORN, WHEAT)
  {
    id: "CH10_S1",
    terminalCode: "WX-DRGT-10A",
    category: "WEATHER",
    severity: "HIGH",
    headlineTh: "คลื่นความร้อนโดมความกดอากาศสูงปกคลุมเขตที่ราบเพาะปลูกข้าวโพดช่วงผสมเกสร!",
    summaryTh:
      "ช่วงผสมเกสรเป็นระยะเปราะบางที่สุดของข้าวโพด หากอุณหภูมิเกิน 38 องศาเซลเซียสต่อเนื่อง เมล็ดจะฝ่อและผลผลิตต่อไร่ลดฮวบ",
    educationalHintTh:
      "ช่วง Weather Market ของธัญพืช ราคาแกว่งแรงตามแผนที่ฝนรายวัน กลยุทธ์ Bull Call Spread บน CORN และ WHEAT เหมาะสมอย่างยิ่ง",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "CORN", priceDriftPct: 4.8, ivShiftPct: 0.08, rationaleTh: "ความเสี่ยงผลผลิตเสียหายช่วงผสมเกสร" },
      { asset: "WHEAT", priceDriftPct: 3.1, ivShiftPct: 0.05, rationaleTh: "ความชื้นในดินเขตเพาะปลูกใกล้เคียงลดต่ำ" },
    ],
    chainId: "CHAIN_GRAIN_DROUGHT",
    chainStep: 1,
    nextEventId: "CH10_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH10_S2",
    terminalCode: "INV-CRN-10B",
    category: "INVENTORY",
    severity: "HIGH",
    headlineTh: "รายงานสำรวจสภาพพืชผลรายสัปดาห์ปรับลดเกรดข้าวโพดคุณภาพดีลงต่ำสุดรอบ 8 ปี",
    summaryTh:
      "กองทุนรวมสินค้าโภคภัณฑ์พลิกสถานะจากสุทธิขายเป็นสุทธิซื้อในสัญญาข้าวโพดและข้าวสาลีอย่างพร้อมเพรียง",
    educationalHintTh:
      "ฟันด์โฟลว์ไหลเข้าหนุนเทรนด์ต่อเนื่อง แต่ระวังการไล่ซื้อด้วยเลเวอเรจสูงเกินไปหากพยากรณ์ฝนเปลี่ยนทิศ",
    recommendedStrategyId: "COLLAR",
    directImpacts: [
      { asset: "CORN", priceDriftPct: 5.3, ivShiftPct: 0.06, rationaleTh: "การปรับลดคาดการณ์ผลผลิตอย่างเป็นทางการ" },
      { asset: "WHEAT", priceDriftPct: 3.6, ivShiftPct: 0.04, rationaleTh: "ฟาร์มปศุสัตว์สลับใช้ข้าวสาลีอาหารสัตว์แทน" },
    ],
    chainId: "CHAIN_GRAIN_DROUGHT",
    chainStep: 2,
    nextEventId: "CH10_S3",
    nextEventDelayDays: 3,
    nextEventProbability: 0.8,
  },
  {
    id: "CH10_S3",
    terminalCode: "WX-RAIN-10C",
    category: "WEATHER",
    severity: "MEDIUM",
    headlineTh: "แนวร่องมรสุมพัดฝนตกกระจายทั่วที่ราบตอนเหนือ ช่วยพยุงพืชผลระยะเติมเมล็ด",
    summaryTh:
      "ปริมาณน้ำฝนช่วยหยุดยั้งความเสียหายเพิ่มเติม ทำให้นักลงทุนระยะสั้นทยอยลดสถานะเก็งกำไร",
    educationalHintTh:
      "เมื่อความไม่แน่นอนด้านสภาพอากาศลดลง ค่า IV ของธัญพืชจะปรับลงกลับสู่ค่าเฉลี่ย",
    recommendedStrategyId: "BEAR_PUT_SPREAD",
    directImpacts: [
      { asset: "CORN", priceDriftPct: -3.7, ivShiftPct: -0.07, rationaleTh: "ฝนช่วยบรรเทาภัยแล้งทันเวลา" },
      { asset: "WHEAT", priceDriftPct: -2.4, ivShiftPct: -0.04, rationaleTh: "คลายกังวลวิกฤตธัญพืชอาหารสัตว์" },
    ],
    chainId: "CHAIN_GRAIN_DROUGHT",
    chainStep: 3,
  },

  // CHAIN 11: Sovereign Reserve Gold Accumulation (GOLD, SILVER)
  {
    id: "CH11_S1",
    terminalCode: "MAC-GLD-11A",
    category: "MONETARY",
    severity: "MEDIUM",
    headlineTh: "รายงานทุนสำรองระหว่างประเทศเผยกลุ่มตลาดเกิดใหม่สะสมทองคำแท่งสูงสุดรอบ 50 ปี",
    summaryTh:
      "แนวโน้มกระจายความเสี่ยงออกจากพันธบัตรสกุลเงินหลักสร้างฐานรับราคาแข็งแกร่งให้กับทองคำในทุกจังหวะย่อตัว",
    educationalHintTh:
      "แรงซื้อธนาคารกลางเป็นปัจจัยหนุนระยะกลางที่ไม่ไล่ราคาแต่รับซื้อเมื่อย่อ เหมาะกับการถือ Spot GOLD คู่ Covered Call หรือ Collar",
    recommendedStrategyId: "COVERED_CALL",
    directImpacts: [
      { asset: "GOLD", priceDriftPct: 2.7, ivShiftPct: 0.02, rationaleTh: "แรงซื้อสะสมเข้าคลังสำรองอย่างต่อเนื่อง" },
      { asset: "SILVER", priceDriftPct: 2.1, ivShiftPct: 0.03, rationaleTh: "จิตวิทยาเชิงบวกกลุ่มโลหะมีค่า" },
    ],
    chainId: "CHAIN_SOVEREIGN_GOLD",
    chainStep: 1,
    nextEventId: "CH11_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH11_S2",
    terminalCode: "MAC-DBT-11B",
    category: "MONETARY",
    severity: "HIGH",
    headlineTh: "สถาบันจัดอันดับความน่าเชื่อถือปรับลดแนวโน้มหนี้สาธารณะของกลุ่มเศรษฐกิจหลักสู่ 'เชิงลบ'",
    summaryTh:
      "การขาดดุลการคลังเรื้อรังกระตุ้นให้นักลงทุนสถาบันเพิ่มสัดส่วนทองคำและสินค้าโภคภัณฑ์แท้จริงในพอร์ตเป็น 10%",
    educationalHintTh:
      "ความกังวลด้านวินัยการคลังหนุนราคา GOLD เด่นชัดที่สุด หากคุณถือ Gold $1,000 ไว้แล้วขยับจุด Strike ของ Protective Put ตามขึ้นไป จะเป็นการล็อกกำไรขาขึ้น (Trailing Hedge)!",
    recommendedStrategyId: "PROTECTIVE_PUT",
    directImpacts: [
      { asset: "GOLD", priceDriftPct: 4.3, ivShiftPct: 0.06, rationaleTh: "ความต้องการป้องกันความเสี่ยงด้อยค่าของเงินตรา" },
      { asset: "SILVER", priceDriftPct: 3.9, ivShiftPct: 0.06, rationaleTh: "เงินทุนไหลเข้าสินทรัพย์จับต้องได้" },
    ],
    chainId: "CHAIN_SOVEREIGN_GOLD",
    chainStep: 2,
    nextEventId: "CH11_S3",
    nextEventDelayDays: 3,
    nextEventProbability: 0.75,
  },
  {
    id: "CH11_S3",
    terminalCode: "MAC-AUC-11C",
    category: "MONETARY",
    severity: "LOW",
    headlineTh: "การประมูลพันธบัตรระยะยาวผ่านพ้นด้วยดี กองทุนบำเหน็จบำนาญเข้าซื้อรับผลตอบแทนสูง",
    summaryTh:
      "ตลาดตราสารหนี้กลับมาทรงตัว ทำให้ราคาทองคำชะลอความร้อนแรงและแกว่งตัวสะสมพลังในกรอบแคบ",
    educationalHintTh:
      "ภาวะตลาดพักฐานหลังวิ่งแรงเป็นเวลาทองของกลยุทธ์กินค่าเสื่อมเวลาอย่าง Iron Condor หรือ Covered Call",
    recommendedStrategyId: "IRON_CONDOR",
    directImpacts: [
      { asset: "GOLD", priceDriftPct: -1.1, ivShiftPct: -0.04, rationaleTh: "ตลาดพันธบัตรนิ่งขึ้นชะลอแรงซื้อไล่ราคา" },
    ],
    chainId: "CHAIN_SOVEREIGN_GOLD",
    chainStep: 3,
  },

  // CHAIN 12: Container Port Cyber/Labor Disruption (COFFEE, COCOA, COPPER, RICE)
  {
    id: "CH12_S1",
    terminalCode: "LOG-PRT-12A",
    category: "SUPPLY_CHAIN",
    severity: "HIGH",
    headlineTh: "ระบบจัดการตู้คอนเทนเนอร์อัตโนมัติในท่าเรือฮับหลักขัดข้อง เรือสินค้าจอดรอคิวนอกอ่าวกว่า 80 ลำ",
    summaryTh:
      "สินค้าเกษตรบรรจุตู้คอนเทนเนอร์อย่างกาแฟ โกโก้ และทองแดงแผ่นไม่สามารถขนถ่ายเข้าคลังปลายทางได้ทันกำหนด",
    educationalHintTh:
      "ปัญหาคอขวดท่าเรือกระทบสินค้าที่พึ่งพาตู้คอนเทนเนอร์โดยตรง โดยเฉพาะ COFFEE และ COCOA",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "COFFEE", priceDriftPct: 3.8, ivShiftPct: 0.05, rationaleTh: "สต็อกกาแฟปลายทางตึงตัวจากการขนถ่ายล่าช้า" },
      { asset: "COCOA", priceDriftPct: 3.2, ivShiftPct: 0.05, rationaleTh: "เมล็ดโกโก้ส่งเข้าโรงบดล่าช้า" },
      { asset: "COPPER", priceDriftPct: 2.0, ivShiftPct: 0.03, rationaleTh: "ระยะเวลาส่งมอบโลหะแผ่นยาวนานขึ้น" },
    ],
    chainId: "CHAIN_PORT_CONGESTION",
    chainStep: 1,
    nextEventId: "CH12_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH12_S2",
    terminalCode: "LOG-PRT-12B",
    category: "SUPPLY_CHAIN",
    severity: "HIGH",
    headlineTh: "ค่าระวางตู้คอนเทนเนอร์ด่วนพุ่ง 140%! โรงคั่วกาแฟและโรงงานอาหารต้องซื้อของหน้าคลังในราคาพรีเมียม",
    summaryTh:
      "ภาวะ Backwardation (ราคาส่งมอบทันทีแพงกว่าราคาล่วงหน้า) รุนแรงขึ้น ส่งผลให้อัตรา Funding ในตลาด Perp ผันผวนหนัก",
    educationalHintTh:
      "สังเกตอัตรา Funding Rate ของตลาด Perp! เมื่อคนแห่เปิด Long จน Funding สูงลิ่ว การถือ Option แทน Perp ช่วยหลีกเลี่ยงภาระจ่าย Funding รายวัน",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "COFFEE", priceDriftPct: 4.1, ivShiftPct: 0.06, rationaleTh: "ผู้ซื้อยอมจ่ายพรีเมียมเพื่อของพร้อมส่งทันที" },
      { asset: "RICE", priceDriftPct: 2.3, ivShiftPct: 0.03, rationaleTh: "ต้นทุนค่าขนส่งทางทะเลสูงขึ้น" },
    ],
    chainId: "CHAIN_PORT_CONGESTION",
    chainStep: 2,
    nextEventId: "CH12_S3",
    nextEventDelayDays: 2,
    nextEventProbability: 0.88,
  },
  {
    id: "CH12_S3",
    terminalCode: "LOG-PRT-12C",
    category: "SUPPLY_CHAIN",
    severity: "MEDIUM",
    headlineTh: "ท่าเรือเปิดเดินเครนตลอด 24 ชั่วโมง เคลียร์เรือตกค้างได้กว่า 70% ของคิวทั้งหมด",
    summaryTh:
      "สินค้าล็อตใหญ่ทะลักเข้าคลังปลายทางพร้อมกัน กดดันให้ราคาหน้าคลังปรับฐานลงสู่ระดับปกติ",
    educationalHintTh:
      "เมื่อคอขวดคลี่คลาย ของที่ค้างท่อจะทะลักเข้าตลาดพร้อมกัน (Bullwhip Effect) กดราคาลงเร็ว",
    recommendedStrategyId: "BEAR_PUT_SPREAD",
    directImpacts: [
      { asset: "COFFEE", priceDriftPct: -3.9, ivShiftPct: -0.06, rationaleTh: "ตู้สินค้าที่ค้างท่อทยอยเข้าคลังพร้อมกัน" },
      { asset: "COCOA", priceDriftPct: -2.6, ivShiftPct: -0.04, rationaleTh: "แรงกดดันด้านโลจิสติกส์คลี่คลาย" },
    ],
    chainId: "CHAIN_PORT_CONGESTION",
    chainStep: 3,
  },

  // CHAIN 13: Industrial Recession Scare to Fiscal Rescue (OIL, COPPER, GOLD)
  {
    id: "CH13_S1",
    terminalCode: "MAC-PMI-13A",
    category: "INDUSTRIAL",
    severity: "HIGH",
    headlineTh: "ดัชนีภาคการผลิตโลก (Global PMI) หดตัวต่ำกว่าระดับ 47 จุด ยอดคำสั่งซื้อใหม่ร่วงหนัก!",
    summaryTh:
      "โรงงานทั่วภูมิภาคอุตสาหกรรมลดการสั่งซื้อวัตถุดิบ กดดันราคาน้ำมันดิบและทองแดงร่วงแรงพร้อมกัน",
    educationalHintTh:
      "เมื่อเศรษฐกิจส่อแววถดถอย สินค้าวัฏจักรอย่าง OIL และ COPPER จะลงแรง ในขณะที่ GOLD มักประคองตัวได้ดีกว่า ใช้ Bear Put Spread เก็งกำไรขาลงอย่างมีวินัย",
    recommendedStrategyId: "BEAR_PUT_SPREAD",
    directImpacts: [
      { asset: "COPPER", priceDriftPct: -4.6, ivShiftPct: 0.06, rationaleTh: "ยอดสั่งซื้อโลหะภาคโรงงานหดตัว" },
      { asset: "OIL", priceDriftPct: -4.2, ivShiftPct: 0.06, rationaleTh: "คาดการณ์การใช้น้ำมันดีเซลขนส่งสินค้าลดลง" },
      { asset: "GOLD", priceDriftPct: 1.5, ivShiftPct: 0.03, rationaleTh: "แรงซื้อหลบภัยจากความเสี่ยงเศรษฐกิจถดถอย" },
    ],
    chainId: "CHAIN_INDUSTRIAL_CYCLE",
    chainStep: 1,
    nextEventId: "CH13_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH13_S2",
    terminalCode: "MAC-DEF-13B",
    category: "INDUSTRIAL",
    severity: "HIGH",
    headlineTh: "ความกังวลภาวะเงินฝืดปะทุ! สต็อกน้ำมันกลั่นและทองแดงในคลังสินค้าพุ่งขึ้นต่อเนื่อง",
    summaryTh:
      "กองทุน CTA ที่เทรดตามแนวโน้ม (Trend Following) เทขายซ้ำในกลุ่มพลังงานและโลหะอุตสาหกรรม",
    educationalHintTh:
      "หากถือ Spot อยู่ห้ามถัวเฉลี่ยขาลงโดยไม่มีแผนป้องกันความเสี่ยง! การซื้อ Put ป้องกันพอร์ตช่วยให้รอดพ้นช่วงตลาดซึมลึก",
    recommendedStrategyId: "PROTECTIVE_PUT",
    directImpacts: [
      { asset: "OIL", priceDriftPct: -3.8, ivShiftPct: 0.05, rationaleTh: "สต็อกน้ำมันสำเร็จรูปเพิ่มขึ้นเกินคาด" },
      { asset: "COPPER", priceDriftPct: -3.5, ivShiftPct: 0.05, rationaleTh: "แรงขายตามสัญญาณเทคนิคจากกองทุนอัลกอริทึม" },
    ],
    chainId: "CHAIN_INDUSTRIAL_CYCLE",
    chainStep: 2,
    nextEventId: "CH13_S3",
    nextEventDelayDays: 2,
    nextEventProbability: 0.88,
  },
  {
    id: "CH13_S3",
    terminalCode: "MAC-STM-13C",
    category: "MONETARY",
    severity: "CRITICAL",
    headlineTh: "ประกาศแพ็กเกจกระตุ้นโครงสร้างพื้นฐานและลดดอกเบี้ยเงินกู้ภาคอุตสาหกรรมครั้งใหญ่!",
    summaryTh:
      "มาตรการอัดฉีดงบลงทุนโครงข่ายไฟฟ้าและคมนาคมจุดชนวนแรงซื้อกลับอย่างรุนแรงในทองแดง แร่เงิน และน้ำมันดิบ",
    educationalHintTh:
      "การกลับตัวแบบ V-Shape จากมาตรการกระตุ้นเศรษฐกิจรุนแรงมาก ใครที่ใช้ Bear Put Spread แทนการเปลือยหน้า Short Perp จะจำกัดความเสียหายไว้ได้ปลอดภัย!",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "COPPER", priceDriftPct: 6.5, ivShiftPct: -0.02, rationaleTh: "อานิสงส์ตรงจากงบลงทุนโครงสร้างพื้นฐาน" },
      { asset: "SILVER", priceDriftPct: 4.4, ivShiftPct: -0.01, rationaleTh: "ความต้องการภาคอุตสาหกรรมฟื้นตัวแรง" },
      { asset: "OIL", priceDriftPct: 4.1, ivShiftPct: -0.02, rationaleTh: "ความหวังอุปสงค์พลังงานฟื้นตัว" },
    ],
    chainId: "CHAIN_INDUSTRIAL_CYCLE",
    chainStep: 3,
  },

  // CHAIN 14: LNG Terminal Outage & Heatwave (NATGAS, OIL, CORN)
  {
    id: "CH14_S1",
    terminalCode: "ENG-LNG-14A",
    category: "ENERGY",
    severity: "HIGH",
    headlineTh: "เกิดเพลิงไหม้ระบบทำความเย็นที่ท่าเรือส่งออกก๊าซ LNG หลัก ต้องปิดซ่อมฉุกเฉิน!",
    summaryTh:
      "ก๊าซธรรมชาติที่ไม่สามารถอัดเหลวส่งออกได้ไหลย้อนกลับเข้ากดดันคลังเก็บในประเทศ ในขณะที่ตลาดนำเข้าปลายทางขาดแคลนหนัก",
    educationalHintTh:
      "เหตุขัดข้องคลัง LNG สร้างความผันผวนสองด้าน (ทั้งก๊าซล้นต้นทางและขาดแคลนปลายทาง) Long Straddle จึงเหมาะกับการเล่นกับความผันผวนสูง",
    recommendedStrategyId: "LONG_STRADDLE",
    directImpacts: [
      { asset: "NATGAS", priceDriftPct: -5.2, ivShiftPct: 0.12, rationaleTh: "ก๊าซค้างท่อต้นทางไม่สามารถส่งออกลงเรือได้" },
      { asset: "OIL", priceDriftPct: 2.4, ivShiftPct: 0.04, rationaleTh: "ผู้นำเข้าพลังงานต้องซื้อน้ำมันเตาทดแทนก๊าซ" },
    ],
    chainId: "CHAIN_LNG_OUTAGE",
    chainStep: 1,
    nextEventId: "CH14_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH14_S2",
    terminalCode: "WX-HEAT-14B",
    category: "WEATHER",
    severity: "HIGH",
    headlineTh: "คลื่นความร้อนสถิติใหม่ดันยอดใช้ไฟฟ้าเปิดเครื่องปรับอากาศพุ่งทะลุเพดานกำลังผลิตสำรอง",
    summaryTh:
      "โรงไฟฟ้าก๊าซธรรมชาติต้องเดินเครื่องเต็มกำลังเพื่อป้องกันไฟดับ พลิกดูดซับก๊าซส่วนเกินในประเทศกลับไปอย่างรวดเร็ว",
    educationalHintTh:
      "ตลาดพลังงานเปลี่ยนทิศไวมากตามอุปสงค์ไฟฟ้า การใช้สัญญา Option อายุ 10-20 วันช่วยให้ไม่ต้องโดนเขย่าออกระหว่างวัน",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "NATGAS", priceDriftPct: 7.1, ivShiftPct: 0.06, rationaleTh: "ยอดเผาก๊าซผลิตไฟฟ้าพุ่งสูงสุดเป็นประวัติการณ์" },
      { asset: "CORN", priceDriftPct: 2.5, ivShiftPct: 0.03, rationaleTh: "คลื่นความร้อนเริ่มกระทบความชื้นในไร่ข้าวโพด" },
    ],
    chainId: "CHAIN_LNG_OUTAGE",
    chainStep: 2,
    nextEventId: "CH14_S3",
    nextEventDelayDays: 2,
    nextEventProbability: 0.82,
  },
  {
    id: "CH14_S3",
    terminalCode: "ENG-LNG-14C",
    category: "ENERGY",
    severity: "MEDIUM",
    headlineTh: "หน่วยงานกำกับอนุมัติเดินเครื่องท่าเรือส่งออก LNG บางส่วนเร็วกว่ากำหนด",
    summaryTh:
      "ความสมดุลระหว่างตลาดในประเทศและส่งออกกลับเข้าสู่ภาวะปกติ ค่าความผันผวนของก๊าซเริ่มปรับลดลง",
    educationalHintTh:
      "จังหวะค่าความผันผวนคลายตัว (Vol Mean Reversion) เหมาะกับการขาย Spread เก็บพรีเมียมอย่าง Iron Condor",
    recommendedStrategyId: "IRON_CONDOR",
    directImpacts: [
      { asset: "NATGAS", priceDriftPct: 1.8, ivShiftPct: -0.09, rationaleTh: "การส่งออกกลับมาทำงานและความไม่แน่นอนลดลง" },
    ],
    chainId: "CHAIN_LNG_OUTAGE",
    chainStep: 3,
  },

  // CHAIN 15: Biofuel Mandate Upgrade (CORN, OIL, RICE, WHEAT)
  {
    id: "CH15_S1",
    terminalCode: "POL-BIO-15A",
    category: "ENERGY",
    severity: "MEDIUM",
    headlineTh: "เสนอร่างกฎหมายเพิ่มสัดส่วนผสมเชื้อเพลิงชีวภาพอากาศยาน (SAF) และเอทานอลเป็น 15% ตลอดปี",
    summaryTh:
      "โรงกลั่นเชื้อเพลิงชีวภาพเตรียมขยายกำลังรับซื้อข้าวโพดเป็นวัตถุดิบหลัก สร้างประเด็นถกเถียงเรื่องแย่งชิงพื้นที่เพาะปลูกอาหาร",
    educationalHintTh:
      "นโยบายพลังงานสะอาดภาคขนส่งเป็นตัวเชื่อมราคา CORN เข้ากับกลุ่มพลังงานอย่างเหนียวแน่น",
    recommendedStrategyId: "BULL_CALL_SPREAD",
    directImpacts: [
      { asset: "CORN", priceDriftPct: 3.7, ivShiftPct: 0.05, rationaleTh: "ความต้องการข้าวโพดผลิตเอทานอลและ SAF เพิ่มขึ้น" },
      { asset: "WHEAT", priceDriftPct: 1.6, ivShiftPct: 0.02, rationaleTh: "เกษตรกรอาจสลับพื้นที่ปลูกข้าวสาลีไปปลูกข้าวโพด" },
    ],
    chainId: "CHAIN_BIOFUEL_BOOM",
    chainStep: 1,
    nextEventId: "CH15_S2",
    nextEventDelayDays: 2,
    nextEventProbability: 0.85,
  },
  {
    id: "CH15_S2",
    terminalCode: "POL-BIO-15B",
    category: "ENERGY",
    severity: "HIGH",
    headlineTh: "ผ่านมติบังคับใช้เกณฑ์เชื้อเพลิงชีวภาพใหม่ พร้อมให้เครดิตภาษีโรงกลั่นสีเขียวเต็มอัตรา!",
    summaryTh:
      "สัญญาส่งมอบข้าวโพดพุ่งแตะระดับสูงสุดของรอบสัปดาห์ ขณะที่ฟาร์มปศุสัตว์เร่งล็อกราคาอาหารสัตว์ล่วงหน้า",
    educationalHintTh:
      "เมื่อกฎหมายผ่านจริง ราคาตอบรับเชิงบวกและ IV มักย่อลง (Buy the rumor, manage the fact) เหมาะกับการทำ Covered Call หรือ Collar",
    recommendedStrategyId: "COVERED_CALL",
    directImpacts: [
      { asset: "CORN", priceDriftPct: 4.5, ivShiftPct: -0.02, rationaleTh: "อุปสงค์ภาคพลังงานชีวภาพได้รับการยืนยันตามกฎหมาย" },
      { asset: "RICE", priceDriftPct: 1.5, ivShiftPct: 0.02, rationaleTh: "จิตวิทยาบวกต่อราคาพืชอาหารโดยรวม" },
    ],
    chainId: "CHAIN_BIOFUEL_BOOM",
    chainStep: 2,
    nextEventId: "CH15_S3",
    nextEventDelayDays: 3,
    nextEventProbability: 0.78,
  },
  {
    id: "CH15_S3",
    terminalCode: "INV-BIO-15C",
    category: "INVENTORY",
    severity: "LOW",
    headlineTh: "สหพันธ์ปศุสัตว์ได้รับโควตายกเว้นภาษีนำเข้าธัญพืชอาหารสัตว์ชั่วคราวเพื่อลดต้นทุน",
    summaryTh:
      "การเปิดนำเข้าช่วยลดความร้อนแรงของราคาข้าวโพดในประเทศให้กลับเข้าสู่สมดุลใหม่",
    educationalHintTh:
      "ตลาดกลับเข้าสู่สมดุลกรอบใหม่ สามารถใช้ Iron Condor เก็บผลตอบแทนช่วงแกว่งตัวออกข้าง",
    recommendedStrategyId: "IRON_CONDOR",
    directImpacts: [
      { asset: "CORN", priceDriftPct: -2.2, ivShiftPct: -0.04, rationaleTh: "การนำเข้าช่วยเพิ่มอุปทานอาหารสัตว์" },
    ],
    chainId: "CHAIN_BIOFUEL_BOOM",
    chainStep: 3,
  },
];

/**
 * Compact builder for 71 Standalone Diverse Events so total catalog = 116 rich realistic events!
 */
interface StandaloneSeed {
  code: string;
  cat: NewsEventDefinition["category"];
  sev: NewsEventDefinition["severity"];
  headline: string;
  summary: string;
  hint: string;
  strat: StrategyTemplateId;
  impacts: Array<[CommodityCode, number, number, string]>;
}

type RawStandaloneTuple = [
  string,
  NewsEventDefinition["category"],
  NewsEventDefinition["severity"],
  string,
  string,
  string,
  StrategyTemplateId,
  Array<[CommodityCode, number, number, string]>
];

const RAW_STANDALONE_TUPLES: RawStandaloneTuple[] = [
  // MONETARY & GOLD/SILVER (10)
  [
    "MAC-101",
    "MONETARY",
    "MEDIUM",
    "รายงานการประชุมธนาคารกลางชี้กรรมการเสียงแตกเรื่องจังหวะลดดอกเบี้ยปลายปี",
    "ความไม่แน่นอนด้านนโยบายการเงินทำให้ค่าเงินดอลลาร์แกว่งตัวในกรอบและนักลงทุนเพิ่มการถือครองออปชันทองคำ",
    "เมื่อทิศทางดอกเบี้ยยังไม่เอกฉันท์ การถือ GOLD คู่กับ Collar ช่วยคุ้มครองพอร์ตโดยแทบไม่เสียค่าพรีเมียมสุทธิ",
    "COLLAR",
    [
      ["GOLD", 1.8, 0.04, "แรงซื้อป้องกันความไม่แน่นอนนโยบายการเงิน"],
      ["SILVER", 2.2, 0.05, "เคลื่อนไหวขยายภาพตามทองคำ"],
    ],
  ],
  [
    "MAC-102",
    "MONETARY",
    "HIGH",
    "ตัวเลขจ้างงานนอกภาคเกษตรแข็งแกร่งเกินคาด ดันบอนด์ยีลด์พุ่งแรง!",
    "ตลาดตัดโอกาสการลดดอกเบี้ยระยะสั้นออกทันที กดดันทองคำและแร่เงินย่อตัวแต่หนุนอุปสงค์น้ำมันจากเศรษฐกิจที่ยังแกร่ง",
    "ข่าวเศรษฐกิจดีเกินคาดมักเป็นลบต่อ GOLD ระยะสั้น (เพราะดอกเบี้ยสูงนาน) แต่เป็นบวกต่อ OIL และ COPPER!",
    "PROTECTIVE_PUT",
    [
      ["GOLD", -2.9, 0.03, "บอนด์ยีลด์พุ่งกดดันทองคำ"],
      ["SILVER", -3.4, 0.04, "แรงขายทำกำไรกลุ่มโลหะมีค่า"],
      ["OIL", 2.1, 0.02, "การจ้างงานแกร่งหนุนการใช้น้ำมันเดินทาง"],
    ],
  ],
  [
    "MAC-103",
    "MONETARY",
    "MEDIUM",
    "ดัชนีความเชื่อมั่นผู้บริโภคร่วงต่ำสุดในรอบ 6 เดือน ท่ามกลางภาระหนี้ครัวเรือนสูง",
    "นักวิเคราะห์ปรับลดคาดการณ์การใช้จ่ายสินค้าฟุ่มเฟือย ขณะที่พันธบัตรและทองคำได้รับแรงซื้อกลับ",
    "ผู้บริโภคชะลอการใช้จ่ายอาจกดดันสินค้าฟุ่มเฟือยอย่าง COCOA และ COFFEE เล็กน้อย แต่หนุน GOLD",
    "BULL_CALL_SPREAD",
    [
      ["GOLD", 2.3, 0.03, "คาดการณ์ดอกเบี้ยขาลงจากเศรษฐกิจชะลอ"],
      ["COCOA", -1.9, 0.02, "กังวลยอดขายขนมพรีเมียมชะลอตัว"],
    ],
  ],
  [
    "MAC-104",
    "MONETARY",
    "LOW",
    "ตลาดการเงินเคลื่อนไหวเงียบเหงาก่อนวันหยุดยาว กองทุนลดขนาดสถานะความเสี่ยง",
    "ปริมาณการซื้อขายเบาบางและความผันผวนโดยนัย (IV) ปรับลดลงทั่วกระดานโภคภัณฑ์",
    "ช่วงตลาดไร้ปัจจัยใหม่และแกว่งแคบ การซื้อ Option อายุสั้นจะเสียเปรียบค่า Theta ควรใช้ Iron Condor หรือ Covered Call",
    "IRON_CONDOR",
    [
      ["GOLD", 0.3, -0.04, "ตลาดพักฐานไร้ปัจจัยใหม่"],
      ["OIL", -0.4, -0.04, "ปริมาณซื้อขายเบาบาง"],
      ["COPPER", 0.2, -0.03, "แกว่งตัวในกรอบแคบ"],
    ],
  ],
  [
    "MAC-105",
    "MONETARY",
    "HIGH",
    "อัตราเงินเฟ้อผู้ผลิต (PPI) พลิกกลับมาติดลบ สะท้อนต้นทุนหน้าโรงงานชะลอตัว",
    "แรงกดดันเงินเฟ้อที่ลดลงเปิดทางให้ธนาคารกลางผ่อนคลายนโยบายการเงินได้ง่ายขึ้นในไตรมาสหน้า",
    "เงินเฟ้อชะลอแบบไม่เกิดวิกฤต (Goldilocks) มักหนุนทั้ง GOLD และโลหะอุตสาหกรรม",
    "BULL_CALL_SPREAD",
    [
      ["GOLD", 2.5, -0.01, "แนวโน้มดอกเบี้ยผ่อนคลายหนุนทองคำ"],
      ["COPPER", 1.9, -0.01, "ต้นทุนการเงินโรงงานมีแนวโน้มลดลง"],
    ],
  ],
  [
    "MAC-106",
    "MONETARY",
    "HIGH",
    "ค่าเงินดอลลาร์อ่อนค่ารุนแรงหลังเกิดการแทรกแซงตลาดปริวรรตเงินตราประสานงานกัน",
    "สินค้าโภคภัณฑ์ที่ซื้อขายในสกุล USD ถูกลงทันทีในสายตาผู้นำเข้าสกุลเงินอื่น กระตุ้นแรงซื้อยกแผง",
    "ความสัมพันธ์พื้นฐาน: เมื่อค่าเงิน USD อ่อนค่าแรง สินค้าโภคภัณฑ์แทบทุกตัวมักปรับตัวขึ้นพร้อมกัน",
    "BULL_CALL_SPREAD",
    [
      ["GOLD", 3.4, 0.04, "ดอลลาร์อ่อนค่าหนุนราคาทองคำโดยตรง"],
      ["SILVER", 4.1, 0.05, "แรงซื้อเก็งกำไรโลหะมีค่า"],
      ["OIL", 2.6, 0.03, "ผู้นำเข้าได้ต้นทุนสกุลเงินท้องถิ่นถูกลง"],
      ["COPPER", 2.8, 0.03, "แรงซื้อเติมสต็อกโลหะ"],
    ],
  ],
  [
    "MAC-107",
    "MONETARY",
    "MEDIUM",
    "กองทุน ETF ทองคำขนาดใหญ่รายงานกระแสเงินไหลเข้าสุทธิต่อเนื่อง 5 วันทำการ",
    "ที่ปรึกษาการลงทุนแนะนำจัดพอร์ตป้องกันความเสี่ยงภูมิรัฐศาสตร์และวัฏจักรหนี้โลก",
    "เมื่อเงินไหลเข้าอย่างค่อยเป็นค่อยไป Covered Call บนพอร์ต Spot GOLD ช่วยสร้างกระแสเงินสดเพิ่มเติมได้ดี",
    "COVERED_CALL",
    [["GOLD", 1.9, 0.01, "เม็ดเงินลงทุนสถาบันไหลเข้าสะสม"]],
  ],
  [
    "MAC-108",
    "MONETARY",
    "HIGH",
    "เกิดแรงเทขายบังคับชำระบัญชี (Margin Liquidation) ในตลาดหุ้นเทคโนโลยี นักลงทุนขายทองคำชั่วคราวเพื่อเติมเงินสด!",
    "ในวันแรกที่ตลาดหุ้นแพนิกหนัก บางกองทุนจำเป็นต้องขายสินทรัพย์สภาพคล่องสูงอย่างทองคำและเงินเพื่อนำเงินสดไปวางหลักประกัน",
    "ระวังปรากฏการณ์ 'Dash for Cash' ระยะสั้น! การมี Protective Put ช่วยไม่ให้ตกใจขายทองคำที่ก้นหลุมก่อนเด้งกลับ",
    "PROTECTIVE_PUT",
    [
      ["GOLD", -2.4, 0.05, "แรงขายระดมเงินสดชั่วคราวเติมมาร์จิ้น"],
      ["SILVER", -3.8, 0.07, "ถูกเทขายทำสภาพคล่องระยะสั้น"],
      ["COPPER", -3.1, 0.05, "อารมณ์ตลาดปิดรับความเสี่ยง (Risk-Off)"],
    ],
  ],
  [
    "MAC-109",
    "MONETARY",
    "MEDIUM",
    "ธนาคารกลางตลาดเกิดใหม่ประกาศลดอัตราส่วนเงินสำรองธนาคารพาณิชย์ 0.50%",
    "เม็ดเงินสินเชื่อใหม่ไหลเข้าสู่ภาคก่อสร้างและโรงงานผลิตอุปกรณ์ไฟฟ้า",
    "การผ่อนคลายสภาพคล่องของฝั่งผู้ผลิตอุตสาหกรรมเป็นบวกโดยตรงต่อ COPPER และ SILVER",
    "BULL_CALL_SPREAD",
    [
      ["COPPER", 3.2, 0.03, "สินเชื่อภาคอุตสาหกรรมและก่อสร้างขยายตัว"],
      ["SILVER", 2.4, 0.03, "อุปสงค์ชิ้นส่วนอิเล็กทรอนิกส์เพิ่มขึ้น"],
    ],
  ],
  [
    "MAC-110",
    "MONETARY",
    "LOW",
    "ผู้ว่าการธนาคารกลางย้ำจุดยืนดำเนินนโยบายตามข้อมูลเศรษฐกิจรายเดือน ไม่เร่งรีบเปลี่ยนทิศ",
    "ตลาดรับรู้ข่าวตามคาดการณ์ ค่าความผันผวนของโลหะมีค่าปรับลดลงสู่กรอบปกติ",
    "หลังถ้อยแถลงที่ไม่มีเซอร์ไพรส์ ค่า IV มักย่อลง (Vol Crush เล็กน้อย) เหมาะกับการเก็บค่า Theta",
    "IRON_CONDOR",
    [
      ["GOLD", -0.5, -0.04, "ไร้ปัจจัยเซอร์ไพรส์ใหม่"],
      ["SILVER", -0.7, -0.04, "ค่าความผันผวนปรับลดลง"],
    ],
  ],

  // ENERGY: OIL & NATGAS (12)
  [
    "ENG-201",
    "INVENTORY",
    "HIGH",
    "รายงานสต็อกน้ำมันดิบรายสัปดาห์ลดฮวบ 7.8 ล้านบาร์เรล สวนทางคาดการณ์ว่าจะเพิ่มขึ้น!",
    "อัตราการกลั่นน้ำมันอากาศยานและเบนซินพุ่งสูงสุดต้อนรับฤดูกาลเดินทางท่องเที่ยว",
    "ตัวเลขสต็อกติดลบแรงเป็นปัจจัยบวกตรงไปตรงมาต่อ OIL ระยะสั้น",
    "BULL_CALL_SPREAD",
    [
      ["OIL", 4.3, 0.04, "สต็อกน้ำมันดิบลดลงแรงเกินคาด"],
      ["CORN", 1.4, 0.02, "ยอดผสมเอทานอลในเบนซินสูงขึ้น"],
    ],
  ],
  [
    "ENG-202",
    "INVENTORY",
    "HIGH",
    "สต็อกน้ำมันดิบสำรองเชิงพาณิชย์พุ่งขึ้น 9.2 ล้านบาร์เรล หลังโรงกลั่นเข้าสู่ฤดูซ่อมบำรุง",
    "ช่วงโรงกลั่นปิดซ่อมตามรอบทำให้ความต้องการใช้น้ำมันดิบหน้าโรงกลั่นชะลอตัวลงชั่วคราว",
    "ฤดูซ่อมบำรุงโรงกลั่นมักกดดันราคาน้ำมันดิบระยะสั้น เหมาะกับ Bear Put Spread",
    "BEAR_PUT_SPREAD",
    [["OIL", -3.9, 0.04, "อุปสงค์โรงกลั่นลดลงช่วงปิดซ่อมบำรุง"]],
  ],
  [
    "ENG-203",
    "ENERGY",
    "HIGH",
    "พายุโซนร้อนทวีกำลังเป็นเฮอริเคนมุ่งหน้าสู่อ่าวแท่นขุดเจาะน้ำมันและก๊าซนอกชายฝั่ง!",
    "บริษัทพลังงานสั่งอพยพคนงานออกจากแท่นผลิตกลางทะเลชั่วคราว กังวลผลกระทบทั้งฝั่งขุดเจาะและโรงกลั่นชายฝั่ง",
    "พายุในอ่าวพลังงานทำให้ IV พุ่งแรงมาก เพราะยังไม่รู้ว่าจะโดนแท่นขุดเจาะหรือโดนโรงกลั่น Long Straddle จึงได้เปรียบ",
    "LONG_STRADDLE",
    [
      ["OIL", 3.6, 0.08, "ปิดแท่นผลิตน้ำมันนอกชายฝั่งชั่วคราว"],
      ["NATGAS", 4.5, 0.09, "กำลังผลิตก๊าซนอกชายฝั่งหยุดชะงัก"],
    ],
  ],
  [
    "ENG-204",
    "ENERGY",
    "MEDIUM",
    "จำนวนแท่นขุดเจาะน้ำมันชั้นหินดินดานลดลงต่อเนื่องเป็นสัปดาห์ที่ 6",
    "ผู้ผลิตเน้นรักษาวินัยทางการเงินและจ่ายปันผลมากกว่าเร่งเจาะหลุมใหม่ ทำให้เพดานอุปทานตึงตัว",
    "อุปทานที่ขยายตัวจำกัดช่วยพยุงฐานราคา OIL ไม่ให้ลงลึก",
    "COVERED_CALL",
    [["OIL", 2.2, 0.01, "แนวโน้มกำลังผลิตใหม่ชะลอตัว"]],
  ],
  [
    "ENG-205",
    "ENERGY",
    "HIGH",
    "ทางการประกาศระบายน้ำมันจากคลังสำรองทางยุทธศาสตร์ 15 ล้านบาร์เรลเพื่อลดค่าครองชีพ",
    "อุปทานพิเศษที่จะทยอยเข้าตลาดในเดือนหน้ากดดันราคาน้ำมันดิบปรับตัวลดลงทันที",
    "การแทรกแซงด้วยคลังสำรองมักจำกัด Upside ของน้ำมันระยะสั้น",
    "BEAR_PUT_SPREAD",
    [["OIL", -4.1, 0.03, "อุปทานจากคลังยุทธศาสตร์กดดันตลาด"]],
  ],
  [
    "ENG-206",
    "INVENTORY",
    "HIGH",
    "ยอดอัดก๊าซธรรมชาติเข้าคลังใต้ดินรายสัปดาห์สูงกว่าค่าเฉลี่ย 5 ปีถึง 42%",
    "อากาศที่เย็นสบายทำให้การใช้ไฟฟ้าต่ำกว่าปกติ ดันปริมาณสำรองก๊าซล้นคลัง",
    "สต็อกก๊าซเกินค่าเฉลี่ยกดดัน NATGAS รุนแรง ระวังการถือ Long Perp ที่อาจโดนทั้งราคาลงและ Liquidate",
    "BEAR_PUT_SPREAD",
    [["NATGAS", -6.3, 0.05, "ปริมาณก๊าซสำรองใต้ดินเพิ่มขึ้นสูงเกินคาด"]],
  ],
  [
    "ENG-207",
    "ENERGY",
    "HIGH",
    "ท่อส่งก๊าซหลักข้ามพรมแดนลดแรงดันส่งมอบลง 40% อ้างเหตุตรวจสอบใบพัดคอมเพรสเซอร์",
    "โรงไฟฟ้าในภูมิภาคปลายทางต้องเร่งประมูลซื้อก๊าซ LNG ในตลาดจรราคาสูง",
    "ปัญหาท่อส่งก๊าซกระทบราคา NATGAS ทันทีและลามไปถึงต้นทุนอุตสาหกรรม",
    "BULL_CALL_SPREAD",
    [
      ["NATGAS", 6.8, 0.1, "อุปทานก๊าซทางท่อหดตัวฉับพลัน"],
      ["OIL", 1.9, 0.03, "แรงซื้อเชื้อเพลิงทดแทนในภาคอุตสาหกรรม"],
    ],
  ],
  [
    "ENG-208",
    "ENERGY",
    "MEDIUM",
    "ยอดขายรถยนต์ไฟฟ้าทำสถิติใหม่ นักวิเคราะห์ปรับลดคาดการณ์การใช้น้ำมันเบนซินระยะยาว",
    "ในด้านกลับกัน ความต้องการทองแดงและแร่เงินสำหรับสถานีชาร์จและแบตเตอรี่กลับถูกปรับเพิ่มคาดการณ์",
    "ตัวอย่างการเปลี่ยนผ่านเชิงโครงสร้าง (Secular Shift): ลบเล็กน้อยต่อ OIL แต่บวกเด่นต่อ COPPER และ SILVER!",
    "BULL_CALL_SPREAD",
    [
      ["OIL", -1.8, 0.01, "กังวลเพดานการใช้น้ำมันภาคขนส่งระยะยาว"],
      ["COPPER", 2.9, 0.03, "ความต้องการทองแดงในระบบชาร์จไฟฟ้าพุ่ง"],
      ["SILVER", 2.2, 0.03, "การใช้วงจรอิเล็กทรอนิกส์ยานยนต์เพิ่มขึ้น"],
    ],
  ],
  [
    "ENG-209",
    "ENERGY",
    "MEDIUM",
    "กระแสลมทะเลเหนือพัดเบาผิดปกติต่อเนื่อง โรงไฟฟ้ากังหันลมผลิตไฟได้เพียง 18% ของพิกัด",
    "โครงข่ายไฟฟ้าต้องเดินเครื่องโรงไฟฟ้าก๊าซธรรมชาติขึ้นมาชดเชยส่วนที่ขาดหายไป",
    "ภาวะลมสงบ (Wind Drought) เป็นปัจจัยบวกซ่อนเร้นที่มักดันราคา NATGAS พุ่งเหนือคาด",
    "BULL_CALL_SPREAD",
    [["NATGAS", 4.7, 0.06, "โรงไฟฟ้าก๊าซต้องเดินเครื่องชดเชยพลังงานลม"]],
  ],
  [
    "ENG-210",
    "ENERGY",
    "LOW",
    "สายการบินนานาชาติรายงานอัตราบรรทุกผู้โดยสารแตะ 89% สูงสุดรอบปี",
    "ความต้องการน้ำมันเชื้อเพลิงอากาศยานแข็งแกร่งต่อเนื่องในเส้นทางข้ามทวีป",
    "อุปสงค์การบินที่มั่นคงช่วยหนุนค่าการกลั่นและราคา OIL",
    "COVERED_CALL",
    [["OIL", 1.8, -0.01, "อุปสงค์น้ำมันอากาศยานแข็งแกร่ง"]],
  ],
  [
    "ENG-211",
    "ENERGY",
    "HIGH",
    "เหตุขัดข้องไฟฟ้าดับที่นิคมโรงกลั่นชายฝั่ง ทำให้กำลังการกลั่นหยุดชะงักชั่วคราว",
    "น้ำมันดิบหน้าท่อส่งเกิดการสะสมระยะสั้น ขณะที่ความผันผวนในตลาดพลังงานปรับตัวสูงขึ้น",
    "เมื่อโรงกลั่นดับ น้ำมันดิบต้นน้ำมักย่อตัวสั้นๆ เพราะไม่มีคนรับไปกลั่น! ต้องแยกให้ออกระหว่างน้ำมันดิบกับน้ำมันสำเร็จรูป",
    "PROTECTIVE_PUT",
    [["OIL", -2.5, 0.05, "โรงกลั่นหยุดรับน้ำมันดิบเข้ากลั่นชั่วคราว"]],
  ],
  [
    "ENG-212",
    "ENERGY",
    "MEDIUM",
    "ผู้ผลิตก๊าซรายใหญ่ประกาศลดงบลงทุนขุดเจาะปีหน้าลง 15% หลังราคาต่ำกว่าต้นทุนคุ้มทุน",
    "สัญญาณจำกัดอุปทานจากผู้ผลิตเองช่วยสร้างจุดกลับตัวขาขึ้นให้กับราคาก๊าซธรรมชาติ",
    "เมื่อผู้ผลิตเริ่มลดกำลังผลิตเพราะไม่คุ้มทุน มักเป็นสัญญาณก้นหลุมของวัฏจักรสินค้าโภคภัณฑ์",
    "BULL_CALL_SPREAD",
    [["NATGAS", 5.1, 0.04, "ผู้ผลิตลดงบเจาะหลุมใหม่พยุงราคา"]],
  ],

  // GRAINS: RICE, CORN, WHEAT (16)
  [
    "AGR-301",
    "WEATHER",
    "HIGH",
    "น้ำท่วมฉับพลันหลากเข้าพื้นที่นาข้าวใกล้เก็บเกี่ยวในสามเหลี่ยมปากแม่น้ำสายหลัก!",
    "รวงข้าวที่จมน้ำมีความชื้นสูงและเสี่ยงเสียหายหนัก โรงสีเร่งกว้านซื้อข้าวเปลือกแห้งเข้าเก็บสำรอง",
    "ภัยน้ำท่วมช่วงเก็บเกี่ยวกระทบอุปทานทันที ดันราคา RICE และ IV ปรับขึ้นแรง",
    "BULL_CALL_SPREAD",
    [
      ["RICE", 5.1, 0.07, "ผลผลิตข้าวนาปีเสียหายจากน้ำหลาก"],
      ["WHEAT", 1.7, 0.02, "แรงซื้อเก็งกำไรกลุ่มธัญพืชอาหาร"],
    ],
  ],
  [
    "AGR-302",
    "INVENTORY",
    "MEDIUM",
    "การประมูลซื้อข้าวสารภาครัฐของกลุ่มหมู่เกาะผู้นำเข้าได้ปริมาณสูงถึง 650,000 ตัน",
    "ราคาชนะประมูลสูงกว่าราคาตลาดสัปดาห์ก่อน สะท้อนความต้องการสร้างความมั่นคงทางอาหารที่แข็งแกร่ง",
    "คำสั่งซื้อระดับรัฐต่อรัฐ (G2G) ช่วยยืนยันฐานราคาขาขึ้นของ RICE",
    "COVERED_CALL",
    [["RICE", 3.2, 0.02, "ยอดประมูลนำเข้าภาครัฐสูงเกินคาด"]],
  ],
  [
    "AGR-303",
    "WEATHER",
    "MEDIUM",
    "สภาพอากาศเอื้ออำนวยตลอดฤดูเพาะปลูก คาดผลผลิตข้าวนาปรังรอบใหม่ออกสู่ตลาดเกินเป้า 9%",
    "ชาวนาเริ่มทยอยเกี่ยวข้าวสดออกขายพร้อมกัน กดดันราคารับซื้อหน้าโรงสีอ่อนตัวลง",
    "ฤดูผลผลิตออกพร้อมกัน (Harvest Pressure) เป็นปัจจัยกดดันราคาตามฤดูกาล",
    "BEAR_PUT_SPREAD",
    [["RICE", -3.4, -0.02, "ผลผลิตฤดูใหม่ทะลักเข้าตลาดพร้อมกัน"]],
  ],
  [
    "AGR-304",
    "SUPPLY_CHAIN",
    "HIGH",
    "ระดับน้ำในแม่น้ำสายหลักสำหรับขนส่งเรือพ่วงธัญพืชลดต่ำสุด จนต้องลดน้ำหนักบรรทุกลงครึ่งหนึ่ง!",
    "ค่าระวางเรือลำเลียงข้าวโพดและข้าวสาลีจากแหล่งปลูกภายในทวีปออกสู่ท่าเรือส่งออกพุ่งสูงเป็นประวัติการณ์",
    "แม้ผลผลิตในไร่จะมีอยู่ แต่ถ้าลำเลียงออกสู่ท่าเรือไม่ได้ ราคาส่งออกของ CORN และ WHEAT ก็พุ่งขึ้นได้!",
    "BULL_CALL_SPREAD",
    [
      ["CORN", 3.9, 0.05, "คอขวดการลำเลียงเรือพ่วงทางแม่น้ำ"],
      ["WHEAT", 3.2, 0.04, "ต้นทุนขนส่งสู่ท่าเรือส่งออกพุ่งสูง"],
    ],
  ],
  [
    "AGR-305",
    "INVENTORY",
    "HIGH",
    "รายงานดุลอุปสงค์-อุปทานเกษตรโลกประจำเดือนปรับเพิ่มตัวเลขสต็อกปลายปีของข้าวโพดเกินคาด!",
    "พื้นที่เพาะปลูกจริงสูงกว่าผลสำรวจต้นฤดู ทำให้นักเก็งกำไรเทขายสัญญาข้าวโพดทันทีหลังรายงานออก",
    "วันประกาศรายงานเกษตรรายเดือนมักเกิดการแกว่งแรง หากถือ Spot อยู่ควรมี Protective Put คุ้มครองไว้ก่อน",
    "BEAR_PUT_SPREAD",
    [
      ["CORN", -4.6, -0.04, "ตัวเลขสต็อกปลายปีสูงกว่าคาดการณ์ตลาด"],
      ["WHEAT", -2.1, -0.02, "แรงกดดันตามกลุ่มธัญพืชอาหารสัตว์"],
    ],
  ],
  [
    "AGR-306",
    "WEATHER",
    "HIGH",
    "คลื่นความหนาวฉับพลันโดยไม่มีหิมะปกคลุม (Winterkill) เข้าคุกคามพื้นที่ปลูกข้าวสาลีฤดูหนาว!",
    "การขาดชั้นหิมะช่วยเป็นฉนวนความร้อนทำให้รากต้นอ่อนข้าวสาลีเสี่ยงตายเป็นวงกว้าง",
    "ปรากฏการณ์ Winterkill เป็นปัจจัยคลาสสิกที่ทำให้ราคา WHEAT กระโดดข้ามคืน",
    "BULL_CALL_SPREAD",
    [["WHEAT", 5.4, 0.08, "ต้นอ่อนข้าวสาลีเสี่ยงเสียหายจากอากาศหนาวจัดไร้หิมะคลุม"]],
  ],
  [
    "AGR-307",
    "GEOPOLITICS",
    "HIGH",
    "เกิดเหตุโดรนโจมตีไซโลเก็บธัญพืชบริเวณท่าเรือส่งออกทะเลตอนเหนือ!",
    "การขนถ่ายข้าวสาลีและข้าวโพดต้องหยุดชะงักทันที ผู้นำเข้าตะวันออกกลางเร่งหาแหล่งซื้อสำรอง",
    "ความเสี่ยงทางทหารต่อโครงสร้างพื้นฐานอาหารส่งผลรุนแรงต่อ WHEAT และ CORN ทันที",
    "LONG_STRADDLE",
    [
      ["WHEAT", 6.2, 0.1, "ท่าเรือส่งออกธัญพืชหลักหยุดชะงัก"],
      ["CORN", 3.8, 0.06, "ความกังวลเส้นทางลำเลียงข้าวโพดทางทะเล"],
      ["GOLD", 1.6, 0.03, "แรงซื้อสินทรัพย์ปลอดภัยจากเหตุปะทะ"],
    ],
  ],
  [
    "AGR-308",
    "INDUSTRIAL",
    "MEDIUM",
    "การระบาดของไข้หวัดสัตว์ปีกในฟาร์มขนาดใหญ่หลายภูมิภาคทำให้ยอดใช้อาหารสัตว์ลดลงระยะสั้น",
    "โรงงานผลิตอาหารสัตว์ชะลอคำสั่งซื้อข้าวโพดและข้าวสาลีเกรดอาหารสัตว์ออกไป 1 เดือน",
    "โรคระบาดในปศุสัตว์ลดจำนวนสัตว์เลี้ยง จึงเป็นปัจจัยลบระยะสั้นต่อธัญพืชอาหารสัตว์อย่าง CORN!",
    "BEAR_PUT_SPREAD",
    [
      ["CORN", -3.1, 0.03, "ความต้องการอาหารสัตว์ลดลงจากโรคระบาดฟาร์ม"],
      ["WHEAT", -1.5, 0.02, "ยอดใช้ธัญพืชผสมอาหารสัตว์ชะลอตัว"],
    ],
  ],
  [
    "AGR-309",
    "WEATHER",
    "MEDIUM",
    "ฝนตกต่อเนื่องในเขตเพาะปลูกซีกโลกใต้ทำให้การเก็บเกี่ยวข้าวโพดรุ่นสองล่าช้ากว่ากำหนด 3 สัปดาห์",
    "เรือสินค้าที่มารอรับข้าวโพดที่ท่าเรือต้องเสียค่าปรับจอดรอ ส่งผลให้ผู้นำเข้าหันไปซื้อจากซีกโลกเหนือแทน",
    "ความล่าช้าในการเก็บเกี่ยวสร้างช่วงรอยต่ออุปทานตึงตัว (Supply Gap) หนุนราคา CORN",
    "BULL_CALL_SPREAD",
    [["CORN", 2.9, 0.04, "การเก็บเกี่ยวล่าช้ากระทบคิวส่งออกทางเรือ"]],
  ],
  [
    "AGR-310",
    "SUPPLY_CHAIN",
    "MEDIUM",
    "ลดภาษีส่งออกธัญพืชลงชั่วคราวเพื่อระบายข้าวสาลีล้นไซโลภายในประเทศ",
    "ผู้ส่งออกสามารถเสนอราคาขายข้าวสาลีในตลาดโลกได้ถูกลง กดดันราคาตลาดโลกให้อ่อนตัวตาม",
    "การลดภาษีส่งออกของผู้ผลิตรายใหญ่หมายถึงของราคาถูกกำลังจะไหลออกสู่ตลาดโลกมากขึ้น",
    "BEAR_PUT_SPREAD",
    [["WHEAT", -3.5, 0.02, "การแข่งขันตัดราคาส่งออกรุนแรงขึ้น"]],
  ],
  [
    "AGR-311",
    "WEATHER",
    "HIGH",
    "ฝูงตั๊กแตนอพยพขนาดมหึมาบุกทำลายพื้นที่เกษตรกรรมฝั่งตะวันออก กระทบนาข้าวและไร่ธัญพืช",
    "องค์การเกษตรประเมินว่าต้องเร่งฉีดพ่นควบคุมทางอากาศก่อนฝูงแมลงเคลื่อนเข้าเขตเพาะปลูกหลัก",
    "ภัยศัตรูพืชข้ามพรมแดนสร้างความตื่นตระหนกด้านความมั่นคงอาหาร หนุน RICE และ WHEAT",
    "BULL_CALL_SPREAD",
    [
      ["RICE", 3.6, 0.05, "ความเสียหายต่อพื้นที่นาข้าวจากฝูงแมลงระบาด"],
      ["WHEAT", 2.7, 0.04, "ความเสี่ยงลามเข้าพื้นที่เพาะปลูกข้าวสาลี"],
    ],
  ],
  [
    "AGR-312",
    "INVENTORY",
    "LOW",
    "สภาพอากาศทั่วเขตเพาะปลูกธัญพืชโลกอยู่ในเกณฑ์สมดุล ไร้ภัยธรรมชาติรุนแรง",
    "ตลาดธัญพืชเคลื่อนไหวในกรอบแคบตามปัจจัยค่าเงินและต้นทุนค่าขนส่งปกติ",
    "เมื่อธัญพืชไร้ข่าวสภาพอากาศ กองทุนมักขาย Option กินค่า Theta ด้วยกลยุทธ์ Iron Condor",
    "IRON_CONDOR",
    [
      ["CORN", -0.4, -0.05, "ไร้ความเสี่ยงสภาพอากาศระยะสั้น"],
      ["WHEAT", -0.6, -0.05, "ความผันผวนลดลงสู่ระดับต่ำ"],
      ["RICE", 0.2, -0.04, "ซื้อขายทรงตัวในกรอบแคบ"],
    ],
  ],
  [
    "AGR-313",
    "SUPPLY_CHAIN",
    "MEDIUM",
    "ต้นทุนปุ๋ยโพแทชและฟอสเฟตปรับตัวลดลง 18% หลังผู้ผลิตรายใหญ่ขยายกำลังผลิตสำเร็จ",
    "เกษตรกรมีแรงจูงใจขยายพื้นที่เพาะปลูกและใส่ปุ๋ยเต็มอัตราในฤดูกาลหน้า",
    "ต้นทุนปัจจัยการผลิตที่ถูกลงช่วยเพิ่มผลผลิตในอนาคต กดดันราคาธัญพืชระยะกลางเล็กน้อย",
    "COVERED_CALL",
    [
      ["CORN", -1.9, -0.02, "คาดการณ์พื้นที่เพาะปลูกรอบใหม่เพิ่มขึ้น"],
      ["RICE", -1.6, -0.02, "ต้นทุนปุ๋ยชาวนาลดลง"],
    ],
  ],
  [
    "AGR-314",
    "INVENTORY",
    "HIGH",
    "ยอดสั่งซื้อข้าวโพดล็อตใหญ่พิเศษ 1.4 ล้านตันภายในวันเดียวจากกลุ่มผู้นำเข้าเอเชีย!",
    "การเข้าซื้อจังหวะราคาย่อตัวสะท้อนว่าความต้องการนำเข้าอาหารสัตว์และพลังงานชีวภาพยังร้อนแรง",
    "คำสั่งซื้อ Flash Sale ขนาดใหญ่มักจุดประกายการกลับตัวขาขึ้นของราคา CORN",
    "BULL_CALL_SPREAD",
    [["CORN", 3.7, 0.04, "คำสั่งซื้อนำเข้าล็อตใหญ่หนุนตลาดทันที"]],
  ],
  [
    "AGR-315",
    "WEATHER",
    "HIGH",
    "คลื่นความร้อนแห้งแล้งในทวีปซีกโลกใต้กดดันผลผลิตข้าวสาลีส่งออกลดลง 30% จากปีก่อน!",
    "ผู้ผลิตซีกโลกใต้ซึ่งปกติเป็นตัวช่วยเติมตลาดช่วงปลายปีมีผลผลิตส่งออกจำกัดมาก",
    "เมื่อผลผลิตซีกโลกใต้หายไป ผู้นำเข้าต้องแย่งซื้อจากซีกโลกเหนือ ดันราคา WHEAT พุ่ง",
    "BULL_CALL_SPREAD",
    [
      ["WHEAT", 4.7, 0.06, "อุปทานส่งออกจากซีกโลกใต้หดตัวรุนแรง"],
      ["RICE", 1.8, 0.02, "แรงซื้ออาหารหลักทดแทนบางส่วน"],
    ],
  ],
  [
    "AGR-316",
    "SUPPLY_CHAIN",
    "MEDIUM",
    "คนขับรถบรรทุกธัญพืชประท้วงปิดทางหลวงมุ่งหน้าท่าเรือส่งออก เรียกร้องชดเชยราคาน้ำมันดีเซล",
    "การส่งมอบเมล็ดพืชเข้าไซโลท่าเรือหยุดชะงักชั่วคราว ดันราคาหน้าท่าเรือปรับตัวสูงขึ้น",
    "อีกหนึ่งตัวอย่างความเชื่อมโยง: น้ำมันแพง -> ประท้วงขนส่ง -> ราคาสินค้าเกษตรหน้าท่าเรือพุ่ง!",
    "BULL_CALL_SPREAD",
    [
      ["CORN", 2.4, 0.04, "การขนส่งทางบกเข้าท่าเรือสะดุด"],
      ["COFFEE", 2.6, 0.04, "รถบรรทุกกระสอบกาแฟติดค้างบนทางหลวง"],
    ],
  ],

  // SOFTS: COCOA & COFFEE (12)
  [
    "SFT-401",
    "WEATHER",
    "HIGH",
    "ลมร้อนแห้งแล้งพัดฝุ่นทรายจากทะเลทรายปกคลุมสวนโกโก้เขตร้อน รบกวนการติดดอกออกฝัก!",
    "ความชื้นสัมพัทธ์ที่ลดฮวบทำให้ฝักโกโก้รุ่นกลางปีมีขนาดเล็กกว่าเกณฑ์มาตรฐานโรงงาน",
    "ลมแล้งรุนแรงเป็นตัวเร่งความผันผวนของ COCOA ชั้นดี วางกลยุทธ์ Bull Call Spread เพื่อคุมความเสี่ยงค่าพรีเมียม",
    "BULL_CALL_SPREAD",
    [["COCOA", 5.8, 0.08, "ลมร้อนแล้งกระทบคุณภาพฝักโกโก้รุ่นใหม่"]],
  ],
  [
    "SFT-402",
    "SUPPLY_CHAIN",
    "MEDIUM",
    "หน่วยงานกำกับตลาดสินค้าเกษตรปรับขึ้นราคาประกันหน้าฟาร์มให้ชาวสวนโกโก้เพิ่ม 35%",
    "ในระยะสั้นต้นทุนส่งออกสูงขึ้น แต่ระยะถัดไปจะจูงใจให้ชาวสวนบำรุงต้นและลดการลักลอบส่งออก",
    "ราคาหน้าฟาร์มที่ขยับขึ้นสร้างฐานรับราคาใหม่ แต่ลดโอกาสเกิดวิกฤตขาดแคลนสุดขั้ว",
    "COLLAR",
    [["COCOA", 2.4, -0.02, "ต้นทุนรับซื้อขั้นต่ำปรับตัวสูงขึ้น"]],
  ],
  [
    "SFT-403",
    "INVENTORY",
    "HIGH",
    "สต็อกกาแฟอาราบิก้าที่ผ่านการรับรองคุณภาพในคลังตลาดอนุพันธ์ลดลงแตะระดับต่ำสุดในรอบ 24 ปี!",
    "ผู้คั่วกาแฟรายใหญ่เร่งถอนกระสอบกาแฟออกจากคลังเพื่อใช้จริง ทำให้สัญญาซื้อขายล่วงหน้าตึงตัว",
    "เมื่อสต็อกในคลังรับรองเหลือน้อย ตลาดจะอ่อนไหวต่อข่าวบวกมากเป็นพิเศษ",
    "BULL_CALL_SPREAD",
    [["COFFEE", 4.9, 0.07, "สต็อกรับรองคุณภาพร่อยหรอหนัก"]],
  ],
  [
    "SFT-404",
    "WEATHER",
    "MEDIUM",
    "ฝนแรกของฤดูใบไม้ผลิโปรยปรายทั่วเขตที่ราบสูงปลูกกาแฟ กระตุ้นการออกดอกพร้อมเพรียงสวยงาม",
    "นักวิชาการเกษตรประเมินว่าหากความชื้นต่อเนื่อง ผลผลิตกาแฟฤดูกาลหน้าจะกลับมาอุดมสมบูรณ์",
    "ข่าวดอกกาแฟบานสวยหลังฝนแรกมักทำให้แรงเก็งกำไรขาขึ้นคลายตัวลงอย่างรวดเร็ว",
    "BEAR_PUT_SPREAD",
    [["COFFEE", -4.2, -0.05, "แนวโน้มผลผลิตฤดูหน้าสดใสหลังฝนตกตามเกณฑ์"]],
  ],
  [
    "SFT-405",
    "SUPPLY_CHAIN",
    "HIGH",
    "ระเบียบตรวจสอบย้อนกลับสินค้าปลอดการตัดไม้ทำลายป่าฉบับใหม่จะเริ่มบังคับใช้เดือนหน้า!",
    "ผู้นำเข้าโกโก้และกาแฟเร่งสั่งซื้อและนำสินค้าเข้าคลังล่วงหน้าก่อนขั้นตอนเอกสารใหม่จะมีผล",
    "การเร่งตุนสต็อกก่อนกฎหมายใหม่บังคับใช้ (Front-loading) ดันอุปสงค์ระยะสั้นของ COCOA และ COFFEE พุ่งพร้อมกัน",
    "BULL_CALL_SPREAD",
    [
      ["COCOA", 4.1, 0.05, "ผู้นำเข้าเร่งตุนเมล็ดโกโก้ก่อนเกณฑ์ใหม่บังคับใช้"],
      ["COFFEE", 3.7, 0.05, "โรงคั่วเร่งนำเข้ากาแฟสำรองล่วงหน้า"],
    ],
  ],
  [
    "SFT-406",
    "SUPPLY_CHAIN",
    "MEDIUM",
    "เลื่อนการบังคับใช้กฎระเบียบเอกสารนำเข้าสินค้าเกษตรเขตร้อนออกไปอีก 12 เดือน!",
    "ผู้นำเข้าที่ตุนสต็อกไว้ล่วงหน้าหยุดสั่งซื้อเพิ่มเติมทันที ส่งผลให้ราคาโกโก้และกาแฟย่อตัวแรง",
    "เมื่อเหตุผลในการเร่งกักตุนหายไป ราคามักย่อตัวคืนส่วนเกินพรีเมียมอย่างรวดเร็ว",
    "BEAR_PUT_SPREAD",
    [
      ["COCOA", -3.8, -0.05, "แรงเร่งกักตุนสินค้ายุติลงทันที"],
      ["COFFEE", -3.3, -0.04, "ผู้นำเข้าทยอยใช้สต็อกที่สะสมไว้"],
    ],
  ],
  [
    "SFT-407",
    "WEATHER",
    "HIGH",
    "ภัยแล้งรุนแรงในแหล่งปลูกกาแฟโรบัสต้าฝั่งตะวันออก ดันโรงงานกาแฟสำเร็จรูปหันมาแย่งซื้ออาราบิก้าแทน!",
    "ผลของการทดแทนกันข้ามสายพันธุ์กาแฟส่งแรงซื้อทะลักเข้าสู่ตลาดกาแฟอาราบิก้า",
    "แม้เหตุเกิดที่โรบัสต้า แต่ราคาอาราบิก้า (COFFEE) พุ่งตามจาก Substitution Effect!",
    "BULL_CALL_SPREAD",
    [["COFFEE", 4.5, 0.06, "โรงงานหันมาใช้กาแฟอาราบิก้าทดแทนโรบัสต้าที่ขาดแคลน"]],
  ],
  [
    "SFT-408",
    "INDUSTRIAL",
    "LOW",
    "เครือร้านกาแฟและเบเกอรีระดับโลกประกาศขึ้นราคาเมนูเครื่องดื่ม 8% เพื่อชดเชยต้นทุนเมล็ดพันธุ์",
    "ยอดขายต่อสาขาเริ่มชะลอตัวเล็กน้อยแต่ยังสะท้อนอำนาจการส่งผ่านต้นทุนในระดับปานกลาง",
    "ตลาดเริ่มทรงตัวในระดับสูง เหมาะกับการเก็บค่าพรีเมียมด้วย Covered Call",
    "COVERED_CALL",
    [
      ["COFFEE", 0.8, -0.03, "ตลาดซึมซับข่าวต้นทุนและเคลื่อนไหวในกรอบ"],
      ["COCOA", 0.6, -0.03, "แรงเก็งกำไรระยะสั้นชะลอตัว"],
    ],
  ],
  [
    "SFT-409",
    "INVENTORY",
    "MEDIUM",
    "กองทุนเฮดจ์ฟันด์ลดสัดส่วนสถานะซื้อสุทธิในโกโก้ลงสูงสุดในรอบ 4 เดือนเพื่อล็อกกำไรปิดไตรมาส",
    "แรงขายปรับพอร์ตทางเทคนิคกดดันราคาโกโก้ย่อตัวลงทดสอบแนวรับสำคัญโดยปัจจัยพื้นฐานยังไม่เปลี่ยน",
    "การปรับพอร์ตสิ้นไตรมาสอาจสร้างจังหวะย่อตัวแรง ใช้ Protective Put ปกป้องพอร์ตหากถือของอยู่",
    "PROTECTIVE_PUT",
    [["COCOA", -4.4, 0.03, "แรงขายล็อกกำไรปรับพอร์ตของกองทุนเก็งกำไร"]],
  ],
  [
    "SFT-410",
    "WEATHER",
    "MEDIUM",
    "แสงแดดสลับฝนปรอยในสัดส่วนเหมาะสมช่วยฟื้นฟูสวนโกโก้หลังพ้นช่วงโรคระบาด",
    "แนวโน้มผลผลิตฝักรุ่นย่อยดีขึ้นกว่าที่นักวิเคราะห์เคยประเมินไว้ในกรณีเลวร้ายสุด",
    "เมื่อความกังวลกรณีเลวร้ายสุดคลี่คลาย ทั้งราคาและ IV ของ COCOA จะปรับลดลง",
    "BEAR_PUT_SPREAD",
    [["COCOA", -3.6, -0.06, "สภาพอากาศเขตร้อนกลับสู่สมดุลเอื้อต่อการติดฝัก"]],
  ],
  [
    "SFT-411",
    "SUPPLY_CHAIN",
    "MEDIUM",
    "ค่าเงินของประเทศผู้ส่งออกกาแฟอันดับหนึ่งแข็งค่าขึ้น 5% ในสัปดาห์เดียว ชาวสวนชะลอการขายออก!",
    "เมื่อแปลงรายได้สกุล USD เป็นเงินท้องถิ่นได้น้อยลง เกษตรกรจึงเลือกเก็บกระสอบกาแฟไว้ในโกดังรอรอบราคาใหม่",
    "กลไกค่าเงินผู้ผลิต: เงินท้องถิ่นแข็งค่า -> ชาวสวนกั๊กของไม่ขาย -> ราคา COFFEE ตลาดโลกปรับขึ้น!",
    "BULL_CALL_SPREAD",
    [["COFFEE", 3.1, 0.03, "ผู้ผลิตชะลอการขายส่งออกจากผลกระทบอัตราแลกเปลี่ยน"]],
  ],
  [
    "SFT-412",
    "SUPPLY_CHAIN",
    "MEDIUM",
    "ค่าเงินท้องถิ่นแหล่งปลูกกาแฟอ่อนค่าทำจุดต่ำสุดใหม่ กระตุ้นแรงเทขายส่งออกล็อตใหญ่!",
    "ผู้ส่งออกเร่งล็อกสัญญาส่งมอบทันทีเพื่อรับรายได้เป็นเงินท้องถิ่นสูงสุดเป็นประวัติการณ์",
    "ตรงข้ามกับข่าวมะกี้: เงินผู้ผลิตอ่อนค่า -> เร่งระบายของส่งออก -> กดดันราคา COFFEE ในรูป USD!",
    "BEAR_PUT_SPREAD",
    [["COFFEE", -3.4, 0.03, "แรงเทขายส่งออกจากความได้เปรียบค่าเงินท้องถิ่นอ่อนค่า"]],
  ],

  // INDUSTRIAL METALS & CROSS-SECTOR: COPPER, SILVER, MULTI-ASSET (21)
  [
    "IND-501",
    "INDUSTRIAL",
    "HIGH",
    "ยักษ์ใหญ่เทคโนโลยีประกาศทุ่มงบสร้างศูนย์ข้อมูลประมวลผลขั้นสูง 12 แห่ง ดันดีมานด์สายไฟและหม้อแปลงทองแดงพุ่ง!",
    "ศูนย์ข้อมูลยุคใหม่ใช้ทองแดงมากกว่าอาคารพาณิชย์ทั่วไปถึง 4 เท่า พร้อมใช้แร่เงินในแผงวงจรความเร็วสูง",
    "ธีม Data Center & Electrification เป็นแรงส่งชั้นดีให้กับทั้ง COPPER และ SILVER",
    "BULL_CALL_SPREAD",
    [
      ["COPPER", 4.4, 0.05, "ความต้องการสายส่งและหม้อแปลงศูนย์ข้อมูลพุ่งสูง"],
      ["SILVER", 3.1, 0.04, "การใช้แร่เงินในเซิร์ฟเวอร์และอุปกรณ์ความเร็วสูง"],
      ["NATGAS", 1.9, 0.02, "ความต้องการไฟฟ้าเดินเครื่องศูนย์ข้อมูลเพิ่มขึ้น"],
    ],
  ],
  [
    "IND-502",
    "INVENTORY",
    "HIGH",
    "สต็อกทองแดงในคลังสินค้าตลาดโลหะหลักเพิ่มขึ้นพรวดเดียว 38,000 ตัน สูงสุดในรอบปี!",
    "การส่งมอบโลหะเข้าคลังสะท้อนว่าอุปสงค์จริงในภาคก่อสร้างที่อยู่อาศัยยังฟื้นตัวช้ากว่าคาด",
    "สต็อกโลหะที่พุ่งขึ้นฉับพลันเป็นสัญญาณเตือนฝั่งผู้ถือ Long COPPER ให้รีบจำกัดความเสี่ยง",
    "BEAR_PUT_SPREAD",
    [["COPPER", -3.9, 0.04, "สต็อกคงคลังเพิ่มขึ้นสะท้อนอุปสงค์ก่อสร้างอ่อนแอ"]],
  ],
  [
    "IND-503",
    "INDUSTRIAL",
    "HIGH",
    "สมาคมโรงถลุงทองแดงประกาศลดกำลังการผลิตร่วมกัน 10% หลังขาดแคลนหัวแร่เข้มข้นจากเหมือง!",
    "แม้เหมืองบางแห่งยังทำงานแต่เกรดความเข้มข้นแร่ลดลง ทำให้ทองแดงบริสุทธิ์หน้าโรงถลุงตึงตัวหนัก",
    "คอขวดที่โรงถลุงเปลี่ยนภาพตลาด COPPER จากสมดุลเป็นขาดดุลทันที",
    "BULL_CALL_SPREAD",
    [
      ["COPPER", 4.8, 0.06, "โรงถลุงลดกำลังผลิตจากภาวะขาดแคลนหัวแร่"],
      ["SILVER", 2.0, 0.03, "แร่เงินบริสุทธิ์จากการถลุงร่วมลดลง"],
    ],
  ],
  [
    "IND-504",
    "INDUSTRIAL",
    "MEDIUM",
    "ยอดขออนุญาตก่อสร้างอาคารพาณิชย์และที่อยู่อาศัยชะลอตัวลง 11% จากภาระดอกเบี้ยจำนองสูง",
    "ผู้รับเหมาชะลอการสั่งซื้อท่อทองแดงและสายไฟสำหรับโครงการใหม่",
    "ภาคอสังหาริมทรัพย์คิดเป็นเกือบ 1 ใน 3 ของการใช้ทองแดงโลก ข่าวนี้จึงกดดัน COPPER โดยตรง",
    "BEAR_PUT_SPREAD",
    [["COPPER", -2.8, 0.02, "ภาคก่อสร้างชะลอคำสั่งซื้อวัสดุวางระบบ"]],
  ],
  [
    "IND-505",
    "GEOPOLITICS",
    "HIGH",
    "ประกาศมาตรการควบคุมการส่งออกและขึ้นภาษีนำเข้าโลหะยุทธศาสตร์ระหว่างสองกลุ่มเศรษฐกิจหลัก!",
    "เกิดความโกลาหลในการย้ายเส้นทางกระจายสินค้า โลหะในคลังภูมิภาคผู้ซื้อมีราคาพรีเมียมพุ่งกระฉูด",
    "มาตรการภาษีการค้าสร้างความผันผวนสองทางสูงมาก Long Straddle บน COPPER หรือ SILVER ตอบโจทย์ดี",
    "LONG_STRADDLE",
    [
      ["COPPER", 3.5, 0.09, "การเร่งนำเข้ากักตุนโลหะก่อนกำแพงภาษีมีผล"],
      ["SILVER", 2.8, 0.07, "ความกังวลห่วงโซ่อุปทานชิ้นส่วนพลังงานสะอาด"],
      ["GOLD", 1.9, 0.04, "แรงซื้อป้องกันความเสี่ยงสงครามการค้า"],
    ],
  ],
  [
    "IND-506",
    "GEOPOLITICS",
    "MEDIUM",
    "สองกลุ่มเศรษฐกิจหลักบรรลุข้อตกลงผ่อนผันภาษีสินค้าอุตสาหกรรมและเกษตรเป็นเวลา 180 วัน",
    "บรรยากาศการค้าโลกสดใสขึ้นทันที หนุนกลุ่มพลังงาน โลหะอุตสาหกรรม และธัญพืชส่งออกปรับขึ้นยกแผง",
    "บรรยากาศเปิดรับความเสี่ยง (Risk-On) หนุน COPPER, OIL, CORN แต่กดดันสินทรัพย์หลบภัยอย่าง GOLD เล็กน้อย",
    "BULL_CALL_SPREAD",
    [
      ["COPPER", 3.4, -0.03, "การค้าโลกคลี่คลายหนุนภาคอุตสาหกรรม"],
      ["OIL", 2.5, -0.02, "กิจกรรมการขนส่งระหว่างประเทศคึกคักขึ้น"],
      ["CORN", 2.2, -0.02, "คำสั่งซื้อสินค้าเกษตรข้ามพรมแดนฟื้นตัว"],
      ["GOLD", -1.6, -0.04, "แรงขายลดพอร์ตสินทรัพย์ปลอดภัย"],
    ],
  ],
  [
    "IND-507",
    "SUPPLY_CHAIN",
    "HIGH",
    "คลองเดินเรือเชื่อมมหาสมุทรเผชิญภัยแล้งระดับน้ำลดต่ำ ต้องจำกัดจำนวนเรือผ่านต่อวันเหลือเพียง 55%!",
    "เรือบรรทุกก๊าซ LNG ธัญพืช และทองแดงต้องประมูลคิวผ่านคลองด้วยราคาสูงลิ่ว หรืออ้อมทวีปไกลขึ้น",
    "คอขวดคลองเชื่อมมหาสมุทรดันต้นทุนโลจิสติกส์ของ NATGAS, CORN, COPPER และ COFFEE พร้อมกัน!",
    "BULL_CALL_SPREAD",
    [
      ["NATGAS", 3.8, 0.05, "เรือบรรทุก LNG เสียเวลาอ้อมเส้นทาง"],
      ["CORN", 2.9, 0.04, "การขนส่งธัญพืชสู่ตลาดเอเชียล่าช้า"],
      ["COPPER", 2.1, 0.03, "เรือขนส่งแร่จากซีกโลกใต้ติดคิวหน้าคลอง"],
      ["COFFEE", 2.2, 0.03, "ค่าระวางเส้นทางข้ามมหาสมุทรพุ่งสูง"],
    ],
  ],
  [
    "IND-508",
    "INVENTORY",
    "MEDIUM",
    "คลังเก็บแร่เงินภาคเอกชนรายงานยอดถอนโลหะแท่งออกเพื่อส่งมอบจริงสูงสุดในรอบไตรมาส",
    "นักลงทุนรายใหญ่เลือกเปลี่ยนการถือสัญญากระดาษเป็นการรับมอบโลหะแท่งเข้าห้องนิรภัย",
    "สัญญาณสะสมของจริงหนุนราคา SILVER และสร้างโอกาสทำกลยุทธ์ Collar สำหรับผู้มีของในพอร์ต",
    "COLLAR",
    [
      ["SILVER", 3.6, 0.04, "ความต้องการถือครองโลหะเงินแท่งจริงเพิ่มขึ้น"],
      ["GOLD", 1.3, 0.02, "บรรยากาศบวกในตลาดโลหะมีค่าแท่ง"],
    ],
  ],
  [
    "IND-509",
    "INDUSTRIAL",
    "LOW",
    "ดัชนีผลผลิตภาคอุตสาหกรรมขยายตัว 0.4% สอดคล้องกับที่นักเศรษฐศาสตร์คาดการณ์ไว้ทุกประการ",
    "ตลาดรับรู้ข้อมูลอย่างสงบ ไร้การแกว่งตัวรุนแรง ค่าความผันผวนของกลุ่มโลหะและพลังงานทรงตัวต่ำ",
    "ข้อมูลที่เป็นไปตามคาดทำให้ออปชันที่ซื้อไว้เก็งข่าวเสื่อมมูลค่าเวลา (Theta Decay) ทันที",
    "IRON_CONDOR",
    [
      ["COPPER", 0.4, -0.04, "ตัวเลขเศรษฐกิจเป็นไปตามคาด"],
      ["SILVER", 0.2, -0.03, "ตลาดไร้แรงกระตุ้นใหม่"],
    ],
  ],
  [
    "IND-510",
    "GEOPOLITICS",
    "CRITICAL",
    "เกิดเหตุลอบวางระเบิดท่อส่งน้ำมันดิบและสถานีสูบก๊าซในภูมิภาคผู้ผลิตหลัก!",
    "การส่งออกพลังงานเกือบ 900,000 บาร์เรลต่อวันหยุดชะงักทันที นักลงทุนแห่เข้าซื้อทองคำและพลังงานป้องกันความเสี่ยง",
    "เหตุไม่คาดฝันรุนแรงพิสูจน์คุณค่าของการไม่เปิด Short Option เปลือยหน้า! ผู้ถือ Long Call หรือ Straddle ได้กำไรก้อนโต",
    "LONG_STRADDLE",
    [
      ["OIL", 6.4, 0.11, "ท่อส่งน้ำมันหลักเสียหายหยุดส่งออกทันที"],
      ["NATGAS", 5.2, 0.09, "สถานีสูบก๊าซเชื่อมโยงต้องปิดฉุกเฉิน"],
      ["GOLD", 3.3, 0.06, "แรงซื้อหลบภัยจากความตึงเครียดรุนแรง"],
    ],
  ],
  [
    "IND-511",
    "ENERGY",
    "MEDIUM",
    "ทีมวิศวกรซ่อมแซมท่อส่งพลังงานเสร็จเร็วกว่าคาด สามารถกลับมาสูบจ่ายได้ 85% ของพิกัดเดิม",
    "ตลาดคลายความตื่นตระหนกและปรับลดค่าพรีเมียมความเสี่ยงทางภูมิรัฐศาสตร์ลง",
    "เมื่อข่าวร้ายได้รับการแก้ไขเร็วกว่าคาด ราคาและ IV มักย่อตัวกลับเข้ากรอบเดิม",
    "BEAR_PUT_SPREAD",
    [
      ["OIL", -3.7, -0.06, "อุปทานท่อส่งฟื้นตัวเร็วกว่าประเมิน"],
      ["GOLD", -1.2, -0.03, "ค่าพรีเมียมความเสี่ยงลดลง"],
    ],
  ],
  [
    "IND-512",
    "WEATHER",
    "HIGH",
    "ศูนย์สมุทรศาสตร์ยืนยันการเปลี่ยนผ่านเข้าสู่ภาวะ 'ลานีญา' เต็มรูปแบบในมหาสมุทรหลัก!",
    "ลานีญามักนำฝนตกชุกสู่เอเชียตะวันออกเฉียงใต้ (ดีต่อนาข้าวระยะยาวแต่เสี่ยงน้ำท่วมสั้นๆ) และสร้างความแห้งแล้งในทวีปอเมริกา (กระทบข้าวโพดและกาแฟ)!",
    "เข้าใจแผนที่อากาศโลก: ลานีญา = แล้งในทวีปเกษตรฝั่งตะวันตก (หนุน CORN, COFFEE) แต่ชุ่มชื้นในฝั่งมรสุม!",
    "BULL_CALL_SPREAD",
    [
      ["CORN", 3.5, 0.05, "ความเสี่ยงภัยแล้งในพื้นที่ปลูกข้าวโพดซีกโลกตะวันตก"],
      ["COFFEE", 3.8, 0.06, "ความชื้นในดินเขตปลูกกาแฟต่ำกว่าเกณฑ์"],
      ["RICE", -1.8, 0.02, "ปริมาณน้ำต้นทุนในเขื่อนฝั่งมรสุมเพิ่มขึ้น"],
    ],
  ],
  [
    "IND-513",
    "WEATHER",
    "HIGH",
    "อุณหภูมิผิวน้ำทะเลอุ่นขึ้นแรง เข้าสู่ภาวะ 'เอลนีโญ' กดดันปริมาณฝนเขตร้อน!",
    "เอลนีญามักสร้างภัยแล้งรุนแรงต่อนาข้าว สวนโกโก้ และสวนกาแฟเขตร้อน ดันกลุ่มอาหารเขตร้อนปรับตัวขึ้นยกแผง",
    "เอลนีญาเป็นตัวเร่งวัฏจักรขาขึ้นของ RICE, COCOA และ COFFEE อย่างชัดเจน!",
    "BULL_CALL_SPREAD",
    [
      ["RICE", 4.6, 0.06, "ฝนทิ้งช่วงในแหล่งปลูกข้าวหลัก"],
      ["COCOA", 4.4, 0.06, "อากาศร้อนแล้งกระทบสวนโกโก้เขตร้อน"],
      ["COFFEE", 3.2, 0.05, "คลื่นความร้อนกระทบการติดเมล็ดกาแฟ"],
    ],
  ],
  [
    "IND-514",
    "MONETARY",
    "HIGH",
    "กองทุนความมั่งคั่งแห่งชาติขนาดใหญ่ประกาศปรับสมดุลพอร์ต เพิ่มน้ำหนักสินค้าโภคภัณฑ์จาก 4% เป็น 8%!",
    "เม็ดเงินลงทุนระยะยาวหลายพันล้านดอลลาร์ทยอยเข้าซื้อตะกร้าสินค้าโภคภัณฑ์หลักเพื่อป้องกันเงินเฟ้อระยะยาว",
    "เม็ดเงินระดับสถาบันหนุนสภาพคล่องและราคาสินทรัพย์หลักอย่าง GOLD, OIL และ COPPER",
    "COVERED_CALL",
    [
      ["GOLD", 2.4, 0.02, "เงินลงทุนระยะยาวเข้าสะสมทองคำ"],
      ["OIL", 2.3, 0.02, "น้ำหนักดัชนีโภคภัณฑ์หลักอยู่ที่กลุ่มพลังงาน"],
      ["COPPER", 2.6, 0.02, "แรงซื้อกระจายเข้ากลุ่มโลหะยุทธศาสตร์"],
    ],
  ],
  [
    "IND-515",
    "INVENTORY",
    "MEDIUM",
    "ผู้ตรวจสอบคลังสินค้าพบใบรับรองสต็อกโลหะปลอมในคลังท่าเรือรอง ธนาคารระงับสินเชื่อเทรดไฟแนนซ์ชั่วคราว!",
    "เทรดเดอร์ต้องเร่งดึงโลหะทองแดงและแร่เงินเข้าเก็บในคลังมาตรฐานหลัก สร้างความผันผวนด้านสภาพคล่องระยะสั้น",
    "ความเสี่ยงด้านเครดิตการค้าทำให้ผู้เล่นในตลาดเร่งป้องกันความเสี่ยงด้วย Option จนค่า IV ดีดตัวขึ้น",
    "LONG_STRANGLE",
    [
      ["COPPER", 2.2, 0.07, "เร่งย้ายโลหะเข้าคลังหลักและแย่งของที่มีใบรับรองแท้"],
      ["SILVER", 1.9, 0.06, "ความเข้มงวดในการตรวจสอบโลหะมีค่าส่งมอบจริง"],
    ],
  ],
  [
    "IND-516",
    "INDUSTRIAL",
    "MEDIUM",
    "การค้นพบแหล่งแร่ทองแดงและเงินขนาดใหญ่ด้วยระบบสำรวจ AI ในเขตภูเขาสูง",
    "แม้ต้องใช้เวลาพัฒนาเหมืองอีกหลายปี แต่ข่าวดังกล่าวกระตุ้นแรงขายทำกำไรระยะสั้นหลังราคาปรับขึ้นมาแรง",
    "แยกให้ออกระหว่างข่าวระยะสั้นกับอุปทานอีก 7 ปีข้างหน้า! หากราคาย่อเกินจริงอาจเป็นโอกาสสะสม",
    "PROTECTIVE_PUT",
    [
      ["COPPER", -2.1, -0.02, "จิตวิทยาแรงขายทำกำไรระยะสั้น"],
      ["SILVER", -1.6, -0.02, "ย่อตัวตามกลุ่มโลหะเหมืองแร่"],
    ],
  ],
  [
    "IND-517",
    "SUPPLY_CHAIN",
    "HIGH",
    "สะพานรถไฟขนส่งถ่านหินและธัญพืชพังถล่มจากอุบัติเหตุ โรงไฟฟ้าต้องสลับมาเผาก๊าซธรรมชาติเพิ่มทันที!",
    "นอกจากก๊าซธรรมชาติจะได้อานิสงส์จากการผลิตไฟทดแทนแล้ว ข้าวสาลีที่ต้องใช้ทางรถไฟสายเดียวกันก็ส่งออกล่าช้าด้วย",
    "เหตุการณ์เดียวกระทบสองตลาด: NATGAS ขึ้นเพราะทดแทนถ่านหิน และ WHEAT ขึ้นเพราะรถไฟขาดช่วง!",
    "BULL_CALL_SPREAD",
    [
      ["NATGAS", 4.3, 0.05, "โรงไฟฟ้าเผาก๊าซทดแทนถ่านหินที่ขนส่งไม่ได้"],
      ["WHEAT", 3.0, 0.04, "ขบวนรถไฟลำเลียงข้าวสาลีต้องอ้อมเส้นทางไกล"],
    ],
  ],
  [
    "IND-518",
    "MONETARY",
    "MEDIUM",
    "ตลาดอนุพันธ์ประกาศขึ้นอัตราหลักประกันขั้นต้น (Initial Margin) ของโกโก้และก๊าซธรรมชาติอีก 25%!",
    "นักเก็งกำไรรายย่อยที่ใช้เลเวอเรจสูงจำเป็นต้องลดขนาดสถานะลง ทำให้ความร้อนแรงของราคาชะลอตัว",
    "บทเรียนจากโลกจริง: เมื่อตลาดขึ้น Margin สินค้าที่เพิ่งวิ่งแรงมักเกิดการย่อตัวระบายเลเวอเรจ!",
    "BEAR_PUT_SPREAD",
    [
      ["COCOA", -3.4, -0.05, "นักเก็งกำไรลดสถานะหลังค่าวางหลักประกันแพงขึ้น"],
      ["NATGAS", -3.8, -0.06, "การระบายสถานะเลเวอเรจในตลาดสัญญาซื้อขายล่วงหน้า"],
    ],
  ],
  [
    "IND-519",
    "INDUSTRIAL",
    "MEDIUM",
    "อุตสาหกรรมการผลิตเซมิคอนดักเตอร์รายงานยอดคำสั่งซื้อชิปเติบโต 19% YoY สูงสุดรอบ 3 ปี",
    "ชิปประมวลผลและแผงวงจรพิมพ์ต้องใช้แร่เงินและทองแดงบริสุทธิ์สูงเป็นวัตถุดิบหลัก",
    "วัฏจักรขาขึ้นของอิเล็กทรอนิกส์โลกเป็นฐานอุปสงค์สำคัญของ SILVER และ COPPER",
    "BULL_CALL_SPREAD",
    [
      ["SILVER", 3.3, 0.03, "ยอดใช้โลหะเงินในอุตสาหกรรมเซมิคอนดักเตอร์ขยายตัว"],
      ["COPPER", 2.5, 0.02, "ความต้องการแผ่นทองแดงบริสุทธิ์สูงเพิ่มขึ้น"],
    ],
  ],
  [
    "IND-520",
    "GEOPOLITICS",
    "LOW",
    "การประชุมสุดยอดผู้นำเศรษฐกิจโลกปิดฉากด้วยแถลงการณ์ร่วมส่งเสริมเสถียรภาพห่วงโซ่อุปทานอาหารและพลังงาน",
    "ความตึงเครียดทางการทูตลดระดับลงชั่วคราว ค่าความผันผวนโดยนัย (IV) ปรับลดลงในเกือบทุกกลุ่มสินค้า",
    "เมื่อความเสี่ยงภูมิรัฐศาสตร์สงบลง ค่า IV จะหดตัว กลยุทธ์ขายกรอบความผันผวนอย่าง Iron Condor จึงโดดเด่น",
    "IRON_CONDOR",
    [
      ["GOLD", -1.3, -0.05, "แรงซื้อสินทรัพย์ปลอดภัยชะลอลง"],
      ["OIL", -1.1, -0.05, "พรีเมียมความเสี่ยงภูมิรัฐศาสตร์ลดลง"],
      ["WHEAT", -0.9, -0.04, "ความร่วมมือด้านระเบียงอาหารโลกมีเสถียรภาพ"],
    ],
  ],
  [
    "IND-521",
    "INVENTORY",
    "HIGH",
    "เกิดภาวะขาดแคลนเรือเทกองขนาดกลาง (Supramax) จากการแย่งเช่าเหมาลำขนส่งแร่และธัญพืชพร้อมกัน!",
    "ดัชนีค่าระวางเรือเทกองพุ่งขึ้น 32% ในสัปดาห์เดียว ส่งผ่านต้นทุนไปยังราคาข้าว ข้าวโพด ข้าวสาลี และทองแดง",
    "ค่าระวางเรือเทกองเป็นตัวเชื่อมราคาสินค้าเกษตรและแร่เข้าด้วยกันในฝั่งต้นทุนส่งมอบปลายทาง",
    "BULL_CALL_SPREAD",
    [
      ["RICE", 2.6, 0.03, "ต้นทุนเรือเทกองขนส่งข้าวสารพุ่งสูง"],
      ["CORN", 2.3, 0.03, "ค่าระวางเรือลำเลียงธัญพืชปรับขึ้นแรง"],
      ["WHEAT", 2.5, 0.03, "ผู้นำเข้าต้องจ่ายค่าขนส่งทางทะเลแพงขึ้น"],
      ["COPPER", 1.8, 0.02, "ต้นทุนขนส่งหัวแร่ทางเรือขยับขึ้น"],
    ],
  ],
];

const STANDALONE_SEEDS: StandaloneSeed[] = RAW_STANDALONE_TUPLES.map(
  ([code, cat, sev, headline, summary, hint, strat, impacts]): StandaloneSeed => ({
    code,
    cat,
    sev,
    headline,
    summary,
    hint,
    strat,
    impacts,
  })
);

const STANDALONE_NEWS_EVENTS: NewsEventDefinition[] = STANDALONE_SEEDS.map(
  (s, idx) => ({
    id: `STD_${String(idx + 1).padStart(3, "0")}`,
    terminalCode: s.code,
    category: s.cat,
    severity: s.sev,
    headlineTh: s.headline,
    summaryTh: s.summary,
    educationalHintTh: s.hint,
    recommendedStrategyId: s.strat,
    directImpacts: s.impacts.map(([asset, priceDriftPct, ivShiftPct, rationaleTh]) => ({
      asset,
      priceDriftPct,
      ivShiftPct,
      rationaleTh,
    })),
  })
);

export const ALL_NEWS_EVENTS: NewsEventDefinition[] = [
  ...CHAINED_NEWS_EVENTS,
  ...STANDALONE_NEWS_EVENTS,
];

export const NEWS_EVENTS_BY_ID: Record<string, NewsEventDefinition> =
  Object.fromEntries(ALL_NEWS_EVENTS.map((ev) => [ev.id, ev]));

export const TOTAL_NEWS_EVENT_COUNT = ALL_NEWS_EVENTS.length; // 116 events!
