import { useCallback, useEffect, useState } from "react";
import { TrendingUp } from "lucide-react-native";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { AcsAlert, AcsBadge, AcsCard } from "@/components/ui";
import { apiRequest } from "@/lib/api";
import { formatBDT, formatDate, toBengaliNumerals } from "@/lib/format";
import type { ReturnsResponse } from "@/lib/types";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

export default function ReturnsScreen() {
  const [data, setData] = useState<ReturnsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<ReturnsResponse>("/api/v1/member/returns");
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "মুনাফা বিবরণী লোড ব্যর্থ।");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<ReturnsResponse>("/api/v1/member/returns")
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "মুনাফা বিবরণী লোড ব্যর্থ।");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.emerald800} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void load();
          }}
          tintColor={colors.emerald800}
        />
      }
    >
      {error ? <AcsAlert message={error} tone="danger" /> : null}

      <AcsCard style={styles.summaryCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>হালাল লভ্যাংশের হিসাব</Text>
          <AcsBadge label="৬০% বণ্টন" tone="gold" />
        </View>
        <View style={styles.grid}>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>বিনিয়োগকৃত মূলধন</Text>
            <Text style={styles.boxVal}>{formatBDT(data?.currentCapital ?? 0)}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>মোট অর্জিত মুনাফা</Text>
            <Text style={[styles.boxVal, { color: colors.emerald800 }]}>
              {formatBDT(data?.totalProfitEarned ?? 0)}
            </Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>মুনাফার হার (ROS)</Text>
            <Text style={styles.boxVal}>{toBengaliNumerals(data?.returnOnSpent ?? "0.00")}%</Text>
          </View>
        </View>
      </AcsCard>

      <Text style={styles.sectionTitle}>বণ্টন চক্রের ইতিহাস</Text>

      {!data?.history.length ? (
        <AcsCard style={styles.emptyCard}>
          <TrendingUp size={26} color={colors.muted} />
          <Text style={styles.emptyText}>এখনও কোনো মুনাফা বণ্টন সম্পন্ন হয়নি।</Text>
        </AcsCard>
      ) : (
        data.history.map((item) => (
          <AcsCard key={item.id} style={styles.cycleCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.cycleName}>{item.distribution.cycleName}</Text>
              <Text style={styles.cycleProfit}>+ {formatBDT(item.profitAmount)}</Text>
            </View>
            <Text style={styles.cycleMeta}>
              শেয়ার: {toBengaliNumerals(item.shareCount)} টি • প্রতি শেয়ার:{" "}
              {formatBDT(item.distribution.profitPerShare)} • তারিখ: {formatDate(item.creditedAt)}
            </Text>
          </AcsCard>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper },
  scroll: { padding: spacing.lg, paddingBottom: 32, gap: spacing.md },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  summaryCard: { gap: spacing.md },
  title: { fontFamily: fonts.heading, fontSize: 21, lineHeight: 29, color: colors.emerald950 },
  grid: { gap: 8 },
  box: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.paper,
    padding: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  boxLabel: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  boxVal: { fontFamily: fonts.body, fontSize: 18, lineHeight: 25, fontWeight: "700", color: colors.heading },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 19, lineHeight: 27, color: colors.emerald950 },
  emptyCard: { alignItems: "center", paddingVertical: spacing.xl, gap: 8 },
  emptyText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, color: colors.muted },
  cycleCard: { gap: 6 },
  cycleName: { flex: 1, fontFamily: fonts.heading, fontSize: 18, lineHeight: 25, color: colors.emerald950 },
  cycleProfit: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24, fontWeight: "700", color: colors.emerald800 },
  cycleMeta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted },
});
