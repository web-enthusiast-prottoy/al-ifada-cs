import { useCallback, useMemo, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { ArrowDownLeft, ArrowUpRight, BookOpen, CheckCircle2, ChevronRight, Printer, Share2, X } from "lucide-react-native";
import {
  ActivityIndicator, FlatList, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { authEnter } from "@/components/auth-ui";
import { FundIcon, fundNames } from "@/components/fund-icon";
import { MemberHeader } from "@/components/member-header";
import { AcsAlert, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { ApiError, apiRequest } from "@/lib/api";
import { paymentMethodLabel, toBengaliNumerals } from "@/lib/format";
import { newestPassbookEntries, passbookDate, passbookDocument, passbookMoney } from "@/lib/passbook-document";
import { exportPassbook, type PassbookExportAction } from "@/lib/passbook-export";
import type { PassbookEntryItem, PassbookResponse } from "@/lib/types";
import { colors, fonts } from "@/theme/tokens";

const green = colors.emerald800;
const ink = "#11291E";
const muted = "#53635A";
const border = "#DBE2DB";
const forest = "#0E402A";
const forestMuted = "#C6DFCE";
const mint = "#EDF5EF";
const withdrawalInk = "#A13B36";
const withdrawalTint = "#F9ECE9";

const filters = [
  { id: "all", label: "সব" },
  { id: "deposits", label: "জমা" },
  { id: "withdrawals", label: "উত্তোলন" },
] as const;
type Filter = typeof filters[number]["id"];

export default function PassbookScreen() {
  const router = useRouter();
  const { member } = useAuth();
  const memberId = member?.memberId;
  const restricted = Boolean(member && member.status !== "ACTIVE" && member.status !== "PENDING");
  const reduceMotion = useReducedMotion();
  const requestId = useRef(0);
  const exportBusy = useRef(false);
  const pendingExport = useRef<PassbookExportAction | null>(null);
  const [response, setResponse] = useState<PassbookResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [sheet, setSheet] = useState<"export" | PassbookEntryItem | null>(null);

  const data = !restricted && response?.member.memberId === memberId ? response : null;
  const entries = useMemo(() => data ? newestPassbookEntries(data.entries) : [], [data]);
  const visibleEntries = useMemo(() => {
    if (filter === "deposits") return entries.filter((entry) => entry.depositAmount > 0);
    if (filter === "withdrawals") return entries.filter((entry) => entry.withdrawalAmount > 0);
    return entries;
  }, [entries, filter]);

  const load = useCallback(async () => {
    if (!memberId || restricted) return;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<PassbookResponse>("/api/v1/member/passbook");
      if (id === requestId.current) {
        if (result.member.memberId !== memberId) throw new Error("সদস্যের পাসবই পাওয়া যায়নি।");
        setResponse(result);
      }
    } catch (err) {
      if (id === requestId.current) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) setResponse(null);
        setError(err instanceof Error ? err.message : "পাসবই লোড করা যায়নি।");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [memberId, restricted]);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));

  async function runPendingExport() {
    const action = pendingExport.current;
    if (!action) return;
    pendingExport.current = null;
    try {
      if (data) await exportPassbook(passbookDocument(data, member?.joinedDate), action);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "পাসবই প্রস্তুত করা যায়নি।");
    } finally {
      exportBusy.current = false;
      setExporting(false);
    }
  }

  function beginExport(action: PassbookExportAction) {
    if (!data || exportBusy.current) return;
    exportBusy.current = true;
    pendingExport.current = action;
    setExporting(true);
    setExportError(null);
    setSheet(null);
    if (Platform.OS !== "ios") requestAnimationFrame(() => { void runPendingExport(); });
  }

  if (!member) return null;

  const displayMember = data?.member ?? {
    name: member.fullName, memberId: member.memberId, shares: member.activeShares, fundType: member.fundType,
  };
  const passbookNumber = data ? data.passbookNumber : member.passbookNumber;
  const balance = data ? passbookMoney(entries[0]?.runningBalance ?? 0) : "—";

  return (
    <View style={styles.screen}>
      <FlatList
        data={visibleEntries}
        keyExtractor={(entry) => entry.id}
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshing={Boolean(data && loading)}
        onRefresh={restricted ? undefined : () => { void load(); }}
        ListHeaderComponent={
          <View style={styles.pageHeader}>
            <MemberHeader onOpenProfile={() => router.push("/profile")} />
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" style={styles.pageTitle}>পাসবই</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="PDF ও প্রিন্ট"
                accessibilityState={{ disabled: !data || exporting, busy: exporting }}
                disabled={!data || exporting}
                onPress={() => { setExportError(null); setSheet("export"); }}
                style={({ pressed }) => [styles.exportButton, pressed && styles.pressed, !data && styles.disabled]}
              >
                {exporting ? <ActivityIndicator size="small" color={green} /> :
                  <Printer size={17} color={green} accessible={false} />}
                <AcsText style={styles.actionText} englishWeight="semibold">PDF ও প্রিন্ট</AcsText>
              </Pressable>
            </View>

            {restricted ? <AcsAlert message="পাসবই দেখতে সক্রিয় সদস্য অ্যাক্সেস প্রয়োজন।" /> : null}
            {!restricted && error ? (
              <View style={styles.feedback}>
                <AcsAlert message={error} />
                <Pressable accessibilityRole="button" onPress={() => { void load(); }} style={styles.retry}>
                  <Text style={styles.actionText}>আবার চেষ্টা করুন</Text>
                </Pressable>
              </View>
            ) : null}
            {exportError ? <AcsAlert message={exportError} /> : null}

            {!restricted && (data || !error) ? (
              <>
                <View style={styles.cover}>
                  <View style={styles.fundRow}>
                    <View style={styles.fundIcon}>
                      <FundIcon fund={displayMember.fundType} color="#D6EBDA" size={17} />
                    </View>
                    <Text style={styles.coverLabel}>{fundNames[displayMember.fundType]}</Text>
                  </View>
                  <View>
                    <Text style={styles.coverLabel}>বর্তমান ব্যালেন্স</Text>
                    <Text style={styles.balance}>{balance}</Text>
                  </View>
                  <View style={styles.coverBottom}>
                    <AcsText style={styles.memberName} englishWeight="bold">{displayMember.name}</AcsText>
                    <View style={styles.bookNumber}>
                      <Text style={[styles.coverLabel, styles.alignEnd]}>পাসবই নম্বর</Text>
                      <AcsText style={[styles.coverValue, styles.alignEnd]} englishWeight="semibold">
                        {passbookNumber ? toBengaliNumerals(passbookNumber) : "অপেক্ষমাণ"}
                      </AcsText>
                    </View>
                  </View>
                </View>

                <View style={styles.memberCard}>
                  <MemberDetail label="সদস্য আইডি" value={displayMember.memberId} identifier />
                  <MemberDetail label="যোগদানের তারিখ" value={passbookDate(member.joinedDate)} />
                  <MemberDetail label="সক্রিয় শেয়ার" value={`${toBengaliNumerals(displayMember.shares)}টি শেয়ার`} />
                </View>

                <View style={styles.ledgerHeader}>
                  <Text accessibilityRole="header" style={styles.sectionTitle}>লেনদেনের খাতা</Text>
                  <View style={styles.filters}>
                    {filters.map(({ id, label }) => (
                      <Pressable
                        key={id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: filter === id }}
                        onPress={() => setFilter(id)}
                        style={({ pressed }) => [styles.filter, filter === id && styles.selectedFilter, pressed && styles.pressed]}
                      >
                        <Text style={[styles.filterLabel, filter === id && styles.selectedFilterLabel]}>{label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <LedgerRow
            entry={item}
            first={index === 0}
            last={index === visibleEntries.length - 1}
            onPress={() => setSheet(item)}
          />
        )}
        ListEmptyComponent={restricted || (!data && error) ? undefined : (
          <View style={styles.empty}>
            {!data && loading ? (
              <>
                <ActivityIndicator color={green} />
                <Text accessibilityLiveRegion="polite" style={styles.body}>পাসবই লোড হচ্ছে।</Text>
              </>
            ) : (
              <>
                <BookOpen size={22} color={muted} accessible={false} />
                <Text style={styles.body}>
                  {filter === "deposits" ? "পাসবইয়ে কোনো জমার তথ্য নেই।" :
                    filter === "withdrawals" ? "পাসবইয়ে কোনো উত্তোলনের তথ্য নেই।" :
                    "পাসবইয়ে এখনও কোনো লেনদেন নেই।"}
                </Text>
              </>
            )}
          </View>
        )}
      />

      <Modal
        transparent
        visible={sheet !== null && !restricted}
        animationType={reduceMotion ? "none" : "fade"}
        onRequestClose={() => setSheet(null)}
        onDismiss={() => { void runPendingExport(); }}
      >
        <View style={styles.modalRoot}>
          <Pressable accessible={false} style={styles.scrim} onPress={() => setSheet(null)} />
          <Animated.View entering={authEnter} accessibilityViewIsModal style={styles.sheet}>
            <SafeAreaView edges={["bottom"]} style={styles.sheetSafeArea}>
              <View style={styles.grab} accessible={false} />
              <View style={styles.sheetHeader}>
                <Text accessibilityRole="header" style={[styles.sectionTitle, styles.flex]}>
                  {sheet === "export" ? "PDF ও প্রিন্ট" : "লেনদেনের বিবরণ"}
                </Text>
                <Pressable accessibilityRole="button" accessibilityLabel="বন্ধ করুন"
                  onPress={() => setSheet(null)}
                  style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
                  <X size={20} color={muted} accessible={false} />
                </Pressable>
              </View>
              <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent}>
                {sheet === "export" ? (
                  <>
                    {Platform.OS !== "web" ? (
                      <ExportButton label="PDF শেয়ার করুন" icon={Share2} onPress={() => beginExport("share")} />
                    ) : null}
                    <ExportButton label={Platform.OS === "web" ? "প্রিন্ট / PDF সংরক্ষণ" : "পাসবই প্রিন্ট করুন"}
                      icon={Printer} onPress={() => beginExport("print")} />
                  </>
                ) : sheet ? <EntryDetails entry={sheet} /> : null}
              </ScrollView>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

function MemberDetail({ label, value, identifier }: { label: string; value: string; identifier?: boolean }) {
  return (
    <View style={[styles.memberDetail, identifier && styles.memberIdDetail]}>
      <Text style={styles.metaLabel}>{label}</Text>
      <AcsText style={[styles.metaValue, identifier && styles.memberIdText]} englishWeight="semibold">{value}</AcsText>
    </View>
  );
}

function entryPresentation(entry: PassbookEntryItem) {
  const hasDeposit = entry.depositAmount > 0;
  const hasWithdrawal = entry.withdrawalAmount > 0;
  const mixed = hasDeposit && hasWithdrawal;
  const net = entry.depositAmount - entry.withdrawalAmount;
  const withdrawal = net < 0;
  const direction = mixed ? "জমা ও উত্তোলন" : hasWithdrawal ? "উত্তোলন" : hasDeposit ? "জমা" : "হিসাবের এন্ট্রি";
  const value = net > 0 ? `+${passbookMoney(net)}` : net < 0 ? passbookMoney(net) :
    mixed ? passbookMoney(0) : "—";
  return { withdrawal, direction, value, mixed };
}

function EntryIcon({ withdrawal }: { withdrawal: boolean }) {
  const Icon = withdrawal ? ArrowUpRight : ArrowDownLeft;
  return (
    <View style={[styles.entryIcon, withdrawal && styles.withdrawalIcon]}>
      <Icon size={20} color={withdrawal ? withdrawalInk : green} accessible={false} />
    </View>
  );
}

function LedgerRow({ entry, first, last, onPress }: {
  entry: PassbookEntryItem; first: boolean; last: boolean; onPress: () => void;
}) {
  const { withdrawal, value } = entryPresentation(entry);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="লেনদেনের বিবরণ দেখুন"
      onPress={onPress}
      style={({ pressed }) => [
        styles.ledgerRow, first && styles.firstRow, last && styles.lastRow, pressed && styles.pressed,
      ]}
    >
      {!first ? <View style={styles.rowRule} /> : null}
      <EntryIcon withdrawal={withdrawal} />
      <View style={styles.flex}>
        <AcsText style={styles.entryTitle} englishWeight="semibold">{entry.particulars}</AcsText>
        <Text style={styles.metaLabel}>{passbookDate(entry.entryDate)}</Text>
      </View>
      <View style={styles.ledgerAmounts}>
        <Text style={[styles.entryAmount, withdrawal && styles.withdrawalText]}>{value}</Text>
        <Text style={[styles.metaLabel, styles.alignEnd]}>স্থিতি {passbookMoney(entry.runningBalance)}</Text>
      </View>
      <ChevronRight size={15} color={muted} accessible={false} />
    </Pressable>
  );
}

function EntryDetails({ entry }: { entry: PassbookEntryItem }) {
  const { withdrawal, direction, value, mixed } = entryPresentation(entry);
  const reference = entry.payment?.transactionId;
  const stamp = entry.signatureHash?.trim();
  return (
    <>
      <View style={styles.detailTop}>
        <View style={styles.detailHeading}>
          <EntryIcon withdrawal={withdrawal} />
          <View style={styles.flex}>
            <AcsText style={styles.entryTitle} englishWeight="semibold">{entry.particulars}</AcsText>
            <Text style={styles.body}>{direction}</Text>
          </View>
          <Text style={[styles.detailAmount, withdrawal && styles.withdrawalText]}>{value}</Text>
        </View>
        <View style={styles.balanceLine}>
          <Text style={[styles.body, styles.flex]}>লেনদেনের পর ব্যালেন্স</Text>
          <Text style={styles.metaValue}>{passbookMoney(entry.runningBalance)}</Text>
        </View>
      </View>
      <View>
        <DetailRow label="তারিখ" value={passbookDate(entry.entryDate)} />
        {mixed ? (
          <>
            <DetailRow label="জমা" value={passbookMoney(entry.depositAmount)} />
            <DetailRow label="উত্তোলন" value={passbookMoney(entry.withdrawalAmount)} />
          </>
        ) : null}
        {entry.payment?.paymentMethod ? <DetailRow label="জমার মাধ্যম" value={paymentMethodLabel(entry.payment.paymentMethod)} /> : null}
        {reference ? <DetailRow label="লেনদেন নম্বর" value={reference} /> : null}
        {stamp ? <DetailRow label="স্বাক্ষর কোড" value={stamp.slice(0, 12)} /> : null}
      </View>
      {stamp ? (
        <View style={styles.verified}>
          <CheckCircle2 size={19} color={green} accessible={false} />
          <Text style={styles.actionText}>যাচাইকৃত লেনদেন</Text>
        </View>
      ) : null}
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={[styles.body, styles.flex]}>{label}</Text>
      <AcsText style={styles.detailValue} englishWeight="semibold">{value}</AcsText>
    </View>
  );
}

function ExportButton({ label, icon: Icon, onPress }: { label: string; icon: typeof Printer; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.exportOption, pressed && styles.pressed]}>
      <Icon size={19} color={green} accessible={false} />
      <AcsText style={[styles.actionText, styles.flex]} englishWeight="semibold">{label}</AcsText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 24, paddingTop: 10, paddingBottom: 22 },
  pageHeader: { gap: 14 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  pageTitle: { fontFamily: fonts.heading, fontSize: 37, lineHeight: 48, color: ink },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 33, color: ink },
  exportButton: {
    minHeight: 44, paddingHorizontal: 11, paddingVertical: 5, flexDirection: "row", alignItems: "center", gap: 6,
    borderRadius: 11, borderWidth: 1, borderColor: border, backgroundColor: colors.card,
  },
  actionText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, fontWeight: "700", color: green },
  pressed: { opacity: 0.73 },
  disabled: { opacity: 0.45 },
  cover: { padding: 17, gap: 7, borderRadius: 15, backgroundColor: forest },
  fundRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  fundIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: "#23543B", alignItems: "center", justifyContent: "center" },
  coverLabel: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: forestMuted, flexShrink: 1 },
  balance: { fontFamily: fonts.heading, fontSize: 37, lineHeight: 47, color: colors.card },
  coverBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  memberName: { fontFamily: fonts.body, fontSize: 18, lineHeight: 24, color: colors.card, fontWeight: "700", flex: 1 },
  bookNumber: { maxWidth: "46%", flexShrink: 1 },
  coverValue: { fontFamily: fonts.body, fontSize: 16, lineHeight: 21, color: colors.card, fontWeight: "700" },
  alignEnd: { textAlign: "right" },
  memberCard: {
    padding: 13, flexDirection: "row", flexWrap: "wrap", gap: 8,
    borderWidth: 1, borderColor: border, borderRadius: 12, backgroundColor: colors.card,
  },
  memberDetail: { flexGrow: 1, flexBasis: 64, minWidth: 0, gap: 2 },
  memberIdDetail: { flexBasis: 98 },
  memberIdText: { fontSize: 13 },
  metaLabel: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: muted },
  metaValue: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, fontWeight: "700", color: ink },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: muted },
  ledgerHeader: { gap: 3, marginBottom: 8 },
  filters: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 },
  filter: { minHeight: 44, paddingHorizontal: 12, justifyContent: "center", borderRadius: 8 },
  selectedFilter: { backgroundColor: "#DEEEE2" },
  filterLabel: { fontFamily: fonts.body, color: muted, fontSize: 16, fontWeight: "700" },
  selectedFilterLabel: { color: green },
  ledgerRow: {
    paddingVertical: 11, paddingHorizontal: 12, minHeight: 72, flexDirection: "row", alignItems: "center", gap: 7,
    borderLeftWidth: 1, borderRightWidth: 1, borderColor: border, backgroundColor: colors.card,
  },
  firstRow: { borderTopWidth: 1, borderTopLeftRadius: 13, borderTopRightRadius: 13 },
  lastRow: { borderBottomWidth: 1, borderBottomLeftRadius: 13, borderBottomRightRadius: 13 },
  rowRule: { position: "absolute", top: 0, left: 14, right: 14, height: StyleSheet.hairlineWidth, backgroundColor: border },
  entryIcon: { width: 37, height: 37, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: mint },
  withdrawalIcon: { backgroundColor: withdrawalTint },
  withdrawalText: { color: withdrawalInk },
  flex: { flex: 1, minWidth: 0 },
  ledgerAmounts: { maxWidth: "37%", flexShrink: 1 },
  entryTitle: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, fontWeight: "700", color: ink },
  entryAmount: { fontFamily: fonts.body, fontSize: 17, lineHeight: 22, fontWeight: "700", color: green, textAlign: "right" },
  empty: {
    padding: 18, minHeight: 84, backgroundColor: colors.card, borderRadius: 13,
    borderWidth: 1, borderColor: border, flexDirection: "row", alignItems: "center", gap: 10,
  },
  retry: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  feedback: { gap: 3 },
  modalRoot: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(20, 41, 31, 0.34)" },
  sheet: {
    width: "100%", maxWidth: 520, maxHeight: "92%", flexShrink: 1, overflow: "hidden",
    borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.paper,
  },
  sheetSafeArea: { flexShrink: 1, paddingTop: 11 },
  grab: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#C9D4CB" },
  sheetHeader: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 24, paddingVertical: 10 },
  close: {
    width: 44, height: 44, alignItems: "center", justifyContent: "center",
    borderRadius: 11, borderWidth: 1, borderColor: border, backgroundColor: colors.card,
  },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetContent: { paddingHorizontal: 24, paddingBottom: 22, gap: 13 },
  detailTop: { borderWidth: 1, borderColor: border, borderRadius: 13, backgroundColor: colors.card, padding: 13, gap: 10 },
  detailHeading: { flexDirection: "row", alignItems: "center", gap: 8 },
  detailAmount: {
    maxWidth: "42%", flexShrink: 1, textAlign: "right", fontFamily: fonts.heading, fontSize: 24, lineHeight: 32, color: green,
  },
  balanceLine: {
    flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 7,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: border,
  },
  detailRow: {
    minHeight: 41, paddingVertical: 7, flexDirection: "row", alignItems: "center", gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: border,
  },
  detailValue: {
    maxWidth: "58%", textAlign: "right", fontFamily: fonts.body, fontSize: 16, lineHeight: 22, fontWeight: "700", color: ink,
  },
  verified: { minHeight: 50, padding: 12, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 11, backgroundColor: mint },
  exportOption: {
    minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, padding: 11,
    borderWidth: 1, borderColor: border, borderRadius: 11, backgroundColor: colors.card,
  },
});
