import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ChevronRight,
  IdCard,
  KeyRound,
  LogOut,
  Save,
  UserRound,
} from "lucide-react-native";
import { Linking, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { AppText } from "@/components/app-text";
import { authColors } from "@/components/auth-ui";
import { ProfilePhoto } from "@/components/profile-photo";
import { MemberSheet } from "@/components/member-sheet";
import { AcsAlert, AcsButton, AcsInput, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { banglaDigitsToAscii, fundTypeLabel, memberStatusLabel, toBengaliNumerals } from "@/lib/format";
import { passbookDate } from "@/lib/passbook-document";
import { colors, fonts } from "@/theme/tokens";

type ActiveSheet = "verification" | "details" | "password" | "logout" | null;

interface Verification {
  accountStatus: string;
  label: string;
  nextStep: string | null;
  reason: string | null;
  caseReference: string | null;
  support: { phone: string | null; email: string | null };
}

const ink = "#11291E";
const muted = "#53635A";
const border = authColors.border;

export default function ProfileScreen() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const { token, member, logout, refreshDashboard, updateLocalMember } = useAuth();

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [bannerMsg, setBannerMsg] = useState<{ text: string; tone: "success" | "danger" } | null>(null);

  const [fullName, setFullName] = useState(member?.fullName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(member?.dateOfBirth ?? "");
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsMsg, setDetailsMsg] = useState<{ text: string; tone: "success" | "danger" } | null>(null);

  const [verification, setVerification] = useState<Verification | null>(null);
  const [verificationError, setVerificationError] = useState(false);
  const [contactError, setContactError] = useState(false);
  const [loadingVerification, setLoadingVerification] = useState(false);
  const verificationRequest = useRef(0);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const memberStatus = member?.status;
  const loadVerification = useCallback(async () => {
    if (!token) return;
    const request = ++verificationRequest.current;
    setLoadingVerification(true);
    setVerificationError(false);
    try {
      const result = await apiRequest<Verification>("/api/v1/member/verification", { token });
      if (verificationRequest.current !== request) return;
      setVerification(result);
      if (result.accountStatus !== memberStatus) await refreshDashboard();
    } catch {
      if (verificationRequest.current === request) setVerificationError(true);
    } finally {
      if (verificationRequest.current === request) setLoadingVerification(false);
    }
  }, [memberStatus, refreshDashboard, token]);

  useFocusEffect(useCallback(() => {
    void loadVerification();
    return () => { verificationRequest.current += 1; };
  }, [loadVerification]));

  if (!member) return null;

  const isPending = member.status === "PENDING";
  const locked = (verification?.accountStatus ?? member.status) !== "PENDING";
  const compact = width < 360 || fontScale > 1.2;

  function openSheet(sheet: Exclude<ActiveSheet, null>) {
    setDetailsMsg(null);
    setContactError(false);
    setPassMsg(null);
    if (sheet === "details") {
      setFullName(member?.fullName ?? "");
      setDateOfBirth(member?.dateOfBirth ?? "");
    } else if (sheet === "verification") {
      void loadVerification();
    } else if (sheet === "password") {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
    setActiveSheet(sheet);
  }

  async function saveDetails() {
    if (locked || savingDetails) return;
    setDetailsMsg(null);
    setSavingDetails(true);
    try {
      const res = await apiRequest<{ member: { fullName: string; dateOfBirth: string | null } }>(
        "/api/v1/member/profile",
        {
          method: "PATCH",
          body: { fullName: fullName.trim(), dateOfBirth: banglaDigitsToAscii(dateOfBirth.trim()) || null },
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

  function openContact(url: string) {
    setContactError(false);
    void Linking.openURL(url).catch(() => setContactError(true));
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
    <View style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <AppText accessibilityRole="header" style={styles.headerTitle}>আমার প্রোফাইল</AppText>
        {bannerMsg ? <AcsAlert message={bannerMsg.text} tone={bannerMsg.tone} /> : null}

        <View style={styles.memberCard}>
          <View style={styles.identityRow}>
            {token && (isPending || member.status === "ACTIVE") ?
              <ProfilePhoto key={member.id} token={token} /> :
              <UserRound size={34} strokeWidth={1.65} color={colors.emerald800} accessible={false} />}
            <View style={styles.identityBlock}>
              <AcsText style={styles.memberName} englishWeight="bold">{member.fullName}</AcsText>
              <AcsText style={styles.memberSub} englishWeight="medium">সদস্য আইডি  {member.memberId}</AcsText>
            </View>
          </View>

          <View style={styles.metaGrid}>
            <CardMeta label="পাসবই নম্বর" value={member.passbookNumber ? toBengaliNumerals(member.passbookNumber) : "অপেক্ষমাণ"} />
            <CardMeta label="সক্রিয় শেয়ার" value={`${toBengaliNumerals(member.activeShares)}টি`} divided />
            <CardMeta label="যোগদান" value={passbookDate(member.joinedDate)} divided />
          </View>
        </View>

        {(isPending || verification?.caseReference) && (
          <View style={[styles.verificationCard, locked && styles.verificationSettled, compact && styles.verificationStacked]}>
            <View style={styles.verificationRow}>
              <IdCard size={22} strokeWidth={1.75} color={locked ? colors.emerald800 : colors.gold800} accessible={false} />
              <View style={styles.verificationCopy}>
                <AppText style={styles.itemTitle}>{verification?.label ?? "পরিচয় যাচাই বাকি"}</AppText>
                {verification?.nextStep && <AppText style={styles.itemSub}>{verification.nextStep}</AppText>}
              </View>
            </View>
            <Pressable accessibilityRole="button" onPress={() => openSheet("verification")}
              style={({ pressed }) => [styles.verifyAction, compact && styles.verifyActionStacked, pressed && styles.pressed]}>
              <AppText style={styles.verifyActionText}>বিস্তারিত</AppText>
            </Pressable>
          </View>
        )}

        {locked && member.status !== "ACTIVE" && (
          <AcsAlert message={memberStatusLabel(member.status)} tone="warning" />
        )}

        <View style={styles.menuCard}>
          <ActionRow icon={<UserRound size={20} strokeWidth={1.8} color={colors.emerald800} accessible={false} />}
            title="ব্যক্তিগত তথ্য" onPress={() => openSheet("details")} />
          <View style={styles.rowDivider} />
          <ActionRow icon={<KeyRound size={20} strokeWidth={1.8} color={colors.emerald800} accessible={false} />}
            title="পাসওয়ার্ড পরিবর্তন" onPress={() => openSheet("password")} />
        </View>

        <Pressable accessibilityRole="button" onPress={() => openSheet("logout")}
          style={({ pressed }) => [styles.logoutRow, pressed && styles.pressed]}>
          <LogOut size={20} strokeWidth={1.8} color={colors.dangerText} accessible={false} />
          <AppText style={styles.logoutText}>লগআউট করুন</AppText>
        </Pressable>
      </ScrollView>

      <MemberSheet
        visible={activeSheet === "verification"}
        title={verification?.label ?? "সদস্যপদ যাচাই"}
        onClose={() => setActiveSheet(null)}
      >
        {verificationError && <AcsAlert message="যাচাইয়ের সর্বশেষ তথ্য লোড করা যায়নি।" tone="warning" />}
        {verification?.reason && <AppText style={styles.itemSub}>{verification.reason}</AppText>}
        {(verification?.nextStep || !verification) && (
          <AppText style={styles.itemSub}>
            {verification?.nextStep ?? "পরিচয় যাচাইয়ের সময় ঠিক করতে সদস্য আইডিসহ আল-ইফাদা কার্যালয়ে যোগাযোগ করুন।"}
          </AppText>
        )}
        {verification?.caseReference && <Detail label="যাচাই নম্বর" value={verification.caseReference} />}
        {verification?.support.phone && <AcsButton title="কার্যালয়ে ফোন করুন" variant="outline"
          onPress={() => openContact(`tel:${verification.support.phone}`)} />}
        {verification?.support.email && <AcsButton title="কার্যালয়ে ইমেইল করুন" variant="outline"
          onPress={() => openContact(`mailto:${verification.support.email}`)} />}
        {contactError && <AcsAlert message="যোগাযোগের লিংক খোলা যায়নি।" tone="warning" />}
        <AcsButton title="অবস্থা হালনাগাদ করুন" variant="outline" loading={loadingVerification}
          onPress={() => void loadVerification()} />
      </MemberSheet>

      <MemberSheet
        visible={activeSheet === "details"}
        title="ব্যক্তিগত তথ্য"
        onClose={() => setActiveSheet(null)}
        busy={savingDetails}
      >
        {detailsMsg ? <AcsAlert message={detailsMsg.text} tone={detailsMsg.tone} /> : null}
        {locked ? (
          <View style={styles.details}>
            <Detail label="পূর্ণ নাম" value={member.fullName} />
            <Detail label="জন্মতারিখ" value={member.dateOfBirth ? passbookDate(member.dateOfBirth) : "—"} />
          </View>
        ) : (
          <>
            <AcsInput label="পূর্ণ নাম" accessibilityLabel="পূর্ণ নাম" value={fullName} onChangeText={setFullName} editable={!savingDetails} />
            <AcsInput label="জন্মতারিখ (YYYY-MM-DD)" accessibilityLabel="জন্মতারিখ (YYYY-MM-DD)"
              value={dateOfBirth} onChangeText={setDateOfBirth} placeholder="1995-08-15" editable={!savingDetails} />
          </>
        )}
        <View style={styles.details}>
          <Detail label="মোবাইল নম্বর" value={member.phone} />
          {member.email ? <Detail label="ইমেইল" value={member.email} /> : null}
          <Detail label="তহবিল" value={fundTypeLabel(member.fundType)} />
          <Detail label="সদস্যপদের অবস্থা" value={verification?.label ?? memberStatusLabel(member.status)} />
        </View>
        {!locked && (
          <AcsButton title="তথ্য সংরক্ষণ করুন" onPress={() => void saveDetails()}
            loading={savingDetails} icon={<Save size={17} color="#FFFFFF" accessible={false} />} />
        )}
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
        <AppText style={styles.confirmCopy}>
          অ্যাকাউন্ট থেকে বের হয়ে গেলে পুনরায় প্রবেশ করতে মোবাইল নম্বর ও পাসওয়ার্ড প্রয়োজন হবে।
        </AppText>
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
    </View>
  );
}

function CardMeta({ label, value, divided }: { label: string; value: string; divided?: boolean }) {
  return (
    <View style={[styles.metaCell, divided && styles.metaDivider]}>
      <AppText style={styles.metaLabel}>{label}</AppText>
      <AcsText style={styles.metaValue} englishWeight="semibold">{value}</AcsText>
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <AppText style={styles.itemSub}>{label}</AppText>
      <AcsText style={styles.metaValue} englishWeight="medium">{value}</AcsText>
    </View>
  );
}

function ActionRow({ icon, title, onPress }: { icon: React.ReactNode; title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}>
      {icon}
      <AppText style={[styles.itemTitle, styles.actionTitle]}>{title}</AppText>
      <ChevronRight size={17} strokeWidth={1.8} color={colors.emerald800} accessible={false} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  scroll: {
    width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 22,
    paddingTop: 18, paddingBottom: 28, gap: 14,
  },
  headerTitle: { fontFamily: fonts.heading, fontSize: 29, lineHeight: 42, color: ink },
  memberCard: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: border, padding: 14 },
  identityRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 13 },
  identityBlock: { flex: 1, minWidth: 0, gap: 2, paddingLeft: 12, borderLeftWidth: StyleSheet.hairlineWidth, borderColor: border },
  memberName: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 34, color: ink },
  memberSub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: muted },
  metaGrid: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderColor: border, paddingTop: 12 },
  metaCell: { flex: 1, minWidth: 0, gap: 2, paddingRight: 6 },
  metaDivider: { paddingLeft: 8, borderLeftWidth: StyleSheet.hairlineWidth, borderColor: border },
  metaLabel: { fontFamily: fonts.body, fontSize: 13, lineHeight: 21, color: muted },
  metaValue: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, fontWeight: "700", color: ink },
  verificationCard: {
    flexDirection: "row", alignItems: "center", gap: 10, padding: 13,
    borderWidth: 1, borderColor: colors.borderGold, borderRadius: 13, backgroundColor: colors.gold50,
  },
  verificationSettled: { borderColor: colors.emerald100, backgroundColor: colors.emerald50 },
  verificationStacked: { flexDirection: "column", alignItems: "stretch" },
  verificationRow: { flexGrow: 1, flexShrink: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 9 },
  verificationCopy: { flex: 1, minWidth: 0, gap: 2 },
  verifyAction: {
    minHeight: 44, borderRadius: 10, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.emerald800, paddingHorizontal: 10, paddingVertical: 6,
  },
  verifyActionStacked: { alignSelf: "flex-end" },
  verifyActionText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, fontWeight: "700", color: colors.card, textAlign: "center" },
  menuCard: { backgroundColor: colors.card, borderRadius: 13, borderWidth: 1, borderColor: border },
  actionRow: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 9 },
  actionTitle: { flex: 1, minWidth: 0 },
  itemTitle: { fontFamily: fonts.body, fontSize: 17, lineHeight: 26, fontWeight: "700", color: ink },
  itemSub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: muted },
  rowDivider: { height: StyleSheet.hairlineWidth, backgroundColor: border, marginHorizontal: 14 },
  logoutRow: {
    minHeight: 50, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 13, borderWidth: 1, borderColor: border, backgroundColor: colors.card,
  },
  logoutText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, fontWeight: "700", color: colors.dangerText },
  details: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: border, marginBottom: 12 },
  detailRow: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: border },
  confirmCopy: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: muted },
  confirmActions: { gap: 10, marginTop: 4 },
  pressed: { opacity: 0.76 },
});
