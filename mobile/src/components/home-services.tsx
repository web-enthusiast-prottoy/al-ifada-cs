import { useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { ArrowDownLeft, ArrowUpRight, CircleHelp } from "lucide-react-native";
import { ActivityIndicator, Keyboard, Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { AuthInput, authColors, authStyles } from "@/components/auth-ui";
import { MemberSheet } from "@/components/member-sheet";
import { AcsAlert, AcsButton, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { banglaDigitsToAscii } from "@/lib/format";
import { passbookDate, passbookMoney } from "@/lib/passbook-document";
import { exportPassbook, type PassbookExportAction } from "@/lib/passbook-export";
import { generateUuidV4 } from "@/lib/submission-id";
import { withdrawalReceiptDocument, type WithdrawalReceipt } from "@/lib/withdrawal-receipt";
import { colors, spacing } from "@/theme/tokens";

type ServiceSheet = "withdrawal" | "help";
type Submission = { amountPoisha: number; id: string };

const withdrawalsPath = "/api/v1/member/withdrawals";
const withdrawalStatuses: Record<string, string> = {
  PENDING: "পর্যালোচনার অপেক্ষায়",
  REVIEWED: "পর্যালোচিত",
  APPROVED: "অনুমোদিত · টাকা পাঠানো বাকি",
  REJECTED: "বাতিল হয়েছে",
  SETTLED: "টাকা পাঠানো হয়েছে",
};
const officePhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE?.replace(/[ ()-]/g, "");
const officeEmail = process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim();
const phone = officePhone && /^\+?\d{7,15}$/.test(officePhone) ? officePhone : null;
const email = officeEmail && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(officeEmail) ? officeEmail : null;

interface WithdrawalRequest {
  id: string;
  amountPoisha: number;
  status: string;
  reviewNote: string | null;
  submittedAt: string;
  receipt: WithdrawalReceipt | null;
}

interface WithdrawalList {
  requests: WithdrawalRequest[];
  canSubmit: boolean;
  nextCursor: string | null;
}

export function HomeServices({ onInstallment }: { onInstallment: () => void }) {
  const router = useRouter();
  const [sheet, setSheet] = useState<ServiceSheet | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submission = useRef<Submission | null>(null);

  function getSubmissionId(amountPoisha: number) {
    if (submission.current?.amountPoisha === amountPoisha) return submission.current.id;
    const id = generateUuidV4();
    submission.current = { amountPoisha, id };
    return id;
  }

  function openWithdrawalsHistory() {
    setSheet(null);
    router.navigate({ pathname: "/(tabs)/passbook", params: { filter: "withdrawals" } });
  }

  const services = [
    { title: "কিস্তি দিন", icon: ArrowDownLeft, onPress: onInstallment, primary: true },
    { title: "উত্তোলন", icon: ArrowUpRight, onPress: () => setSheet("withdrawal") },
    { title: "সহায়তা", icon: CircleHelp, onPress: () => setSheet("help") },
  ];

  return (
    <>
      <View style={styles.row}>
        {services.map(({ title, icon: Icon, onPress, primary }) => (
          <Pressable key={title} accessibilityRole="button" onPress={onPress}
            style={({ pressed }) => [styles.tile, primary && styles.primary, pressed && authStyles.pressed]}>
            <Icon size={20} strokeWidth={1.8} color={colors.emerald800} accessible={false} />
            <AppText style={[authStyles.label, styles.tileLabel]}>{title}</AppText>
          </Pressable>
        ))}
      </View>
      <MemberSheet visible={sheet !== null}
        title={sheet === "help" ? "সহায়তা" : "উত্তোলন"}
        busy={submitting}
        onClose={() => setSheet(null)}>
        {sheet === "withdrawal" && <WithdrawalRequests onHistory={openWithdrawalsHistory}
          getSubmissionId={getSubmissionId} onSubmitted={() => { submission.current = null; }}
          submitting={submitting} setSubmitting={setSubmitting} />}
        {sheet === "help" && <Help onPayment={() => { setSheet(null); router.navigate("/(tabs)/payments"); }}
          onProfile={() => { setSheet(null); router.navigate("/(tabs)/profile"); }}
          onWithdrawal={() => setSheet("withdrawal")} />}
      </MemberSheet>
    </>
  );
}

function WithdrawalRequests({ onHistory, getSubmissionId, onSubmitted, submitting, setSubmitting }: {
  onHistory: () => void;
  getSubmissionId: (amountPoisha: number) => string;
  onSubmitted: () => void;
  submitting: boolean;
  setSubmitting: (busy: boolean) => void;
}) {
  const { token } = useAuth();
  const [data, setData] = useState<WithdrawalList | null>(null);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [reload, setReload] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const pending = useRef(false);

  useEffect(() => {
    let active = true;
    void apiRequest<WithdrawalList>(withdrawalsPath, { token })
      .then((result) => { if (active) setData(result); })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "উত্তোলনের আবেদন লোড করা যায়নি।");
      });
    return () => { active = false; };
  }, [reload, token]);

  async function submit() {
    if (pending.current || !data?.canSubmit) return;
    const value = banglaDigitsToAscii(amount.trim()).replace(/,/g, "");
    const amountPoisha = Math.round(Number(value) * 100);
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || amountPoisha <= 0 || amountPoisha > 2_147_483_647) {
      setError("উত্তোলনের সঠিক পরিমাণ লিখুন।");
      return;
    }

    const id = getSubmissionId(amountPoisha);
    pending.current = true;
    setSubmitting(true);
    setSent(false);
    setError("");
    Keyboard.dismiss();
    try {
      await apiRequest<{ request: WithdrawalRequest }>(withdrawalsPath, {
        method: "POST", token, body: { amountPoisha, submissionId: id },
      });
      setReload((current) => current + 1);
      onSubmitted();
      setAmount("");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "আবেদন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।");
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  async function loadMore() {
    if (!data?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const page = await apiRequest<WithdrawalList>(`${withdrawalsPath}?before=${encodeURIComponent(data.nextCursor)}`, { token });
      setData((current) => current && { ...page, requests: [...current.requests, ...page.requests] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "আগের আবেদনগুলো লোড করা যায়নি।");
    } finally {
      setLoadingMore(false);
    }
  }

  async function exportReceipt(request: WithdrawalRequest, action: PassbookExportAction) {
    if (!request.receipt || exporting) return;
    setExporting(request.id);
    setError("");
    try {
      await exportPassbook(withdrawalReceiptDocument(request.receipt, request.amountPoisha), action, "উত্তোলনের রসিদ PDF");
    } catch (err) {
      setError(err instanceof Error ? err.message : "উত্তোলনের রসিদ তৈরি করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setExporting(null);
    }
  }

  return (
    <View style={styles.sheet}>
      {error ? <AcsAlert message={error} /> : null}
      {sent ? <AcsAlert message="উত্তোলনের আবেদন জমা হয়েছে। পরবর্তী পদক্ষেপ এখানে দেখুন।" tone="success" /> : null}
      {!data ? (
        error ? <AcsButton title="আবার চেষ্টা করুন" variant="outline" onPress={() => { setError(""); setReload((value) => value + 1); }} />
          : <ActivityIndicator accessibilityLabel="উত্তোলনের আবেদন লোড হচ্ছে" color={colors.emerald800} />
      ) : (
        <>
          {data.canSubmit ? (
            <>
              <AppText style={authStyles.body}>কার্যালয় আপনার উত্তোলনযোগ্য পরিমাণ যাচাই করে পরবর্তী পদক্ষেপ জানাবে।</AppText>
              <AuthInput label="কত টাকা উত্তোলন করতে চান?" value={amount} onChangeText={setAmount}
                placeholder="টাকার পরিমাণ" keyboardType="decimal-pad" maxLength={16} editable={!submitting} />
              <AcsButton title="আবেদন জমা দিন" onPress={() => void submit()} loading={submitting} disabled={loadingMore} />
            </>
          ) : <AppText style={authStyles.body}>উত্তোলনের আবেদন দিতে সক্রিয় সদস্যপদ প্রয়োজন।</AppText>}
          <AppText style={authStyles.label} accessibilityRole="header">সাম্প্রতিক আবেদন</AppText>
          {data.requests.length ? data.requests.map((request) => (
            <View key={request.id} style={styles.request}>
              <View style={styles.requestTop}>
                <AppText style={authStyles.label}>{passbookMoney(request.amountPoisha / 100)}</AppText>
                <AppText style={authStyles.muted}>{withdrawalStatuses[request.status] ?? request.status}</AppText>
              </View>
              <AppText style={authStyles.muted}>{passbookDate(request.submittedAt)}</AppText>
              {request.reviewNote ? <AcsText style={authStyles.body}>{request.reviewNote}</AcsText> : null}
              {request.receipt ? (
                <>
                  <AcsButton title={Platform.OS === "web" ? "রসিদ প্রিন্ট বা PDF" : "রসিদ PDF"} variant="outline"
                    loading={exporting === request.id} disabled={exporting !== null}
                    onPress={() => void exportReceipt(request, Platform.OS === "web" ? "print" : "share")} />
                  {Platform.OS !== "web" && <AcsButton title="রসিদ প্রিন্ট করুন" variant="outline" disabled={exporting !== null}
                    onPress={() => void exportReceipt(request, "print")} />}
                </>
              ) : null}
            </View>
          )) : <AppText style={authStyles.muted}>এখনও কোনো আবেদন জমা হয়নি।</AppText>}
          {data.nextCursor && <AcsButton title="আগের আবেদন দেখুন" variant="outline" loading={loadingMore} disabled={submitting}
            onPress={() => void loadMore()} />}
          <AcsButton title="আবেদন হালনাগাদ করুন" variant="outline" disabled={submitting || loadingMore}
            onPress={() => { setError(""); setReload((value) => value + 1); }} />
        </>
      )}
      <AcsButton title="পাসবইয়ে উত্তোলনের তথ্য" variant="outline" disabled={submitting} onPress={onHistory} />
    </View>
  );
}

function Help({ onPayment, onProfile, onWithdrawal }: { onPayment: () => void; onProfile: () => void; onWithdrawal: () => void }) {
  const [error, setError] = useState(false);
  function contact(url: string) {
    setError(false);
    void Linking.openURL(url).catch(() => setError(true));
  }

  return (
    <View style={styles.sheet}>
      <AppText style={authStyles.label} accessibilityRole="header">আল-ইফাদা সমবায় কার্যালয়</AppText>
      <AppText style={authStyles.body}>অ্যাকাউন্টের সহায়তার জন্য আপনার সদস্য আইডি বা পাসবই নম্বর সঙ্গে রাখুন।</AppText>
      {phone ? <AcsButton title="কার্যালয়ে ফোন করুন" variant="outline" onPress={() => contact(`tel:${phone}`)} /> : null}
      {email ? <AcsButton title="কার্যালয়ে ইমেইল করুন" variant="outline" onPress={() => contact(`mailto:${email}`)} /> : null}
      {error ? <AcsAlert message="যোগাযোগের লিংক খোলা যায়নি।" /> : null}
      <AcsButton title="কিস্তির তথ্য" variant="outline" onPress={onPayment} />
      <AcsButton title="সদস্যপদ যাচাই" variant="outline" onPress={onProfile} />
      <AcsButton title="উত্তোলনের আবেদন" variant="outline" onPress={onWithdrawal} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  tile: {
    flex: 1, minWidth: 0, minHeight: 76, alignItems: "center", justifyContent: "center", gap: spacing.xs,
    borderWidth: 1, borderRadius: 12, borderColor: authColors.border, backgroundColor: colors.card,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.xs,
  },
  primary: { backgroundColor: authColors.selected, borderColor: colors.emerald100 },
  tileLabel: { color: colors.emerald800, textAlign: "center" },
  sheet: { gap: spacing.md },
  request: {
    gap: spacing.xs, borderWidth: 1, borderColor: authColors.border, borderRadius: 12,
    padding: spacing.md, backgroundColor: colors.card,
  },
  requestTop: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.xs },
});
