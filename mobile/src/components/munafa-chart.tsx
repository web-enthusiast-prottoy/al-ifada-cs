import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { AppText } from "@/components/app-text";
import { authColors, authStyles } from "@/components/auth-ui";
import { distributionChartEntries, distributionChartScale } from "@/lib/munafa";
import { passbookMoney } from "@/lib/passbook-document";
import type { ProfitCreditItem } from "@/lib/types";
import { colors, fonts } from "@/theme/tokens";

const plotTop = 26;
const plotHeight = 105;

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
  const { fontScale } = useWindowDimensions();

  if (chart.length === 0) return null;

  const scale = Math.min(Math.max(fontScale, 1), 1.4);
  const labelHeight = Math.ceil(21 * scale);
  const chartHeight = plotHeight + 3 * labelHeight + 8;
  const axisWidth = Math.max(52, ...ticks.map((amount) => axisNumber(amount).length * 9 * scale + 6));
  const columnWidth = Math.max(minimumColumnWidth * scale, ...chart.map(({ entry, label }) =>
    Math.max(axisNumber(entry.profitAmount).length, label.length) * 10 * scale + 12));
  const plotWidth = Math.max(viewport, chart.length * columnWidth);
  const y = (amount: number) => Math.max(plotTop, labelHeight + 5) + (max - amount) / (max - min) * plotHeight;
  const zero = y(0);

  return (
    <View style={styles.card}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.axis, { width: axisWidth, height: chartHeight }]}>
        <AppText maxFontSizeMultiplier={1.4} style={[styles.axisText, styles.currency]}>৳</AppText>
        {ticks.map((amount, index) => (
          <AppText key={index} maxFontSizeMultiplier={1.4} style={[styles.axisText, styles.tick, { top: y(amount) - labelHeight / 2 }]}>
            {axisNumber(amount)}
          </AppText>
        ))}
      </View>
      <View style={styles.viewport} onLayout={(event) => setViewport(event.nativeEvent.layout.width)}>
        <ScrollView horizontal showsHorizontalScrollIndicator={plotWidth > viewport} style={styles.scroll}>
          <View style={{ width: plotWidth, height: chartHeight }}>
            {ticks.map((amount, index) => (
              <View key={index} style={[styles.grid, amount === 0 && styles.baseline, { top: y(amount) }]} />
            ))}
            <View style={[styles.bars, { height: chartHeight }]}>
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
                    <AppText maxFontSizeMultiplier={1.4} style={[styles.value, { top: value < 0 ? valueY + 2 : top - labelHeight }]}>
                      {axisNumber(value)}
                    </AppText>
                    <View style={[styles.bar, value < 0 ? styles.negativeBar : styles.positiveBar,
                      { top, height, backgroundColor: last ? lastBarColor : earlierBarColor }]} />
                    <AppText maxFontSizeMultiplier={1.4} style={[styles.month, { top: chartHeight - labelHeight - 3 }]}>{label}</AppText>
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
  axis: { marginRight: 6 },
  axisText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 19, color: authColors.muted },
  currency: { left: 2, top: 0, position: "absolute" },
  tick: { right: 0, left: 0, position: "absolute", textAlign: "right" },
  viewport: { flex: 1, minWidth: 0 },
  scroll: { flexGrow: 0 },
  grid: { position: "absolute", left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: "#E6EBE5" },
  baseline: { backgroundColor: "#CDDBD0" },
  bars: { flexDirection: "row" },
  column: { flex: 1, alignItems: "center", minWidth: 0 },
  bar: { width: 36, maxWidth: "62%", position: "absolute" },
  positiveBar: { borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  negativeBar: { borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
  value: {
    position: "absolute", left: 2, right: 2, textAlign: "center",
    fontFamily: fonts.body, fontSize: 13, lineHeight: 20, fontWeight: "700", color: authColors.primary,
  },
  month: {
    position: "absolute", left: 2, right: 2, textAlign: "center",
    fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: authColors.muted,
  },
});
