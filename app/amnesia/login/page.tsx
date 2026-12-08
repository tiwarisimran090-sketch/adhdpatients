import { ConditionAuthView } from "@/components/auth/ConditionAuthView";

export const metadata = {
  title: "Amnesia Memory Suite Login | Neurovia",
  description: "Memory reconstruction protocols, autobiographical milestone albums, and longitudinal retention tracking.",
};

export default function AmnesiaLoginPage() {
  return <ConditionAuthView condition="amnesia" />;
}
