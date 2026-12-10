import { handler, must } from "@/lib/api";

// Dropdown data for entry screens.
export const GET = handler(async ({ db }) => {
  const [items, participants, day] = await Promise.all([
    db.from("items").select("id, code, name, unit").order("id"),
    db.from("participants").select("id, code, name, kind, basis_type, status, valid_to, credit_limit").order("code"),
    db.rpc("current_business_date"),
  ]);
  return { items: must(items), participants: must(participants), businessDate: must(day) };
});
