import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { Bell } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { AuthMark } from "@/components/auth-ui";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { toBengaliNumerals } from "@/lib/format";
import { colors, fonts } from "@/theme/tokens";

export function MemberHeader() {
  const router = useRouter();
  const { token } = useAuth();
  const [badge, setBadge] = useState({ token, unread: 0 });
  const unread = badge.token === token ? badge.unread : 0;

  useFocusEffect(useCallback(() => {
    if (!token) return;
    let active = true;
    void apiRequest<{ unread: number }>("/api/v1/member/notifications?summary=1", { token })
      .then(({ unread }) => { if (active) setBadge({ token, unread }); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [token]));
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <AuthMark />
        <View style={styles.brandCopy}>
          <AppText style={styles.brandName}>আল-ইফাদা</AppText>
          <AppText style={styles.brandSub}>কো-অপারেটিভ সেভিংস</AppText>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unread ? `নোটিফিকেশন, ${toBengaliNumerals(unread)}টি অপঠিত` : "নোটিফিকেশন খুলুন"}
        onPress={() => router.navigate("/(tabs)/notifications")}
        style={({ pressed }) => [styles.notification, pressed && styles.pressed]}
      >
        <Bell size={20} strokeWidth={1.8} color={colors.emerald800} accessible={false} />
        {unread > 0 && (
          <AppText accessible={false} style={styles.badge}>{unread > 99 ? "৯৯+" : toBengaliNumerals(unread)}</AppText>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  brand: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 10 },
  brandCopy: { flex: 1, minWidth: 0 },
  brandName: { fontFamily: fonts.heading, fontSize: 19, lineHeight: 28, color: "#11291E" },
  brandSub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 21, color: "#53635A" },
  notification: {
    width: 46, height: 44, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1,
    borderColor: "#DBE2DB", alignItems: "center", justifyContent: "center",
  },
  badge: {
    position: "absolute", top: -4, right: -5, minWidth: 17, paddingHorizontal: 3,
    borderRadius: 9, borderWidth: 1, borderColor: colors.paper, backgroundColor: colors.emerald800,
    color: colors.card, fontFamily: fonts.body, fontSize: 11, lineHeight: 15, textAlign: "center",
  },
  pressed: { opacity: 0.76 },
});
