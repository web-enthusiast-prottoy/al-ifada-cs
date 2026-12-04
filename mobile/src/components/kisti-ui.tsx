import { ArrowRight, Check, ChevronRight, Clock, Landmark, X } from "lucide-react-native";
import {
  ActivityIndicator, Image, Pressable, StyleSheet, View,
} from "react-native";
import { AppText } from "@/components/app-text";
import { AcsText } from "@/components/ui";
import { formatMonthLabel } from "@/lib/format";
import { passbookDate, passbookMoney } from "@/lib/passbook-document";
import type { PaymentItem, PaymentStatus } from "@/lib/types";
import { colors, fonts } from "@/theme/tokens";

export const kistiColors = {
  ink: "#11291E", muted: "#53635A", green: colors.emerald800, forest: "#0E402A",
  forestMuted: "#C6DFCE", border: "#DBE2DB", mint: "#EDF5EF", active: "#DEEEE2",
  amber: "#735307", amberSurface: "#FCF6E6", red: "#A13B36", redSurface: "#F9ECE9",
};

export const paymentMethods = [
  { id: "BKASH", label: "বিকাশ", logo: require("@/assets/brand/payments/bkash.png") },
  { id: "NAGAD", label: "নগদ", logo: require("@/assets/brand/payments/nagad.png") },
  { id: "ROCKET", label: "রকেট", logo: require("@/assets/brand/payments/rocket.png") },
  { id: "BANK_TRANSFER", label: "ব্যাংক ট্রান্সফার", logo: null },
] as const;

export type PaymentMethod = typeof paymentMethods[number]["id"];

export const paymentStatuses = {
  PENDING: { label: "যাচাই চলছে", color: kistiColors.amber, surface: kistiColors.amberSurface, Icon: Clock },
  VERIFIED: { label: "অনুমোদিত", color: kistiColors.green, surface: kistiColors.mint, Icon: Check },
  REJECTED: { label: "বাতিল", color: kistiColors.red, surface: kistiColors.redSurface, Icon: X },
  REVERSED: { label: "সংশোধিত", color: kistiColors.red, surface: kistiColors.redSurface, Icon: X },
} satisfies Record<PaymentStatus, { label: string; color: string; surface: string; Icon: typeof Check }>;

export function paymentTitle(payment: PaymentItem) {
  switch (payment.paymentType) {
    case "PASSBOOK_FEE": return "পাসবই ফি";
    case "ADVANCE": return "অগ্রিম জমা";
    case "MONTHLY_INSTALLMENT":
    case "":
    case undefined: {
      const month = formatMonthLabel(payment.installmentMonth).replace(/ [^ ]+$/, "");
      const possessive = { জানুয়ারি: "জানুয়ারির", ফেব্রুয়ারি: "ফেব্রুয়ারির", জুলাই: "জুলাইয়ের", মে: "মে মাসের" };
      return `${possessive[month as keyof typeof possessive] ?? (month + "ের")} কিস্তি`;
    }
    default: return "জমা";
  }
}

export function MethodMark({ method }: { method: typeof paymentMethods[number] }) {
  return (
    <View style={styles.methodMark}>
      {method.logo ? <Image source={method.logo} style={styles.logo} resizeMode="contain" accessible={false} /> :
        <Landmark size={20} color={kistiColors.green} accessible={false} />}
    </View>
  );
}

export function KistiAction({
  label, onPress, variant = "primary", disabled, busy, icon: Icon = ArrowRight,
}: {
  label: string; onPress: () => void; variant?: "primary" | "inverse" | "outline";
  disabled?: boolean; busy?: boolean; icon?: typeof ArrowRight;
}) {
  const color = variant === "primary" ? colors.card : kistiColors.green;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
      disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [styles.action, variant === "primary" && styles.primary, variant === "outline" && styles.outline,
        (disabled || busy) && styles.disabled, pressed && styles.pressed]}>
      <AcsText style={[styles.actionText, { color }]} englishWeight="semibold">{label}</AcsText>
      <View pointerEvents="none" style={styles.actionIcon}>
        {busy ? <ActivityIndicator size="small" color={color} /> : <Icon size={18} color={color} accessible={false} />}
      </View>
    </Pressable>
  );
}

export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const { label, color, surface, Icon } = paymentStatuses[status];
  return (
    <View style={[styles.statusPill, { backgroundColor: surface }]}>
      <Icon size={14} color={color} accessible={false} />
      <AppText style={[styles.statusText, { color }]}>{label}</AppText>
    </View>
  );
}

export function PaymentHistoryRow({ payment, first, last, onPress }: {
  payment: PaymentItem; first: boolean; last: boolean; onPress: () => void;
}) {
  const { label, color, surface, Icon } = paymentStatuses[payment.status];
  return (
    <Pressable accessibilityRole="button" accessibilityHint="জমার বিবরণ দেখুন" onPress={onPress}
      style={({ pressed }) => [styles.historyRow, first && styles.firstRow, last && styles.lastRow, pressed && styles.pressed]}>
      {!first ? <View style={styles.rule} /> : null}
      <View style={[styles.statusSquare, { backgroundColor: surface }]}><Icon size={18} color={color} accessible={false} /></View>
      <View style={styles.flex}>
        <AppText style={styles.historyTitle}>{paymentTitle(payment)}</AppText>
        <AcsText style={styles.historyDate}>{passbookDate(payment.submittedAt)}</AcsText>
      </View>
      <View style={styles.historyAmounts}>
        <AppText style={styles.historyTitle}>{passbookMoney(payment.amount)}</AppText>
        <AppText style={[styles.statusText, { color }]}>{label}</AppText>
      </View>
      <ChevronRight size={15} color={kistiColors.muted} accessible={false} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.74 },
  disabled: { opacity: 0.55 },
  methodMark: {
    width: 38, height: 38, borderWidth: 1, borderColor: kistiColors.border, borderRadius: 9,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  logo: { width: 32, height: 24 },
  action: {
    minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 11,
    backgroundColor: colors.card, paddingHorizontal: 40, paddingVertical: 8,
  },
  primary: { backgroundColor: kistiColors.green },
  outline: { borderWidth: 1, borderColor: kistiColors.border },
  actionText: {
    alignSelf: "stretch", paddingHorizontal: 6,
    fontFamily: fonts.body, fontSize: 18, lineHeight: 28, fontWeight: "700", textAlign: "center",
  },
  actionIcon: { position: "absolute", right: 14 },
  statusPill: { flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 7, paddingHorizontal: 9, paddingVertical: 5 },
  statusText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, fontWeight: "700", paddingHorizontal: 2 },
  statusSquare: { width: 37, height: 37, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  historyRow: {
    minHeight: 73, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8,
    borderLeftWidth: 1, borderRightWidth: 1, borderColor: kistiColors.border, backgroundColor: colors.card,
  },
  firstRow: { borderTopWidth: 1, borderTopLeftRadius: 13, borderTopRightRadius: 13 },
  lastRow: { borderBottomWidth: 1, borderBottomLeftRadius: 13, borderBottomRightRadius: 13 },
  rule: { position: "absolute", top: 0, left: 16, right: 16, height: StyleSheet.hairlineWidth, backgroundColor: kistiColors.border },
  historyTitle: { fontFamily: fonts.body, fontSize: 17, lineHeight: 26, fontWeight: "700", color: kistiColors.ink },
  historyDate: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: kistiColors.muted },
  historyAmounts: { maxWidth: "42%", flexShrink: 1, alignItems: "flex-end" },
});
