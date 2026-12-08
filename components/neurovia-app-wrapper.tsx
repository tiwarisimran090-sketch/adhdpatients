"use client";

import NeuroviaApp from "@/app/neurovia-app";
import type { ConditionType, RoleType } from "@/lib/types/condition";

interface Props {
  initialCondition?: ConditionType;
  initialRole?: RoleType;
  userName?: string;
  userEmail?: string;
}

export default function LegacyNeuroviaWrapper({
  initialCondition,
  initialRole,
  userName,
  userEmail,
}: Props) {
  return (
    <NeuroviaApp
      protectedMode
      initialCondition={initialCondition}
      initialRole={initialRole}
      userName={userName}
      userEmail={userEmail}
    />
  );
}
