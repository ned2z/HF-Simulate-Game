import { HydratedSessionPayload } from "@/game-engine/session-service";
import { COMMODITIES } from "@/trade-system/commodities";
import { evaluateOptionMark } from "@/trade-system/hedge-fund-metrics";
import { STRATEGY_GUIDELINES } from "@/trade-system/strategy-guidelines";
import {
  CommodityCode,
  MarketSystemState,
  PortfolioState,
  StrategyTemplateId,
  TradeOrderPayload,
} from "@/trade-system/types";

export interface BootcampDayCurriculum {
  day: number;
  badgeTh: string;
  titleTh: string;
  goalTh: string;
  coreConceptTh: string;
  phaseChecklist: {
    PRE_OPEN: string;
    MARKET_OPEN: string;
    POST_CLOSE: string;
  };
}

export const BOOTCAMP_5DAY_CURRICULUM: Record<number, BootcampDayCurriculum> = {
  1: {
    day: 1,
    badgeTh: "บทเรียนวันที่ 1 / 5 • พื้นฐานการอ่านข่าวสู่การเปิดออเดอร์แรก",
    titleTh: "อ่านข่าวเศรษฐกิจ → สำรวจความน่าจะเป็น → เลือก Buy หรือ Set Strategy",
    goalTh:
      "วิเคราะห์ข่าวเช้าวันแรก ดูว่าสินค้าตัวไหนได้ประโยชน์/เสียประโยชน์ แล้วลองเปิดกลยุทธ์แรกโดยจำกัดความเสี่ยง",
    coreConceptTh:
      "ในโลกจริง เราไม่เดากราฟลอยๆ! เมื่อเห็นข่าวกระทบอุปทานหรือดอกเบี้ย ให้ดูว่าข่าวดันราคาขึ้น (Bullish) หรือกดราคาลง (Bearish) หากต้องการความปลอดภัยสูงสุด ให้ใช้ 'Set Strategy' (เช่น Bull Call Spread / Bear Put Spread / Protective Put) เพราะขาดทุนสูงสุดถูกล็อกไว้ชัดเจนตั้งแต่วินาทีแรก!",
    phaseChecklist: {
      PRE_OPEN:
        "1) อ่านการ์ดวิเคราะห์ข่าวด้านล่าง 2) กดปุ่ม Set Strategy หรือ Buy ตามคำแนะนำโค้ช 3) กดปุ่มสีส้มขวาบนเพื่อเข้าสู่ช่วง 'ตลาดเปิดทำการ'",
      MARKET_OPEN:
        "เช็กข่าวด่วนระหว่างวันเพิ่มเติม! สามารถเปิดกลยุทธ์เพิ่มในสินค้าที่มีข่าวใหม่ หรือกด 'ปิดตลาด & สรุปผล' เพื่อดูผลลัพธ์ของข่าว!",
      POST_CLOSE:
        "ดูใบสรุปผลหลังตลาดปิด! สังเกตว่าข่าววันนี้ส่งผลต่อราคาปิดจริงอย่างไร แล้วกดเริ่ม Day 2",
    },
  },
  2: {
    day: 2,
    badgeTh: "บทเรียนวันที่ 2 / 5 • วินัยการทำ Take Profit และ Cut Loss",
    titleTh: "ตรวจพอร์ตหลังข้ามวัน: เมื่อไหร่ควรล็อกกำไร (TP) หรือตัดขาดทุน (SL)?",
    goalTh:
      "ทบทวนออเดอร์ที่เปิดไว้จากเมื่อวาน เทียบกับข่าวใหม่วันนี้ เพื่อตัดสินใจ Take Profit, Cut Loss หรือถือรันต่อ",
    coreConceptTh:
      "มือใหม่มักเปิดออเดอร์เก่งแต่ปิดไม่เป็น! กฎเหล็กของกองทุน Hedge Fund คือ: (1) เมื่อข่าวรับรู้ในราคาจนได้กำไรตามเป้าแล้ว ให้รู้จัก 'Take Profit (ขายล็อกกำไร)' (2) หากมีข่าวใหม่พลิกผันสวนทางกับสถานะเดิม ให้รีบ 'Cut Loss (ตัดขาดทุน)' ทันทีเพื่อรักษาเงินต้น!",
    phaseChecklist: {
      PRE_OPEN:
        "ดูหมวด 'ตรวจสุขภาพออเดอร์ในพอร์ต' ด้านล่างก่อน! หากโค้ชขึ้นป้ายสีเขียว Take Profit หรือสีแดง Cut Loss ให้กดจัดการก่อนรับศึกข่าวใหม่ของ Day 2",
      MARKET_OPEN:
        "เปิดกลยุทธ์ดักข่าวด่วนรอบบ่าย หรือกดปุ่ม 'Order Info' ในพอร์ตเพื่อจำลองดูว่าถ้าราคาวิ่งต่อจะได้กำไรเท่าไหร่",
      POST_CLOSE:
        "ตรวจสอบค่า Max Drawdown ของพอร์ตคุณหลังจบวันที่ 2 แล้วไปต่อ Day 3!",
    },
  },
  3: {
    day: 3,
    badgeTh: "บทเรียนวันที่ 3 / 5 • การสำรวจค่าความผันผวน (IV) และการเลือกอาวุธ",
    titleTh: "เปรียบเทียบ Spot vs Perp vs Option Strategy ให้เหมาะกับความแรงข่าว",
    goalTh:
      "ฝึกดูกรอบการแกว่งตัวคาดการณ์ (Expected Move) และเลือกกลยุทธ์ที่ชนะทั้งทิศทางและความผันผวน",
    coreConceptTh:
      "เวลาข่าวรุนแรงระดับ CRITICAL ค่าความผันผวน (IV%) จะพุ่งสูงมาก หากไม่แน่ใจว่าจะพุ่งขึ้นหรือทุบลง การใช้ 'Long Straddle' จะทำกำไรได้ทั้งสองฝั่ง! แต่ถ้ามั่นใจทิศทางและไม่อยากจ่ายค่าตั๋วแพง ให้ใช้ 'Bull Call Spread' หรือ 'Bear Put Spread'",
    phaseChecklist: {
      PRE_OPEN:
        "สังเกตแถบ 'ความน่าจะเป็น & กรอบราคาคาดการณ์' ในการ์ดข่าววันนี้ แล้วเลือกอาวุธที่โค้ชชี้เป้า",
      MARKET_OPEN:
        "หากมีออเดอร์เก่าที่ได้กำไรก้อนโตแล้ว สามารถกด Take Profit ล็อกเงินสดเข้าพอร์ตได้เลย",
      POST_CLOSE:
        "สรุปผลครึ่งทางของการฝึกเข้มข้น! สังเกตความต่างของกำไรจาก Option เทียบกับ Spot",
    },
  },
  4: {
    day: 4,
    badgeTh: "บทเรียนวันที่ 4 / 5 • ข่าวลูกโซ่ต่อเนื่อง & การกางเกราะ Collar",
    titleTh: "อ่านผลกระทบข้ามตลาด 10 สินค้า & ปกป้องพอร์ตไม่ให้กำไรหดหาย",
    goalTh:
      "จับจังหวะข่าวลูกโซ่ (Event Chains) และใช้ Protective Put / Collar ป้องกันความเสี่ยงสินทรัพย์หลัก",
    coreConceptTh:
      "เหตุการณ์โลกจริงมักมาเป็นลูกโซ่ 2–3 ขั้น (เช่น วิกฤตช่องแคบเดินเรือ -> ประกันภัยระงับ -> บรรลุข้อตกลงเปิดทาง) ตอนวิกฤตคลี่คลายราคาจะกลับตัวเร็วมาก! การล็อกกำไรขาขึ้นหรือกาง Collar จึงช่วยให้พอร์ตไม่คืนกำไรกลับไปให้ตลาด",
    phaseChecklist: {
      PRE_OPEN:
        "เช็กว่าวันนี้มีข่าวภาคต่อ (Chain Step 2 หรือ 3) หรือคำใบ้จากพี่เลี้ยงหรือไม่ แล้ววางกลยุทธ์ดักทาง",
      MARKET_OPEN:
        "ตรวจสอบ Net Delta รวมของพอร์ตไม่ให้เอียงข้างเดียวมากเกินไปก่อนปิดตลาด",
      POST_CLOSE:
        "ทบทวนผลการควบคุมความเสี่ยงของพอร์ตเตรียมเข้าสู่วันสอบใหญ่ Day 5!",
    },
  },
  5: {
    day: 5,
    badgeTh: "บทเรียนวันที่ 5 / 5 • สอบภาคสนามผู้จัดการกองทุน Hedge Fund",
    titleTh: "บริหารพอร์ตครบวงจร: Take Profit + Cut Loss + Set Strategy + พัฒนาทักษะ",
    goalTh:
      "จบหลักสูตร 5 วันแรกด้วยพอร์ตที่ควบคุมความเสี่ยงอย่างมีวินัย พร้อมก้าวสู่การบริหารเต็มรูปแบบถึง Day 50!",
    coreConceptTh:
      "วันนี้คุณจะได้ใช้ครบทุกทักษะ: (1) เคลียร์สถานะเก่าที่ถึงจุด Take Profit / Cut Loss (2) เปิดกลยุทธ์ใหม่ตามความน่าจะเป็นของข่าว (3) แวะพูดคุยกับพี่เลี้ยงเพื่อเพิ่มค่า Affinity รับคำใบ้เหตุการณ์ล่วงหน้าในวันถัดๆ ไป!",
    phaseChecklist: {
      PRE_OPEN:
        "จัดการปรับสมดุลพอร์ตยามเช้า และอย่าลืมแวะเมนู 'พี่เลี้ยง & พัฒนาตน' เพื่อเก็บค่าพลังประจำวัน!",
      MARKET_OPEN:
        "ตรวจสอบความพร้อมครั้งสุดท้ายของออเดอร์ทั้งหมดก่อนกดปิดตลาด Day 5",
      POST_CLOSE:
        "ยินดีด้วย! คุณจบหลักสูตรเข้มข้น 5 วันแรกแล้ว (ยังสามารถเปิดใช้ปุ่ม 'โค้ชสอนเล่น' ช่วยวิเคราะห์ต่อใน Day 6–50 ได้ตลอดเวลา!)",
    },
  },
};

export type TacticalActionKind =
  | "BUY"
  | "SELL"
  | "SET_STRATEGY"
  | "TAKE_PROFIT"
  | "CUT_LOSS"
  | "HOLD";

export interface ExistingPositionTacticalCard {
  id: string;
  asset: CommodityCode;
  positionTitleTh: string;
  openedDay: number;
  entryPriceLabel: string;
  currentPriceLabel: string;
  unrealizedPnlUsd: number;
  unrealizedPnlPct: number;
  recommendedAction: "TAKE_PROFIT" | "CUT_LOSS" | "SET_STRATEGY" | "HOLD";
  actionBadgeTh: string;
  badgeColor: string;
  explanationTh: string;
  suggestedOrder?: TradeOrderPayload;
  suggestedButtonLabelTh?: string;
}

export interface NewsOpportunityTacticalCard {
  eventId: string;
  terminalCode: string;
  headlineTh: string;
  severity: string;
  asset: CommodityCode;
  spotPrice: number;
  impliedVolPct: number;
  expectedRange5d: [number, number];
  bullishProbPct: number;
  bearishProbPct: number;
  neutralProbPct: number;
  primaryVerdictKind: "BUY" | "SELL" | "SET_STRATEGY";
  verdictHeadlineTh: string;
  whyExplanationTh: string;
  strategyOption: {
    templateId: StrategyTemplateId;
    nameTh: string;
    code: string;
    reasonTh: string;
    order: TradeOrderPayload;
  };
  directOption: {
    actionKind: "BUY" | "SELL";
    labelTh: string;
    reasonTh: string;
    order: TradeOrderPayload;
  };
}

export interface TacticalCoachReport {
  curriculum: BootcampDayCurriculum | null;
  portfolioReviews: ExistingPositionTacticalCard[];
  newsOpportunities: NewsOpportunityTacticalCard[];
  summaryHeadlineTh: string;
}

/**
 * Analyzes current prices, implied volatility, probability distributions, active news,
 * and open portfolio positions to advise exact BUY / SELL / SET STRATEGY / TAKE PROFIT / CUT LOSS actions!
 */
export function buildTacticalCoachReport(
  session: HydratedSessionPayload
): TacticalCoachReport {
  const { currentDay, market, portfolio } = session;
  const curriculum = BOOTCAMP_5DAY_CURRICULUM[currentDay] ?? null;

  // Map today's net news impulse per asset
  const todayAssetDrift: Partial<Record<CommodityCode, number>> = {};
  for (const n of market.activeNewsToday) {
    if (n.resolvedAtClose) continue;
    for (const imp of n.directImpacts) {
      todayAssetDrift[imp.asset] =
        (todayAssetDrift[imp.asset] ?? 0) + imp.priceDriftPct;
    }
  }

  // ---------------------------------------------------------------------------
  // 1. SCAN EXISTING PORTFOLIO POSITIONS FOR TAKE PROFIT / CUT LOSS / HEDGE
  // ---------------------------------------------------------------------------
  const portfolioReviews: ExistingPositionTacticalCard[] = [];

  // Group strategy positions by strategyGroupId first
  const seenGroupIds = new Set<string>();
  for (const op of portfolio.options) {
    if (op.strategyGroupId) {
      if (seenGroupIds.has(op.strategyGroupId)) continue;
      seenGroupIds.add(op.strategyGroupId);

      const grpOpts = portfolio.options.filter(
        (x) => x.strategyGroupId === op.strategyGroupId
      );
      const grpSpots = portfolio.spots.filter(
        (x) => x.strategyGroupId === op.strategyGroupId
      );
      const curSpot = market.feeds[op.asset].spotPrice;
      const entrySpot = op.entryUnderlyingPrice ?? curSpot;

      let uPnl = 0;
      let committed = 0;
      let netDelta = 0;
      let minDte = 99;

      for (const s of grpSpots) {
        uPnl += (curSpot - s.avgEntryPrice) * s.quantity;
        committed += s.avgEntryPrice * s.quantity;
        netDelta += s.quantity;
      }
      for (const o of grpOpts) {
        const ev = evaluateOptionMark(o, market, currentDay);
        uPnl += ev.unrealizedPnl;
        committed +=
          o.side === "LONG"
            ? o.entryPremium * o.quantity
            : o.collateralLockedUsd;
        netDelta += ev.delta;
        minDte = Math.min(minDte, ev.dte);
      }

      const roiPct = (uPnl / Math.max(1, committed)) * 100;
      const drift = todayAssetDrift[op.asset] ?? 0;
      const newsConflicts =
        (netDelta > 0.15 && drift <= -2.2) ||
        (netDelta < -0.15 && drift >= 2.2);

      let recAction: ExistingPositionTacticalCard["recommendedAction"] = "HOLD";
      let badgeTh = "⏳ HOLD • ถือรันตามกลยุทธ์";
      let badgeColor = "#00D4FF";
      let explain = `ราคา ${op.asset} อยู่ที่ $${curSpot.toFixed(
        2
      )} (เปิดที่ $${entrySpot.toFixed(
        2
      )}) โครงสร้างจำกัดความเสี่ยงยังทำงานได้ดีและเหลืออายุสัญญา ${minDte} วัน`;
      let suggestedOrder: TradeOrderPayload | undefined;
      let btnLabel: string | undefined;

      if (uPnl >= 18 && (roiPct >= 18 || minDte <= 3 || newsConflicts)) {
        recAction = "TAKE_PROFIT";
        badgeTh = "💰 แนะนำ: TAKE PROFIT (ขายล็อกกำไรเข้าพอร์ต!)";
        badgeColor = "#00E676";
        explain = newsConflicts
          ? `ชุดกลยุทธ์นี้มีกำไรสะสม +$${uPnl.toFixed(
              2
            )} (+${roiPct.toFixed(
              1
            )}%) และข่าวใหม่วันนี้เริ่มส่งสัญญาณสวนทาง! แนะนำกด Take Profit เก็บกำไรเข้าพอร์ตทันที`
          : `กำไรพุ่งขึ้นมาถึง +$${uPnl.toFixed(
              2
            )} (+${roiPct.toFixed(
              1
            )}%) ตามเป้าหมายแล้ว! การล็อกกำไรก่อนค่าเสื่อมเวลา (Theta) กัดกินในช่วงท้ายเป็นวินัยชั้นยอด`;
        suggestedOrder = {
          orderType: "STRATEGY_CLOSE",
          strategyGroupId: op.strategyGroupId,
          keepSpotLeg: false,
        };
        btnLabel = `กด Take Profit ล็อกกำไร +$${uPnl.toFixed(1)} ทันที`;
      } else if (uPnl < -12 && newsConflicts) {
        recAction = "CUT_LOSS";
        badgeTh = "✂️ แนะนำ: CUT LOSS (ตัดขาดทุนเพราะข่าวพลิกทิศ!)";
        badgeColor = "#FF4766";
        explain = `ข่าวประจำวันนี้กดดัน ${op.asset} สวนทางกับกลยุทธ์ที่คุณถืออยู่ แนะนำตัดขาดทุนแต่เนิ่นๆ ($${uPnl.toFixed(
          2
        )}) เพื่อนำเงินทุนไปสลับเข้าฝั่งที่ได้เปรียบตามข่าวใหม่!`;
        suggestedOrder = {
          orderType: "STRATEGY_CLOSE",
          strategyGroupId: op.strategyGroupId,
          keepSpotLeg: false,
        };
        btnLabel = `กด Cut Loss ($${uPnl.toFixed(1)}) เพื่อปรับพอร์ต`;
      }

      portfolioReviews.push({
        id: op.strategyGroupId,
        asset: op.asset,
        positionTitleTh: op.strategyNameTh || `ชุดกลยุทธ์ ${op.strategyTag}`,
        openedDay: op.openedDay,
        entryPriceLabel: `Spot เปิด $${entrySpot.toFixed(1)}`,
        currentPriceLabel: `ปัจจุบัน $${curSpot.toFixed(1)}`,
        unrealizedPnlUsd: uPnl,
        unrealizedPnlPct: roiPct,
        recommendedAction: recAction,
        actionBadgeTh: badgeTh,
        badgeColor,
        explanationTh: explain,
        suggestedOrder,
        suggestedButtonLabelTh: btnLabel,
      });
    }
  }

  // Check ungrouped Spot positions
  for (const sp of portfolio.spots) {
    if (sp.strategyGroupId) continue;
    const curSpot = market.feeds[sp.asset].spotPrice;
    const uPnl = (curSpot - sp.avgEntryPrice) * sp.quantity;
    const roiPct = ((curSpot - sp.avgEntryPrice) / sp.avgEntryPrice) * 100;
    const drift = todayAssetDrift[sp.asset] ?? 0;

    const hasPutHedge = portfolio.options.some(
      (o) =>
        o.asset === sp.asset &&
        o.right === "PUT" &&
        o.side === "LONG" &&
        o.expiryDay > currentDay
    );

    if (roiPct >= 5.5) {
      portfolioReviews.push({
        id: sp.id,
        asset: sp.asset,
        positionTitleTh: `Spot ${sp.asset} × ${sp.quantity} หน่วย`,
        openedDay: sp.openedDay,
        entryPriceLabel: `$${sp.avgEntryPrice.toFixed(2)}`,
        currentPriceLabel: `$${curSpot.toFixed(2)}`,
        unrealizedPnlUsd: uPnl,
        unrealizedPnlPct: roiPct,
        recommendedAction: "TAKE_PROFIT",
        actionBadgeTh: "💰 แนะนำ: TAKE PROFIT หรือทำ Collar ล็อกกำไร",
        badgeColor: "#00E676",
        explanationTh: `Spot ${sp.asset} ปรับขึ้นทำกำไร +$${uPnl.toFixed(
          2
        )} (+${roiPct.toFixed(
          1
        )}%) คุณสามารถขายทำกำไรเก็บเงินสด หรือผูกกลยุทธ์ Collar เพื่อล็อกกำไรได้!`,
        suggestedOrder: {
          orderType: "SPOT",
          asset: sp.asset,
          side: "SELL",
          quantity: sp.quantity,
          positionId: sp.id,
        },
        suggestedButtonLabelTh: `ขายทำกำไร Spot (+$${uPnl.toFixed(1)})`,
      });
    } else if (drift <= -2.5 && uPnl < 0) {
      portfolioReviews.push({
        id: sp.id,
        asset: sp.asset,
        positionTitleTh: `Spot ${sp.asset} × ${sp.quantity} หน่วย`,
        openedDay: sp.openedDay,
        entryPriceLabel: `$${sp.avgEntryPrice.toFixed(2)}`,
        currentPriceLabel: `$${curSpot.toFixed(2)}`,
        unrealizedPnlUsd: uPnl,
        unrealizedPnlPct: roiPct,
        recommendedAction: "CUT_LOSS",
        actionBadgeTh: "✂️ แนะนำ: CUT LOSS ขายหนีข่าวลบวันนี้!",
        badgeColor: "#FF4766",
        explanationTh: `มีข่าวลบกดดัน ${sp.asset} โดยตรงและยังไม่มี Put ป้องกัน แนะนำขายตัดขาดทุนระยะสั้น ($${uPnl.toFixed(
          2
        )}) เพื่อไม่ให้พอร์ตติดดอยลึก`,
        suggestedOrder: {
          orderType: "SPOT",
          asset: sp.asset,
          side: "SELL",
          quantity: sp.quantity,
          positionId: sp.id,
        },
        suggestedButtonLabelTh: `กด Cut Loss ขาย Spot ($${uPnl.toFixed(1)})`,
      });
    } else if (!hasPutHedge) {
      portfolioReviews.push({
        id: sp.id,
        asset: sp.asset,
        positionTitleTh: `Spot ${sp.asset} × ${sp.quantity} หน่วย (ยังไม่มีเกราะประกัน)`,
        openedDay: sp.openedDay,
        entryPriceLabel: `$${sp.avgEntryPrice.toFixed(2)}`,
        currentPriceLabel: `$${curSpot.toFixed(2)}`,
        unrealizedPnlUsd: uPnl,
        unrealizedPnlPct: roiPct,
        recommendedAction: "SET_STRATEGY",
        actionBadgeTh: "🛡️ แนะนำ: SET STRATEGY (ผูกเกราะ Protective Put)",
        badgeColor: "#FF9900",
        explanationTh: `คุณถือ Spot ${sp.asset} แบบเปิดหน้าความเสี่ยง 100% ลองกดผูกกลยุทธ์ Protective Put เพื่อจำกัดขาดทุนสูงสุดหากเกิดข่าวร้ายกะทันหัน!`,
        suggestedOrder: {
          orderType: "STRATEGY_TEMPLATE",
          templateId: "PROTECTIVE_PUT",
          asset: sp.asset,
          quantity: sp.quantity,
          daysToExpiry: 10,
        },
        suggestedButtonLabelTh: `ผูกเกราะ Protective Put ให้ ${sp.asset}`,
      });
    }
  }

  // Check Perps
  for (const pp of portfolio.perps) {
    const curSpot = market.feeds[pp.asset].spotPrice;
    const dir = pp.side === "LONG" ? 1 : -1;
    const uPnl = dir * (curSpot - pp.entryPrice) * pp.quantity;
    const roiPct = (uPnl / Math.max(1, pp.marginUsd)) * 100;
    const drift = todayAssetDrift[pp.asset] ?? 0;
    const conflicts =
      (pp.side === "LONG" && drift <= -2) ||
      (pp.side === "SHORT" && drift >= 2);

    if (roiPct >= 18) {
      portfolioReviews.push({
        id: pp.id,
        asset: pp.asset,
        positionTitleTh: `${pp.side} PERP ${pp.asset} (${pp.leverage}x)`,
        openedDay: pp.openedDay,
        entryPriceLabel: `$${pp.entryPrice.toFixed(2)}`,
        currentPriceLabel: `$${curSpot.toFixed(2)}`,
        unrealizedPnlUsd: uPnl,
        unrealizedPnlPct: roiPct,
        recommendedAction: "TAKE_PROFIT",
        actionBadgeTh: "💰 แนะนำ: TAKE PROFIT ปิดสัญญา Perp เก็บกำไร!",
        badgeColor: "#00E676",
        explanationTh: `สัญญา Perp บวกถึง +${roiPct.toFixed(
          1
        )}% ของเงินประกัน! ไม่ควรปล่อยทิ้งไว้ข้ามหลายวันเพราะมีต้นทุน Funding Rate และความเสี่ยงราคาสวิงกลับ`,
        suggestedOrder: { orderType: "PERP_CLOSE", positionId: pp.id },
        suggestedButtonLabelTh: `ปิด Perp ล็อกกำไร +$${uPnl.toFixed(1)}`,
      });
    } else if (roiPct <= -15 || conflicts) {
      portfolioReviews.push({
        id: pp.id,
        asset: pp.asset,
        positionTitleTh: `${pp.side} PERP ${pp.asset} (${pp.leverage}x)`,
        openedDay: pp.openedDay,
        entryPriceLabel: `$${pp.entryPrice.toFixed(2)}`,
        currentPriceLabel: `$${curSpot.toFixed(2)}`,
        unrealizedPnlUsd: uPnl,
        unrealizedPnlPct: roiPct,
        recommendedAction: "CUT_LOSS",
        actionBadgeTh: "✂️ แนะนำ: CUT LOSS ก่อนแตะจุดล้างพอร์ต!",
        badgeColor: "#FF4766",
        explanationTh: `ราคาเคลื่อนไหวกดดันสถานะ Perp ของคุณ (จุดล้างพอร์ตอยู่ที่ $${pp.liquidationPrice.toFixed(
          2
        )}) ตัดขาดทุนตอนนี้ยังรักษาเงินประกันส่วนใหญ่ไว้ได้!`,
        suggestedOrder: { orderType: "PERP_CLOSE", positionId: pp.id },
        suggestedButtonLabelTh: `กด Cut Loss ปิด Perp ทันที`,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 2. SCAN TODAY'S NEWS EVENTS -> COMPUTE PRICE PROBABILITY & EXACT ACTIONS
  // ---------------------------------------------------------------------------
  const newsOpportunities: NewsOpportunityTacticalCard[] = [];

  for (const news of market.activeNewsToday) {
    if (news.directImpacts.length === 0) continue;
    const mainImp = news.directImpacts[0];
    const asset = mainImp.asset;
    const spec = COMMODITIES[asset];
    const feed = market.feeds[asset];
    const spot = feed.spotPrice;
    const iv = feed.impliedVol;

    // 5-Day 1-Standard-Deviation Expected Price Range
    const fiveDaySigma = iv * Math.sqrt(5 / 252);
    const low5d = Number((spot * (1 - fiveDaySigma)).toFixed(2));
    const high5d = Number((spot * (1 + fiveDaySigma)).toFixed(2));

    // Estimate directional probabilities from fundamental drift vs daily volatility
    const drift = mainImp.priceDriftPct;
    let bullProb = 34;
    let bearProb = 34;
    let neutralProb = 32;

    if (drift >= 4.0) {
      bullProb = 78;
      neutralProb = 13;
      bearProb = 9;
    } else if (drift >= 1.8) {
      bullProb = 67;
      neutralProb = 20;
      bearProb = 13;
    } else if (drift <= -4.0) {
      bearProb = 78;
      neutralProb = 13;
      bullProb = 9;
    } else if (drift <= -1.8) {
      bearProb = 67;
      neutralProb = 20;
      bullProb = 13;
    } else if (Math.abs(mainImp.ivShiftPct) >= 0.08) {
      // High two-way volatility event
      bullProb = 45;
      bearProb = 45;
      neutralProb = 10;
    } else {
      neutralProb = 58;
      bullProb = 21;
      bearProb = 21;
    }

    // Determine recommended unit size (~$1,000 - $1,500 notional so risk is bite-sized ~1.5% of $100k fund!)
    const recQty = Math.max(1, Math.round(1200 / spot));

    // Recommended Option Strategy
    let stratId: StrategyTemplateId =
      news.recommendedStrategyId ??
      (drift >= 1.8
        ? "BULL_CALL_SPREAD"
        : drift <= -1.8
        ? "BEAR_PUT_SPREAD"
        : Math.abs(mainImp.ivShiftPct) >= 0.07
        ? "LONG_STRADDLE"
        : "IRON_CONDOR");

    const stratGuide = STRATEGY_GUIDELINES[stratId];

    // Direct Buy / Sell alternative
    const isBull = drift >= 0;
    const existingSpotHeld = portfolio.spots
      .filter((s) => s.asset === asset)
      .reduce((sum, s) => sum + s.quantity, 0);

    const directOrder: TradeOrderPayload = isBull
      ? {
          orderType: "SPOT",
          asset,
          side: "BUY",
          quantity: recQty,
        }
      : existingSpotHeld >= 1
      ? {
          orderType: "SPOT",
          asset,
          side: "SELL",
          quantity: existingSpotHeld,
        }
      : {
          orderType: "PERP_OPEN",
          asset,
          side: "SHORT",
          quantity: recQty,
          leverage: 2,
        };

    const directLabelTh = isBull
      ? `🟢 BUY SPOT ${asset} × ${recQty} หน่วย (~$${(spot * recQty).toFixed(0)})`
      : existingSpotHeld >= 1
      ? `🔴 SELL SPOT ${asset} ที่มีอยู่ (${existingSpotHeld} หน่วย)`
      : `🔴 SHORT PERP ${asset} (2x เลเวอเรจต่ำ) × ${recQty} หน่วย`;

    const directReasonTh = isBull
      ? "ซื้อสินทรัพย์จริงถือรับขาขึ้น ไม่มีวันหมดอายุและไม่มีจุดบังคับล้างพอร์ต (แต่ใช้เงินสดเต็มจำนวน)"
      : existingSpotHeld >= 1
      ? "ขายสินทรัพย์ที่ถืออยู่ออกมาก่อนที่ข่าวลบจะกดราคาปิดตลาดเย็นนี้"
      : "เก็งกำไรขาลงรับข่าวลบด้วยเลเวอเรจต่ำ 2x (ต้องคอยระวังจุด Cut Loss หากข่าวพลิก)";

    const verdictHeadlineTh =
      Math.abs(drift) < 1.2 && Math.abs(mainImp.ivShiftPct) < 0.05
        ? `ตลาด ${asset} มีแนวโน้มแกว่งในกรอบ → แนะนำ SET STRATEGY [${stratGuide.code}] เก็บค่าเวลา`
        : isBull
        ? `ข่าวหนุน ${asset} ขาขึ้นเด่นชัด (โอกาสขึ้น ${bullProb}%) → แนะนำ BUY หรือ SET STRATEGY [${stratGuide.code}]`
        : `ข่าวกดดัน ${asset} ขาลงเด่นชัด (โอกาสลง ${bearProb}%) → แนะนำ SELL/SHORT หรือ SET STRATEGY [${stratGuide.code}]`;

    newsOpportunities.push({
      eventId: news.eventId,
      terminalCode: news.terminalCode,
      headlineTh: news.headlineTh,
      severity: news.severity,
      asset,
      spotPrice: spot,
      impliedVolPct: Number((iv * 100).toFixed(1)),
      expectedRange5d: [low5d, high5d],
      bullishProbPct: bullProb,
      bearishProbPct: bearProb,
      neutralProbPct: neutralProb,
      primaryVerdictKind: "SET_STRATEGY",
      verdictHeadlineTh,
      whyExplanationTh: `สาเหตุ: ${mainImp.rationaleTh} (${spec.nameTh}) — ${news.educationalHintTh}`,
      strategyOption: {
        templateId: stratId,
        nameTh: stratGuide.nameTh,
        code: stratGuide.code,
        reasonTh: `จำกัดเพดานขาดทุนสูงสุดชัดเจน (${stratGuide.badgeTh}) เหมาะมากสำหรับการเทรดตามข่าวโดยไม่ต้องกลัวพอร์ตพัง!`,
        order: {
          orderType: "STRATEGY_TEMPLATE",
          templateId: stratId,
          asset,
          quantity: recQty,
          daysToExpiry: 10,
        },
      },
      directOption: {
        actionKind: isBull ? "BUY" : "SELL",
        labelTh: directLabelTh,
        reasonTh: directReasonTh,
        order: directOrder,
      },
    });
  }

  const summaryHeadlineTh =
    portfolioReviews.some(
      (r) =>
        r.recommendedAction === "TAKE_PROFIT" ||
        r.recommendedAction === "CUT_LOSS"
    )
      ? "แจ้งเตือนสำคัญ: มีออเดอร์ในพอร์ตที่ถึงจังหวะควร Take Profit หรือ Cut Loss ก่อนรับข่าวใหม่!"
      : newsOpportunities.length > 0
      ? `โค้ชสแกนพบโอกาสลงทุน ${newsOpportunities.length} เหตุการณ์จากข่าวประจำวัน พร้อมคำนวณความน่าจะเป็นให้แล้ว!`
      : "ตลาดอยู่ในช่วงสรุปผล สามารถตรวจสุขภาพพอร์ตและก้าวสู่วันถัดไปได้เลย";

  return {
    curriculum,
    portfolioReviews,
    newsOpportunities,
    summaryHeadlineTh,
  };
}

export interface ActionCoachDebrief {
  actionCategory: TacticalActionKind;
  badgeTh: string;
  badgeColor: string;
  titleTh: string;
  alignmentVerdictTh: string;
  whatHappensNextTh: string;
  takeProfitPlanTh: string;
  cutLossPlanTh: string;
  asset: CommodityCode;
}

/**
 * Generates an educational instant pop-up explanation for EVERY trade action the player performs!
 */
export function evaluatePlayerActionDebrief(params: {
  order: TradeOrderPayload;
  market: MarketSystemState;
  portfolioBefore: PortfolioState;
  portfolioAfter: PortfolioState;
  messageFromEngine: string;
}): ActionCoachDebrief {
  const { order, market, portfolioBefore, messageFromEngine } = params;

  // Determine target asset
  let asset: CommodityCode = "GOLD";
  if ("asset" in order) {
    asset = order.asset;
  } else if (order.orderType === "PERP_CLOSE") {
    asset =
      portfolioBefore.perps.find((p) => p.id === order.positionId)?.asset ??
      "GOLD";
  } else if (order.orderType === "OPTION_CLOSE") {
    asset =
      portfolioBefore.options.find((o) => o.id === order.positionId)?.asset ??
      "GOLD";
  } else if (order.orderType === "STRATEGY_CLOSE") {
    asset =
      portfolioBefore.options.find(
        (o) => o.strategyGroupId === order.strategyGroupId
      )?.asset ??
      portfolioBefore.spots.find(
        (s) => s.strategyGroupId === order.strategyGroupId
      )?.asset ??
      "GOLD";
  }

  const feed = market.feeds[asset];
  const spot = feed.spotPrice;
  const activeImpacts = market.activeNewsToday.flatMap((n) =>
    n.directImpacts.filter((i) => i.asset === asset)
  );
  const netNewsDrift = activeImpacts.reduce(
    (s, i) => s + i.priceDriftPct,
    0
  );

  // Check if closing an existing order (Take Profit vs Cut Loss)
  const isClosingAction =
    order.orderType === "PERP_CLOSE" ||
    order.orderType === "OPTION_CLOSE" ||
    order.orderType === "STRATEGY_CLOSE" ||
    (order.orderType === "SPOT" && order.side === "SELL");

  if (isClosingAction) {
    const isProfit = messageFromEngine.includes("+$");
    return {
      actionCategory: isProfit ? "TAKE_PROFIT" : "CUT_LOSS",
      badgeTh: isProfit
        ? "💰 ACTION: TAKE PROFIT (ล็อกกำไรสำเร็จ!)"
        : "✂️ ACTION: CUT LOSS / ปิดปรับพอร์ต",
      badgeColor: isProfit ? "#00E676" : "#FF9900",
      titleTh: messageFromEngine,
      alignmentVerdictTh: isProfit
        ? "ยอดเยี่ยมมาก! การขายล็อกกำไรเมื่อราคาวิ่งรับข่าวไปแล้ว ช่วยเปลี่ยนกำไรทางบัญชี (Unrealized) ให้กลายเป็นเงินสดจริงเข้ากองทุน และดันระดับ High-Water Mark ให้สูงขึ้น!"
        : "วินัยระดับมืออาชีพ! การกล้าตัดขาดทุนหรือปิดสถานะที่ไม่เป็นใจแต่เนิ่นๆ คือเกราะป้องกันไม่ให้พอร์ตเกิด Max Drawdown ลึก และคืนเงินสดกลับมาพร้อมลุยโอกาสข่าวถัดไป",
      whatHappensNextTh:
        "เงินสดและหลักประกันถูกปลดล็อกกลับเข้าบัญชี Cash USD ของคุณเรียบร้อยแล้ว สามารถนำไปเปิดกลยุทธ์ในสินค้าตัวที่มีข่าวหนุนรอบใหม่ได้ทันที",
      takeProfitPlanTh: "รับรู้ผลลัพธ์เข้าพอร์ตเรียบร้อยแล้ว (Closed Position)",
      cutLossPlanTh: "ไม่มีความเสี่ยงคงค้างในออเดอร์นี้อีกต่อไป",
      asset,
    };
  }

  // Opening Multi-Leg Strategy
  if (order.orderType === "STRATEGY_TEMPLATE") {
    const g = STRATEGY_GUIDELINES[order.templateId];
    const isBullStrat = order.templateId === "BULL_CALL_SPREAD" || order.templateId === "COVERED_CALL";
    const isBearStrat = order.templateId === "BEAR_PUT_SPREAD";
    const isShieldStrat = order.templateId === "PROTECTIVE_PUT" || order.templateId === "COLLAR";

    let alignText = `คุณเลือกวางกลยุทธ์ [${g.code}] บน ${asset} ที่ราคาอ้างอิง $${spot.toFixed(
      2
    )} `;
    if (isShieldStrat) {
      alignText +=
        "— เป็นการสร้างเกราะประกันความเสี่ยงระดับสถาบัน! ต่อให้เกิดข่าวร้ายทุบราคาลงแรง ขาดทุนของคุณจะหยุดนิ่งตาม Strike ของ Put ทันที";
    } else if (isBullStrat && netNewsDrift > 0) {
      alignText +=
        "— เฉียบคมมาก! ทิศทางกลยุทธ์สอดคล้องกับข่าวบวกประจำวันนี้ และขาขาย Call ด้านบนยังช่วยประหยัดงบค่าพรีเมียมได้มหาศาล";
    } else if (isBearStrat && netNewsDrift < 0) {
      alignText +=
        "— แม่นยำมาก! ดักทำกำไรขาลงสอดคล้องกับข่าวลบวันนี้ โดยไม่ต้องเสี่ยงโดนลากล้างพอร์ตเหมือนการ Short Perp เปลือยหน้า";
    } else if (
      order.templateId === "LONG_STRADDLE" ||
      order.templateId === "LONG_STRANGLE"
    ) {
      alignText +=
        "— กลยุทธ์ดักระเบิดสองทาง! ขอแค่ราคาปิดกระชากแรงพ้นจุดคุ้มทุน ไม่ว่าจะพุ่งขึ้นหรือดิ่งลง พอร์ตของคุณก็ทำกำไรได้",
    alignText = alignText.replace(/,$/, "");
    } else {
      alignText += `— โครงสร้างหลายขาถูกผูกเส้นเชื่อมโยงไว้ในสมุดคำสั่ง (Order Book) เรียบร้อย สามารถกดปุ่ม 'Order Info' ในพอร์ตเพื่อจำลองดูกราฟอนาคตได้ตลอดเวลา!`;
    }

    return {
      actionCategory: "SET_STRATEGY",
      badgeTh: `⚡ ACTION: SET STRATEGY (${g.code})`,
      badgeColor: "#00D4FF",
      titleTh: messageFromEngine,
      alignmentVerdictTh: alignText,
      whatHappensNextTh: `เมื่อกดเข้าสู่ช่วง 'ปิดตลาด (Post-Close)' ระบบจะประมวลผลข่าวเข้าสู่แท่งเทียนราคาปิดของ ${asset} คุณสามารถเปิดดูปุ่ม 'Order Info' ในหน้าพอร์ตเพื่อดูผลลัพธ์แยกแต่ละขาได้เลย!`,
      takeProfitPlanTh: `พิจารณา Take Profit เมื่อกลยุทธ์ทำกำไรได้ +25% ถึง +60% ของเงินลงทุน หรือเมื่อข่าวรับรู้ในราคาครบแล้ว (ประมาณ $${(
        spot * (isBearStrat ? 0.95 : 1.05)
      ).toFixed(1)})`,
      cutLossPlanTh: `ความเสี่ยงจำกัดอัตโนมัติ: ${g.maxLossTh} (แต่หากข่าวใหม่วันถัดไปพลิกทิศสวนทาง สามารถกดปิดยกชุดก่อนกำหนดเพื่อประหยัดเงินต้นได้)`,
      asset,
    };
  }

  // Opening Spot BUY or Perp / Single Option
  const isBullishEntry =
    (order.orderType === "SPOT" && order.side === "BUY") ||
    (order.orderType === "PERP_OPEN" && order.side === "LONG") ||
    (order.orderType === "OPTION_OPEN" &&
      ((order.right === "CALL" && order.side === "LONG") ||
        (order.right === "PUT" && order.side === "SHORT")));

  const alignedWithNews =
    (isBullishEntry && netNewsDrift >= 0) ||
    (!isBullishEntry && netNewsDrift <= 0);

  return {
    actionCategory: isBullishEntry ? "BUY" : "SELL",
    badgeTh: isBullishEntry
      ? "🟢 ACTION: BUY / เข้าฝั่งขาขึ้น"
      : "🔴 ACTION: SELL / SHORT เข้าฝั่งขาลง",
    badgeColor: isBullishEntry ? "#00E676" : "#FF4766",
    titleTh: messageFromEngine,
    alignmentVerdictTh: alignedWithNews
      ? `เยี่ยมมาก! การเข้าสถานะบน ${asset} สอดคล้องกับแรงขับเคลื่อนของข่าวปัจจุบัน (ราคาเข้า $${spot.toFixed(
          2
        )})`
      : `ข้อควรระวังจากโค้ช: ขณะนี้มีข่าวที่อาจกดดัน ${asset} สวนทางกับฝั่งที่คุณเปิด อย่าลืมเฝ้าดูระดับ Cut Loss หรือติดออปชันประกันความเสี่ยงเพิ่มนะ!`,
    whatHappensNextTh:
      order.orderType === "SPOT"
        ? `คุณถือครอง ${asset} Spot ไม่มีวันหมดอายุ แนะนำให้ลองเปิดเมนู 'กลยุทธ์หลายขา' เพื่อผูก Protective Put หรือ Collar ป้องกันขาลงควบคู่กัน!`
        : `ติดตามการเฉลยราคาช่วงปิดตลาด (Post-Close) และตรวจสอบสถานะของคุณได้ที่เมนู 'พอร์ต & Order Book'`,
    takeProfitPlanTh: isBullishEntry
      ? `เป้าหมายทำกำไร (Take Profit) เบื้องต้น: เมื่อ ${asset} วิ่งขึ้นแตะโซน ~$${(
          spot * 1.05
        ).toFixed(2)} (+5%)`
      : `เป้าหมายทำกำไร (Take Profit) เบื้องต้น: เมื่อ ${asset} ย่อลงแตะโซน ~$${(
          spot * 0.95
        ).toFixed(2)} (-5%)`,
    cutLossPlanTh: isBullishEntry
      ? `จุดระวังตัดขาดทุน (Cut Loss): หากราคาหลุดต่ำกว่า ~$${(
          spot * 0.96
        ).toFixed(2)} (-4%) หรือมีข่าวร้ายลูกใหม่เข้ามา`
      : `จุดระวังตัดขาดทุน (Cut Loss): หากราคาดีดทะลุเกิน ~$${(
          spot * 1.04
        ).toFixed(2)} (+4%) เพื่อป้องกันการถูกลากสวน`,
    asset,
  };
}
