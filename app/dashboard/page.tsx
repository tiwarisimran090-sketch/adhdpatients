"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ConditionDashboard } from "@/components/dashboard/ConditionDashboard";
import type { ConditionType, RoleType } from "@/lib/types/condition";
import { Brain } from "lucide-react";

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);

  const [userEmail, setUserEmail] = useState<string>("user@neurovia.app");
  const [userName, setUserName] = useState<string>("User");
  const [condition, setCondition] = useState<ConditionType>("adhd");
  const [role, setRole] = useState<RoleType>("patient");

  useEffect(() => {
    let active = true;

    try {
      const storedEmail = localStorage.getItem("neurovia_user_email");
      if (storedEmail) setUserEmail(storedEmail);
      const storedName = localStorage.getItem("neurovia_user_name");
      if (storedName) setUserName(storedName);
      const storedCondition = localStorage.getItem("neurovia_condition") as ConditionType | null;
      if (storedCondition && ["dementia", "amnesia", "adhd"].includes(storedCondition)) setCondition(storedCondition);
      const storedRole = localStorage.getItem("neurovia_role") as RoleType | null;
      if (storedRole) setRole(storedRole);
    } catch {}

    const handleLocalFallback = () => {
      try {
        const storedEmail = localStorage.getItem("neurovia_user_email");
        if (storedEmail) {
          const storedName = localStorage.getItem("neurovia_user_name") || storedEmail.split("@")[0] || "User";
          const urlCondition = searchParams.get("condition") as ConditionType | null;
          const urlRole = searchParams.get("role") as RoleType | null;
          const urlPortal = searchParams.get("portal");
          const storedCondition = localStorage.getItem("neurovia_condition") as ConditionType | null;
          const storedRole = localStorage.getItem("neurovia_role") as RoleType | null;

          const finalCondition = (urlCondition || storedCondition || condition) as ConditionType;
          const finalRole = (urlRole || (urlPortal === "doctor" ? (finalCondition === "adhd" ? "specialist" : "doctor") : (storedRole || role))) as RoleType;

          setUserEmail(storedEmail);
          setUserName(storedName);
          setCondition(finalCondition);
          setRole(finalRole);
          setMounted(true);
          return true;
        }
      } catch {}
      return false;
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data?.session;
      if (!session) {
        if (handleLocalFallback()) return;
        router.replace("/auth");
        return;
      }
      const u = session.user;
      const meta = u.user_metadata || {};
      const urlCondition = searchParams.get("condition") as ConditionType | null;
      const urlRole = searchParams.get("role") as RoleType | null;
      const urlPortal = searchParams.get("portal");

      // Authenticated user metadata takes precedence to prevent URL parameter tampering
      const finalCondition = (meta.condition || urlCondition || condition) as ConditionType;

      let finalRole: RoleType = meta.role as RoleType;
      if (!finalRole) {
        finalRole = (urlRole || (urlPortal === "doctor" ? (finalCondition === "adhd" ? "specialist" : "doctor") : role)) as RoleType;
      } else if (meta.role === "patient" && (urlRole === "doctor" || urlRole === "specialist" || urlPortal === "doctor")) {
        // Enforce privilege separation: authenticated patient cannot escalate to doctor or specialist
        finalRole = "patient";
      }

      if (u.email) {
        setUserEmail(u.email);
        try { localStorage.setItem("neurovia_user_email", u.email); } catch {}
      }
      const displayName = meta.full_name || u.email?.split("@")[0] || "User";
      setUserName(displayName);
      try { localStorage.setItem("neurovia_user_name", displayName); } catch {}

      setCondition(finalCondition);
      setRole(finalRole);
      setMounted(true);
    }).catch(() => {
      if (!active) return;
      if (handleLocalFallback()) return;
      router.replace("/auth");
    });

    return () => {
      active = false;
    };
  }, [searchParams, router, condition, role]);

  if (!mounted) {
    return (
      <div className="loading" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1rem" }}>
        <div className="pulse-logo">
          <Brain className="h-10 w-10 text-primary animate-pulse" />
        </div>
        <p className="text-muted-foreground font-medium">Opening your private care space…</p>
      </div>
    );
  }

  return (
    <ConditionDashboard
      userEmail={userEmail}
      userName={userName}
      initialCondition={condition}
      initialRole={role}
    />
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={null}>
      <DashboardContent />
    </Suspense>
  );
}
