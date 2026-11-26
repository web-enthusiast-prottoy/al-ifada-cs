import { useState } from "react";
import { useRouter } from "expo-router";
import {
  ArrowRight, ArrowUpRight, Check, ChevronRight, Clock, IdCard, Lock, ShieldCheck, X,
} from "lucide-react-native";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { FundIcon, fundNames } from "@/components/fund-icon";
import { MemberHeader } from "@/components/member-header";
import { AcsAlert, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { formatBDT, formatDate, formatMonthLabel, memberStatusLabel, toBengaliNumerals } from "@/lib/format";
import type { MonthStatus } from "@/lib/types";
import { colors, fonts } from "@/theme/tokens";

const forest = "#0E402A";
const ink = "#11291E";
const muted = "#53635A";
const mutedOnForest = "#C6DFCE";
const border = "#DBE2DB";
const mint = "#EDF5EF";
const amber = "#FCF6E6";
const amberBorder = "#EBDFBF";
const green = colors.emerald800;
const money = { minimumFractionDigits: 0, maximumFractionDigits: 2 };

const statuses = {
  PAID: { label: "পরিশোধিত", foreground: green, background: mint },
  PARTIAL: { label: "আংশিক পরিশোধিত", foreground: colors.gold800, background: amber },
  PENDING: { label: "যাচাই চলছে", foreground: colors.gold800, background: amber },
  REJECTED: { label: "বাতিল হয়েছে", foreground: colors.dangerText, background: colors.dangerBg },
  DUE: { label: "বকেয়া", foreground: colors.gold800, background: amber },
} satisfies Record<MonthStatus, { label: string; foreground: string; background: string }>;

function amount(value: number | undefined) {
  if (value === undefined) return "—";
  const formatted = Number.isInteger(value) ? formatBDT(value) :
    `৳${toBengaliNumerals(new Intl.NumberFormat("en-IN", money).format(value))}`;
  return formatted;
}

export default function OverviewScreen() {
  const router = useRouter();
  const { member, metrics, accessRestricted, refreshDashboard } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    setRefreshError(false);
    try {
      await refreshDashboard();
    } catch {
      setRefreshError(true);
    } finally {
      setRefreshing(false);
    }
  }

  if (!member) return null;

  const pending = member.status === "PENDING";
  const investment = member.fundType === "INVESTMENT";
  const restricted = accessRestricted && accessRestricted !== "ACTIVE" && accessRestricted !== "PENDING";
  const installment = metrics?.currentMonthStatus;
  const payment = metrics?.currentMonthPayment;
  const status = installment ? statuses[installment] : null;
  const paid = installment === "PAID";
  const reviewing = installment === "PENDING";
  const paymentActivity = installment === "PENDING" ? "যাচাই চলছে" :
    installment === "REJECTED" ? "বাতিল হয়েছে" : "যাচাই সম্পন্ন";
  const activityColor = reviewing ? colors.gold800 :
    installment === "REJECTED" ? colors.dangerText : green;
  const ActivityIcon = reviewing ? Clock : installment === "REJECTED" ? X : Check;
  const qard = metrics?.qardStatus;

  function openPayments(receiptId?: string) {
    router.navigate({
      pathname: "/(tabs)/payments",
      params: receiptId ? { receiptId } : undefined,
    });
  }

  function openInstallment() {
    if (pending || !metrics || (paid && !payment)) {
      openPayments();
    } else if (paid || reviewing) {
      openPayments(payment?.id);
    } else {
      router.navigate({
        pathname: "/(tabs)/payments",
        params: { installmentMonth: metrics.currentYearMonth },
      });
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={green} />}
    >
      <MemberHeader onOpenProfile={() => router.push("/profile")} />
      {refreshError ? <AcsAlert message="তথ্য হালনাগাদ হয়নি। আবার চেষ্টা করুন।" /> : null}
      {restricted ? (
        <View style={styles.group}>
          <AcsAlert
            message={`আপনার অ্যাকাউন্টের বর্তমান অবস্থা: ${memberStatusLabel(accessRestricted)}। বিস্তারিত জানতে সমবায় কার্যালয়ে যোগাযোগ করুন।`}
          />
          <HomeAction title="প্রোফাইল দেখুন" onPress={() => router.push("/profile")} />
        </View>
      ) : (
        <>
          <View style={styles.greeting}>
            <Text textBreakStrategy="simple" style={styles.body}>আসসালামু আলাইকুম,</Text>
            <AcsText style={styles.name} accessibilityRole="header" englishWeight="bold">
              {member.fullName}
            </AcsText>
          </View>

          {pending ? (
            <View style={styles.verification}>
              <View style={styles.infoRow}>
                <View style={styles.verificationIcon}>
                  <IdCard size={19} color={colors.gold800} />
                </View>
                <View style={styles.copy}>
                  <Text textBreakStrategy="simple" style={styles.itemTitle}>পরিচয় যাচাই বাকি</Text>
                  <Text textBreakStrategy="simple" style={styles.body}>
                    {investment ? "কিস্তি জমা দিতে এনআইডি যাচাই প্রয়োজন।" : "কিস্তি ও কর্জের জন্য এনআইডি যাচাই প্রয়োজন।"}
                  </Text>
                </View>
              </View>
              <HomeAction title="যাচাই করুন" onPress={() => router.push("/profile")} />
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityHint={investment ? "মুনাফার বিবরণ দেখুন" : "পাসবই দেখুন"}
            onPress={() => router.navigate(investment ? "/(tabs)/returns" : "/(tabs)/passbook")}
            style={({ pressed }) => [styles.balance, pressed && styles.pressed]}
          >
            <View style={styles.row}>
              <View style={styles.fund}>
                <View style={styles.fundIcon}>
                  <FundIcon fund={member.fundType} color="#D6EBDA" size={17} />
                </View>
                <Text textBreakStrategy="simple" style={[styles.fundName, styles.copy]}>{fundNames[member.fundType]}</Text>
              </View>
              <ArrowUpRight size={21} color="#E1F0E5" accessible={false} />
            </View>
            <View>
              <Text textBreakStrategy="simple" style={[styles.body, styles.onForest]}>{investment ? "মোট অর্জিত মুনাফা" : "মোট সঞ্চয়"}</Text>
              <Text textBreakStrategy="simple" style={styles.balanceValue}>
                {amount(investment ? metrics?.totalProfitEarned : metrics?.totalAccumulatedSavings)}
              </Text>
            </View>
            <View style={styles.balanceDetails}>
              <BalanceDetail
                label={investment ? "মোট সঞ্চয়" : "মাসিক কিস্তি"}
                value={amount(investment ? metrics?.totalAccumulatedSavings : metrics?.monthlyCommitment ?? member.monthlyCommitment)}
              />
              <BalanceDetail label={pending ? "শেয়ার" : "সক্রিয় শেয়ার"}
                value={`${toBengaliNumerals(metrics?.activeShares ?? member.activeShares)}টি`} />
            </View>
          </Pressable>

          <View style={styles.group}>
            <Text accessibilityRole="header" textBreakStrategy="simple" style={styles.sectionTitle}>চলতি মাসের কিস্তি</Text>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text textBreakStrategy="simple" style={[styles.body, styles.copy]}>
                  {metrics ? formatMonthLabel(metrics.currentYearMonth) : "কিস্তির তথ্য"}
                </Text>
                {pending ? (
                  <View style={styles.infoRow}>
                    <Lock size={15} color={colors.gold800} />
                    <Text textBreakStrategy="simple" style={[styles.badgeText, styles.locked]}>জমা বন্ধ</Text>
                  </View>
                ) : status ? (
                  <View style={[styles.status, { backgroundColor: status.background }]}>
                    {paid ? <Check size={13} color={status.foreground} /> : null}
                    <Text textBreakStrategy="simple" style={[styles.badgeText, { color: status.foreground }]}>{status.label}</Text>
                  </View>
                ) : null}
              </View>
              {metrics && !pending ? (
                <View>
                  <Text textBreakStrategy="simple" style={styles.body}>{paid ? "জমা হয়েছে" : reviewing ? "যাচাইয়ের অপেক্ষায়" : "বকেয়া"}</Text>
                  <View style={[styles.row, styles.amountRow]}>
                    <Text textBreakStrategy="simple" style={styles.installmentValue}>
                      {amount(paid ? metrics.currentMonthPaidAmount : reviewing ?
                        metrics.currentMonthPendingAmount : metrics.currentMonthDueAmount)}
                    </Text>
                    {!paid && metrics.currentMonthPaidAmount > 0 ? (
                      <Text textBreakStrategy="simple" style={styles.body}>পরিশোধিত {amount(metrics.currentMonthPaidAmount)}</Text>
                    ) : null}
                  </View>
                </View>
              ) : null}
              {payment?.rejectionReason ? <AcsAlert message={`বাতিলের কারণ: ${payment.rejectionReason}`} /> : null}
              <HomeAction
                title={pending || !metrics || (paid && !payment) ? "কিস্তির তথ্য দেখুন" :
                  paid ? "রসিদ দেখুন" : reviewing ? "জমার তথ্য দেখুন" : "কিস্তি জমা দিন"}
                primary={Boolean(metrics && !pending && !paid && !reviewing)}
                onPress={openInstallment}
              />
            </View>
          </View>

          {!pending && investment && payment ? (
            <View style={styles.group}>
              <View style={styles.row}>
                <Text accessibilityRole="header" textBreakStrategy="simple" style={[styles.sectionTitle, styles.copy]}>সাম্প্রতিক কিস্তি</Text>
                <Pressable accessibilityRole="button" onPress={() => openPayments()}
                  style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}>
                  <Text textBreakStrategy="simple" style={styles.link}>সব দেখুন</Text>
                </Pressable>
              </View>
              <Pressable accessibilityRole="button" onPress={() => openPayments(payment.id)}
                style={({ pressed }) => [styles.card, styles.infoRow, pressed && styles.pressed]}>
                <View style={styles.square}><ActivityIcon size={18} color={activityColor} /></View>
                <View style={styles.copy}>
                  <Text textBreakStrategy="simple" style={styles.itemTitle}>{formatMonthLabel(metrics.currentYearMonth)}</Text>
                  <AcsText style={styles.body}>{formatDate(payment.submittedAt)}</AcsText>
                </View>
                <View style={styles.paymentAmount}>
                  <Text textBreakStrategy="simple" style={[styles.itemTitle, styles.alignEnd]}>{amount(payment.amount)}</Text>
                  <Text textBreakStrategy="simple" style={[styles.body, styles.alignEnd, { color: activityColor }]}>{paymentActivity}</Text>
                </View>
              </Pressable>
            </View>
          ) : null}

          {!pending && !investment && qard ? (
            <Pressable accessibilityRole="button" onPress={() => router.navigate("/(tabs)/qard")}
              style={({ pressed }) => [styles.card, styles.infoRow, pressed && styles.pressed]}>
              <View style={styles.square}><ShieldCheck size={20} color={green} /></View>
              <View style={styles.copy}>
                <Text textBreakStrategy="simple" style={styles.itemTitle}>সুদমুক্ত কর্জ</Text>
                <Text textBreakStrategy="simple" style={styles.body}>
                  সদস্যপদের মেয়াদ {toBengaliNumerals(qard.monthsActive)} / {toBengaliNumerals(qard.monthsRequired)} মাস
                </Text>
              </View>
              <ChevronRight size={18} color={green} />
            </Pressable>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function BalanceDetail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text textBreakStrategy="simple" style={[styles.fundName, styles.detailLabel]}>{label}</Text>
      <Text textBreakStrategy="simple" style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function HomeAction({ title, onPress, primary }: { title: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.action, primary && styles.primary, pressed && styles.pressed]}>
      <Text textBreakStrategy="simple" style={[styles.actionTitle, primary && styles.onForest]}>{title}</Text>
      <View pointerEvents="none" style={styles.actionIcon}>
        <ArrowRight size={18} color={primary ? colors.card : green} accessible={false} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  scroll: { width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 24, paddingTop: 10, paddingBottom: 22, gap: 16 },
  greeting: { gap: 1, marginTop: 2 },
  name: { fontFamily: fonts.heading, fontSize: 33, lineHeight: 47, color: ink },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: muted },
  row: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8,
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  copy: { flex: 1, minWidth: 0 },
  verification: {
    borderWidth: 1, borderColor: amberBorder, borderRadius: 13, backgroundColor: amber,
    padding: 14, gap: 10,
  },
  verificationIcon: {
    width: 37, height: 37, borderRadius: 10, borderWidth: 1, borderColor: amberBorder,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  balance: { borderRadius: 15, backgroundColor: forest, padding: 17, gap: 8 },
  fund: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 9 },
  fundIcon: {
    width: 28, height: 28, flexShrink: 0, borderRadius: 8, backgroundColor: "#23543B", alignItems: "center", justifyContent: "center",
  },
  fundName: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, fontWeight: "700", color: mutedOnForest },
  onForest: { color: colors.card },
  balanceValue: { fontFamily: fonts.heading, fontSize: 39, lineHeight: 55, color: colors.card },
  balanceDetails: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6 },
  detail: { flexGrow: 1, flexBasis: 110, minWidth: 0 },
  detailLabel: { fontSize: 13, lineHeight: 21, fontWeight: "400" },
  detailValue: { fontFamily: fonts.body, fontSize: 19, fontWeight: "700", lineHeight: 29, color: colors.card },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 23, lineHeight: 34, color: ink },
  group: { gap: 7 },
  card: { padding: 15, borderRadius: 13, borderWidth: 1, borderColor: border, backgroundColor: colors.card, gap: 9 },
  status: { maxWidth: "66%", flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 7, paddingVertical: 5, paddingHorizontal: 10 },
  badgeText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, flexShrink: 1, fontWeight: "700", paddingHorizontal: 2 },
  locked: { color: colors.gold800 },
  installmentValue: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 40, color: ink },
  amountRow: { flexWrap: "wrap", rowGap: 2 },
  action: {
    minHeight: 48, borderRadius: 11, borderWidth: 1, borderColor: border, backgroundColor: colors.card,
    paddingHorizontal: 40, paddingVertical: 8, alignItems: "center", justifyContent: "center",
  },
  primary: { backgroundColor: green, borderColor: green },
  actionTitle: {
    alignSelf: "stretch", paddingHorizontal: 6,
    fontFamily: fonts.body, fontSize: 18, lineHeight: 28, fontWeight: "700", color: green, textAlign: "center",
  },
  actionIcon: { position: "absolute", right: 13 },
  pressed: { opacity: 0.76 },
  itemTitle: { fontFamily: fonts.body, fontSize: 17, lineHeight: 27, fontWeight: "700", color: ink },
  square: { width: 37, height: 37, borderRadius: 10, backgroundColor: mint, alignItems: "center", justifyContent: "center" },
  alignEnd: { textAlign: "right" },
  paymentAmount: { maxWidth: "44%", flexShrink: 1 },
  textButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  link: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, fontWeight: "700", color: green, paddingHorizontal: 2 },
});
