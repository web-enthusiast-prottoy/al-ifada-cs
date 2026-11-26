import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronRight, Clock, Landmark, X } from "lucide-react-native";
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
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
      <Text style={[styles.statusText, { color }]}>{label}</Text>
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
        <Text style={styles.historyTitle}>{paymentTitle(payment)}</Text>
        <Text style={styles.historyDate}>{passbookDate(payment.submittedAt)}</Text>
      </View>
      <View style={styles.historyAmounts}>
        <Text style={styles.historyTitle}>{passbookMoney(payment.amount)}</Text>
        <Text style={[styles.statusText, { color }]}>{label}</Text>
      </View>
      <ChevronRight size={15} color={kistiColors.muted} accessible={false} />
    </Pressable>
  );
}

export function KistiSheet({ visible, title, children, footer, onClose, onDismiss, busy = false, expanded = false }: {
  visible: boolean; title: string; children: ReactNode; footer?: ReactNode; onClose: () => void;
  onDismiss?: () => void; busy?: boolean; expanded?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Modal transparent visible={visible} animationType={reduceMotion ? "none" : "fade"}
      onRequestClose={onClose} onDismiss={onDismiss}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalRoot}>
        <Pressable accessible={false} style={styles.scrim} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.sheet, expanded && styles.expandedSheet]}>
          <SafeAreaView edges={["bottom"]} style={[styles.safe, expanded && styles.grow]}>
            <View style={styles.grab} accessible={false} />
            <View style={styles.sheetHeader}>
              <Text accessibilityRole="header" style={styles.sheetTitle}>{title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="বন্ধ করুন"
                onPress={onClose} disabled={busy}
                style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
                <X size={20} color={kistiColors.muted} accessible={false} />
              </Pressable>
            </View>
            <ScrollView style={expanded ? styles.grow : styles.sheetScroll} contentContainerStyle={styles.sheetContent}
              keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
          </SafeAreaView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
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
    backgroundColor: colors.card, paddingHorizontal: 40, paddingVertical: 7,
  },
  primary: { backgroundColor: kistiColors.green },
  outline: { borderWidth: 1, borderColor: kistiColors.border },
  actionText: { fontFamily: fonts.body, fontSize: 18, lineHeight: 24, fontWeight: "700", textAlign: "center" },
  actionIcon: { position: "absolute", right: 14 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 18, fontWeight: "700" },
  statusSquare: { width: 37, height: 37, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  historyRow: {
    minHeight: 73, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8,
    borderLeftWidth: 1, borderRightWidth: 1, borderColor: kistiColors.border, backgroundColor: colors.card,
  },
  firstRow: { borderTopWidth: 1, borderTopLeftRadius: 13, borderTopRightRadius: 13 },
  lastRow: { borderBottomWidth: 1, borderBottomLeftRadius: 13, borderBottomRightRadius: 13 },
  rule: { position: "absolute", top: 0, left: 16, right: 16, height: StyleSheet.hairlineWidth, backgroundColor: kistiColors.border },
  historyTitle: { fontFamily: fonts.body, fontSize: 17, lineHeight: 22, fontWeight: "700", color: kistiColors.ink },
  historyDate: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: kistiColors.muted },
  historyAmounts: { maxWidth: "38%", flexShrink: 1, alignItems: "flex-end" },
  modalRoot: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(20, 41, 31, 0.34)" },
  sheet: {
    width: "100%", maxWidth: 520, maxHeight: "92%", flexShrink: 1, overflow: "hidden",
    backgroundColor: colors.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28,
  },
  expandedSheet: { height: "87%" },
  grow: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 0 },
  safe: { flexShrink: 1, paddingTop: 11 },
  grab: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#C9D4CB", alignSelf: "center" },
  sheetHeader: { paddingHorizontal: 24, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8 },
  sheetTitle: { flex: 1, fontFamily: fonts.heading, fontSize: 25, lineHeight: 34, color: kistiColors.ink },
  close: {
    width: 44, height: 44, borderRadius: 11, borderWidth: 1, borderColor: kistiColors.border, backgroundColor: colors.card,
    alignItems: "center", justifyContent: "center",
  },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetContent: { paddingHorizontal: 24, paddingBottom: 16, gap: 12 },
  sheetFooter: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16, gap: 7 },
});
