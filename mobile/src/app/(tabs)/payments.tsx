import { useCallback, useMemo, useRef, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import { Calendar, Download, Receipt } from "lucide-react-native";
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { AuthMark, authStyles } from "@/components/auth-ui";
import { KistiForm, MethodPicker, MonthPicker, validInstallmentMonth, type KistiDraft } from "@/components/kisti-form";
import { KistiAction, PaymentHistoryRow, PaymentStatusPill, kistiColors, paymentStatuses } from "@/components/kisti-ui";
import { MemberHeader } from "@/components/member-header";
import { MemberSheet } from "@/components/member-sheet";
import { AcsAlert, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { ApiError, apiRequest } from "@/lib/api";
import { banglaDigitsToAscii, currentDhakaYearMonth, formatMonthLabel, toBengaliNumerals } from "@/lib/format";
import { kistiReceipt, receiptFields } from "@/lib/kisti-receipt";
import { passbookMoney } from "@/lib/passbook-document";
import { exportPassbook } from "@/lib/passbook-export";
import type { PaymentItem, PaymentsResponse } from "@/lib/types";
import { colors, fonts } from "@/theme/tokens";

const filters = ["all", "PENDING", "VERIFIED", "REJECTED", "REVERSED"] as const;
type Filter = typeof filters[number];
type Stage = "methods" | "form" | "month";

function newDraft(month: string, amount: number): KistiDraft {
  return { month, amount: toBengaliNumerals(amount), method: "BKASH", reference: "", sender: "", slip: null };
}

export default function PaymentsScreen() {
  const router = useRouter();
  const { installmentMonth, receiptId } = useLocalSearchParams<{ installmentMonth?: string; receiptId?: string }>();
  const { member, metrics, refreshDashboard } = useAuth();
  const owner = member?.id;
  const active = member?.status === "ACTIVE";
  const canView = active || member?.status === "PENDING";
  const currentMonth = metrics?.currentYearMonth ?? currentDhakaYearMonth();
  const commitment = metrics?.monthlyCommitment ?? member?.monthlyCommitment ?? 0;
  const due = metrics?.currentMonthDueAmount;
  const paid = metrics?.currentMonthPaidAmount;
  const pendingAmount = metrics?.currentMonthPendingAmount ?? 0;

  const requestId = useRef(0);
  const busyRef = useRef<"upload" | "submit" | null>(null);
  const exportBusy = useRef(false);
  const queuedReceipt = useRef<string | null>(null);
  const [response, setResponse] = useState<{ owner: string; data: PaymentsResponse } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [stage, setStage] = useState<Stage | null>(null);
  const [draft, setDraft] = useState<KistiDraft>(() => newDraft(currentMonth, commitment));
  const [copying, setCopying] = useState<string | null>(null);
  const [busy, setBusy] = useState<"upload" | "submit" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PaymentItem | null>(null);
  const data = canView && response?.owner === owner ? response?.data : null;
  const visiblePayments = useMemo(() => {
    const payments = data?.payments ?? [];
    return filter === "all" ? payments : payments.filter((payment) => payment.status === filter);
  }, [data, filter]);

  const load = useCallback(async () => {
    if (!owner || !canView) return;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<PaymentsResponse>("/api/v1/member/payments?statusVersion=2");
      if (id === requestId.current) setResponse({ owner, data: result });
    } catch (err) {
      if (id === requestId.current) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) setResponse(null);
        setError(err instanceof Error ? err.message : "কিস্তির ইতিহাস লোড করা যায়নি।");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [owner, canView]);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));

  const startPayment = useCallback((month: string) => {
    setDraft(newDraft(month, month === currentMonth && due && due > 0 ? due : commitment));
    setCopying(null);
    setFormError(null);
    setNotice(false);
    setReceipt(null);
    setStage("methods");
  }, [commitment, currentMonth, due]);

  useFocusEffect(useCallback(() => {
    if (loading || !data) return;
    if (typeof installmentMonth === "string" && installmentMonth) {
      router.setParams({ installmentMonth: undefined });
      if (active && validInstallmentMonth.test(installmentMonth)) startPayment(installmentMonth);
    } else if (typeof receiptId === "string" && receiptId) {
      router.setParams({ receiptId: undefined });
      const match = data.payments.find(({ id }) => id === receiptId);
      if (match) {
        setStage(null);
        setReceipt(match);
      }
    }
  }, [active, data, installmentMonth, loading, receiptId, router, startPayment]));

  function changeDraft(change: Partial<KistiDraft>) {
    setFormError(null);
    setDraft((current) => ({ ...current, ...change }));
  }

  function closeSheet() {
    if (busyRef.current) return;
    if (stage === "month") {
      setStage("form");
      return;
    }
    setStage(null);
    setReceipt(null);
  }

  async function copyAccount(value: string) {
    try {
      await Clipboard.setStringAsync(value);
      setCopying(value);
      setFormError(null);
    } catch {
      setFormError("নম্বর কপি করা যায়নি।");
    }
  }

  async function attachSlip() {
    if (!active || busyRef.current) return;
    busyRef.current = "upload";
    setBusy("upload");
    setFormError(null);
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      if (asset.fileSize && asset.fileSize > 4 * 1024 * 1024) {
        setFormError("স্লিপের ছবির আকার সর্বোচ্চ ৪ মেগাবাইট হতে পারবে।");
        return;
      }
      const upload = new FormData();
      const name = asset.fileName || "payment-slip.jpg";
      if (asset.file) upload.append("file", asset.file, name);
      else upload.append("file", { uri: asset.uri, name, type: asset.mimeType || "image/jpeg" } as unknown as Blob);
      const result = await apiRequest<{ key: string }>("/api/v1/member/payments/slip", {
        method: "POST", formData: upload,
      });
      changeDraft({ slip: { key: result.key, name: asset.fileName || "পেমেন্ট স্লিপ" } });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "স্লিপ আপলোড করা যায়নি।");
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  }

  async function submitPayment() {
    if (!active || busyRef.current) return;
    const rawAmount = banglaDigitsToAscii(draft.amount.trim());
    const amount = Number(rawAmount);
    const reference = draft.reference.trim();
    if (!validInstallmentMonth.test(draft.month)) {
      setFormError("সঠিক কিস্তির মাস নির্বাচন করুন।");
      return;
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(rawAmount) || amount <= 0 || amount > 10_000_000) {
      setFormError("সঠিক টাকার পরিমাণ দিন।");
      return;
    }
    if (reference.length < 4) {
      setFormError("সঠিক ট্রানজেকশন বা রেফারেন্স নম্বর দিন।");
      return;
    }
    busyRef.current = "submit";
    setBusy("submit");
    setFormError(null);
    try {
      await apiRequest("/api/v1/member/payments", {
        method: "POST",
        body: {
          installmentMonth: draft.month, amount, paymentMethod: draft.method,
          transactionId: reference, senderAccount: draft.sender.trim(), slipImageUrl: draft.slip?.key,
          receivingAccountRevision: data?.receivingAccountRevision,
        },
      });
      setStage(null);
      setFilter("all");
      setNotice(true);
      await Promise.allSettled([load(), refreshDashboard()]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "জমার তথ্য সংরক্ষণ করা যায়নি।");
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  }

  async function exportQueuedReceipt() {
    const html = queuedReceipt.current;
    if (!html) return;
    queuedReceipt.current = null;
    try {
      await exportPassbook(html, Platform.OS === "web" ? "print" : "share", "কিস্তির রসিদ PDF");
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : "রসিদের PDF তৈরি করা যায়নি।");
    } finally {
      exportBusy.current = false;
      setExporting(false);
    }
  }

  function shareReceipt() {
    if (!member || receipt?.status !== "VERIFIED" || exportBusy.current) return;
    exportBusy.current = true;
    queuedReceipt.current = kistiReceipt(receipt, member);
    setPdfError(null);
    setExporting(true);
    setReceipt(null);
    if (Platform.OS !== "ios") requestAnimationFrame(() => { void exportQueuedReceipt(); });
  }

  if (!member) return null;

  const sheetTitle = stage === "methods" ? "পেমেন্ট মাধ্যম" :
    stage === "month" ? "কিস্তির মাস" : stage === "form" ? "কিস্তির তথ্য জমা দিন" :
      receipt?.status === "VERIFIED" ? "কিস্তির রসিদ" : "জমার তথ্য";
  const sheetFooter = stage === "methods" ? (
    <KistiAction label="পরবর্তী ধাপ" onPress={() => setStage("form")} />
  ) : stage === "form" ? (
    <>
      <AppText style={styles.submitNote}>জমা দেওয়ার পর তথ্য যাচাই করা হবে।</AppText>
      <KistiAction label="তথ্য জমা দিন" onPress={() => { void submitPayment(); }}
        busy={busy === "submit"} disabled={busy === "upload"} />
    </>
  ) : !stage && receipt?.status === "VERIFIED" ? (
    <KistiAction label={Platform.OS === "web" ? "রসিদ প্রিন্ট / PDF" : "রসিদ PDF শেয়ার করুন"}
      variant="outline" icon={Download} busy={exporting} onPress={shareReceipt} />
  ) : undefined;

  return (
    <View style={styles.screen}>
      <FlatList
        data={visiblePayments}
        keyExtractor={(item) => item.id}
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshing={Boolean(data && loading)}
        onRefresh={canView ? () => { void Promise.allSettled([load(), refreshDashboard()]); } : undefined}
        ListHeaderComponent={
          <View style={styles.pageHeader}>
            <MemberHeader />
            <AppText accessibilityRole="header" style={styles.pageTitle}>কিস্তি</AppText>
            {canView ? (
              <View style={styles.summary}>
                <View style={styles.summaryMonth}>
                  <Calendar size={18} color={kistiColors.forestMuted} accessible={false} />
                  <AppText style={styles.summaryLabel}>{formatMonthLabel(currentMonth)}</AppText>
                </View>
                <View>
                  <AppText style={styles.summaryLabel}>চলতি মাসের বকেয়া</AppText>
                  <AppText style={styles.due}>{due === undefined ? "—" : passbookMoney(due)}</AppText>
                </View>
                <View style={styles.summaryFigures}>
                  <Figure label="মাসিক কিস্তি" value={passbookMoney(commitment)} />
                  <Figure label="পরিশোধিত" value={paid === undefined ? "—" : passbookMoney(paid)} />
                  {pendingAmount > 0 ? <Figure label="যাচাই চলছে" value={passbookMoney(pendingAmount)} /> : null}
                </View>
                {active ? <KistiAction label="কিস্তি জমা দিন" variant="inverse" disabled={!data}
                  onPress={() => startPayment(currentMonth)} /> :
                  <KistiAction label="যাচাই করুন" variant="inverse" onPress={() => router.navigate("/(tabs)/profile")} />}
              </View>
            ) : <AcsAlert message="কিস্তির তথ্য দেখতে সক্রিয় সদস্য অ্যাক্সেস প্রয়োজন।" />}
            {member.status === "PENDING" ? <AcsAlert tone="warning" message="কিস্তি জমা দিতে সদস্যপদ সক্রিয় হতে হবে।" /> : null}
            {error ? (
              <View>
                <AcsAlert message={error} />
                <Pressable accessibilityRole="button" onPress={() => { void load(); }} style={styles.retry}>
                  <AppText style={authStyles.link}>আবার চেষ্টা করুন</AppText>
                </Pressable>
              </View>
            ) : null}
            {notice ? <AcsAlert tone="success" message="কিস্তির তথ্য জমা হয়েছে। যাচাই চলছে।" /> : null}
            {pdfError ? <AcsAlert message={pdfError} /> : null}
            {canView ? (
              <View style={styles.historyHeader}>
                <AppText accessibilityRole="header" style={styles.sectionTitle}>কিস্তির ইতিহাস</AppText>
                <View style={styles.filters}>
                  {filters.map((value) => (
                    <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: value === filter }}
                      onPress={() => setFilter(value)}
                      style={({ pressed }) => [styles.filter, value === filter && styles.filterActive, pressed && authStyles.pressed]}>
                      <AppText style={[styles.filterText, value === filter && authStyles.link]}>
                        {value === "all" ? "সব" : paymentStatuses[value].label}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <PaymentHistoryRow payment={item} first={index === 0} last={index === visiblePayments.length - 1}
            onPress={() => { setStage(null); setReceipt(item); }} />
        )}
        ListEmptyComponent={!canView || (!data && error) ? undefined : (
          <View style={styles.empty}>
            {!data && loading ? <ActivityIndicator size="small" color={kistiColors.green} /> :
              <Receipt size={22} color={kistiColors.muted} accessible={false} />}
            <AppText style={[authStyles.muted, styles.flex]}>
              {!data && loading ? "কিস্তির ইতিহাস লোড হচ্ছে।" :
                filter === "all" ? "এখনও কোনো কিস্তির তথ্য নেই।" : "এই অবস্থায় কোনো কিস্তি নেই।"}
            </AppText>
          </View>
        )}
      />
      <MemberSheet visible={canView && (Boolean(receipt) || (active && Boolean(stage)))}
        title={sheetTitle} footer={sheetFooter} expanded={stage === "form"} busy={Boolean(busy)} onClose={closeSheet}
        onDismiss={() => { void exportQueuedReceipt(); }}>
        {stage === "methods" ? (
          <MethodPicker value={draft.method} onSelect={(method) => { setCopying(null); changeDraft({ method }); }} />
        ) : stage === "form" ? (
          <KistiForm draft={draft} fields={data?.receivingAccounts[draft.method] ?? []}
            error={formError} copying={copying} uploading={busy === "upload"} submitting={busy === "submit"}
            onChange={changeDraft} onMethod={() => setStage("methods")} onMonth={() => setStage("month")}
            onCopy={(value) => { void copyAccount(value); }} onPickSlip={() => { void attachSlip(); }} />
        ) : stage === "month" ? (
          <MonthPicker initialMonth={draft.month} onSelect={(month) => { changeDraft({ month }); setStage("form"); }} />
        ) : receipt ? <ReceiptDetails payment={receipt} /> : null}
      </MemberSheet>
    </View>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.figure}>
      <AppText style={styles.summaryLabel}>{label}</AppText>
      <AppText style={styles.figureValue}>{value}</AppText>
    </View>
  );
}

function ReceiptDetails({ payment }: { payment: PaymentItem }) {
  return (
    <View style={styles.receipt}>
      <View style={styles.receiptTop}>
        <View style={styles.receiptBrand}><AuthMark /><AppText style={authStyles.label}>আল-ইফাদা</AppText></View>
        <PaymentStatusPill status={payment.status} />
      </View>
      <View>
        <AppText style={authStyles.muted}>জমার পরিমাণ</AppText>
        <AppText style={styles.receiptAmount}>{passbookMoney(payment.amount)}</AppText>
      </View>
      <View>
        {receiptFields(payment).map(([label, value]) => (
          <View key={label} style={styles.receiptRow}>
            <AppText style={[authStyles.muted, styles.flex]}>{label}</AppText>
            <AcsText style={[authStyles.label, styles.receiptValue]} englishWeight="semibold">{value}</AcsText>
          </View>
        ))}
      </View>
      {payment.status === "REJECTED" && payment.rejectionReason ? <AcsAlert message={payment.rejectionReason} /> : null}
      {payment.status === "REVERSED" && payment.reversalReason ? <AcsAlert message={payment.reversalReason} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 24, paddingTop: 10, paddingBottom: 22 },
  pageHeader: { gap: 14 },
  pageTitle: { fontFamily: fonts.heading, fontSize: 37, lineHeight: 53, color: kistiColors.ink },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 35, color: kistiColors.ink },
  summary: { padding: 17, borderRadius: 15, backgroundColor: kistiColors.forest, gap: 10 },
  summaryMonth: { flexDirection: "row", alignItems: "center", gap: 8 },
  summaryLabel: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: kistiColors.forestMuted },
  due: { fontFamily: fonts.heading, fontSize: 37, lineHeight: 52, color: colors.card },
  summaryFigures: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  figure: { flexGrow: 1, flexBasis: 92, minWidth: 0 },
  figureValue: { fontFamily: fonts.body, fontSize: 18, lineHeight: 28, fontWeight: "700", color: colors.card },
  historyHeader: { gap: 3, marginBottom: 8 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  filter: { paddingHorizontal: 11, minHeight: 44, justifyContent: "center", borderRadius: 8 },
  filterActive: { backgroundColor: kistiColors.active },
  filterText: { fontFamily: fonts.body, fontSize: 15, fontWeight: "700", lineHeight: 24, color: kistiColors.muted, paddingHorizontal: 2 },
  empty: {
    minHeight: 82, padding: 16, flexDirection: "row", alignItems: "center", gap: 9,
    borderRadius: 13, borderWidth: 1, borderColor: kistiColors.border, backgroundColor: colors.card,
  },
  flex: { flex: 1, minWidth: 0 },
  retry: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  submitNote: { fontFamily: fonts.body, color: kistiColors.muted, fontSize: 14, lineHeight: 22, textAlign: "center" },
  receipt: { borderWidth: 1, borderColor: kistiColors.border, borderRadius: 14, backgroundColor: colors.card, padding: 15, gap: 13 },
  receiptTop: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  receiptBrand: { flexDirection: "row", alignItems: "center", gap: 8 },
  receiptAmount: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 48, color: kistiColors.ink },
  receiptRow: {
    minHeight: 40, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: kistiColors.border,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingVertical: 7,
  },
  receiptValue: { maxWidth: "56%", flexShrink: 1, textAlign: "right" },
});
