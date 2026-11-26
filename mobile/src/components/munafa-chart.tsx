import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { authColors, authStyles } from "@/components/auth-ui";
import { distributionChartEntries, distributionChartScale } from "@/lib/munafa";
import { passbookMoney } from "@/lib/passbook-document";
import type { ProfitCreditItem } from "@/lib/types";
import { colors, fonts } from "@/theme/tokens";

const plotTop = 26;
const plotHeight = 105;
const chartHeight = 176;
const minimumColumnWidth = 72;
const lastBarColor = authColors.primary;
const earlierBarColor = "#B8D6C0";

const axisNumber = (amount: number) => passbookMoney(amount).replace("৳", "");

export function MunafaChart({
  entries, onSelect,
}: { entries: ProfitCreditItem[]; onSelect: (entry: ProfitCreditItem) => void }) {
  const chart = useMemo(() => distributionChartEntries(entries), [entries]);
  const { min, max, ticks } = useMemo(() => distributionChartScale(
    chart.map(({ entry }) => entry.profitAmount),
  ), [chart]);
  const [viewport, setViewport] = useState(0);

  if (chart.length === 0) return null;

  const axisWidth = Math.max(52, ...ticks.map((amount) => axisNumber(amount).length * 9 + 6));
  const columnWidth = Math.max(minimumColumnWidth, ...chart.map(({ entry }) => axisNumber(entry.profitAmount).length * 10 + 12));
  const plotWidth = Math.max(viewport, chart.length * columnWidth);
  const y = (amount: number) => plotTop + (max - amount) / (max - min) * plotHeight;
  const zero = y(0);

  return (
    <View style={styles.card}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.axis, { width: axisWidth }]}>
        <Text textBreakStrategy="simple" style={[styles.axisText, styles.currency]}>৳</Text>
        {ticks.map((amount, index) => (
          <Text key={index} numberOfLines={1} textBreakStrategy="simple" style={[styles.axisText, styles.tick, { top: y(amount) - 9 }]}>
            {axisNumber(amount)}
          </Text>
        ))}
      </View>
      <View style={styles.viewport} onLayout={(event) => setViewport(event.nativeEvent.layout.width)}>
        <ScrollView horizontal showsHorizontalScrollIndicator={plotWidth > viewport} style={styles.scroll}>
          <View style={[styles.plot, { width: plotWidth }]}>
            {ticks.map((amount, index) => (
              <View key={index} style={[styles.grid, amount === 0 && styles.baseline, { top: y(amount) }]} />
            ))}
            <View style={styles.bars}>
              {chart.map(({ entry, label }, index) => {
                const value = entry.profitAmount;
                const valueY = y(value);
                const top = Math.min(zero, valueY);
                const height = Math.max(1, Math.abs(zero - valueY));
                const last = index === chart.length - 1;
                return (
                  <Pressable key={entry.id} accessibilityRole="button"
                    accessibilityLabel={`${entry.distribution.cycleName}, মুনাফা ${passbookMoney(value)}`}
                    accessibilityHint="বণ্টনের বিবরণ দেখুন"
                    onPress={() => onSelect(entry)}
                    style={({ pressed }) => [styles.column, pressed && authStyles.pressed]}>
                    <Text numberOfLines={1} textBreakStrategy="simple" style={[styles.value, { top: value < 0 ? valueY + 2 : top - 21 }]}>
                      {axisNumber(value)}
                    </Text>
                    <View style={[styles.bar, value < 0 ? styles.negativeBar : styles.positiveBar,
                      { top, height, backgroundColor: last ? lastBarColor : earlierBarColor }]} />
                    <Text numberOfLines={1} textBreakStrategy="simple" style={styles.month}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row", backgroundColor: colors.card, borderColor: authColors.border,
    borderWidth: 1, borderRadius: 13, paddingHorizontal: 12, paddingTop: 9, paddingBottom: 8,
  },
  axis: { height: chartHeight, marginRight: 6 },
  axisText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 19, color: authColors.muted },
  currency: { left: 2, top: 0, position: "absolute" },
  tick: { right: 0, left: 0, position: "absolute", textAlign: "right" },
  viewport: { flex: 1, minWidth: 0 },
  scroll: { flexGrow: 0 },
  plot: { height: chartHeight },
  grid: { position: "absolute", left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: "#E6EBE5" },
  baseline: { backgroundColor: "#CDDBD0" },
  bars: { flexDirection: "row", height: chartHeight },
  column: { flex: 1, alignItems: "center", minWidth: 0 },
  bar: { width: 36, maxWidth: "62%", position: "absolute" },
  positiveBar: { borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  negativeBar: { borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
  value: {
    position: "absolute", left: 2, right: 2, textAlign: "center",
    fontFamily: fonts.body, fontSize: 13, lineHeight: 20, fontWeight: "700", color: authColors.primary,
  },
  month: {
    position: "absolute", top: 152, left: 2, right: 2, textAlign: "center",
    fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: authColors.muted,
  },
});
