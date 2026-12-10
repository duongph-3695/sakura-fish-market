import { handler, must } from "@/lib/api";

export const GET = handler(async ({ db, userId }) => {
  const profile = must(await db.from("profiles").select("id, email, full_name, roles").eq("id", userId).single());
  const day = must(await db.rpc("current_business_date"));
  return { profile, businessDate: day };
});
