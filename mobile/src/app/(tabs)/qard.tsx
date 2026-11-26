import { useCallback, useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { FundIcon, fundNames } from "@/components/fund-icon";
import { MemberHeader } from "@/components/member-header";
import { AcsAlert, AcsBadge, AcsButton, AcsCard, AcsInput, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { banglaDigitsToAscii, formatBDT, formatDate, toBengaliNumerals } from "@/lib/format";
import type { QardResponse } from "@/lib/types";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

function generateUuidV4(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function QardScreen() {
  const router = useRouter();
  const { member, metrics } = useAuth();
  const [qardData, setQardData] = useState<QardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<0 | 1 | 2 | null>(null);
  const [amount, setAmount] = useState("");
  const [repaymentMonths, setRepaymentMonths] = useState<number>(6);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [guarantorName, setGuarantorName] = useState("");
  const [guarantorPhone, setGuarantorPhone] = useState("");
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canApplyFund = member?.role === "MEMBER" && member.status === "ACTIVE" && member.fundType === "SAVINGS";
  const qardStatus = metrics?.qardStatus;

  const load = useCallback(async () => {
    if (!canApplyFund) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const res = await apiRequest<QardResponse>("/api/v1/member/qard");
      setQardData(res);
      setError(null);
      if (res.options.repaymentMonths[0]) setRepaymentMonths(res.options.repaymentMonths[0]);
      if (res.options.reasons[0]) setReason(res.options.reasons[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "আবেদনের তথ্য লোড করা যায়নি।");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [canApplyFund]);

  useEffect(() => {
    let active = true;
    if (!canApplyFund) {
      Promise.resolve().then(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }
    apiRequest<QardResponse>("/api/v1/member/qard")
      .then((res) => {
        if (!active) return;
        setQardData(res);
        setError(null);
        if (res.options.repaymentMonths[0]) setRepaymentMonths(res.options.repaymentMonths[0]);
        if (res.options.reasons[0]) setReason(res.options.reasons[0]);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "আবেদনের তথ্য লোড করা যায়নি।");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canApplyFund]);

  async function submitApplication() {
    setError(null);
    const rawAmount = banglaDigitsToAscii(amount.trim());
    const amountPoisha = Math.round(Number(rawAmount) * 100);
    const limit = qardStatus?.maxBorrowingLimit ?? 0;

    if (step === 0) {
      if (!/^\d+(?:\.\d{1,2})?$/.test(rawAmount) || amountPoisha <= 0 || amountPoisha > Math.round(limit * 100)) {
        setError("সম্ভাব্য ঋণসীমার মধ্যে সঠিক পরিমাণ লিখুন।");
        return;
      }
      if (!note.trim()) {
        setError("ঋণের কারণ সম্পর্কে সংক্ষেপে লিখুন।");
        return;
      }
      setStep(1);
      return;
    }

    const cleanPhone = banglaDigitsToAscii(guarantorPhone.trim());
    if (step === 1) {
      if (!guarantorName.trim() || !/^01[3-9][0-9]{8}$/.test(cleanPhone)) {
        setError("জামিনদারের নাম ও সঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন।");
        return;
      }
      setStep(2);
      return;
    }

    setSubmitting(true);
    try {
      const idToSend = submissionId ?? generateUuidV4();
      setSubmissionId(idToSend);
      const res = await apiRequest<{ application: { id: string; amountPoisha: number; submittedAt: string } }>(
        "/api/v1/member/qard",
        {
          method: "POST",
          body: {
            submissionId: idToSend,
            amountPoisha,
            repaymentMonths,
            reason,
            note: note.trim(),
            guarantorName: guarantorName.trim(),
            guarantorPhone: cleanPhone,
          },
        },
      );
      setQardData((prev) => (prev ? { ...prev, latestApplication: res.application } : prev));
      setStep(null);
      setAmount("");
      setNote("");
      setGuarantorName("");
      setGuarantorPhone("");
      setSubmissionId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "আবেদন পাঠানো যায়নি।");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.screen}>
        <View style={styles.scroll}>
          <MemberHeader onOpenProfile={() => router.push("/profile")} />
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.emerald800} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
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
      <MemberHeader onOpenProfile={() => router.push("/profile")} />
      {error ? <AcsAlert message={error} tone="danger" /> : null}

      <AcsCard style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowStart}>
            <ShieldCheck size={20} color={colors.emerald800} />
            <Text textBreakStrategy="simple" style={styles.title}>কর্জে হাসানা (সুদমুক্ত ঋণ)</Text>
          </View>
          <AcsBadge
            label={qardStatus?.isEligible ? "যোগ্য" : "শর্ত প্রযোজ্য"}
            tone={qardStatus?.isEligible ? "emerald" : "gold"}
          />
        </View>

        {!canApplyFund ? (
          <AcsAlert
            tone="warning"
            icon={<FundIcon fund="SAVINGS" color={colors.warningText} />}
            message={`সুদমুক্ত কর্জে হাসানা শুধুমাত্র সক্রিয় ${fundNames.SAVINGS} সদস্যদের জন্য প্রযোজ্য।`}
          />
        ) : (
          <>
            <View style={styles.infoBox}>
              <Text textBreakStrategy="simple" style={styles.infoText}>
                সদস্যপদের মেয়াদ: {toBengaliNumerals(qardStatus?.monthsActive ?? 0)} /{" "}
                {toBengaliNumerals(qardStatus?.monthsRequired ?? 12)} মাস
              </Text>
              <Text textBreakStrategy="simple" style={styles.infoText}>
                সম্ভাব্য সর্বোচ্চ ঋণসীমা: {formatBDT(qardStatus?.maxBorrowingLimit ?? 0)}
              </Text>
            </View>

            {qardData?.latestApplication ? (
              <View style={styles.latestBox}>
                <CheckCircle2 size={18} color={colors.emerald800} />
                <View style={styles.flex}>
                  <Text textBreakStrategy="simple" style={styles.latestTitle}>সর্বশেষ আবেদন জমা হয়েছে</Text>
                  <AcsText style={styles.latestSub} englishWeight="medium">
                    পরিমাণ: {formatBDT(qardData.latestApplication.amountPoisha / 100)} • তারিখ:{" "}
                    {formatDate(qardData.latestApplication.submittedAt)}
                  </AcsText>
                </View>
              </View>
            ) : null}

            {step === null ? (
              <AcsButton
                title={qardData?.options.open ? "নতুন কর্জ আবেদন শুরু করুন" : "আবেদন বর্তমানে বন্ধ আছে"}
                onPress={() => {
                  setError(null);
                  setStep(0);
                }}
                disabled={!qardData?.options.open || !qardStatus?.isEligible}
              />
            ) : (
              <View style={styles.wizard}>
                <View style={styles.rowBetween}>
                  <Text textBreakStrategy="simple" style={styles.stepTitle}>
                    ধাপ {toBengaliNumerals(step + 1)} / ৩:{" "}
                    {step === 0 ? "ঋণের তথ্য" : step === 1 ? "জামিনদারের তথ্য" : "পর্যালোচনা"}
                  </Text>
                  <Pressable
                    onPress={() => setStep(step === 0 ? null : ((step - 1) as 0 | 1))}
                    style={styles.backBtn}
                  >
                    <ArrowLeft size={16} color={colors.emerald800} />
                    <Text textBreakStrategy="simple" style={styles.backText}>পেছনে</Text>
                  </Pressable>
                </View>

                {step === 0 ? (
                  <View>
                    <AcsInput
                      label={`ঋণের পরিমাণ (সর্বোচ্চ ${formatBDT(qardStatus?.maxBorrowingLimit ?? 0)})`}
                      value={amount}
                      onChangeText={setAmount}
                      keyboardType="numeric"
                      placeholder="যেমন: 5000"
                    />
                    <Text textBreakStrategy="simple" style={styles.fieldLabel}>পরিশোধের সময় (মাস)</Text>
                    <View style={styles.chipRow}>
                      {qardData?.options.repaymentMonths.map((m) => (
                        <Pressable
                          key={m}
                          onPress={() => setRepaymentMonths(m)}
                          style={[styles.chip, repaymentMonths === m && styles.chipActive]}
                        >
                          <Text textBreakStrategy="simple" style={[styles.chipText, repaymentMonths === m && styles.chipTextActive]}>
                            {toBengaliNumerals(m)} মাস
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                    <Text textBreakStrategy="simple" style={styles.fieldLabel}>ঋণের কারণ</Text>
                    <View style={styles.chipRow}>
                      {qardData?.options.reasons.map((r) => (
                        <Pressable
                          key={r}
                          onPress={() => setReason(r)}
                          style={[styles.chip, reason === r && styles.chipActive]}
                        >
                          <Text textBreakStrategy="simple" style={[styles.chipText, reason === r && styles.chipTextActive]}>{r}</Text>
                        </Pressable>
                      ))}
                    </View>
                    <AcsInput
                      label="সংক্ষিপ্ত বিবরণ *"
                      value={note}
                      onChangeText={setNote}
                      multiline
                      placeholder="প্রয়োজনের সংক্ষিপ্ত কারণ লিখুন"
                    />
                  </View>
                ) : null}

                {step === 1 ? (
                  <View>
                    <AcsInput
                      label="জামিনদারের নাম *"
                      value={guarantorName}
                      onChangeText={setGuarantorName}
                      placeholder="সমিতির সক্রিয় সদস্য বা অভিভাবকের নাম"
                    />
                    <AcsInput
                      label="জামিনদারের মোবাইল নম্বর *"
                      value={guarantorPhone}
                      onChangeText={setGuarantorPhone}
                      keyboardType="phone-pad"
                      placeholder="01XXXXXXXXX"
                    />
                  </View>
                ) : null}

                {step === 2 ? (
                  <View style={styles.infoBox}>
                    <Text textBreakStrategy="simple" style={styles.infoText}>
                      পরিমাণ: {formatBDT(Number(banglaDigitsToAscii(amount || "0")))}
                    </Text>
                    <Text textBreakStrategy="simple" style={styles.infoText}>
                      পরিশোধ: {toBengaliNumerals(repaymentMonths)} মাস • কারণ: {reason}
                    </Text>
                    <AcsText style={styles.infoText} englishWeight="medium">
                      জামিনদার: {guarantorName} ({banglaDigitsToAscii(guarantorPhone)})
                    </AcsText>
                  </View>
                ) : null}

                <AcsButton
                  title={step < 2 ? "পরবর্তী ধাপ" : "আবেদন জমা দিন"}
                  onPress={() => void submitApplication()}
                  loading={submitting}
                  icon={<ArrowRight size={17} color="#FFFFFF" />}
                />
              </View>
            )}
          </>
        )}
      </AcsCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  centered: { paddingVertical: 64, alignItems: "center", justifyContent: "center" },
  scroll: { width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 24, paddingTop: 10, paddingBottom: 22, gap: 14 },
  flex: { flex: 1, minWidth: 0 },
  rowStart: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  card: { gap: spacing.md },
  title: { flex: 1, minWidth: 0, fontFamily: fonts.heading, fontSize: 20, lineHeight: 30, color: colors.emerald950 },
  infoBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.paper,
    padding: spacing.md,
    gap: 4,
  },
  infoText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: colors.body },
  latestBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.emerald100,
    backgroundColor: colors.emerald50,
    padding: spacing.md,
  },
  latestTitle: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 26, color: colors.emerald950 },
  latestSub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: colors.emerald800 },
  wizard: { gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  stepTitle: { flex: 1, minWidth: 0, fontFamily: fonts.heading, fontSize: 18, lineHeight: 27, color: colors.emerald950 },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, paddingHorizontal: 8, flexShrink: 0 },
  backText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: colors.emerald800, fontWeight: "600", paddingHorizontal: 2 },
  fieldLabel: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, fontWeight: "600", color: colors.heading, marginBottom: 6 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.md },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    justifyContent: "center",
  },
  chipActive: { borderColor: colors.emerald800, backgroundColor: colors.emerald50 },
  chipText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: colors.body, paddingHorizontal: 2 },
  chipTextActive: { color: colors.emerald800, fontWeight: "700" },
});
