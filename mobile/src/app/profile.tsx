import { useState } from "react";
import { useRouter } from "expo-router";
import {
  ChevronRight,
  IdCard,
  KeyRound,
  LogOut,
  Save,
  ShieldCheck,
  UserRoundPen,
  X,
} from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FundIcon } from "@/components/fund-icon";
import { MemberSheet } from "@/components/member-sheet";
import { AcsAlert, AcsButton, AcsInput, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatDate, fundTypeLabel, memberStatusLabel, toBengaliNumerals } from "@/lib/format";
import { colors, fonts } from "@/theme/tokens";

type ActiveSheet = "nid" | "details" | "password" | "logout" | null;

const forest = "#0E402A";
const ink = "#11291E";
const muted = "#53635A";
const mutedOnForest = "#C6DFCE";
const border = "#DBE2DB";
const mint = "#EDF5EF";
const amber = "#FCF6E6";
const amberBorder = "#EBDFBF";

export default function ProfileScreen() {
  const router = useRouter();
  const { member, logout, updateLocalMember } = useAuth();

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [bannerMsg, setBannerMsg] = useState<{ text: string; tone: "success" | "danger" } | null>(null);

  const [fullName, setFullName] = useState(member?.fullName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(member?.dateOfBirth ?? "");
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsMsg, setDetailsMsg] = useState<{ text: string; tone: "success" | "danger" } | null>(null);

  const [nidNumber, setNidNumber] = useState("");
  const [nidDob, setNidDob] = useState(member?.dateOfBirth ?? "");
  const [nidMsg, setNidMsg] = useState<{ text: string; tone: "success" | "danger" } | null>(null);
  const [submittingNid, setSubmittingNid] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!member) return null;

  const isPending = member.status === "PENDING";
  const isActive = member.status === "ACTIVE";

  function openSheet(sheet: Exclude<ActiveSheet, null>) {
    setDetailsMsg(null);
    setNidMsg(null);
    setPassMsg(null);
    setActiveSheet(sheet);
  }

  async function saveDetails() {
    setDetailsMsg(null);
    setSavingDetails(true);
    try {
      const res = await apiRequest<{ member: { fullName: string; dateOfBirth: string | null } }>(
        "/api/v1/member/profile",
        {
          method: "PATCH",
          body: { fullName: fullName.trim(), dateOfBirth: dateOfBirth.trim() || null },
        },
      );
      updateLocalMember(res.member);
      setBannerMsg({ text: "ব্যক্তিগত তথ্য সংরক্ষণ করা হয়েছে।", tone: "success" });
      setActiveSheet(null);
    } catch (err) {
      setDetailsMsg({
        text: err instanceof Error ? err.message : "পরিবর্তন সংরক্ষণ করা যায়নি।",
        tone: "danger",
      });
    } finally {
      setSavingDetails(false);
    }
  }

  async function submitNid() {
    setNidMsg(null);
    setSubmittingNid(true);
    try {
      await apiRequest("/api/v1/member/nid", {
        method: "POST",
        body: { nidNumber: nidNumber.trim(), dateOfBirth: nidDob.trim() },
      });
      setBannerMsg({ text: "NID যাচাইয়ের জন্য জমা হয়েছে।", tone: "success" });
      setActiveSheet(null);
    } catch (err) {
      setNidMsg({
        text: err instanceof Error ? err.message : "NID যাচাই সম্পন্ন করা যায়নি।",
        tone: "danger",
      });
    } finally {
      setSubmittingNid(false);
    }
  }

  async function changePassword() {
    setPassMsg(null);
    if (newPassword !== confirmPassword) {
      setPassMsg("নতুন পাসওয়ার্ড দুটি মিলছে না।");
      return;
    }
    setSavingPass(true);
    try {
      await apiRequest("/api/v1/member/profile/password", {
        method: "POST",
        body: { currentPassword, newPassword },
      });
      await logout();
      router.replace("/(auth)/login");
    } catch (err) {
      setPassMsg(err instanceof Error ? err.message : "পাসওয়ার্ড পরিবর্তন করা যায়নি।");
      setSavingPass(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    router.replace("/(auth)/login");
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.headerWrap}>
        <View style={styles.header}>
          <Text accessibilityRole="header" textBreakStrategy="simple" style={styles.headerTitle}>
            আমার প্রোফাইল
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="বন্ধ করুন"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          >
            <X size={20} color={muted} accessible={false} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {bannerMsg ? <AcsAlert message={bannerMsg.text} tone={bannerMsg.tone} /> : null}

        <View style={styles.memberCard}>
          <View style={styles.cardTopRow}>
            <View style={styles.fundGroup}>
              <View style={styles.fundIconChip}>
                <FundIcon fund={member.fundType} color="#D6EBDA" size={16} />
              </View>
              <Text textBreakStrategy="simple" style={styles.fundLabel}>
                {fundTypeLabel(member.fundType)}
              </Text>
            </View>
            <View style={[styles.statusPill, isActive ? styles.statusActive : styles.statusPending]}>
              <AcsText
                style={[styles.statusText, isActive ? styles.statusTextActive : styles.statusTextPending]}
                englishWeight="semibold"
              >
                {memberStatusLabel(member.status)}
              </AcsText>
            </View>
          </View>

          <View style={styles.identityBlock}>
            <AcsText style={styles.memberName} englishWeight="bold">
              {member.fullName}
            </AcsText>
            <AcsText style={styles.memberSub} englishWeight="medium">
              {member.memberId} • {member.phone}
            </AcsText>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.metaGrid}>
            <CardMeta label="পাসবই নম্বর" value={member.passbookNumber || "অপেক্ষমাণ"} />
            <CardMeta label="সক্রিয় শেয়ার" value={`${toBengaliNumerals(member.activeShares)} টি`} />
            <CardMeta label="যোগদান" value={formatDate(member.joinedDate)} />
          </View>
        </View>

        {isPending ? (
          <View style={styles.verificationCard}>
            <View style={styles.verificationRow}>
              <View style={styles.verificationIcon}>
                <IdCard size={19} color={colors.gold800} accessible={false} />
              </View>
              <View style={styles.verificationCopy}>
                <Text textBreakStrategy="simple" style={styles.itemTitle}>পরিচয় যাচাই বাকি</Text>
                <Text textBreakStrategy="simple" style={styles.itemSub}>সদস্যপদ সক্রিয় করতে এনআইডি তথ্য জমা দিন।</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => openSheet("nid")}
              style={({ pressed }) => [styles.verifyAction, pressed && styles.pressed]}
            >
              <AcsText style={styles.verifyActionText} englishWeight="semibold">NID যাচাই করুন</AcsText>
              <ChevronRight size={17} color={colors.emerald800} accessible={false} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.menuCard}>
          {isPending ? (
            <>
              <ActionRow
                icon={<IdCard size={18} color={colors.emerald800} accessible={false} />}
                title="জাতীয় পরিচয়পত্র (NID) যাচাই"
                subtitle="১০ বা ১৭ ডিজিটের NID জমা দিন"
                onPress={() => openSheet("nid")}
              />
              <View style={styles.rowDivider} />
              <ActionRow
                icon={<UserRoundPen size={18} color={colors.emerald800} accessible={false} />}
                title="ব্যক্তিগত তথ্য সংশোধন"
                subtitle="নাম ও জন্মতারিখ হালনাগাদ করুন"
                onPress={() => openSheet("details")}
              />
              <View style={styles.rowDivider} />
            </>
          ) : null}

          <ActionRow
            icon={<KeyRound size={18} color={colors.emerald800} accessible={false} />}
            title="পাসওয়ার্ড পরিবর্তন"
            subtitle="অ্যাকাউন্টের নিরাপত্তা হালনাগাদ করুন"
            onPress={() => openSheet("password")}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => openSheet("logout")}
          style={({ pressed }) => [styles.logoutRow, pressed && styles.pressed]}
        >
          <LogOut size={18} color={colors.dangerText} accessible={false} />
          <Text textBreakStrategy="simple" style={styles.logoutText}>লগআউট করুন</Text>
        </Pressable>
      </ScrollView>

      <MemberSheet
        visible={activeSheet === "nid"}
        title="জাতীয় পরিচয়পত্র যাচাই"
        onClose={() => setActiveSheet(null)}
        busy={submittingNid}
      >
        {nidMsg ? <AcsAlert message={nidMsg.text} tone={nidMsg.tone} /> : null}
        <AcsInput
          label="NID নম্বর"
          value={nidNumber}
          onChangeText={setNidNumber}
          keyboardType="numeric"
          placeholder="১০ বা ১৭ ডিজিটের NID নম্বর"
        />
        <AcsInput
          label="জন্মতারিখ (YYYY-MM-DD)"
          value={nidDob}
          onChangeText={setNidDob}
          placeholder="1995-08-15"
        />
        <AcsButton
          title="যাচাইয়ের জন্য জমা দিন"
          onPress={() => void submitNid()}
          loading={submittingNid}
          icon={<ShieldCheck size={17} color="#FFFFFF" accessible={false} />}
        />
      </MemberSheet>

      <MemberSheet
        visible={activeSheet === "details"}
        title="ব্যক্তিগত তথ্য সংশোধন"
        onClose={() => setActiveSheet(null)}
        busy={savingDetails}
      >
        {detailsMsg ? <AcsAlert message={detailsMsg.text} tone={detailsMsg.tone} /> : null}
        <AcsInput label="পূর্ণ নাম" value={fullName} onChangeText={setFullName} />
        <AcsInput
          label="জন্মতারিখ (YYYY-MM-DD)"
          value={dateOfBirth}
          onChangeText={setDateOfBirth}
          placeholder="1995-08-15"
        />
        <AcsButton
          title="তথ্য সংরক্ষণ করুন"
          onPress={() => void saveDetails()}
          loading={savingDetails}
          icon={<Save size={17} color="#FFFFFF" accessible={false} />}
        />
      </MemberSheet>

      <MemberSheet
        visible={activeSheet === "password"}
        title="পাসওয়ার্ড পরিবর্তন"
        onClose={() => setActiveSheet(null)}
        busy={savingPass}
      >
        {passMsg ? <AcsAlert message={passMsg} tone="danger" /> : null}
        <AcsInput
          label="বর্তমান পাসওয়ার্ড"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
        />
        <AcsInput
          label="নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
        />
        <AcsInput
          label="নতুন পাসওয়ার্ড নিশ্চিত করুন"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />
        <AcsButton
          title="পাসওয়ার্ড হালনাগাদ করুন"
          onPress={() => void changePassword()}
          loading={savingPass}
        />
      </MemberSheet>

      <MemberSheet
        visible={activeSheet === "logout"}
        title="লগআউট করবেন?"
        onClose={() => setActiveSheet(null)}
        busy={loggingOut}
      >
        <Text textBreakStrategy="simple" style={styles.confirmCopy}>
          অ্যাকাউন্ট থেকে বের হয়ে গেলে পুনরায় প্রবেশ করতে মোবাইল নম্বর ও পাসওয়ার্ড প্রয়োজন হবে।
        </Text>
        <View style={styles.confirmActions}>
          <AcsButton
            title="হ্যাঁ, লগআউট করুন"
            onPress={() => void handleLogout()}
            loading={loggingOut}
            variant="danger"
            icon={<LogOut size={17} color="#FFFFFF" accessible={false} />}
          />
          <AcsButton
            title="ফিরে যান"
            onPress={() => setActiveSheet(null)}
            disabled={loggingOut}
            variant="outline"
          />
        </View>
      </MemberSheet>
    </SafeAreaView>
  );
}

function CardMeta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaCell}>
      <Text textBreakStrategy="simple" style={styles.metaLabel}>{label}</Text>
      <AcsText style={styles.metaValue} englishWeight="semibold">
        {value}
      </AcsText>
    </View>
  );
}

function ActionRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
    >
      <View style={styles.actionIconBox}>{icon}</View>
      <View style={styles.actionCopy}>
        <AcsText style={styles.itemTitle} englishWeight="semibold">{title}</AcsText>
        <AcsText style={styles.itemSub}>{subtitle}</AcsText>
      </View>
      <ChevronRight size={18} color={muted} accessible={false} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  headerWrap: {
    borderBottomWidth: 1,
    borderBottomColor: border,
    backgroundColor: colors.paper,
  },
  header: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.heading,
    fontSize: 25,
    lineHeight: 36,
    color: ink,
    paddingRight: 4,
  },
  closeBtn: {
    width: 44,
    height: 44,
    flexShrink: 0,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: border,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 40,
    gap: 16,
  },
  memberCard: {
    backgroundColor: forest,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#1D563B",
    padding: 18,
    gap: 14,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  fundGroup: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9, minWidth: 0 },
  fundIconChip: {
    width: 28,
    height: 28,
    flexShrink: 0,
    borderRadius: 8,
    backgroundColor: "#23543B",
    alignItems: "center",
    justifyContent: "center",
  },
  fundLabel: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: mutedOnForest, flex: 1, minWidth: 0 },
  statusPill: { flexShrink: 0, borderRadius: 7, paddingVertical: 5, paddingHorizontal: 10 },
  statusActive: { backgroundColor: "#23543B" },
  statusPending: { backgroundColor: amber },
  statusText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 21, fontWeight: "700", paddingHorizontal: 2 },
  statusTextActive: { color: "#E1F0E5" },
  statusTextPending: { color: colors.warningText },
  identityBlock: { gap: 4 },
  memberName: { fontFamily: fonts.heading, fontSize: 27, lineHeight: 39, color: colors.card },
  memberSub: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: mutedOnForest },
  cardDivider: { height: 1, backgroundColor: "rgba(198, 223, 206, 0.22)" },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 10 },
  metaCell: { flexGrow: 1, flexBasis: 104, minWidth: 0, gap: 2 },
  metaLabel: { fontFamily: fonts.body, fontSize: 13, lineHeight: 21, color: mutedOnForest },
  metaValue: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, fontWeight: "700", color: colors.card },
  verificationCard: {
    borderWidth: 1,
    borderColor: amberBorder,
    borderRadius: 13,
    backgroundColor: amber,
    padding: 14,
    gap: 12,
  },
  verificationRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  verificationIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: amberBorder,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  verificationCopy: { flex: 1, minWidth: 0, gap: 2 },
  verifyAction: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: amberBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  verifyActionText: { flex: 1, minWidth: 0, fontFamily: fonts.body, fontSize: 16, lineHeight: 25, fontWeight: "700", color: colors.emerald800 },
  menuCard: {
    backgroundColor: colors.card,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: border,
    overflow: "hidden",
  },
  actionRow: {
    minHeight: 62,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: mint,
    alignItems: "center",
    justifyContent: "center",
  },
  actionCopy: { flex: 1, minWidth: 0, gap: 2 },
  itemTitle: { fontFamily: fonts.body, fontSize: 17, lineHeight: 26, fontWeight: "700", color: ink },
  itemSub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: muted },
  rowDivider: { height: 1, backgroundColor: colors.border, marginLeft: 65 },
  logoutRow: {
    minHeight: 50,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#F3C6C6",
    backgroundColor: "#FEF6F6",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  logoutText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, fontWeight: "700", color: colors.dangerText, paddingHorizontal: 4 },
  confirmCopy: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: muted },
  confirmActions: { gap: 10, marginTop: 4 },
  pressed: { opacity: 0.76 },
});
