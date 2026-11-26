import { useCallback, useEffect, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  Check,
  Copy,
  Download,
  FileImage,
  Plus,
  Receipt,
  Upload,
  X,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AcsAlert, AcsBadge, AcsButton, AcsCard, AcsInput } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import {
  banglaDigitsToAscii,
  currentDhakaYearMonth,
  formatBDT,
  formatDate,
  formatMonthLabel,
  paymentMethodLabel,
  toBengaliNumerals,
} from "@/lib/format";
import type { PaymentItem, PaymentsResponse } from "@/lib/types";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

const PAYMENT_METHODS = [
  { id: "BKASH", label: "বিকাশ" },
  { id: "NAGAD", label: "নগদ" },
  { id: "ROCKET", label: "রকেট" },
  { id: "BANK_TRANSFER", label: "ব্যাংক" },
] as const;

export default function PaymentsScreen() {
  const router = useRouter();
  const { installmentMonth, receiptId } = useLocalSearchParams<{ installmentMonth?: string; receiptId?: string }>();
  const { member, metrics, refreshDashboard } = useAuth();
  const commitment = member?.monthlyCommitment ?? 1000;
  const [data, setData] = useState<PaymentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  const [submitOpen, setSubmitOpen] = useState(false);
  const [month, setMonth] = useState(currentDhakaYearMonth());
  const [amount, setAmount] = useState(String(commitment));
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]["id"]>("BKASH");
  const [trxId, setTrxId] = useState("");
  const [sender, setSender] = useState("");
  const [slipKey, setSlipKey] = useState<string | null>(null);
  const [slipName, setSlipName] = useState<string | null>(null);
  const [uploadingSlip, setUploadingSlip] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedReceipt, setSelectedReceipt] = useState<PaymentItem | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<PaymentsResponse>("/api/v1/member/payments");
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "পেমেন্ট তালিকা লোড ব্যর্থ।");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<PaymentsResponse>("/api/v1/member/payments")
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "পেমেন্ট তালিকা লোড ব্যর্থ।");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(useCallback(() => {
    if (loading) return;

    if (typeof installmentMonth === "string" && installmentMonth) {
      router.setParams({ installmentMonth: undefined });
      if (member?.status === "ACTIVE" && /^\d{4}-(0[1-9]|1[0-2])$/.test(installmentMonth)) {
        const due = installmentMonth === metrics?.currentYearMonth ? metrics.currentMonthDueAmount : 0;
        setFormError(null);
        setMonth(installmentMonth);
        setAmount(String(due > 0 ? due : commitment));
        setSubmitOpen(true);
      }
    }

    if (typeof receiptId === "string" && receiptId) {
      router.setParams({ receiptId: undefined });
      const receipt = data?.payments.find((payment) => payment.id === receiptId);
      if (receipt) setSelectedReceipt(receipt);
    }
  }, [commitment, data, installmentMonth, loading, member?.status, metrics, receiptId, router]));

  async function copyAccount(val: string) {
    await Clipboard.setStringAsync(val);
    setCopiedValue(val);
    setTimeout(() => setCopiedValue((prev) => (prev === val ? null : prev)), 2000);
  }

  async function pickAndUploadSlip() {
    setFormError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    setUploadingSlip(true);
    try {
      const formData = new FormData();
      formData.append("file", {
        uri: asset.uri,
        name: asset.fileName || "payment-slip.jpg",
        type: asset.mimeType || "image/jpeg",
      } as unknown as Blob);

      const uploaded = await apiRequest<{ success: boolean; key: string; url: string }>(
        "/api/v1/member/payments/slip",
        { method: "POST", formData },
      );
      setSlipKey(uploaded.key);
      setSlipName(asset.fileName || "স্লিপ আপলোড হয়েছে");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "স্লিপ আপলোড করা যায়নি।");
    } finally {
      setUploadingSlip(false);
    }
  }

  async function submitPayment() {
    if (member?.status !== "ACTIVE") return;
    setFormError(null);
    const cleanAmount = Number(banglaDigitsToAscii(amount.trim()));
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month.trim())) {
      setFormError("মাসের ফরম্যাট YYYY-MM দিন (যেমন: 2026-11)।");
      return;
    }
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      setFormError("সঠিক টাকার পরিমাণ দিন।");
      return;
    }
    if (trxId.trim().length < 4) {
      setFormError("সঠিক ট্রানজেকশন / রেফারেন্স নম্বর দিন।");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/api/v1/member/payments", {
        method: "POST",
        body: {
          installmentMonth: month.trim(),
          amount: cleanAmount,
          paymentMethod: method,
          transactionId: trxId.trim(),
          senderAccount: sender.trim(),
          slipImageUrl: slipKey || undefined,
        },
      });
      setSubmitOpen(false);
      setTrxId("");
      setSender("");
      setSlipKey(null);
      setSlipName(null);
      await Promise.all([load(), refreshDashboard()]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "জমার তথ্য সংরক্ষণ করা যায়নি।");
    } finally {
      setSubmitting(false);
    }
  }

  async function downloadReceiptPdf(payment: PaymentItem) {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const approved = payment.status === "VERIFIED";
      const html = `
        <!DOCTYPE html>
        <html lang="bn">
          <head>
            <meta charset="utf-8" />
            <style>
              body { font-family: sans-serif; color: #1E293B; padding: 28px; }
              .box { border: 1px solid #E2E8F0; border-radius: 12px; padding: 22px; }
              .head { border-bottom: 2px solid #0A5C36; padding-bottom: 12px; margin-bottom: 16px; }
              .title { font-size: 20px; font-weight: 700; color: #022312; }
              .sub { font-size: 13px; color: #64748B; margin-top: 2px; }
              .amount { font-size: 28px; font-weight: 700; color: #0A5C36; margin: 12px 0; }
              .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #F1F5F9; font-size: 14px; }
              .label { color: #64748B; }
              .val { font-weight: 600; color: #091E13; }
              .stamp { margin-top: 16px; display: inline-block; padding: 6px 14px; border-radius: 999px; background: ${approved ? "#D1E7DD" : "#FEF3C7"}; color: ${approved ? "#04381C" : "#92400E"}; font-weight: 700; font-size: 13px; }
            </style>
          </head>
          <body>
            <div class="box">
              <div class="head">
                <div class="title">আল - ইফাদা কো-অপারেটিভ সেভিংস</div>
                <div class="sub">ডিজিটাল লেনদেনের রসিদ • সদস্য: ${member?.fullName ?? ""} (${member?.memberId ?? ""})</div>
              </div>
              <div class="amount">${formatBDT(payment.amount)}</div>
              <div class="row"><span class="label">কিস্তির মাস</span><span class="val">${formatMonthLabel(payment.installmentMonth)}</span></div>
              <div class="row"><span class="label">পেমেন্ট মাধ্যম</span><span class="val">${paymentMethodLabel(payment.paymentMethod)}</span></div>
              <div class="row"><span class="label">ট্রানজেকশন নম্বর</span><span class="val">${payment.transactionId || "—"}</span></div>
              <div class="row"><span class="label">জমাদানের তারিখ</span><span class="val">${formatDate(payment.submittedAt)}</span></div>
              <div class="stamp">${approved ? "✓ অনুমোদিত রসিদ" : payment.status === "REJECTED" ? "✕ বাতিলকৃত" : "⏳ যাচাই অপেক্ষমাণ"}</div>
            </div>
          </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "লেনদেনের রসিদ" });
      }
    } finally {
      setExportingPdf(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.emerald800} />
      </View>
    );
  }

  const accounts = data?.receivingAccounts ?? {};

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

      <AcsButton
        title="নতুন কিস্তি জমা দিন"
        onPress={() => {
          setFormError(null);
          setMonth(currentDhakaYearMonth());
          setAmount(String(commitment));
          setSubmitOpen(true);
        }}
        disabled={member?.status !== "ACTIVE"}
        icon={<Plus size={18} color="#FFFFFF" />}
      />

      {member?.status !== "ACTIVE" ? (
        <AcsAlert
          tone="warning"
          message="কিস্তি জমা দিতে আপনার অ্যাকাউন্ট সক্রিয় (NID যাচাই সম্পন্ন) হতে হবে।"
        />
      ) : null}

      {Object.keys(accounts).length > 0 ? (
        <AcsCard style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>সমিতির পেমেন্ট নম্বর ও ব্যাংক হিসাব</Text>
          {Object.entries(accounts).map(([key, fields]) => (
            <View key={key} style={styles.accountBox}>
              <Text style={styles.accountMethod}>{paymentMethodLabel(key)}</Text>
              {fields.map((field) => (
                <View key={field.label} style={styles.accountRow}>
                  <Text style={styles.accountLabel}>{field.label}: </Text>
                  <Text style={styles.accountVal} numberOfLines={1}>
                    {field.value}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void copyAccount(field.value)}
                    style={styles.copyBtn}
                  >
                    {copiedValue === field.value ? (
                      <Check size={15} color={colors.emerald800} />
                    ) : (
                      <Copy size={15} color={colors.emerald800} />
                    )}
                  </Pressable>
                </View>
              ))}
            </View>
          ))}
        </AcsCard>
      ) : null}

      <Text style={styles.listHeading}>সাম্প্রতিক লেনদেন ({toBengaliNumerals(data?.payments.length ?? 0)})</Text>

      {!data?.payments.length ? (
        <AcsCard style={styles.emptyCard}>
          <Receipt size={26} color={colors.muted} />
          <Text style={styles.emptyText}>এখনও কোনো পেমেন্ট জমা দেওয়া হয়নি।</Text>
        </AcsCard>
      ) : (
        data.payments.map((item) => {
          const badge =
            item.status === "VERIFIED"
              ? { label: "অনুমোদিত", tone: "emerald" as const }
              : item.status === "REJECTED"
                ? { label: "বাতিল", tone: "danger" as const }
                : { label: "অপেক্ষমাণ", tone: "warning" as const };
          return (
            <Pressable
              key={item.id}
              onPress={() => setSelectedReceipt(item)}
              style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
            >
              <AcsCard style={styles.paymentCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.paymentMonth}>{formatMonthLabel(item.installmentMonth)}</Text>
                  <AcsBadge label={badge.label} tone={badge.tone} />
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.paymentAmount}>{formatBDT(item.amount)}</Text>
                  <Text style={styles.paymentDate}>{formatDate(item.submittedAt)}</Text>
                </View>
                <Text style={styles.paymentMeta}>
                  {paymentMethodLabel(item.paymentMethod)}
                  {item.transactionId ? ` • TrxID: ${item.transactionId}` : ""}
                </Text>
                {item.rejectionReason ? (
                  <Text style={styles.rejectNote}>কারণ: {item.rejectionReason}</Text>
                ) : null}
              </AcsCard>
            </Pressable>
          );
        })
      )}

      <Modal visible={submitOpen} transparent animationType="slide" onRequestClose={() => setSubmitOpen(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <AcsCard style={styles.modalCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>কিস্তির তথ্য জমা দিন</Text>
                <Pressable onPress={() => setSubmitOpen(false)} style={styles.closeBtn}>
                  <X size={20} color={colors.body} />
                </Pressable>
              </View>

              {formError ? <AcsAlert message={formError} tone="danger" /> : null}

              <AcsInput
                label="কিস্তির মাস (YYYY-MM)"
                value={month}
                onChangeText={setMonth}
                placeholder="2026-11"
              />
              <AcsInput
                label="টাকার পরিমাণ (৳)"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />

              <Text style={styles.fieldLabel}>পেমেন্ট মাধ্যম</Text>
              <View style={styles.methodGrid}>
                {PAYMENT_METHODS.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => setMethod(m.id)}
                    style={[styles.methodBtn, method === m.id && styles.methodBtnActive]}
                  >
                    <Text style={[styles.methodText, method === m.id && styles.methodTextActive]}>
                      {m.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <AcsInput
                label="ট্রানজেকশন / রেফারেন্স নম্বর *"
                value={trxId}
                onChangeText={setTrxId}
                placeholder="যেমন: BKA8X92KL"
                autoCapitalize="characters"
              />
              <AcsInput
                label="প্রেরকের নম্বর / হিসাব (ঐচ্ছিক)"
                value={sender}
                onChangeText={setSender}
                placeholder="01XXXXXXXXX"
              />

              <Pressable
                accessibilityRole="button"
                onPress={() => void pickAndUploadSlip()}
                disabled={uploadingSlip}
                style={styles.uploadBox}
              >
                {uploadingSlip ? (
                  <ActivityIndicator size="small" color={colors.emerald800} />
                ) : slipKey ? (
                  <FileImage size={18} color={colors.emerald800} />
                ) : (
                  <Upload size={18} color={colors.emerald800} />
                )}
                <Text style={styles.uploadText}>
                  {uploadingSlip
                    ? "স্লিপ আপলোড হচ্ছে..."
                    : slipName
                      ? `সংযুক্ত: ${slipName}`
                      : "পেমেন্ট স্লিপের ছবি সংযুক্ত করুন (ঐচ্ছিক)"}
                </Text>
              </Pressable>

              <AcsButton
                title="জমা নিশ্চিত করুন"
                onPress={() => void submitPayment()}
                loading={submitting}
              />
            </AcsCard>
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={!!selectedReceipt}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedReceipt(null)}
      >
        <View style={styles.modalBackdrop}>
          <AcsCard style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>
                {selectedReceipt?.status === "VERIFIED" ? "লেনদেনের রসিদ" : "জমার তথ্য"}
              </Text>
              <Pressable onPress={() => setSelectedReceipt(null)} style={styles.closeBtn}>
                <X size={20} color={colors.body} />
              </Pressable>
            </View>
            {selectedReceipt ? (
              <View style={styles.receiptBody}>
                <Text style={styles.receiptAmount}>{formatBDT(selectedReceipt.amount)}</Text>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>কিস্তির মাস</Text>
                  <Text style={styles.receiptVal}>
                    {formatMonthLabel(selectedReceipt.installmentMonth)}
                  </Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>মাধ্যম</Text>
                  <Text style={styles.receiptVal}>
                    {paymentMethodLabel(selectedReceipt.paymentMethod)}
                  </Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>ট্রানজেকশন নম্বর</Text>
                  <Text style={styles.receiptVal}>{selectedReceipt.transactionId || "—"}</Text>
                </View>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>তারিখ</Text>
                  <Text style={styles.receiptVal}>{formatDate(selectedReceipt.submittedAt)}</Text>
                </View>
                <AcsButton
                  title={exportingPdf ? "PDF তৈরি হচ্ছে..." : "রসিদ PDF ডাউনলোড"}
                  onPress={() => void downloadReceiptPdf(selectedReceipt)}
                  loading={exportingPdf}
                  icon={<Download size={17} color="#FFFFFF" />}
                  style={styles.mtSm}
                />
              </View>
            ) : null}
          </AcsCard>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper },
  scroll: { padding: spacing.lg, paddingBottom: 32, gap: spacing.md },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  mtSm: { marginTop: spacing.sm },
  sectionCard: { gap: spacing.sm },
  sectionTitle: {
    fontFamily: fonts.heading,
    fontSize: 19,
    lineHeight: 27,
    color: colors.emerald950,
  },
  accountBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.paper,
    padding: spacing.sm,
    gap: 4,
  },
  accountMethod: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.emerald800,
  },
  accountRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  accountLabel: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  accountVal: { flex: 1, fontFamily: fonts.englishSemiBold, fontSize: 14, lineHeight: 20, color: colors.body },
  copyBtn: { minWidth: 36, minHeight: 36, alignItems: "center", justifyContent: "center" },
  listHeading: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 28,
    color: colors.emerald950,
    marginTop: 4,
  },
  emptyCard: { alignItems: "center", paddingVertical: spacing.xl, gap: 8 },
  emptyText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, color: colors.muted },
  paymentCard: { gap: 6 },
  paymentMonth: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 25, color: colors.emerald950 },
  paymentAmount: { fontFamily: fonts.body, fontSize: 19, lineHeight: 27, fontWeight: "700", color: colors.emerald800 },
  paymentDate: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  paymentMeta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted },
  rejectNote: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.dangerText },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(9, 30, 19, 0.55)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  modalScroll: { flexGrow: 1, justifyContent: "center" },
  modalCard: { padding: spacing.lg, gap: spacing.sm },
  modalTitle: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 28, color: colors.emerald950 },
  closeBtn: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  fieldLabel: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, fontWeight: "600", color: colors.heading, marginBottom: 6 },
  methodGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.md },
  methodBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    justifyContent: "center",
  },
  methodBtnActive: { borderColor: colors.emerald800, backgroundColor: colors.emerald50 },
  methodText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.body },
  methodTextActive: { color: colors.emerald800, fontWeight: "700" },
  uploadBox: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.emerald800,
    borderStyle: "dashed",
    backgroundColor: colors.emerald50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  uploadText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.emerald800, fontWeight: "600" },
  receiptBody: { gap: 10, marginTop: 4 },
  receiptAmount: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 36, color: colors.emerald800 },
  receiptRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 6,
  },
  receiptLabel: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  receiptVal: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.heading, fontWeight: "600" },
});
