import { Coins, TrendingUp } from "lucide-react-native";
import type { FundType } from "@/lib/types";

export const fundNames = {
  INVESTMENT: "ইনভেস্টমেন্ট ফান্ড",
  SAVINGS: "সেভিংস ফান্ড",
} satisfies Record<FundType, string>;

export function FundIcon({ fund, color, size = 18 }: { fund: FundType; color: string; size?: number }) {
  const Icon = fund === "SAVINGS" ? Coins : TrendingUp;
  return <Icon size={size} color={color} accessible={false} />;
}
