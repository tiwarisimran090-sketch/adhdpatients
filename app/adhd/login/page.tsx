import { ConditionAuthView } from "@/components/auth/ConditionAuthView";

export const metadata = {
  title: "ADHD Executive Suite Login | Neurovia",
  description: "Executive function training, sustained attention drills, and impulse control challenges.",
};

export default function AdhdLoginPage() {
  return <ConditionAuthView condition="adhd" />;
}
