import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/server";
import { ConditionDashboard } from "@/components/dashboard/ConditionDashboard";
import type { ConditionType, RoleType } from "@/lib/types/condition";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{
    condition?: string;
    role?: string;
    portal?: string;
  }>;
}

export default async function Dashboard(props: PageProps) {
  const client = await serverSupabase();
  const result = client ? await client.auth.getUser() : null;
  const user = result?.data.user;

  if (!user) {
    redirect("/auth");
  }

  const searchParams = props.searchParams ? await props.searchParams : {};
  const meta = user.user_metadata || {};

  const condition = (searchParams.condition || meta.condition || "adhd") as ConditionType;
  const role = (
    searchParams.role ||
    meta.role ||
    (searchParams.portal === "doctor" ? (condition === "adhd" ? "specialist" : "doctor") : "patient")
  ) as RoleType;

  return (
    <ConditionDashboard
      userEmail={user.email || "user@neurovia.app"}
      userName={meta.full_name || user.email?.split("@")[0] || "User"}
      initialCondition={condition}
      initialRole={role}
    />
  );
}
