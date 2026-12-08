import { ConditionAuthView } from "@/components/auth/ConditionAuthView";

export const metadata = {
  title: "Dementia Care Login | Neurovia",
  description: "Dignified cognitive stimulation, gentle reminiscence, and 24/7 caregiver support.",
};

export default function DementiaLoginPage() {
  return <ConditionAuthView condition="dementia" />;
}
