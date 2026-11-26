import { useCallback, useMemo, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { Check, CheckCircle2, ChevronDown, ChevronRight } from "lucide-react-native";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { authColors, authStyles } from "@/components/auth-ui";
import { FundIcon, fundNames } from "@/components/fund-icon";
import { MemberHeader } from "@/components/member-header";
import { MemberSheet } from "@/components/member-sheet";
import { MunafaChart } from "@/components/munafa-chart";
import { AcsAlert, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { ApiError, apiRequest } from "@/lib/api";
import { toBengaliNumerals } from "@/lib/format";
import { distributionYear, munafaRatio } from "@/lib/munafa";
import { passbookDate, passbookMoney } from "@/lib/passbook-document";
import type { ProfitCreditItem, ReturnsResponse } from "@/lib/types";
import { colors, fonts } from "@/theme/tokens";

const forest = "#0E402A";
const forestMuted = "#C6DFCE";

function creditAmount(amount: number) {
  return `${amount > 0 ? "+" : ""}${passbookMoney(amount)}`;
}

export default function ReturnsScreen() {
  const router = useRouter();
  const { member } = useAuth();
  const owner = member?.id;
  const investment = member?.fundType === "INVESTMENT";
  const canView = investment && (member.status === "ACTIVE" || member.status === "PENDING");
  const requestId = useRef(0);
  const [response, setResponse] = useState<{ owner: string; data: ReturnsResponse } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"years" | ProfitCreditItem | null>(null);

  const data = canView && response?.owner === owner ? response?.data : null;
  const years = useMemo(() => {
    const available = new Set<string>();
    for (const entry of data?.history ?? []) {
      const year = distributionYear(entry);
      if (year) available.add(year);
    }
    return [...available].sort((a, b) => Number(b) - Number(a));
  }, [data]);
  const year = years.find((value) => value === selectedYear) ?? years[0];
  const entries = useMemo(() => (data?.history ?? [])
    .filter((entry) => !year || distributionYear(entry) === year)
    .sort((a, b) => Date.parse(b.creditedAt) - Date.parse(a.creditedAt) || b.id.localeCompare(a.id)), [data, year]);

  const load = useCallback(async () => {
    if (!canView || !owner) return;
    const request = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<ReturnsResponse>("/api/v1/member/returns");
      if (request !== requestId.current) return;
      if (result.fundType !== "INVESTMENT") {
        setResponse(null);
        setError("মুনাফার হিসাব বিনিয়োগ তহবিলের সদস্যদের জন্য প্রযোজ্য।");
        return;
      }
      setResponse({ owner, data: result });
    } catch (err) {
      if (request === requestId.current) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) setResponse(null);
        setError(err instanceof Error ? err.message : "মুনাফার হিসাব লোড করা যায়নি।");
      }
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [canView, owner]);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));

  if (!member) return null;

  const selectedEntry = sheet && sheet !== "years" ? entries.find(({ id }) => id === sheet.id) : undefined;
  const showYearPicker = sheet === "years" && years.length > 0;

  return (
    <View style={styles.screen}>
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.id}
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshing={Boolean(data && loading)}
        onRefresh={canView ? () => { void load(); } : undefined}
        ListHeaderComponent={
          <View style={styles.header}>
            <MemberHeader onOpenProfile={() => router.push("/profile")} />
            <Text accessibilityRole="header" textBreakStrategy="simple" style={styles.pageTitle}>মুনাফা</Text>
            {canView ? (
              <View style={styles.summary}>
                <View style={styles.fund}>
                  <View style={styles.heroIcon}><FundIcon fund="INVESTMENT" size={17} color="#D6EBDA" /></View>
                  <Text textBreakStrategy="simple" style={[styles.summaryLabel, styles.fundName]}>{fundNames.INVESTMENT}</Text>
                </View>
                <View>
                  <Text textBreakStrategy="simple" style={styles.summaryLabel}>মোট অর্জিত মুনাফা</Text>
                  <Text textBreakStrategy="simple" style={styles.total}>{data ? passbookMoney(data.totalProfitEarned) : "—"}</Text>
                </View>
                <View style={styles.figures}>
                  <Figure label="বর্তমান মূলধন" value={data ? passbookMoney(data.currentCapital) : "—"} />
                  <Figure label="মূলধনের তুলনায় মুনাফা" value={munafaRatio(data?.returnOnSpent, data?.currentCapital)} />
                </View>
              </View>
            ) : (
              <AcsAlert tone="warning" message={investment ? "মুনাফার হিসাব দেখতে সদস্য অ্যাক্সেস প্রয়োজন।" :
                "এই হিসাব বিনিয়োগ তহবিলের সদস্যদের জন্য প্রযোজ্য।"} />
            )}
            {error && canView ? (
              <View>
                <AcsAlert message={error} />
                <Pressable accessibilityRole="button" onPress={() => { void load(); }} style={styles.retry}>
                  <Text textBreakStrategy="simple" style={authStyles.link}>আবার চেষ্টা করুন</Text>
                </Pressable>
              </View>
            ) : null}
            {year ? (
              <>
                <View style={styles.chartHeader}>
                  <Text accessibilityRole="header" textBreakStrategy="simple" style={[styles.sectionTitle, styles.flex]}>বণ্টনভিত্তিক মুনাফা</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`বছর নির্বাচন করুন, ${toBengaliNumerals(year)}`}
                    onPress={() => setSheet("years")}
                    style={({ pressed }) => [styles.yearButton, pressed && authStyles.pressed]}>
                    <Text textBreakStrategy="simple" style={authStyles.link}>{toBengaliNumerals(year)}</Text>
                    <ChevronDown size={15} color={authColors.primary} accessible={false} />
                  </Pressable>
                </View>
                <MunafaChart entries={entries} onSelect={setSheet} />
              </>
            ) : null}
            {canView && (data || !error) ? (
              <Text accessibilityRole="header" textBreakStrategy="simple" style={[styles.sectionTitle, styles.historyHeading]}>মুনাফার ইতিহাস</Text>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <DistributionRow entry={item} first={index === 0} last={index === entries.length - 1}
            onPress={() => setSheet(item)} />
        )}
        ListEmptyComponent={!canView || (!data && error) ? undefined : (
          <View style={styles.empty}>
            {!data && loading ? <ActivityIndicator size="small" color={authColors.primary} /> :
              <FundIcon fund="INVESTMENT" size={21} color={authColors.muted} />}
            <Text textBreakStrategy="simple" style={[authStyles.muted, styles.flex]}>
              {!data && loading ? "মুনাফার হিসাব লোড হচ্ছে।" : "এখনও কোনো মুনাফা দেওয়া হয়নি।"}
            </Text>
          </View>
        )}
      />

      <MemberSheet visible={canView && Boolean(showYearPicker || selectedEntry)}
        title={showYearPicker ? "বছর নির্বাচন করুন" : "মুনাফার বিবরণ"}
        onClose={() => setSheet(null)}>
        {showYearPicker ? (
          <View accessibilityRole="radiogroup" style={styles.yearOptions}>
            {years.map((value) => (
              <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: value === year }}
                onPress={() => { setSelectedYear(value); setSheet(null); }}
                style={({ pressed }) => [styles.yearOption, value === year && styles.yearActive, pressed && authStyles.pressed]}>
                <Text textBreakStrategy="simple" style={authStyles.label}>{toBengaliNumerals(value)}</Text>
                {value === year ? <Check size={18} color={authColors.primary} accessible={false} /> : null}
              </Pressable>
            ))}
          </View>
        ) : selectedEntry ? <DistributionDetails entry={selectedEntry} /> : null}
      </MemberSheet>
    </View>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.figure}>
      <Text textBreakStrategy="simple" style={styles.summaryLabel}>{label}</Text>
      <Text textBreakStrategy="simple" style={styles.figureValue}>{value}</Text>
    </View>
  );
}

function DistributionRow({ entry, first, last, onPress }: {
  entry: ProfitCreditItem; first: boolean; last: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityHint="বণ্টনের বিবরণ দেখুন" onPress={onPress}
      style={({ pressed }) => [styles.historyRow, first && styles.firstRow, last && styles.lastRow,
        pressed && authStyles.pressed]}>
      {!first ? <View style={styles.rule} /> : null}
      <View style={styles.rowIcon}><FundIcon fund="INVESTMENT" size={20} color={authColors.primary} /></View>
      <View style={styles.flex}>
        <AcsText style={authStyles.label} englishWeight="semibold">{entry.distribution.cycleName}</AcsText>
        <AcsText style={styles.date}>{passbookDate(entry.creditedAt)}</AcsText>
      </View>
      <Text textBreakStrategy="simple" style={styles.credit}>{creditAmount(entry.profitAmount)}</Text>
      <ChevronRight size={15} color={authColors.muted} accessible={false} />
    </Pressable>
  );
}

function DistributionDetails({ entry }: { entry: ProfitCreditItem }) {
  const details = [
    ["চক্র শেষের তারিখ", passbookDate(entry.distribution.cycleEndDate)],
    ["মুনাফা যোগের তারিখ", passbookDate(entry.creditedAt)],
    ["এই বণ্টনে শেয়ার", `${toBengaliNumerals(entry.shareCount)}টি`],
    ["প্রতি শেয়ারে মুনাফা", passbookMoney(entry.distribution.profitPerShare)],
  ];
  return (
    <>
      <View style={styles.detailCard}>
        <View style={styles.detailHeading}>
          <View style={styles.rowIcon}><FundIcon fund="INVESTMENT" size={20} color={authColors.primary} /></View>
          <AcsText style={[authStyles.label, styles.flex]} englishWeight="semibold">{entry.distribution.cycleName}</AcsText>
        </View>
        <View style={styles.detailHeading}>
          <Text textBreakStrategy="simple" style={[authStyles.muted, styles.flex]}>আপনার মুনাফা</Text>
          <Text textBreakStrategy="simple" style={styles.detailAmount}>{creditAmount(entry.profitAmount)}</Text>
        </View>
      </View>
      <View>
        {details.map(([label, value]) => (
          <View key={label} style={styles.detailRow}>
            <Text textBreakStrategy="simple" style={[authStyles.muted, styles.flex]}>{label}</Text>
            <AcsText style={[authStyles.label, styles.detailValue]} englishWeight="semibold">{value}</AcsText>
          </View>
        ))}
      </View>
      <View style={styles.credited}>
        <CheckCircle2 size={19} color={authColors.primary} accessible={false} />
        <Text textBreakStrategy="simple" style={authStyles.link}>মুনাফা যোগ হয়েছে</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 24, paddingTop: 10, paddingBottom: 22 },
  header: { gap: 13 },
  pageTitle: { fontFamily: fonts.heading, fontSize: 37, lineHeight: 53, color: authColors.heading },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 23, lineHeight: 34, color: authColors.heading },
  summary: { padding: 17, borderRadius: 15, gap: 7, backgroundColor: forest },
  fund: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroIcon: {
    width: 28, height: 28, borderRadius: 8, backgroundColor: "#23543B",
    alignItems: "center", justifyContent: "center",
  },
  fundName: { fontWeight: "700" },
  summaryLabel: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: forestMuted, flexShrink: 1 },
  total: { fontFamily: fonts.heading, fontSize: 37, lineHeight: 52, color: colors.card },
  figures: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  figure: { flexGrow: 1, flexBasis: 118, minWidth: 0 },
  figureValue: { fontFamily: fonts.body, fontSize: 18, lineHeight: 28, fontWeight: "700", color: colors.card },
  flex: { flex: 1, minWidth: 0 },
  chartHeader: { flexDirection: "row", alignItems: "center", gap: 7 },
  yearButton: {
    minHeight: 44, minWidth: 74, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 5,
    borderWidth: 1, borderColor: authColors.border, borderRadius: 10, backgroundColor: colors.card,
  },
  historyHeading: { marginBottom: 5 },
  yearOptions: { gap: 8 },
  yearOption: {
    minHeight: 48, paddingHorizontal: 14, borderRadius: 11, borderWidth: 1, borderColor: authColors.border,
    backgroundColor: colors.card, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  yearActive: { backgroundColor: authColors.selected, borderColor: authColors.primary },
  historyRow: {
    minHeight: 61, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 8,
    borderLeftWidth: 1, borderRightWidth: 1, borderColor: authColors.border, backgroundColor: colors.card,
  },
  firstRow: { borderTopWidth: 1, borderTopLeftRadius: 13, borderTopRightRadius: 13 },
  lastRow: { borderBottomWidth: 1, borderBottomLeftRadius: 13, borderBottomRightRadius: 13 },
  rule: { position: "absolute", top: 0, left: 16, right: 16, height: StyleSheet.hairlineWidth, backgroundColor: authColors.border },
  rowIcon: {
    width: 37, height: 37, borderRadius: 10, backgroundColor: authColors.selected, alignItems: "center", justifyContent: "center",
  },
  date: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: authColors.muted },
  credit: {
    maxWidth: "42%", flexShrink: 1, textAlign: "right", fontFamily: fonts.body,
    fontSize: 17, lineHeight: 27, color: authColors.primary, fontWeight: "700", paddingHorizontal: 2,
  },
  empty: {
    minHeight: 70, padding: 16, flexDirection: "row", alignItems: "center", gap: 9,
    borderRadius: 13, borderWidth: 1, borderColor: authColors.border, backgroundColor: colors.card,
  },
  retry: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  detailCard: { borderWidth: 1, borderColor: authColors.border, borderRadius: 13, backgroundColor: colors.card, padding: 15, gap: 10 },
  detailHeading: { flexDirection: "row", alignItems: "center", gap: 9 },
  detailAmount: {
    flexShrink: 1, maxWidth: "54%", textAlign: "right", fontFamily: fonts.heading,
    fontSize: 25, lineHeight: 36, color: authColors.primary,
  },
  detailRow: {
    minHeight: 41, paddingVertical: 7, flexDirection: "row", alignItems: "center", gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: authColors.border,
  },
  detailValue: { maxWidth: "58%", flexShrink: 1, textAlign: "right" },
  credited: {
    minHeight: 50, padding: 12, borderRadius: 11, backgroundColor: authColors.selected,
    flexDirection: "row", alignItems: "center", gap: 8,
  },
});
