import { CommodityCode, CommoditySpec } from "./types";

export const COMMODITY_ORDER: CommodityCode[] = [
  "GOLD",
  "OIL",
  "RICE",
  "COCOA",
  "CORN",
  "NATGAS",
  "SILVER",
  "COPPER",
  "WHEAT",
  "COFFEE",
];

export const COMMODITIES: Record<CommodityCode, CommoditySpec> = {
  GOLD: {
    code: "GOLD",
    nameTh: "ทองคำ (Gold)",
    nameEn: "Gold Bullion",
    unitLabel: "Unit (0.5 oz)",
    sector: "PRECIOUS_METAL",
    sectorTh: "โลหะมีค่า / สินทรัพย์ปลอดภัย",
    initialPriceUsd: 1000,
    baseAnnualVol: 0.18,
    tickSize: 1,
    lotStep: 1,
    descriptionTh:
      "สินทรัพย์ปลอดภัยหลักของโลก เคลื่อนไหวสวนทางกับอัตราดอกเบี้ยแท้จริง (Real Yield) และค่าเงินดอลลาร์ พุ่งแรงในภาวะวิกฤตภูมิรัฐศาสตร์และเงินเฟ้อ",
    keyDriversTh: [
      "ดอกเบี้ยนโยบายธนาคารกลางหลัก",
      "ความตึงเครียดภูมิรัฐศาสตร์ (Safe Haven)",
      "แรงซื้อทุนสำรองและภาวะเงินเฟ้อคาดการณ์",
    ],
    factorSensitivities: {
      MONETARY_RATES: -0.85,
      USD_STRENGTH: -0.75,
      GEOPOLITICS: 0.8,
      INFLATION_EXPECTATION: 0.7,
    },
  },
  OIL: {
    code: "OIL",
    nameTh: "น้ำมันดิบ (Crude Oil)",
    nameEn: "Benchmark Crude Oil",
    unitLabel: "BBL",
    sector: "ENERGY",
    sectorTh: "พลังงานหลัก",
    initialPriceUsd: 80,
    baseAnnualVol: 0.34,
    tickSize: 0.25,
    lotStep: 5,
    descriptionTh:
      "หัวใจต้นทุนพลังงานและโลจิสติกส์โลก อ่อนไหวสูงต่อโควตาการผลิตของกลุ่มพันธมิตรผู้ผลิตพลังงาน ช่องแคบเดินเรือ และอุปสงค์ภาคการผลิตโลก",
    keyDriversTh: [
      "มติลด/เพิ่มกำลังผลิตของกลุ่มผู้ส่งออกพลังงาน",
      "ความมั่นคงของช่องแคบเดินเรือยุทธศาสตร์",
      "ตัวเลขสต็อกน้ำมันดิบรายสัปดาห์และ PMI โลก",
    ],
    factorSensitivities: {
      ENERGY_SUPPLY: -0.95,
      GEOPOLITICS: 0.85,
      INDUSTRIAL_DEMAND: 0.65,
      INFLATION_EXPECTATION: 0.6,
      USD_STRENGTH: -0.35,
    },
  },
  RICE: {
    code: "RICE",
    nameTh: "ข้าวสารตลาดโลก (Rice)",
    nameEn: "Global Milled Rice",
    unitLabel: "Metric Ton",
    sector: "GRAIN",
    sectorTh: "ธัญพืชหลักและความมั่นคงอาหาร",
    initialPriceUsd: 450,
    baseAnnualVol: 0.24,
    tickSize: 1,
    lotStep: 1,
    descriptionTh:
      "อาหารหลักของประชากรครึ่งโลก อ่อนไหวอย่างยิ่งต่อปริมาณฝนฤดูมรสุม ปรากฏการณ์เอลนีโญ และมาตรการจำกัดการส่งออกเพื่อรักษาความมั่นคงทางอาหาร",
    keyDriversTh: [
      "ภัยแล้งเอลนีโญ / น้ำท่วมลุ่มน้ำมรสุม",
      "โควตาห้ามส่งออกของผู้ผลิตอันดับต้น",
      "ต้นทุนปุ๋ยเคมี (เชื่อมโยงกับก๊าซธรรมชาติ)",
    ],
    factorSensitivities: {
      WEATHER_TROPICAL: -0.9,
      SHIPPING_LOGISTICS: 0.5,
      INFLATION_EXPECTATION: 0.45,
      ENERGY_SUPPLY: -0.25,
    },
  },
  COCOA: {
    code: "COCOA",
    nameTh: "โกโก้ (Cocoa)",
    nameEn: "Fine Flavor Cocoa",
    unitLabel: "Std Bag",
    sector: "SOFT",
    sectorTh: "สินค้าเกษตรเขตร้อน (Softs)",
    initialPriceUsd: 750,
    baseAnnualVol: 0.42,
    tickSize: 1,
    lotStep: 1,
    descriptionTh:
      "แหล่งปลูกกระจุกตัวสูงในเขตร้อนฝั่งตะวันตก มีความผันผวนสูงมาก (High Beta / High IV) จากโรคระบาดต้นโกโก้ ลมร้อนแห้งแล้ง และภาวะขาดแคลนเมล็ดพันธุ์",
    keyDriversTh: [
      "สภาพอากาศและโรคระบาดฝักโกโก้ในเขตร้อน",
      "ยอดบดแปรรูปช็อกโกแลต (Grinding Demand)",
      "การบีบซื้อสัญญา (Short Squeeze) เมื่อสต็อกต่ำสุดรอบหลายปี",
    ],
    factorSensitivities: {
      WEATHER_TROPICAL: -1.0,
      SHIPPING_LOGISTICS: 0.6,
      INDUSTRIAL_DEMAND: 0.3,
    },
  },
  CORN: {
    code: "CORN",
    nameTh: "ข้าวโพดเลี้ยงสัตว์ (Corn)",
    nameEn: "No.2 Yellow Corn",
    unitLabel: "Metric Ton",
    sector: "GRAIN",
    sectorTh: "ธัญพืชอาหารสัตว์และเชื้อเพลิงชีวภาพ",
    initialPriceUsd: 220,
    baseAnnualVol: 0.26,
    tickSize: 0.5,
    lotStep: 2,
    descriptionTh:
      "เชื่อมโยงทั้งภาคปศุสัตว์และพลังงานชีวภาพ (Ethanol) เมื่อราคาน้ำมันพุ่งแรง อุปสงค์เอทานอลจะดึงราคาข้าวโพดขึ้นตาม และอ่อนไหวต่อภัยแล้งเขตอบอุ่น",
    keyDriversTh: [
      "สภาพอากาศช่วงผสมเกสรในที่ราบเพาะปลูกตอนเหนือ",
      "สัดส่วนผสมเอทานอลและราคาน้ำมันดิบ",
      "ความต้องการอาหารสัตว์และต้นทุนปุ๋ยไนโตรเจน",
    ],
    factorSensitivities: {
      WEATHER_TEMPERATE: -0.85,
      ENERGY_SUPPLY: -0.45,
      SHIPPING_LOGISTICS: 0.4,
      USD_STRENGTH: -0.3,
    },
  },
  NATGAS: {
    code: "NATGAS",
    nameTh: "ก๊าซธรรมชาติ (NatGas)",
    nameEn: "Henry & LNG Natural Gas",
    unitLabel: "10x MMBtu",
    sector: "ENERGY",
    sectorTh: "พลังงานไฟฟ้าและปิโตรเคมี",
    initialPriceUsd: 40,
    baseAnnualVol: 0.54,
    tickSize: 0.1,
    lotStep: 10,
    descriptionTh:
      "สินทรัพย์ที่ผันผวนสูงที่สุดในกระดาน (“Widowmaker”) อ่อนไหวรุนแรงต่อคลื่นความหนาวสุดขั้ว คลื่นความร้อน การหยุดซ่อมท่าเรือ LNG และเป็นวัตถุดิบหลักผลิตปุ๋ย",
    keyDriversTh: [
      "พายุหนาวฉับพลัน / คลื่นความร้อนเร่งแอร์",
      "เหตุขัดข้องท่อส่งก๊าซหรือคลังส่งออก LNG",
      "ระดับก๊าซสำรองใต้ดินเทียบค่าเฉลี่ย 5 ปี",
    ],
    factorSensitivities: {
      ENERGY_SUPPLY: -1.1,
      WEATHER_TEMPERATE: -0.75,
      GEOPOLITICS: 0.7,
    },
  },
  SILVER: {
    code: "SILVER",
    nameTh: "แร่เงิน (Silver)",
    nameEn: "Refined Silver Bar",
    unitLabel: "5-Oz Bar",
    sector: "PRECIOUS_METAL",
    sectorTh: "โลหะมีค่ากึ่งอุตสาหกรรมพลังงานสะอาด",
    initialPriceUsd: 120,
    baseAnnualVol: 0.31,
    tickSize: 0.5,
    lotStep: 4,
    descriptionTh:
      "ลูกผสมระหว่างทองคำ (Safe Haven) และโลหะเทคโนโลยี (แผงโซลาร์เซลล์และชิป AI) จึงมักแกว่งแรงกว่าทองคำทั้งขาขึ้นและขาลง",
    keyDriversTh: [
      "ทิศทางราคาทองคำและอัตราดอกเบี้ยแท้จริง",
      "ยอดติดตั้งแผงโซลาร์เซลล์และอิเล็กทรอนิกส์",
      "ความตึงตัวของสต็อกโลหะเงินส่งมอบจริง",
    ],
    factorSensitivities: {
      MONETARY_RATES: -0.75,
      USD_STRENGTH: -0.65,
      INDUSTRIAL_DEMAND: 0.65,
      INFLATION_EXPECTATION: 0.65,
      GEOPOLITICS: 0.55,
    },
  },
  COPPER: {
    code: "COPPER",
    nameTh: "ทองแดง (Dr. Copper)",
    nameEn: "High-Grade Copper",
    unitLabel: "Mini Lot",
    sector: "INDUSTRIAL_METAL",
    sectorTh: "โลหะอุตสาหกรรมและโครงข่ายไฟฟ้า",
    initialPriceUsd: 400,
    baseAnnualVol: 0.27,
    tickSize: 1,
    lotStep: 1,
    descriptionTh:
      "ได้รับฉายา 'ดร.คอปเปอร์' เพราะเป็นมาตรวัดสุขภาพเศรษฐกิจโลก โครงสร้างพื้นฐาน Data Center รถยนต์ไฟฟ้า และมักสะดุดเมื่อเหมืองแร่ประท้วงหยุดงาน",
    keyDriversTh: [
      "ดัชนีผู้จัดการฝ่ายจัดซื้อภาคการผลิต (PMI)",
      "งบกระตุ้นโครงสร้างพื้นฐานและสายส่งไฟฟ้า",
      "การประท้วงหยุดงานในเหมืองหลักแถบซีกโลกใต้",
    ],
    factorSensitivities: {
      INDUSTRIAL_DEMAND: 0.95,
      USD_STRENGTH: -0.45,
      INFLATION_EXPECTATION: 0.4,
      SHIPPING_LOGISTICS: 0.35,
    },
  },
  WHEAT: {
    code: "WHEAT",
    nameTh: "ข้าวสาลี (Wheat)",
    nameEn: "Milling Wheat",
    unitLabel: "Metric Ton",
    sector: "GRAIN",
    sectorTh: "ธัญพืชยุทธศาสตร์",
    initialPriceUsd: 260,
    baseAnnualVol: 0.3,
    tickSize: 0.5,
    lotStep: 2,
    descriptionTh:
      "ไวต่อความขัดแย้งบริเวณเส้นทางขนส่งทางทะเลทวีปตอนบน สภาพอากาศหนาวจัดทำลายต้นอ่อน (Winterkill) และการประมูลซื้อของกลุ่มผู้นำเข้าอาหาร",
    keyDriversTh: [
      "การปิดกั้นเส้นทางลำเลียงธัญพืชทางทะเล",
      "คลื่นความหนาวทำลายข้าวสาลีฤดูหนาวและภัยแล้ง",
      "ความต้องการทดแทนระหว่างข้าวสาลี ข้าวโพด และข้าวสาร",
    ],
    factorSensitivities: {
      GEOPOLITICS: 0.75,
      WEATHER_TEMPERATE: -0.8,
      SHIPPING_LOGISTICS: 0.65,
    },
  },
  COFFEE: {
    code: "COFFEE",
    nameTh: "กาแฟอาราบิก้า (Coffee)",
    nameEn: "Washed Arabica Coffee",
    unitLabel: "Std Bag",
    sector: "SOFT",
    sectorTh: "สินค้าเกษตรเขตร้อนและโลจิสติกส์ตู้คอนเทนเนอร์",
    initialPriceUsd: 310,
    baseAnnualVol: 0.35,
    tickSize: 0.5,
    lotStep: 2,
    descriptionTh:
      "อ่อนไหวฉับพลันต่อน้ำค้างแข็ง (Frost) ในเขตที่ราบสูงซีกโลกใต้ ความแออัดของตู้คอนเทนเนอร์ที่ท่าเรือ และการเก็งกำไรในตลาด Option",
    keyDriversTh: [
      "ข่าวพยากรณ์น้ำค้างแข็งหรือภัยแล้งในเขตที่ราบสูง",
      "ค่าระวางเรือและปัญหาตู้คอนเทนเนอร์ตกค้าง",
      "สต็อกกาแฟที่ผ่านการรับรองในคลังสินค้าตลาดโลก",
    ],
    factorSensitivities: {
      WEATHER_TROPICAL: -0.85,
      SHIPPING_LOGISTICS: 0.75,
      USD_STRENGTH: -0.3,
    },
  },
};

/**
 * Spillover matrix: when commodity A experiences a fundamental shock,
 * correlated commodities B receive a secondary economic transmission fraction.
 */
export const CROSS_COMMODITY_SPILLOVER: Record<
  CommodityCode,
  Partial<Record<CommodityCode, number>>
> = {
  GOLD: { SILVER: 0.55, COPPER: 0.1 },
  SILVER: { GOLD: 0.35, COPPER: 0.25 },
  OIL: { NATGAS: 0.3, CORN: 0.22, WHEAT: 0.15, COFFEE: 0.12 },
  NATGAS: { OIL: 0.2, CORN: 0.18, RICE: 0.15, WHEAT: 0.18 }, // Fertilizer cost link!
  RICE: { WHEAT: 0.25, CORN: 0.18 },
  WHEAT: { CORN: 0.35, RICE: 0.28 },
  CORN: { WHEAT: 0.32, RICE: 0.15, OIL: 0.08 },
  COCOA: { COFFEE: 0.22 },
  COFFEE: { COCOA: 0.2 },
  COPPER: { SILVER: 0.28, OIL: 0.2 },
};

export interface AssetVisualTheme {
  hex: string;
  bgSoft: string;
  borderSoft: string;
  emoji: string;
}

export const ASSET_VISUAL_COLORS: Record<CommodityCode, AssetVisualTheme> = {
  GOLD: {
    hex: "#F59E0B",
    bgSoft: "rgba(245, 158, 11, 0.16)",
    borderSoft: "rgba(245, 158, 11, 0.48)",
    emoji: "🪙",
  },
  OIL: {
    hex: "#F97316",
    bgSoft: "rgba(249, 115, 22, 0.16)",
    borderSoft: "rgba(249, 115, 22, 0.48)",
    emoji: "🛢️",
  },
  RICE: {
    hex: "#10B981",
    bgSoft: "rgba(16, 185, 129, 0.16)",
    borderSoft: "rgba(16, 185, 129, 0.48)",
    emoji: "🌾",
  },
  COCOA: {
    hex: "#E879F9",
    bgSoft: "rgba(232, 121, 249, 0.16)",
    borderSoft: "rgba(232, 121, 249, 0.48)",
    emoji: "🍫",
  },
  CORN: {
    hex: "#FACC15",
    bgSoft: "rgba(250, 204, 21, 0.16)",
    borderSoft: "rgba(250, 204, 21, 0.48)",
    emoji: "🌽",
  },
  NATGAS: {
    hex: "#06B6D4",
    bgSoft: "rgba(6, 182, 212, 0.16)",
    borderSoft: "rgba(6, 182, 212, 0.48)",
    emoji: "🔥",
  },
  SILVER: {
    hex: "#CBD5E1",
    bgSoft: "rgba(203, 213, 225, 0.16)",
    borderSoft: "rgba(203, 213, 225, 0.48)",
    emoji: "🥈",
  },
  COPPER: {
    hex: "#FB7185",
    bgSoft: "rgba(251, 113, 133, 0.16)",
    borderSoft: "rgba(251, 113, 133, 0.48)",
    emoji: "⚡",
  },
  WHEAT: {
    hex: "#A3E635",
    bgSoft: "rgba(163, 230, 53, 0.16)",
    borderSoft: "rgba(163, 230, 53, 0.48)",
    emoji: "🥖",
  },
  COFFEE: {
    hex: "#A78BFA",
    bgSoft: "rgba(167, 139, 250, 0.16)",
    borderSoft: "rgba(167, 139, 250, 0.48)",
    emoji: "☕",
  },
};
