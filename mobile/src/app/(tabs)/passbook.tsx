import { useCallback, useEffect, useState } from "react";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { BookOpen, CheckCircle2, Download } from "lucide-react-native";
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { AcsAlert, AcsBadge, AcsButton, AcsCard } from "@/components/ui";
import { apiRequest } from "@/lib/api";
import { formatBDT, formatDate, paymentMethodLabel, toBengaliNumerals } from "@/lib/format";
import type { PassbookResponse } from "@/lib/types";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

export default function PassbookScreen() {
  const [data, setData] = useState<PassbookResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<PassbookResponse>("/api/v1/member/passbook");
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "পাস-বই লোড করা যায়নি।");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<PassbookResponse>("/api/v1/member/passbook")
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "পাস-বই লোড করা যায়নি।");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function exportPassbookPdf() {
    if (!data || exporting) return;
    setExporting(true);
    try {
      const rows = data.entries
        .map(
          (entry) => `
          <tr>
            <td>${formatDate(entry.entryDate)}</td>
            <td>${entry.particulars}</td>
            <td style="text-align:right;color:#0A5C36;">${entry.depositAmount > 0 ? formatBDT(entry.depositAmount) : "—"}</td>
            <td style="text-align:right;color:#DC2626;">${entry.withdrawalAmount > 0 ? formatBDT(entry.withdrawalAmount) : "—"}</td>
            <td style="text-align:right;font-weight:700;">${formatBDT(entry.runningBalance)}</td>
            <td style="font-size:11px;color:#0A5C36;">✓ ${entry.signatureHash.slice(0, 10)}</td>
          </tr>`,
        )
        .join("");

      const html = `
        <!DOCTYPE html>
        <html lang="bn">
          <head>
            <meta charset="utf-8" />
            <style>
              body { font-family: sans-serif; color: #1E293B; padding: 24px; }
              .cover { background: #04381C; color: #FFFFFF; padding: 18px; border-radius: 10px; border: 2px solid #C4981D; margin-bottom: 18px; }
              .motto { color: #F3CA4E; font-size: 13px; margin-top: 4px; }
              .meta { display: flex; justify-content: space-between; font-size: 13px; margin-top: 10px; color: #D1E7DD; }
              table { width: 100%; border-collapse: collapse; font-size: 12px; }
              th, td { border: 1px solid #E2E8F0; padding: 8px; text-align: left; }
              th { background: #F2F9F5; color: #091E13; }
            </style>
          </head>
          <body>
            <div class="cover">
              <div style="font-size:20px;font-weight:700;">আল - ইফাদা কো-অপারেটিভ সেভিংস — ডিজিটাল পাসবই</div>
              <div class="motto">“সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য”</div>
              <div class="meta">
                <span>সদস্য: ${data.member.name} (${data.member.memberId})</span>
                <span>পাসবই নং: ${data.passbookNumber || "অপেক্ষমাণ"}</span>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>তারিখ</th>
                  <th>বিবরণ</th>
                  <th style="text-align:right;">জমা (৳)</th>
                  <th style="text-align:right;">উত্তোলন (৳)</th>
                  <th style="text-align:right;">স্থিতি (৳)</th>
                  <th>স্বাক্ষর</th>
                </tr>
              </thead>
              <tbody>${rows || '<tr><td colspan="6" style="text-align:center;">কোনো লেনদেন পাওয়া যায়নি</td></tr>'}</tbody>
            </table>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "ডিজিটাল পাসবই PDF" });
      }
    } finally {
      setExporting(false);
    }
  }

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

      <View style={styles.leatherCover}>
        <View style={styles.coverTop}>
          <Image source={require("@/assets/brand/acs_logo.jpg")} style={styles.coverLogo} />
          <View style={styles.flex}>
            <Text style={styles.coverTitle}>ডিজিটাল পাস-বই</Text>
            <Text style={styles.coverMotto}>“সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য”</Text>
          </View>
        </View>

        <View style={styles.coverMetaGrid}>
          <View style={styles.coverMetaItem}>
            <Text style={styles.coverMetaLabel}>পাসবই নম্বর</Text>
            <Text style={styles.coverMetaVal}>{data?.passbookNumber || "অপেক্ষমাণ"}</Text>
          </View>
          <View style={styles.coverMetaItem}>
            <Text style={styles.coverMetaLabel}>সদস্য ও শেয়ার</Text>
            <Text style={styles.coverMetaVal}>
              {data?.member.memberId} • {toBengaliNumerals(data?.member.shares ?? 1)} শেয়ার
            </Text>
          </View>
        </View>
      </View>

      <AcsButton
        title={exporting ? "PDF তৈরি হচ্ছে..." : "পাসবই PDF ডাউনলোড / শেয়ার"}
        onPress={() => void exportPassbookPdf()}
        loading={exporting}
        variant="outline"
        icon={<Download size={17} color={colors.emerald800} />}
      />

      {!data?.entries.length ? (
        <AcsCard style={styles.emptyCard}>
          <BookOpen size={28} color={colors.muted} />
          <Text style={styles.emptyTitle}>এখনও কোনো অনুমোদিত এন্ট্রি নেই</Text>
          <Text style={styles.emptyBody}>
            আপনার কিস্তি অনুমোদিত হলে এখানে ডিজিটাল পাসবইয়ের খাতায় স্বয়ংক্রিয়ভাবে যুক্ত হবে।
          </Text>
        </AcsCard>
      ) : (
        data.entries.map((entry) => (
          <AcsCard key={entry.id} style={styles.entryCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.entryDate}>{formatDate(entry.entryDate)}</Text>
              <View style={styles.stampBadge}>
                <CheckCircle2 size={13} color={colors.emerald800} />
                <Text style={styles.stampText}>যাচাইকৃত</Text>
              </View>
            </View>

            <Text style={styles.entryTitle}>{entry.particulars}</Text>

            {entry.payment ? (
              <Text style={styles.entryMethod}>
                মাধ্যম: {paymentMethodLabel(entry.payment.paymentMethod)}
                {entry.payment.transactionId ? ` • ট্রানজেকশন: ${entry.payment.transactionId}` : ""}
              </Text>
            ) : null}

            <View style={styles.entryAmounts}>
              <View style={styles.amountCol}>
                <Text style={styles.amountLabel}>জমা</Text>
                <Text style={[styles.amountVal, { color: colors.emerald800 }]}>
                  {entry.depositAmount > 0 ? `+ ${formatBDT(entry.depositAmount)}` : "—"}
                </Text>
              </View>
              <View style={styles.amountCol}>
                <Text style={styles.amountLabel}>উত্তোলন</Text>
                <Text style={[styles.amountVal, { color: colors.danger }]}>
                  {entry.withdrawalAmount > 0 ? `- ${formatBDT(entry.withdrawalAmount)}` : "—"}
                </Text>
              </View>
              <View style={styles.amountCol}>
                <Text style={styles.amountLabel}>স্থিতি</Text>
                <Text style={styles.amountVal}>{formatBDT(entry.runningBalance)}</Text>
              </View>
            </View>

            <View style={styles.hashRow}>
              <AcsBadge label={`স্বাক্ষর কোড: ${entry.signatureHash.slice(0, 12)}`} tone="neutral" />
            </View>
          </AcsCard>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper },
  scroll: { padding: spacing.lg, paddingBottom: 32, gap: spacing.md },
  flex: { flex: 1 },
  leatherCover: {
    backgroundColor: colors.emerald900,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.gold600,
    padding: spacing.lg,
    gap: spacing.md,
  },
  coverTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  coverLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.gold400,
  },
  coverTitle: {
    fontFamily: fonts.heading,
    fontSize: 21,
    lineHeight: 29,
    color: "#FFFFFF",
  },
  coverMotto: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: colors.gold400,
  },
  coverMetaGrid: {
    flexDirection: "row",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: colors.emerald800,
    paddingTop: spacing.sm,
  },
  coverMetaItem: { flex: 1 },
  coverMetaLabel: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: colors.emerald100,
  },
  coverMetaVal: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  emptyCard: { alignItems: "center", paddingVertical: spacing.xxl, gap: 8 },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 17,
    lineHeight: 24,
    color: colors.heading,
  },
  emptyBody: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
    textAlign: "center",
  },
  entryCard: { gap: 8 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  entryDate: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    fontWeight: "600",
  },
  stampBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderColor: colors.emerald100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  stampText: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: colors.emerald800,
    fontWeight: "700",
  },
  entryTitle: {
    fontFamily: fonts.heading,
    fontSize: 16,
    lineHeight: 23,
    color: colors.emerald950,
  },
  entryMethod: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: colors.muted,
  },
  entryAmounts: {
    flexDirection: "row",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  amountCol: { flex: 1 },
  amountLabel: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: colors.muted,
  },
  amountVal: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.heading,
  },
  hashRow: { marginTop: 2 },
});
