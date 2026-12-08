"use client";

import React from "react";
import LegacyNeuroviaWrapper from "../neurovia-app-wrapper";
import type { ConditionType, RoleType } from "@/lib/types/condition";

interface Props {
  userEmail?: string;
  userName?: string;
  initialCondition?: ConditionType;
  initialRole?: RoleType;
}

export function ConditionDashboard({
  userEmail = "user@neurovia.app",
  userName = "User",
  initialCondition = "dementia",
  initialRole = "patient",
}: Props) {
  return (
    <LegacyNeuroviaWrapper
      initialCondition={initialCondition}
      initialRole={initialRole}
      userName={userName}
      userEmail={userEmail}
    />
  );
}
