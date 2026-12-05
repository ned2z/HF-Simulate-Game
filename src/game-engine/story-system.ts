import { COMMODITIES, COMMODITY_ORDER } from "@/trade-system/commodities";
import { ALL_NEWS_EVENTS, NEWS_EVENTS_BY_ID } from "@/trade-system/news-catalog";
import {
  CommodityCode,
  MarketSystemState,
  PortfolioState,
  StrategyTemplateId,
} from "@/trade-system/types";

export type MentorId = "RINRADA" | "MARCUS" | "SORA";

export interface MentorProfile {
  id: MentorId;
  nameTh: string;
  nicknameTh: string;
  roleTh: string;
  specialtyTh: string;
  avatarPath: string;
  accentColor: string;
  perkDescriptionTh: string;
  affinityUnlockTh: string;
}

export const MENTOR_PROFILES: Record<MentorId, MentorProfile> = {
  RINRADA: {
    id: "RINRADA",
    nameTh: "รินรดา (Rinrada)",
    nicknameTh: "คุณริน CRO",
    roleTh: "Chief Risk Officer (CRO)",
    specialtyTh: "การจำกัดความเสี่ยง, Max Drawdown, Protective Put & Collar",
    avatarPath: "/images/mentor-rinrada.png",
    accentColor: "#FF9900",
    perkDescriptionTh:
      "ลดค่าธรรมเนียมสูงสุด 40% และแจ้งเตือนพอร์ตเสี่ยงก่อนตลาดผันผวน",
    affinityUnlockTh:
      "ยิ่งสนิทสูง ยิ่งสุ่มเตือนภัยความเสี่ยงล่วงหน้า & แนะนำเกราะ Collar/Put เฉพาะตัว!",
  },
  MARCUS: {
    id: "MARCUS",
    nameTh: "มาร์คัส (Marcus)",
    nicknameTh: "หัวหน้ามาร์คัส",
    roleTh: "Head of Macro & Commodities",
    specialtyTh: "วัฏจักรโภคภัณฑ์ 10 ชนิด, ห่วงโซ่อุปทาน, ข่าววงในข้ามตลาด",
    avatarPath: "/images/mentor-marcus.png",
    accentColor: "#00E676",
    perkDescriptionTh:
      "สายข่าวโภคภัณฑ์ทั่วโลก รู้ทันระลอกคลื่นอุปสงค์-อุปทานก่อนออกสื่อ",
    affinityUnlockTh:
      "ยิ่งสนิทสูง ยิ่งสุ่ม 'กระซิบใบ้เหตุการณ์ล่วงหน้า 1-2 วัน' ให้ดักเปิดสถานะก่อนข่าวจริงออก!",
  },
  SORA: {
    id: "SORA",
    nameTh: "โซระ (Sora)",
    nicknameTh: "โซระ Quant",
    roleTh: "Lead Volatility Quant",
    specialtyTh: "Black-Scholes Greeks, IV Crush, Straddle & Iron Condor",
    avatarPath: "/images/mentor-sora.png",
    accentColor: "#00D4FF",
    perkDescriptionTh:
      "สแกนความผิดปกติของ Implied Volatility (IV) และเลือกกลยุทธ์หลายขาที่คุ้มค่าที่สุด",
    affinityUnlockTh:
      "ยิ่งสนิทสูง ยิ่งสุ่มชี้เป้า 'ช่องโหว่ค่า IV & กลยุทธ์ทำกำไรสองทาง' แม่นยำพิเศษ!",
  },
};

export function getAffinityTierInfo(affinity: number): {
  level: number;
  titleTh: string;
  whisperChancePct: number;
  color: string;
} {
  if (affinity >= 65) {
    return {
      level: 4,
      titleTh: "คู่หูบริหารกองทุน (Soulmate PM)",
      whisperChancePct: 90,
      color: "#FF9900",
    };
  }
  if (affinity >= 42) {
    return {
      level: 3,
      titleTh: "คนสนิทวงใน (Inner Circle)",
      whisperChancePct: 72,
      color: "#00E676",
    };
  }
  if (affinity >= 24) {
    return {
      level: 2,
      titleTh: "รุ่นน้องที่ไว้ใจ (Trusted Junior)",
      whisperChancePct: 48,
      color: "#00D4FF",
    };
  }
  return {
    level: 1,
    titleTh: "เทรดเดอร์ฝึกหัด (Trainee)",
    whisperChancePct: 20,
    color: "#94A3B8",
  };
}

export interface MentorWhisper {
  id: string;
  day: number;
  mentor: MentorId;
  kind: "FORESIGHT_EVENT" | "QUANT_ALPHA" | "RISK_SHIELD";
  affinityAtTrigger: number;
  titleTh: string;
  messageTh: string;
  targetAsset: CommodityCode;
  recommendedStrategy: StrategyTemplateId;
  expectedTriggerDay?: number;
  confidencePct: number;
}

export type DailyActionId =
  | "STUDY_SORA"
  | "BRIEF_MARCUS"
  | "AUDIT_RINRADA"
  | "BACKTEST_SOLO"
  | "NETWORK_LOUNGE"
  | "REST_RECOVERY";

export interface DailyActionDef {
  id: DailyActionId;
  titleTh: string;
  mentor?: MentorId;
  staminaDelta: number;
  effectSummaryTh: string;
  statDeltas: {
    quantSkill?: number;
    macroInsight?: number;
    riskDiscipline?: number;
    reputation?: number;
  };
  affinityDelta?: { mentor: MentorId; points: number };
}

export const DAILY_ACTIONS: DailyActionDef[] = [
  {
    id: "BRIEF_MARCUS",
    titleTh: "จิบกาแฟเช็กสายข่าวโลกกับ มาร์คัส",
    mentor: "MARCUS",
    staminaDelta: -12,
    effectSummaryTh:
      "+6 Macro, +8 ความสนิท Marcus • ลุ้นรับคำใบ้เหตุการณ์ล่วงหน้า!",
    statDeltas: { macroInsight: 6, reputation: 1 },
    affinityDelta: { mentor: "MARCUS", points: 8 },
  },
  {
    id: "STUDY_SORA",
    titleTh: "แกะรอยสมการ Option & IV กับ โซระ",
    mentor: "SORA",
    staminaDelta: -12,
    effectSummaryTh:
      "+6 Quant, +8 ความสนิท Sora • ลุ้นชี้เป้ากลยุทธ์โกยกำไรจาก IV!",
    statDeltas: { quantSkill: 6, reputation: 1 },
    affinityDelta: { mentor: "SORA", points: 8 },
  },
  {
    id: "AUDIT_RINRADA",
    titleTh: "วางแผนเกราะคุ้มกันพอร์ตกับ รินรดา",
    mentor: "RINRADA",
    staminaDelta: -10,
    effectSummaryTh:
      "+6 Risk Discipline, +8 ความสนิท Rinrada • ลุ้นเตือนภัยพอร์ตล่วงหน้า!",
    statDeltas: { riskDiscipline: 6, reputation: 2 },
    affinityDelta: { mentor: "RINRADA", points: 8 },
  },
  {
    id: "BACKTEST_SOLO",
    titleTh: "จำลองกราฟ Multi-Leg Payoff ด้วยตัวเอง",
    staminaDelta: -9,
    effectSummaryTh: "+5 Quant Skill, +5 Risk Discipline (-9 Stamina)",
    statDeltas: { quantSkill: 5, riskDiscipline: 5 },
  },
  {
    id: "NETWORK_LOUNGE",
    titleTh: "สังสรรค์แลกข่าวในคลับผู้จัดการกองทุน",
    staminaDelta: -8,
    effectSummaryTh: "+6 Reputation, +4 Macro Insight (-8 Stamina)",
    statDeltas: { reputation: 6, macroInsight: 4 },
  },
  {
    id: "REST_RECOVERY",
    titleTh: "พักผ่อนฟื้นฟูพลังสมองเต็มอิ่ม",
    staminaDelta: 35,
    effectSummaryTh: "+35 Stamina, +2 Risk Discipline (เติมความสดชื่น)",
    statDeltas: { riskDiscipline: 2 },
  },
];

export interface StoryChoice {
  id: string;
  labelTh: string;
  responseTh: string;
  statDeltas: {
    quantSkill?: number;
    macroInsight?: number;
    riskDiscipline?: number;
    stamina?: number;
    reputation?: number;
  };
  affinityDelta?: { mentor: MentorId; points: number };
}

export interface StoryScene {
  id: string;
  triggerDay: number;
  speaker: MentorId;
  titleTh: string;
  dialogueTh: string;
  choices: StoryChoice[];
}

export const STORY_SCENES: StoryScene[] = [
  {
    id: "CH_DAY_01",
    triggerDay: 1,
    speaker: "RINRADA",
    titleTh: "Day 1: ปฐมนิเทศผู้จัดการพอร์ต $100,000 แห่ง Alpha-9",
    dialogueTh:
      "ยินดีต้อนรับสู่ฟลอร์เทรด 3 มิติของกองทุน Alpha-9 ค่ะ! ตลอด 50 วันทำการต่อจากนี้ คุณจะได้บริหารพอร์ต $100,000 USD ในสินค้าโภคภัณฑ์ 10 ชนิด กองทุนระดับโลกวัดฝีมือกันที่การทำกำไรควบคู่การควบคุม Max Drawdown ด้วยกลยุทธ์ Option คุณอยากเริ่มต้นสไตล์ไหนคะ? (คนที่คุณเลือกสนิทด้วยจะคอยกระซิบคำใบ้เหตุการณ์ล่วงหน้าให้ด้วยนะคะ!)",
    choices: [
      {
        id: "C1_RISK",
        labelTh: "เน้นเกราะป้องกันพอร์ตด้วย Protective Put และ Collar (สายคุณรินรดา)",
        responseTh:
          "รินรดา: ยอดเยี่ยมมากค่ะ! ถ้ามีอะไรผิดปกติในตลาด รินจะรีบกระซิบเตือนให้คุณกางเกราะทันเวลาแน่นอนค่ะ",
        statDeltas: { riskDiscipline: 8, reputation: 3 },
        affinityDelta: { mentor: "RINRADA", points: 12 },
      },
      {
        id: "C1_MACRO",
        labelTh: "เน้นดักข่าวเศรษฐกิจและห่วงโซ่สินค้าโภคภัณฑ์ก่อนตลาดรู้ตัว (สายมาร์คัส)",
        responseTh:
          "มาร์คัส: ฮ่าๆ ถูกใจใช่เลย! แวะมาคุยกับฉันบ่อยๆ ล่ะ เวลาสายข่าวที่ท่าเรือส่งซิกมา ฉันจะบอกนายก่อนใคร!",
        statDeltas: { macroInsight: 8, reputation: 3 },
        affinityDelta: { mentor: "MARCUS", points: 12 },
      },
      {
        id: "C1_QUANT",
        labelTh: "เน้นโมเดล Black-Scholes, ค่า Greeks และกลยุทธ์หลายขา (สายโซระ)",
        responseTh:
          "โซระ: เย้! มาสนุกกับสมการความผันผวนกันเถอะ เวลาค่า IV บิดเบี้ยวก่อนข่าวใหญ่ โซระจะรีบส่งสัญญาณบอกทันทีเลย!",
        statDeltas: { quantSkill: 8, reputation: 3 },
        affinityDelta: { mentor: "SORA", points: 12 },
      },
    ],
  },
  {
    id: "CH_DAY_05",
    triggerDay: 5,
    speaker: "SORA",
    titleTh: "Day 5: ความลับของ IV Crush และพลังของ Multi-Leg Spread",
    dialogueTh:
      "ผ่านไป 5 วันแล้ว! สังเกตไหมว่าเวลาซื้อ Call หรือ Put ขาเดียวตอนข่าวดัง พอบทสรุปออกมาค่าความผันผวน (IV) มักหดตัวลงฮวบฮาบที่เรียกว่า IV Crush! ลองดูการ์ดกลยุทธ์แบบหลายขา (Spread) ที่แยกตามสินค้าดูสิ!",
    choices: [
      {
        id: "C5_SPREAD",
        labelTh: "ใช้ Bull Call Spread / Bear Put Spread เพื่อลดต้นทุนและกันพิษ IV Crush!",
        responseTh:
          "โซระ: ถูกต้อง 100%! ขาที่เราขาย OTM ออกไปช่วยลดต้นทุนค่าตั๋วได้เกือบครึ่ง แถมไม่ต้องกลัวล้างพอร์ตด้วย",
        statDeltas: { quantSkill: 7, riskDiscipline: 3 },
        affinityDelta: { mentor: "SORA", points: 12 },
      },
      {
        id: "C5_CONDOR",
        labelTh: "ถ้าค่า IV แพงจัดและตลาดเริ่มนิ่ง เราใช้ Iron Condor กินค่าเวลา Theta ได้เลย!",
        responseTh:
          "โซระ: หัวไวสุดๆ! นั่นคือท่าไม้ตายทำเงินรายวันของโต๊ะ Volatility เลยล่ะ",
        statDeltas: { quantSkill: 8, reputation: 2 },
        affinityDelta: { mentor: "SORA", points: 14 },
      },
    ],
  },
  {
    id: "CH_DAY_10",
    triggerDay: 10,
    speaker: "MARCUS",
    titleTh: "Day 10: ห่วงโซ่ความเชื่อมโยงข้ามตลาด 10 สินค้าโภคภัณฑ์",
    dialogueTh:
      "มานี่สิสหาย! ในตลาดจริง สินค้าทั้ง 10 ตัวไม่ได้วิ่งแยกกันนะ ตอนก๊าซธรรมชาติพุ่ง ต้นทุนปุ๋ยจะแพงแล้วลากข้าวโพดกับข้าวสาลีขึ้นตาม หรือตอนน้ำมันพุ่ง ดีมานด์เอทานอลก็จะดึงข้าวโพดขึ้นด้วย!",
    choices: [
      {
        id: "C10_CORR",
        labelTh: "เข้าใจแล้ว! เราดักซื้อ Option ในสินค้าตัวตามที่ค่า IV ยังถูกอยู่ได้เปรียบกว่า!",
        responseTh:
          "มาร์คัส: เฉียบคมมาก! เดี๋ยวมีข่าววงในรอบหน้า ฉันจะกระซิบบอกล่วงหน้าให้นายเตรียมกระสุนไว้เลย!",
        statDeltas: { macroInsight: 8, quantSkill: 2 },
        affinityDelta: { mentor: "MARCUS", points: 14 },
      },
      {
        id: "C10_SAFE",
        labelTh: "เวลาเกิดวิกฤตภูมิรัฐศาสตร์ จะจับตาดูทั้งน้ำมันและทองคำควบคู่กันเสมอ",
        responseTh:
          "มาร์คัส: ยอดเยี่ยม! ทองคำกับแร่เงินคือเข็มทิศความกลัวที่แม่นยำที่สุดของโลกการเงิน",
        statDeltas: { macroInsight: 6, riskDiscipline: 4 },
        affinityDelta: { mentor: "MARCUS", points: 12 },
      },
    ],
  },
  {
    id: "CH_DAY_18",
    triggerDay: 18,
    speaker: "RINRADA",
    titleTh: "Day 18: จิตวิทยากองทุน Hedge Fund — ศิลปะการคุม Drawdown",
    dialogueTh:
      "เดินทางมาเกือบครึ่งทางแล้วนะคะ เทรดเดอร์ส่วนใหญ่พังเพราะพอขาดทุนก็รีบอัด Perp เลเวอเรจ 10x เพื่อเอาคืนในวันเดียว... สำหรับคุณ อะไรคือสิ่งสำคัญที่สุดเวลากราฟไม่เป็นใจคะ?",
    choices: [
      {
        id: "C18_CALM",
        labelTh: "รักษาวินัย ใช้กลยุทธ์ Option ที่จำกัดขาดทุนสูงสุดชัดเจนตั้งแต่วันแรก",
        responseTh:
          "รินรดา (ยิ้มอ่อนโยน): สมกับที่รินเชื่อมั่นในตัวคุณค่ะ เดี๋ยวรินจะช่วยสอดส่องความเสี่ยงล่วงหน้าให้เป็นพิเศษนะคะ",
        statDeltas: { riskDiscipline: 9, reputation: 4 },
        affinityDelta: { mentor: "RINRADA", points: 14 },
      },
      {
        id: "C18_REST",
        labelTh: "พักฟื้นฟู Stamina ให้สมองปลอดโปร่งก่อนตัดสินใจไม้สำคัญ",
        responseTh:
          "รินรดา: การรู้ขีดจำกัดความล้าของตัวเองคือนิสัยของมืออาชีพระดับท็อปค่ะ!",
        statDeltas: { riskDiscipline: 6, stamina: 18 },
        affinityDelta: { mentor: "RINRADA", points: 12 },
      },
    ],
  },
  {
    id: "CH_DAY_25",
    triggerDay: 25,
    speaker: "RINRADA",
    titleTh: "Day 25: ประเมินผลครึ่งทาง (Mid-Campaign Audit)",
    dialogueTh:
      "ครึ่งทาง Day 25 แล้วค่ะ! บอร์ดบริหารกำลังดูทั้งผลตอบแทนรวม, ค่า Sharpe Ratio และระดับ Max Drawdown ของคุณ อีก 25 วันสุดท้าย คุณจะเดินเกมอย่างไรคะ?",
    choices: [
      {
        id: "C25_COLLAR",
        labelTh: "ล็อกกำไรสะสมด้วย Collar และดักจังหวะข่าวใบ้ล่วงหน้าด้วย Spread",
        responseTh:
          "รินรดา: แผนการที่รัดกุมและเฉียบขาดมากค่ะ ลุยครึ่งหลังกันเลย!",
        statDeltas: { riskDiscipline: 7, quantSkill: 5, reputation: 5 },
        affinityDelta: { mentor: "RINRADA", points: 12 },
      },
      {
        id: "C25_VOL",
        labelTh: "ปรับกลยุทธ์ตามสภาวะตลาด: ข่าวใหญ่ใช้ Straddle, ตลาดนิ่งใช้ Iron Condor",
        responseTh:
          "โซระ: สุดยอดวิชา Adaptive Volatility! โซระจะช่วยคำนวณจุดคุ้มทุนให้เอง!",
        statDeltas: { quantSkill: 8, macroInsight: 4, reputation: 5 },
        affinityDelta: { mentor: "SORA", points: 12 },
      },
    ],
  },
  {
    id: "CH_DAY_35",
    triggerDay: 35,
    speaker: "MARCUS",
    titleTh: "Day 35: อ่านขาดโครงสร้างต้นทุน Perp Funding เทียบกับ Option",
    dialogueTh:
      "นายสังเกตอัตรา Funding Rate รายวันไหม? เวลาคนแห่ Long สัญญา Perp กันแน่นขนัด คนถือ Long ต้องจ่ายดอกเบี้ยทุกวัน ในขณะที่การทำ Bull Call Spread ไม่มีภาระ Funding รายวันและไม่มีวันโดนบังคับล้างพอร์ต!",
    choices: [
      {
        id: "C35_BASIS",
        labelTh: "เข้าใจชัดเลย! เลือกใช้อาวุธให้เหมาะกับระยะเวลาถือครองเสมอ",
        responseTh:
          "มาร์คัส: เยี่ยมมาก! ตอนนี้ฝีมือนายเทียบชั้นเทรดเดอร์สถาบันเต็มตัวแล้ว!",
        statDeltas: { macroInsight: 7, quantSkill: 6, reputation: 4 },
        affinityDelta: { mentor: "MARCUS", points: 12 },
      },
      {
        id: "C35_PUT",
        labelTh: "และเวลาถือ Spot ก้อนใหญ่ก็จะไม่ลืมติด Protective Put คุ้มครองพอร์ต",
        responseTh:
          "มาร์คัส: นั่นแหละหัวใจของการอยู่รอดในทุกวิกฤตตลาดโลก!",
        statDeltas: { riskDiscipline: 7, macroInsight: 5 },
        affinityDelta: { mentor: "RINRADA", points: 10 },
      },
    ],
  },
  {
    id: "CH_DAY_44",
    triggerDay: 44,
    speaker: "SORA",
    titleTh: "Day 44: โค้งสุดท้าย 6 วันก่อนปิดงบใหญ่กองทุน!",
    dialogueTh:
      "เหลืออีกเพียง 6 วันทำการก็จะครบ 50 วันแล้วนะ! ช่วงท้ายนี้อย่าลืมดูแลระดับ High-Water Mark ของพอร์ต และเช็กคำใบ้จากพวกเราให้ดีล่ะ!",
    choices: [
      {
        id: "C44_FOCUS",
        labelTh: "พร้อมลุย! จะปิดงบ 50 วันด้วยผลตอบแทนและ Sharpe Ratio ที่ดีที่สุด!",
        responseTh:
          "ทั้งสามคน: พวกเราทุกคนเชื่อในตัวคุณ ปิดตำนานบทนี้ให้สวยงามกันเถอะ!",
        statDeltas: {
          quantSkill: 6,
          macroInsight: 6,
          riskDiscipline: 6,
          stamina: 20,
          reputation: 6,
        },
        affinityDelta: { mentor: "SORA", points: 12 },
      },
    ],
  },
];

export interface StoryState {
  quantSkill: number;
  macroInsight: number;
  riskDiscipline: number;
  stamina: number; // 0..100
  reputation: number;
  affinities: Record<MentorId, number>;
  dailyActionTakenDay: number;
  completedSceneIds: string[];
  activeSceneId: string | null;
  activeWhispers: MentorWhisper[]; // Fresh whispers for current day
  whisperArchive: MentorWhisper[]; // Historical mentor tips & foreshadowings
  journalLogs: Array<{
    day: number;
    titleTh: string;
    detailTh: string;
  }>;
}

export function createInitialStoryState(): StoryState {
  return {
    quantSkill: 14,
    macroInsight: 14,
    riskDiscipline: 14,
    stamina: 95,
    reputation: 12,
    affinities: {
      RINRADA: 18,
      MARCUS: 18,
      SORA: 18,
    },
    dailyActionTakenDay: 0,
    completedSceneIds: [],
    activeSceneId: "CH_DAY_01",
    activeWhispers: [
      {
        id: "INIT_WHISPER_D1",
        day: 1,
        mentor: "RINRADA",
        kind: "RISK_SHIELD",
        affinityAtTrigger: 18,
        titleTh: "คำแนะนำต้อนรับจากคุณรินรดา (CRO)",
        messageTh:
          "หากเริ่มสะสมทองคำ (GOLD $1,000) หรือสินค้าพลังงานในวันแรก ลองเปิดเมนู 'กลยุทธ์หลายขา (Multi-Leg)' แล้วเลือก Protective Put หรือ Bull Call Spread ดูนะคะ ความเสี่ยงจำกัดชัดเจน ไม่มีวันล้างพอร์ตค่ะ!",
        targetAsset: "GOLD",
        recommendedStrategy: "PROTECTIVE_PUT",
        confidencePct: 92,
      },
    ],
    whisperArchive: [],
    journalLogs: [
      {
        day: 1,
        titleTh: "เริ่มต้นภารกิจผู้จัดการกองทุน 50 วัน",
        detailTh:
          "เข้าประจำการบนฟลอร์เทรด 3 มิติ Alpha-9 พร้อมเงินทุน $100,000 USD และพี่เลี้ยงทั้ง 3 สายงาน",
      },
    ],
  };
}

/**
 * Generates affinity-driven random Mentor Whispers & Genuine Pre-Event Foreshadowing!
 * When Marcus triggers a foresight whisper and no chain is queued yet, this function
 * schedules a real upcoming news event for `currentDay + 1` in `market.scheduledChains`
 * so the player's insider tip genuinely impacts tomorrow's market!
 */
export function rollAffinityMentorWhispers(params: {
  day: number;
  story: StoryState;
  market: MarketSystemState;
  portfolio: PortfolioState;
  focusedMentor?: MentorId; // Guaranteed/boosted check when player spends time with a mentor!
}): {
  newWhispers: MentorWhisper[];
  updatedMarket: MarketSystemState;
} {
  const { day, story, portfolio, focusedMentor } = params;
  const nextMarket: MarketSystemState = {
    ...params.market,
    scheduledChains: [...params.market.scheduledChains],
    usedEventIds: [...params.market.usedEventIds],
  };

  const created: MentorWhisper[] = [];
  const candidateMentors: MentorId[] = focusedMentor
    ? [focusedMentor]
    : (["MARCUS", "SORA", "RINRADA"] as MentorId[]).sort(
        (a, b) => (story.affinities[b] ?? 0) - (story.affinities[a] ?? 0)
      );

  for (const mentor of candidateMentors) {
    // Limit at most 2 new whispers on morning roll so HUD stays clean & special
    if (!focusedMentor && created.length >= 2) break;

    const aff = story.affinities[mentor] ?? 15;
    const tier = getAffinityTierInfo(aff);
    // Boosted probability when directly hanging out with that mentor!
    const triggerProb = focusedMentor
      ? Math.min(0.96, tier.whisperChancePct / 100 + 0.35)
      : tier.whisperChancePct / 100;

    if (Math.random() > triggerProb) continue;

    // -------------------------------------------------------------------------
    // 1. MARCUS: REAL UPCOMING EVENT FORESHADOWING (1-2 DAYS AHEAD!)
    // -------------------------------------------------------------------------
    if (mentor === "MARCUS" && day < 50) {
      let targetScheduled = nextMarket.scheduledChains.find(
        (sc) => sc.triggerDay >= day + 1 && sc.triggerDay <= day + 3
      );

      // If nothing is scheduled yet, Marcus's intelligence network pre-detects a real event for tomorrow!
      if (!targetScheduled) {
        const unusedStep1OrStandalone = ALL_NEWS_EVENTS.filter(
          (ev) =>
            (!ev.chainStep || ev.chainStep === 1) &&
            !nextMarket.usedEventIds.includes(ev.id) &&
            ev.directImpacts.length > 0 &&
            Math.abs(ev.directImpacts[0].priceDriftPct) >= 2.5
        );
        if (unusedStep1OrStandalone.length > 0) {
          const picked =
            unusedStep1OrStandalone[
              Math.floor(Math.random() * unusedStep1OrStandalone.length)
            ];
          const scheduledEntry = {
            eventId: picked.id,
            triggerDay: day + 1,
            sourceChainId: picked.chainId ?? `FORESIGHT_${picked.id}`,
          };
          nextMarket.scheduledChains.push(scheduledEntry);
          nextMarket.usedEventIds.push(picked.id);
          targetScheduled = scheduledEntry;
        }
      }

      if (targetScheduled) {
        const evDef = NEWS_EVENTS_BY_ID[targetScheduled.eventId];
        if (evDef && evDef.directImpacts.length > 0) {
          const primary = evDef.directImpacts[0];
          const spec = COMMODITIES[primary.asset];
          const isBullish = primary.priceDriftPct >= 0;
          const strat: StrategyTemplateId =
            Math.abs(primary.ivShiftPct) >= 0.09
              ? "LONG_STRADDLE"
              : isBullish
              ? "BULL_CALL_SPREAD"
              : "BEAR_PUT_SPREAD";

          const confidence = Math.min(96, 68 + Math.round(aff * 0.38));
          created.push({
            id: `WSP_MARCUS_${day}_${Math.random().toString(36).slice(2, 6)}`,
            day,
            mentor: "MARCUS",
            kind: "FORESIGHT_EVENT",
            affinityAtTrigger: aff,
            titleTh: `🔥 ข่าววงในล่วงหน้าจากมาร์คัส (ความสนิท ${aff})`,
            messageTh: `"เฉพาะนายคนเดียวนะ! สายข่าวภาคสนามรายงานความเคลื่อนไหวผิดปกติในกลุ่ม ${
              spec.sectorTh
            } (${primary.rationaleTh}) คาดว่าใน Day ${
              targetScheduled.triggerDay
            } จะมีข่าวใหญ่ที่กดดันให้ ${primary.asset} เคลื่อนไหวฝั่ง '${
              isBullish ? "ขาขึ้น (Bullish)" : "ขาลง (Bearish)"
            }' อย่างรุนแรง! รีบวางกลยุทธ์ดักไว้ก่อนตลาดรู้ตัวเลย!"`,
            targetAsset: primary.asset,
            recommendedStrategy: strat,
            expectedTriggerDay: targetScheduled.triggerDay,
            confidencePct: confidence,
          });
          continue;
        }
      }
    }

    // -------------------------------------------------------------------------
    // 2. SORA: VOLATILITY SKEW & CONVEXITY SWEET-SPOT ALPHA
    // -------------------------------------------------------------------------
    if (mentor === "SORA") {
      // Find commodity with highest IV ratio vs baseVol or biggest active news IV shift
      let highIvAsset: CommodityCode = "COCOA";
      let lowIvAsset: CommodityCode = "GOLD";
      let maxRatio = -1;
      let minRatio = 999;

      for (const code of COMMODITY_ORDER) {
        const f = nextMarket.feeds[code];
        const base = COMMODITIES[code].baseAnnualVol;
        const ratio = f.impliedVol / base;
        if (ratio > maxRatio) {
          maxRatio = ratio;
          highIvAsset = code;
        }
        if (ratio < minRatio) {
          minRatio = ratio;
          lowIvAsset = code;
        }
      }

      const pickHighVolHarvest = maxRatio >= 1.22 && Math.random() > 0.4;
      const target = pickHighVolHarvest ? highIvAsset : lowIvAsset;
      const feed = nextMarket.feeds[target];
      const strat: StrategyTemplateId = pickHighVolHarvest
        ? "IRON_CONDOR"
        : feed.changePct >= 0
        ? "BULL_CALL_SPREAD"
        : "LONG_STRADDLE";

      created.push({
        id: `WSP_SORA_${day}_${Math.random().toString(36).slice(2, 6)}`,
        day,
        mentor: "SORA",
        kind: "QUANT_ALPHA",
        affinityAtTrigger: aff,
        titleTh: `⚡ สัญญาณสมการลับ Black-Scholes จากโซระ (ความสนิท ${aff})`,
        messageTh: pickHighVolHarvest
          ? `"โซระสแกนเจอค่าความผันผวน (IV) ของ ${target} พุ่งสูงถึง ${(
              feed.impliedVol * 100
            ).toFixed(
              1
            )}% แพงกว่าค่าเฉลี่ยมาก! ตอนนี้คนซื้อออปชันจ่ายแพงเกินจริง ถ้าเราเปิดกลยุทธ์ Iron Condor กางปีกเก็บค่าพรีเมียม จะได้เปรียบค่าเสื่อมเวลา (Positive Theta) สุดๆ เลย!"`
          : `"ดูนี่สิ! ค่าความผันผวน (IV) ของ ${target} อยู่ที่เพียง ${(
              feed.impliedVol * 100
            ).toFixed(
              1
            )}% ทำให้ค่าตั๋วออปชันถูกมากเมื่อเทียบกับโอกาสกระชากตัว! ลองเปิด ${
              strat === "LONG_STRADDLE" ? "Long Straddle" : "Bull Call Spread"
            } บน ${target} ตอนนี้ อัตราส่วนกำไรต่อความเสี่ยงคุ้มสุดๆ!"`,
        targetAsset: target,
        recommendedStrategy: strat,
        confidencePct: Math.min(95, 70 + Math.round(aff * 0.35)),
      });
      continue;
    }

    // -------------------------------------------------------------------------
    // 3. RINRADA: PORTFOLIO SHIELD & TAIL-RISK WARNING
    // -------------------------------------------------------------------------
    if (mentor === "RINRADA") {
      // Check if player holds unhedged spot
      const unhedgedSpot = portfolio.spots.find(
        (sp) =>
          !portfolio.options.some(
            (op) =>
              op.asset === sp.asset &&
              op.right === "PUT" &&
              op.side === "LONG" &&
              op.expiryDay > day
          )
      );

      if (unhedgedSpot) {
        const feed = nextMarket.feeds[unhedgedSpot.asset];
        const strat: StrategyTemplateId =
          feed.impliedVol > COMMODITIES[unhedgedSpot.asset].baseAnnualVol * 1.15
            ? "COLLAR"
            : "PROTECTIVE_PUT";
        created.push({
          id: `WSP_RINRADA_${day}_${Math.random().toString(36).slice(2, 6)}`,
          day,
          mentor: "RINRADA",
          kind: "RISK_SHIELD",
          affinityAtTrigger: aff,
          titleTh: `🛡️ คำเตือนเกราะคุ้มกันพอร์ตจากคุณรินรดา (ความสนิท ${aff})`,
          messageTh: `"รินแอบเช็กพอร์ตให้คุณเป็นพิเศษค่ะ! ตอนนี้คุณถือ Spot ${
            unhedgedSpot.asset
          } โดยยังไม่มีประกันขาลง หากเกิดข่าวพลิกผันจะกระทบระดับ High-Water Mark แนะนำใช้ '${
            strat === "COLLAR"
              ? "Zero-Cost Collar (ประหยัดค่าเบี้ยเพราะ IV สูง)"
              : "Protective Put"
          }' ล็อกความเสี่ยงไว้ทันทีนะคะ"`,
          targetAsset: unhedgedSpot.asset,
          recommendedStrategy: strat,
          confidencePct: 94,
        });
      } else {
        // Recommend asymmetric institutional setup on today's headline asset or GOLD
        const topNewsAsset =
          nextMarket.activeNewsToday[0]?.directImpacts[0]?.asset ?? "GOLD";
        created.push({
          id: `WSP_RINRADA_${day}_${Math.random().toString(36).slice(2, 6)}`,
          day,
          mentor: "RINRADA",
          kind: "RISK_SHIELD",
          affinityAtTrigger: aff,
          titleTh: `🛡️ กลยุทธ์คุม Drawdown พิเศษจากคุณรินรดา (ความสนิท ${aff})`,
          messageTh: `"พอร์ตของคุณสะอาดและมีวินัยมากค่ะ! สำหรับรอบวันนี้ใน ${topNewsAsset} หากต้องการเข้าทำกำไรโดยไม่ให้ Max Drawdown ขยับเกิน 2% ของพอร์ต รินแนะนำใช้โครงสร้าง Collar หรือ Protective Put คู่สินทรัพย์หลักนะคะ"`,
          targetAsset: topNewsAsset,
          recommendedStrategy: "COLLAR",
          confidencePct: Math.min(95, 72 + Math.round(aff * 0.3)),
        });
      }
    }
  }

  return { newWhispers: created, updatedMarket: nextMarket };
}

export interface CampaignEndingEvaluation {
  rank: "S+" | "S" | "A" | "B" | "C" | "D";
  titleTh: string;
  badgeColor: string;
  topMentor: MentorId;
  mentorMessageTh: string;
  institutionalFeedbackTh: string;
}

export function evaluate50DayEnding(params: {
  totalReturnPct: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  story: StoryState;
}): CampaignEndingEvaluation {
  const { totalReturnPct, maxDrawdownPct, sharpeRatio, story } = params;

  const entries = Object.entries(story.affinities) as Array<[MentorId, number]>;
  entries.sort((a, b) => b[1] - a[1]);
  const topMentor = entries[0][0];

  let rank: CampaignEndingEvaluation["rank"] = "C";
  let titleTh = "Junior Execution Analyst (นักวิเคราะห์ปฏิบัติการ)";
  let badgeColor = "#00D4FF";

  if (totalReturnPct >= 28 && maxDrawdownPct <= 10 && sharpeRatio >= 1.6) {
    rank = "S+";
    titleTh =
      "Managing Partner of Global Volatility (หุ้นส่วนบริหารกองทุนระดับตำนาน)";
    badgeColor = "#FF9900";
  } else if (totalReturnPct >= 15 && maxDrawdownPct <= 14) {
    rank = "S";
    titleTh = "Senior Hedge Fund Portfolio Manager (ผู้จัดการกองทุนอาวุโส)";
    badgeColor = "#00E676";
  } else if (totalReturnPct >= 5 && maxDrawdownPct <= 20) {
    rank = "A";
    titleTh = "Institutional Derivatives Trader (เทรดเดอร์อนุพันธ์สถาบัน)";
    badgeColor = "#00D4FF";
  } else if (totalReturnPct >= -5 && maxDrawdownPct <= 28) {
    rank = "B";
    titleTh = "Associate Risk & Macro Strategist (นักกลยุทธ์ผู้ช่วยประคองทุน)";
    badgeColor = "#A78BFA";
  } else if (totalReturnPct > -30) {
    rank = "C";
    titleTh = "Probationary Desk Trainee (เทรดเดอร์ทดลองงานต่อ)";
    badgeColor = "#FBBF24";
  } else {
    rank = "D";
    titleTh = "Risk Desk Liquidation (พอร์ตเสียหายเกินเกณฑ์ความเสี่ยง)";
    badgeColor = "#FF3B5C";
  }

  const mentorEpilogues: Record<MentorId, string> = {
    RINRADA:
      rank === "D" || rank === "C"
        ? "รินรดา (CRO): แม้รอบนี้พอร์ตจะบอบช้ำ แต่การที่คุณได้เห็นพิษสงของ Drawdown ในสนามจำลองคือบทเรียนที่ล้ำค่าที่สุด รอบหน้าอย่าลืมใช้ Protective Put และ Collar ล้อมกรอบความเสี่ยงนะคะ!"
        : `รินรดา (CRO): ภูมิใจในตัวคุณมากค่ะ! คุณพิสูจน์ให้คณะกรรมการเห็นแล้วว่าการควบคุม Max Drawdown ไว้ที่ ${maxDrawdownPct.toFixed(
            2
          )}% คือกุญแจสำคัญที่ทำให้พอร์ตเติบโตอย่างยั่งยืน ยินดีต้อนรับสู่ตำแหน่งถาวรของ Alpha-9 ค่ะ!`,
    MARCUS:
      rank === "D" || rank === "C"
        ? "มาร์คัส (Macro): ตลาดโภคภัณฑ์โลกโหดหินเสมอสหาย! ลองสังเกตความเชื่อมโยงระหว่างพลังงานกับธัญพืชให้แม่นขึ้น แล้วลดเลเวอเรจลง นายกลับมาชนะได้แน่นอน!"
        : `มาร์คัส (Macro): ยอดเยี่ยมไร้เทียมทาน! การอ่านข่าวลูกโซ่และจัดทัพข้ามตลาด 10 สินค้าของนายสร้างผลตอบแทน ${
            totalReturnPct >= 0 ? "+" : ""
          }${totalReturnPct.toFixed(2)}% ได้อย่างน่าทึ่ง โต๊ะเทรดมหภาคพร้อมเปิดรับนายเสมอ!`,
    SORA:
      rank === "D" || rank === "C"
        ? "โซระ (Quant): สมการออปชันต้องอาศัยการฝึกฝน! ลองใช้ Bull Call Spread และ Iron Condor แทนการถือขาเดียวในรอบหน้านะ รับรองว่าค่า Sharpe พุ่งกระฉูดแน่นอน!"
        : `โซระ (Quant): สุโก้ย!! ค่า Sharpe Ratio ${sharpeRatio.toFixed(
            2
          )} ของคุณสวยงามราวกับงานศิลปะทางคณิตศาสตร์เลย! มาสร้างโมเดลกองทุน Volatility รุ่นถัดไปด้วยกันเถอะ!`,
  };

  const institutionalFeedbackTh =
    maxDrawdownPct <= 10
      ? "วินัยการบริหารความเสี่ยงระดับยอดเยี่ยม (Institutional Grade Drawdown Control < 10%)"
      : maxDrawdownPct <= 20
      ? "การควบคุมความเสี่ยงอยู่ในเกณฑ์มาตรฐานกองทุน (Moderate Drawdown 10%–20%)"
      : "ความผันผวนของพอร์ตสูงเกินเกณฑ์มาตรฐาน ควรเพิ่มสัดส่วนการใช้ Option ป้องกันขาลง (Protective Put / Spread)";

  return {
    rank,
    titleTh,
    badgeColor,
    topMentor,
    mentorMessageTh: mentorEpilogues[topMentor],
    institutionalFeedbackTh,
  };
}
