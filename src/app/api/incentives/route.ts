import { body, handler, must, requireRoles } from "@/lib/api";

// SCR-701 payments + SCR-702 incentive results for a period
export const GET = handler(async ({ db }, req) => {
  const period = new URL(req.url).searchParams.get("period") || "2026-11";
  const [payments, results, periods] = await Promise.all([
    db.from("payments").select("*, participants(code, name, kind)").eq("period", period).order("participant_id"),
    db.from("incentive_results").select("*, participants(code, name, kind), rate_versions(version_no)").eq("period", period).order("participant_id"),
    db.from("payments").select("period"),
  ]);
  return {
    period,
    periods: [...new Set(must(periods).map((p) => p.period))].sort().reverse(),
    payments: must(payments),
    results: must(results),
  };
});

// Run BR-INC-01 calculation for the period
export const POST = handler(async (ctx, req) => {
  requireRoles(ctx, "SETTLEMENT");
  const b = await body<{ period: string }>(req);
  if (!/^\d{4}-\d{2}$/.test(b.period ?? "")) throw { message: "VALIDATION: kỳ phải có dạng YYYY-MM" };
  return must(await ctx.db.rpc("calculate_incentives", { p_period: b.period }));
});
