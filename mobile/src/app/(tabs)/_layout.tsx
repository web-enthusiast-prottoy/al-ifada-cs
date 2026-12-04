import { Redirect, Tabs } from "expo-router";
import { BookOpen, House, UserRound, Wallet, type LucideIcon } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/app-text";
import { FundIcon } from "@/components/fund-icon";
import { StartupScreen } from "@/components/startup-screen";
import { useAuth } from "@/context/AuthContext";
import { colors, fonts } from "@/theme/tokens";

const TAB_ROW_HEIGHT = 52;
const TAB_BOTTOM_GAP = 6;

const activeTint = colors.emerald800;
const inactiveTint = "#53635A";

type TabIconProps = { focused: boolean };

function tabIcon(Icon: LucideIcon) {
  return function TabIcon({ focused }: TabIconProps) {
    return (
      <View style={[styles.icon, focused && styles.selectedIcon]}>
        <Icon size={20} color={focused ? activeTint : inactiveTint} accessible={false} />
      </View>
    );
  };
}

const homeIcon = tabIcon(House);
const passbookIcon = tabIcon(BookOpen);
const paymentIcon = tabIcon(Wallet);
const profileIcon = tabIcon(UserRound);

function ReturnsIcon({ focused }: TabIconProps) {
  return (
    <View style={[styles.icon, focused && styles.selectedIcon]}>
      <FundIcon fund="INVESTMENT" size={20} color={focused ? activeTint : inactiveTint} />
    </View>
  );
}

export default function TabsLayout() {
  const { fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { bootstrapping, startupError, retryStartup, token, member } = useAuth();

  if (bootstrapping) {
    return (
      <View style={[styles.screen, styles.loading]}>
        <ActivityIndicator color={activeTint} accessibilityLabel="সদস্যের তথ্য লোড হচ্ছে" />
      </View>
    );
  }

  if (startupError && !member) return <StartupScreen retry={retryStartup} />;
  if (!token || !member) {
    return <Redirect href="/(auth)/login" />;
  }

  const investment = member.fundType === "INVESTMENT";
  const bottomPadding = bottom + TAB_BOTTOM_GAP;
  const labelHeight = Math.ceil(20 * fontScale);
  const tabHeight = Math.max(TAB_ROW_HEIGHT, 32 + (fontScale > 1.25 ? 2 : 1) * labelHeight);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <Tabs
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: activeTint,
          tabBarInactiveTintColor: inactiveTint,
          tabBarLabelPosition: "below-icon",
          tabBarStyle: [styles.tabBar, { height: tabHeight + bottomPadding, paddingBottom: bottomPadding }],
          tabBarIconStyle: styles.iconSlot,
          tabBarLabel: ({ children, color }) => (
            <AppText style={[styles.tabLabel, { color }]}>{children}</AppText>
          ),
        }}
      >
        <Tabs.Screen name="overview" options={{ title: "মূল পাতা", tabBarIcon: homeIcon }} />
        <Tabs.Screen name="passbook" options={{ title: "পাসবই", tabBarIcon: passbookIcon }} />
        <Tabs.Screen name="payments" options={{ title: "কিস্তি", tabBarIcon: paymentIcon }} />
        <Tabs.Screen name="returns" options={{
          title: "মুনাফা",
          href: investment ? "/(tabs)/returns" : null,
          tabBarIcon: ReturnsIcon,
        }} />
        <Tabs.Screen name="profile" options={{ title: "প্রোফাইল", tabBarIcon: profileIcon }} />
        <Tabs.Screen name="notifications" options={{ tabBarButton: () => null, tabBarItemStyle: { display: "none" } }} />
        <Tabs.Protected guard={false}>
          <Tabs.Screen name="qard" />
        </Tabs.Protected>
      </Tabs>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  loading: { alignItems: "center", justifyContent: "center" },
  tabBar: {
    paddingTop: 2,
    backgroundColor: colors.card,
    borderTopColor: "#DBE2DB",
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabLabel: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, fontWeight: "600", textAlign: "center", alignSelf: "stretch", paddingHorizontal: 2 },
  iconSlot: { width: 44, height: 25 },
  icon: { width: 44, height: 25, alignItems: "center", justifyContent: "center" },
  selectedIcon: { backgroundColor: "#DEEEE2", borderRadius: 9 },
});
