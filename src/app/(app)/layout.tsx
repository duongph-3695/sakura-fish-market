import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Shell from "@/components/shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await db.from("profiles").select("email, full_name, roles, active").eq("id", user.id).single();
  if (!profile?.active) redirect("/login");
  const { data: businessDate } = await db.rpc("current_business_date");
  return (
    <Shell profile={profile} businessDate={businessDate as string}>
      {children}
    </Shell>
  );
}
