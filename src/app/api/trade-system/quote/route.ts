import {
  generateOptionChainForAsset,
  simulatePayoffDiagram,
  SimulatedLeg,
} from "@/trade-system/black-scholes";
import { COMMODITIES } from "@/trade-system/commodities";
import { TOTAL_NEWS_EVENT_COUNT } from "@/trade-system/news-catalog";
import { buildTemplateSimulatedLegs } from "@/trade-system/strategy-guidelines";
import { CommodityCode, StrategyTemplateId } from "@/trade-system/types";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const asset = ((searchParams.get("asset") || "GOLD").toUpperCase() as CommodityCode);
  const spec = COMMODITIES[asset] ?? COMMODITIES.GOLD;

  const spotPrice = Number(
    searchParams.get("spot") || spec.initialPriceUsd
  );
  const baseIv = Number(searchParams.get("iv") || spec.baseAnnualVol);
  const daysToExpiry = Math.max(
    1,
    Number(searchParams.get("dte") || 10)
  );
  const currentDay = Number(searchParams.get("day") || 1);
  const templateId = searchParams.get("template") as StrategyTemplateId | null;
  const quantity = Math.max(0.1, Number(searchParams.get("qty") || 1));

  const chain = generateOptionChainForAsset({
    asset: spec.code,
    spotPrice,
    baseIv,
    riskFreeRate: 0.045,
    currentDay,
    daysToExpiry,
  });

  let templatePreview = null;
  if (templateId) {
    const legs: SimulatedLeg[] = buildTemplateSimulatedLegs({
      templateId,
      asset: spec.code,
      spotPrice,
      baseIv,
      riskFreeRate: 0.045,
      currentDay,
      daysToExpiry,
      quantity,
      includeUnderlyingSpot: true,
    });
    const payoff = simulatePayoffDiagram({
      asset: spec.code,
      spotPrice,
      impliedVol: baseIv,
      riskFreeRate: 0.045,
      legs,
    });
    templatePreview = { templateId, legs, payoff };
  }

  return Response.json({
    ok: true,
    engine: "ALPHA-9 STANDALONE TRADE SYSTEM v2.6",
    totalCatalogEvents: TOTAL_NEWS_EVENT_COUNT,
    asset: spec,
    chain,
    templatePreview,
  });
}
