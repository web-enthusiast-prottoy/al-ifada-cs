import { UserRound } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AuthMark } from "@/components/auth-ui";
import { colors, fonts } from "@/theme/tokens";

export function MemberHeader({ onOpenProfile }: { onOpenProfile: () => void }) {
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <AuthMark />
        <View style={styles.brandCopy}>
          <Text textBreakStrategy="simple" style={styles.brandName}>আল-ইফাদা</Text>
          <Text textBreakStrategy="simple" style={styles.brandSub}>কো-অপারেটিভ সেভিংস</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="প্রোফাইল খুলুন"
        onPress={onOpenProfile}
        style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
      >
        <UserRound size={20} color={colors.emerald800} accessible={false} />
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
  profile: {
    width: 46, height: 44, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1,
    borderColor: "#DBE2DB", alignItems: "center", justifyContent: "center",
  },
  pressed: { opacity: 0.76 },
});
