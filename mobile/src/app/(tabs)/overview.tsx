import { useState } from "react";
import { useRouter } from "expo-router";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  IdCard,
  Layers,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react-native";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { AcsAlert, AcsBadge, AcsButton, AcsCard } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import {
  currentDhakaDay,
  formatBDT,
  formatMonthLabel,
  fundTypeLabel,
  memberStatusLabel,
  toBengaliNumerals,
} from "@/lib/format";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

export default function OverviewScreen() {
  const router = useRouter();
  const { member, metrics, accessRestricted, refreshDashboard } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await refreshDashboard();
    } finally {
      setRefreshing(false);
    }
  }

  if (!member) return null;

  if (accessRestricted && accessRestricted !== "ACTIVE" && accessRestricted !== "PENDING") {
    return (
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />}
      >
        <AcsCard>
          <AcsAlert
            tone="danger"
            message={`আপনার অ্যাকাউন্টের বর্তমান অবস্থা: ${memberStatusLabel(accessRestricted)}। বিস্তারিত জানতে সমবায় কার্যালয়ে যোগাযোগ করুন।`}
          />
          <AcsButton title="প্রোফাইল দেখুন" onPress={() => router.push("/profile")} variant="outline" />
        </AcsCard>
      </ScrollView>
    );
  }

  const dhakaDay = currentDhakaDay();
  const inCollectionWindow = dhakaDay >= 1 && dhakaDay <= 10;
  const monthStatus = metrics?.currentMonthStatus ?? "DUE";
  const statusMap = {
    PAID: { label: "পরিশোধিত", tone: "emerald" as const, Icon: CheckCircle2 },
    PARTIAL: { label: "আংশিক পরিশোধিত", tone: "warning" as const, Icon: Clock },
    PENDING: { label: "যাচাই অপেক্ষমাণ", tone: "gold" as const, Icon: Clock },
    REJECTED: { label: "বাতিলকৃত", tone: "danger" as const, Icon: AlertCircle },
    DUE: { label: "বকেয়া", tone: "warning" as const, Icon: AlertCircle },
  }[monthStatus];

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor={colors.emerald800}
        />
      }
    >
      {member.status === "PENDING" ? (
        <AcsCard style={styles.pendingBanner}>
          <View style={styles.rowStart}>
            <View style={styles.pendingIcon}>
              <IdCard size={20} color={colors.warningText} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.pendingTitle}>জাতীয় পরিচয়পত্র যাচাই বাকি</Text>
              <Text style={styles.pendingBody}>
                আপনার অ্যাকাউন্ট তৈরি হয়েছে। কিস্তি জমা ও ঋণের আবেদন করতে NID যাচাই সম্পন্ন করতে হবে।
              </Text>
            </View>
          </View>
          <AcsButton
            title="যাচাইয়ের তথ্য দেখুন"
            onPress={() => router.push("/profile")}
            variant="outline"
            icon={<ArrowRight size={16} color={colors.emerald800} />}
            style={styles.mtMd}
          />
        </AcsCard>
      ) : null}

      <AcsCard style={styles.heroCard}>
        <View style={styles.rowBetween}>
          <View style={styles.flex}>
            <Text style={styles.welcomeLabel}>আসসালামু আলাইকুম,</Text>
            <Text style={styles.memberName}>{member.fullName}</Text>
          </View>
          <AcsBadge
            label={memberStatusLabel(member.status)}
            tone={member.status === "ACTIVE" ? "emerald" : "warning"}
          />
        </View>
        <Text style={styles.fundMeta}>{fundTypeLabel(member.fundType)}</Text>

        <View style={styles.heroDivider} />

        <Text style={styles.balanceLabel}>মোট সঞ্চিত স্থিতি</Text>
        <Text style={styles.balanceAmount}>
          {formatBDT(metrics?.totalAccumulatedSavings ?? 0)}
        </Text>

        <View style={styles.statGrid}>
          <View style={styles.statPill}>
            <Layers size={16} color={colors.gold400} />
            <Text style={styles.statPillText}>
              {toBengaliNumerals(metrics?.activeShares ?? member.activeShares)} টি শেয়ার
            </Text>
          </View>
          <View style={styles.statPill}>
            <Coins size={16} color={colors.gold400} />
            <Text style={styles.statPillText}>
              মাসিক {formatBDT(metrics?.monthlyCommitment ?? member.monthlyCommitment)}
            </Text>
          </View>
        </View>
      </AcsCard>

      <AcsCard style={styles.sectionCard}>
        <View style={styles.rowBetween}>
          <View style={styles.rowStart}>
            <Calendar size={18} color={colors.emerald800} />
            <Text style={styles.cardTitle}>
              চলতি মাসের কিস্তি ({formatMonthLabel(metrics?.currentYearMonth ?? "")})
            </Text>
          </View>
          <AcsBadge label={statusMap.label} tone={statusMap.tone} />
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>পরিশোধিত</Text>
            <Text style={styles.metricVal}>{formatBDT(metrics?.currentMonthPaidAmount ?? 0)}</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>অপেক্ষমাণ</Text>
            <Text style={styles.metricVal}>
              {formatBDT(metrics?.currentMonthPendingAmount ?? 0)}
            </Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>বকেয়া</Text>
            <Text style={[styles.metricVal, { color: colors.warningText }]}>
              {formatBDT(metrics?.currentMonthDueAmount ?? 0)}
            </Text>
          </View>
        </View>

        {metrics?.currentMonthPayment?.rejectionReason ? (
          <AcsAlert
            tone="danger"
            message={`বাতিলের কারণ: ${metrics.currentMonthPayment.rejectionReason}`}
          />
        ) : null}

        <View style={styles.windowBox}>
          <Text style={styles.windowText}>
            মাসিক কিস্তি সংগ্রহের সময়সীমা: প্রতি মাসের ১–১০ তারিখ{" "}
            {inCollectionWindow ? "(বর্তমানে চলমান)" : "(সময়সীমা অতিক্রান্ত)"}
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(100, Math.round((dhakaDay / 10) * 100))}%` },
              ]}
            />
          </View>
        </View>

        <AcsButton
          title="কিস্তি জমা ও রসিদ দেখুন"
          onPress={() => router.push("/(tabs)/payments")}
          icon={<Wallet size={17} color="#FFFFFF" />}
        />
      </AcsCard>

      {member.fundType === "INVESTMENT" ? (
        <AcsCard style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <View style={styles.rowStart}>
              <TrendingUp size={18} color={colors.emerald800} />
              <Text style={styles.cardTitle}>হালাল মুনাফার সারসংক্ষেপ</Text>
            </View>
            <AcsBadge label="৬০% লভ্যাংশ" tone="gold" />
          </View>
          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>মোট অর্জিত মুনাফা</Text>
              <Text style={[styles.metricVal, { color: colors.emerald800 }]}>
                {formatBDT(metrics?.totalProfitEarned ?? 0)}
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>মুনাফার হার (ROS)</Text>
              <Text style={styles.metricVal}>
                {toBengaliNumerals(metrics?.returnOnSpentPercent ?? "0.0")}%
              </Text>
            </View>
          </View>
          <AcsButton
            title="বিস্তারিত মুনাফা বিবরণী"
            onPress={() => router.push("/(tabs)/returns")}
            variant="outline"
          />
        </AcsCard>
      ) : (
        <AcsCard style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <View style={styles.rowStart}>
              <ShieldCheck size={18} color={colors.emerald800} />
              <Text style={styles.cardTitle}>কর্জে হাসানা (সুদমুক্ত ঋণ)</Text>
            </View>
            <AcsBadge
              label={metrics?.qardStatus.isEligible ? "যোগ্য" : "প্রস্তুতিমূলক"}
              tone={metrics?.qardStatus.isEligible ? "emerald" : "gold"}
            />
          </View>
          <Text style={styles.qardDesc}>
            সদস্যপদের মেয়াদ:{" "}
            {toBengaliNumerals(metrics?.qardStatus.monthsActive ?? 0)} /{" "}
            {toBengaliNumerals(metrics?.qardStatus.monthsRequired ?? 12)} মাস • সম্ভাব্য সীমা:{" "}
            {formatBDT(metrics?.qardStatus.maxBorrowingLimit ?? 0)}
          </Text>
          <AcsButton
            title="কর্জ আবেদন দেখুন"
            onPress={() => router.push("/(tabs)/qard")}
            variant="outline"
          />
        </AcsCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: 32, gap: spacing.md },
  flex: { flex: 1 },
  rowStart: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  mtMd: { marginTop: spacing.md },
  pendingBanner: {
    backgroundColor: colors.warningBg,
    borderColor: "#FCD34D",
  },
  pendingIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: "#FDE68A",
    alignItems: "center",
    justifyContent: "center",
  },
  pendingTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 25,
    color: colors.emerald950,
  },
  pendingBody: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.warningText,
    marginTop: 2,
  },
  heroCard: {
    backgroundColor: colors.emerald950,
    borderColor: colors.emerald900,
  },
  welcomeLabel: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.emerald100,
  },
  memberName: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 34,
    color: "#FFFFFF",
  },
  fundMeta: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.gold400,
    marginTop: 4,
  },
  heroDivider: {
    height: 1,
    backgroundColor: colors.emerald800,
    marginVertical: spacing.md,
  },
  balanceLabel: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.emerald100,
  },
  balanceAmount: {
    fontFamily: fonts.heading,
    fontSize: 34,
    lineHeight: 44,
    color: "#FFFFFF",
    marginTop: 2,
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: spacing.md,
  },
  statPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.emerald900,
    borderWidth: 1,
    borderColor: colors.emerald800,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  statPillText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  sectionCard: { gap: spacing.md },
  cardTitle: {
    fontFamily: fonts.heading,
    fontSize: 19,
    lineHeight: 27,
    color: colors.emerald950,
    flexShrink: 1,
  },
  metricsRow: {
    flexDirection: "row",
    gap: 8,
  },
  metricBox: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.paper,
    padding: spacing.sm,
  },
  metricLabel: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: colors.muted,
  },
  metricVal: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "700",
    color: colors.heading,
    marginTop: 2,
  },
  windowBox: {
    backgroundColor: colors.emerald50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.emerald100,
    padding: spacing.sm,
    gap: 6,
  },
  windowText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.emerald900,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.emerald100,
    overflow: "hidden",
  },
  progressFill: {
    height: 6,
    backgroundColor: colors.emerald800,
  },
  qardDesc: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 23,
    color: colors.body,
  },
});
