import { useState } from "react";
import { useRouter } from "expo-router";
import { IdCard, KeyRound, LogOut, Save, ShieldCheck, X } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FundIcon } from "@/components/fund-icon";
import { AcsAlert, AcsBadge, AcsButton, AcsCard, AcsInput } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatDate, fundTypeLabel, memberStatusLabel, toBengaliNumerals } from "@/lib/format";
import { colors, fonts, spacing } from "@/theme/tokens";

export default function ProfileScreen() {
  const router = useRouter();
  const { member, logout, updateLocalMember } = useAuth();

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

  if (!member) return null;

  const isPending = member.status === "PENDING";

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
      setDetailsMsg({ text: "তথ্য সংরক্ষণ করা হয়েছে।", tone: "success" });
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
      setNidMsg({ text: "NID যাচাইয়ের জন্য জমা হয়েছে।", tone: "success" });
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
    await logout();
    router.replace("/(auth)/login");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>আমার প্রোফাইল</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="বন্ধ করুন"
          onPress={() => router.back()}
          style={styles.closeBtn}
        >
          <X size={22} color={colors.body} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <AcsCard style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.name}>{member.fullName}</Text>
            <AcsBadge
              label={memberStatusLabel(member.status)}
              tone={member.status === "ACTIVE" ? "emerald" : "warning"}
            />
          </View>
          <View style={styles.metaList}>
            <Text style={styles.metaItem}>সদস্য আইডি: {member.memberId}</Text>
            <Text style={styles.metaItem}>মোবাইল: {member.phone}</Text>
            <Text style={styles.metaItem}>পাসবই নম্বর: {member.passbookNumber || "অপেক্ষমাণ"}</Text>
            <View style={styles.rowStart}>
              <FundIcon fund={member.fundType} color={colors.emerald800} size={16} />
              <Text style={[styles.metaItem, styles.fundMeta]}>{fundTypeLabel(member.fundType)}</Text>
            </View>
            <Text style={styles.metaItem}>
              সক্রিয় শেয়ার: {toBengaliNumerals(member.activeShares)} টি • যোগদান:{" "}
              {formatDate(member.joinedDate)}
            </Text>
          </View>
        </AcsCard>

        {isPending ? (
          <AcsCard style={styles.card}>
            <View style={styles.rowStart}>
              <IdCard size={18} color={colors.emerald800} />
              <Text style={styles.sectionTitle}>জাতীয় পরিচয়পত্র (NID) যাচাই</Text>
            </View>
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
              variant="outline"
              icon={<ShieldCheck size={17} color={colors.emerald800} />}
            />
          </AcsCard>
        ) : null}

        {isPending ? (
          <AcsCard style={styles.card}>
            <Text style={styles.sectionTitle}>ব্যক্তিগত তথ্য সংশোধন</Text>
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
              icon={<Save size={17} color="#FFFFFF" />}
            />
          </AcsCard>
        ) : null}

        <AcsCard style={styles.card}>
          <View style={styles.rowStart}>
            <KeyRound size={18} color={colors.emerald800} />
            <Text style={styles.sectionTitle}>পাসওয়ার্ড পরিবর্তন</Text>
          </View>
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
            variant="outline"
          />
        </AcsCard>

        <AcsButton
          title="লগআউট করুন"
          onPress={() => void handleLogout()}
          variant="danger"
          icon={<LogOut size={17} color="#FFFFFF" />}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 30, color: colors.emerald950 },
  closeBtn: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  scroll: { padding: spacing.lg, paddingBottom: 40, gap: spacing.md },
  card: { gap: spacing.sm },
  rowStart: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  name: { flex: 1, fontFamily: fonts.heading, fontSize: 22, lineHeight: 30, color: colors.emerald950 },
  fundMeta: { flexShrink: 1 },
  metaList: { gap: 4, marginTop: 4 },
  metaItem: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, color: colors.body },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 19, lineHeight: 27, color: colors.emerald950 },
});
