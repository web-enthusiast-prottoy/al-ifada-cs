import { Redirect, Tabs, useRouter } from "expo-router";
import { BookOpen, House, ShieldCheck, TrendingUp, Wallet } from "lucide-react-native";
import { View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { AcsTopBar } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { colors, fonts } from "@/theme/tokens";

const TAB_BAR_CONTENT_HEIGHT = 56;
const TAB_BAR_BOTTOM_GAP = 12;

export default function TabsLayout() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const tabBarBottomPadding = bottom + TAB_BAR_BOTTOM_GAP;
  const { bootstrapping, token, member } = useAuth();

  if (!bootstrapping && (!token || !member)) {
    return <Redirect href="/(auth)/login" />;
  }

  const showReturns = member?.fundType === "INVESTMENT";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.card }} edges={["top"]}>
      <AcsTopBar
        memberId={member?.memberId}
        onOpenProfile={() => router.push("/profile")}
      />
      <View style={{ flex: 1, backgroundColor: colors.paper }}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.emerald800,
            tabBarInactiveTintColor: colors.muted,
            tabBarStyle: {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              borderTopWidth: 1,
              height: TAB_BAR_CONTENT_HEIGHT + tabBarBottomPadding,
              paddingBottom: tabBarBottomPadding,
              paddingTop: 6,
            },
            tabBarLabelStyle: {
              fontFamily: fonts.body,
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "600",
            },
          }}
        >
          <Tabs.Screen
            name="overview"
            options={{
              title: "মূল পাতা",
              tabBarIcon: ({ color, size }) => <House size={size - 2} color={color} />,
            }}
          />
          <Tabs.Screen
            name="passbook"
            options={{
              title: "পাসবই",
              tabBarIcon: ({ color, size }) => <BookOpen size={size - 2} color={color} />,
            }}
          />
          <Tabs.Screen
            name="payments"
            options={{
              title: "কিস্তি",
              tabBarIcon: ({ color, size }) => <Wallet size={size - 2} color={color} />,
            }}
          />
          <Tabs.Screen
            name="returns"
            options={{
              title: "মুনাফা",
              href: showReturns ? "/(tabs)/returns" : null,
              tabBarIcon: ({ color, size }) => <TrendingUp size={size - 2} color={color} />,
            }}
          />
          <Tabs.Screen
            name="qard"
            options={{
              title: "কর্জ",
              tabBarIcon: ({ color, size }) => <ShieldCheck size={size - 2} color={color} />,
            }}
          />
        </Tabs>
      </View>
    </SafeAreaView>
  );
}
