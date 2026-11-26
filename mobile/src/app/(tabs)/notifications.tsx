import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ArrowLeft, Bell, ChevronRight, CircleCheck, CircleX, Clock, FileText, Megaphone, ReceiptText, TrendingUp,
} from "lucide-react-native";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { authColors, authStyles } from "@/components/auth-ui";
import { MemberSheet } from "@/components/member-sheet";
import { AcsAlert, AcsText } from "@/components/ui";
import { apiRequest } from "@/lib/api";
import { colors, fonts, spacing, typography } from "@/theme/tokens";

const endpoint = "/api/v1/member/notifications";
const filters = { all: "সব", notices: "নোটিশ", activity: "কার্যক্রম" } as const;
type Filter = keyof typeof filters;
const icons = {
  notice: Megaphone,
  payment_submitted: Clock,
  payment_verified: ReceiptText,
  payment_rejected: CircleX,
  profit: TrendingUp,
  qard_submitted: FileText,
  qard_approved: CircleCheck,
  qard_rejected: CircleX,
};

interface NotificationItem {
  id: string;
  kind: keyof typeof icons;
  happenedAt: string;
  title: string;
  body: string;
  detail: string;
  unread: boolean;
}

interface Feed {
  items: NotificationItem[];
  next: { date: string; id: string } | null;
  unread: number;
  through: string;
}

const calendar = new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: "Asia/Dhaka" });
const shortDate = new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" });
const fullDate = new Intl.DateTimeFormat("bn-BD", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Dhaka" });

function dateLabel(value: string) {
  const date = new Date(value);
  const now = Date.now();
  if (calendar.format(date) === calendar.format(now)) return "আজ";
  if (calendar.format(date) === calendar.format(now - 86_400_000)) return "গতকাল";
  return shortDate.format(date);
}

export default function NotificationsScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="ফিরে যান"
          onPress={() => router.canGoBack() ? router.back() : router.navigate("/(tabs)/overview")}
          style={({ pressed }) => [styles.back, pressed && authStyles.pressed]}>
          <ArrowLeft size={20} strokeWidth={1.8} color={authColors.heading} accessible={false} />
        </Pressable>
        <Text accessibilityRole="header" textBreakStrategy="simple" style={styles.title}>নোটিফিকেশন</Text>
      </View>

      <View style={styles.filters}>
        {(Object.keys(filters) as Filter[]).map((key) => (
          <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: key === filter }}
            onPress={() => setFilter(key)}
            style={({ pressed }) => [styles.filter, key === filter && styles.selectedFilter, pressed && authStyles.pressed]}>
            <Text textBreakStrategy="simple" style={key === filter ? authStyles.link : authStyles.muted}>{filters[key]}</Text>
          </Pressable>
        ))}
      </View>
      <NotificationFeed key={filter} filter={filter} />
    </View>
  );
}

function NotificationFeed({ filter }: { filter: Filter }) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [refreshing, setRefreshing] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<NotificationItem | null>(null);
  const requestId = useRef(0);
  const reading = useRef(false);

  const load = useCallback(async (cursor?: NonNullable<Feed["next"]>) => {
    const version = ++requestId.current;
    setRefreshing(true);
    setError("");
    const query = new URLSearchParams({ filter });
    if (cursor) {
      query.set("before", cursor.date);
      query.set("id", cursor.id);
    }
    try {
      const result = await apiRequest<Feed>(`${endpoint}?${query}`);
      if (requestId.current === version) {
        setFeed((current) => cursor && current
          ? { ...result, through: current.through, items: [...current.items, ...result.items] }
          : result);
      }
    } catch (err) {
      if (requestId.current === version) setError(err instanceof Error ? err.message : "নোটিফিকেশন লোড করা যায়নি।");
    } finally {
      if (requestId.current === version) setRefreshing(false);
    }
  }, [filter]);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));

  async function markRead(target: { id: string } | { through: string }) {
    if (reading.current) return;
    reading.current = true;
    setMutating(true);
    setError("");
    try {
      const { unread } = await apiRequest<{ unread: number }>(endpoint, { method: "PATCH", body: target });
      setFeed((current) => current && {
        ...current,
        unread,
        items: current.items.map((item) => (
          ("id" in target ? item.id === target.id : item.happenedAt <= target.through) ? { ...item, unread: false } : item
        )),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "পঠিত অবস্থা সংরক্ষণ করা যায়নি।");
    } finally {
      reading.current = false;
      setMutating(false);
    }
  }

  function open(item: NotificationItem) {
    setSelected(item);
    if (item.unread) void markRead({ id: item.id });
  }

  return (
    <>
      <View style={styles.feedTools}>
        <Text numberOfLines={1} accessibilityRole="header" textBreakStrategy="simple" style={styles.sectionTitle}>
          {filter === "all" ? "সাম্প্রতিক" : filters[filter]}
        </Text>
        {!!feed?.unread && (
          <Pressable accessibilityRole="button" disabled={mutating || refreshing}
            onPress={() => void markRead({ through: feed.through })}
            style={({ pressed }) => [styles.action, (pressed || mutating || refreshing) && authStyles.pressed]}>
            <Text textBreakStrategy="simple" style={authStyles.link}>সব পঠিত করুন</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={feed?.items ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <NotificationRow item={item} disabled={mutating || refreshing} onPress={() => open(item)} />}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing && !!feed} onRefresh={() => { if (!mutating) void load(); }} tintColor={colors.emerald800} />}
        ListHeaderComponent={error ? <AcsAlert message={error} /> : undefined}
        ListEmptyComponent={refreshing ? (
          <ActivityIndicator style={styles.empty} color={colors.emerald800} accessibilityLabel="নোটিফিকেশন লোড হচ্ছে" />
        ) : !error ? (
          <View style={styles.empty}>
            <Bell size={24} strokeWidth={1.7} color={authColors.icon} accessible={false} />
            <Text textBreakStrategy="simple" style={authStyles.muted}>এখনও কোনো {filter === "all" ? "নোটিফিকেশন" : filters[filter]} নেই।</Text>
          </View>
        ) : (
          <Pressable accessibilityRole="button" style={styles.action} onPress={() => void load()}>
            <Text style={authStyles.link}>আবার চেষ্টা করুন</Text>
          </Pressable>
        )}
        ListFooterComponent={feed?.next ? (
          <Pressable accessibilityRole="button" disabled={refreshing || mutating} style={[styles.action, styles.more]}
            onPress={() => { if (feed.next && !reading.current) void load(feed.next); }}>
            <Text textBreakStrategy="simple" style={authStyles.link}>{refreshing ? "লোড হচ্ছে…" : "আরও দেখুন"}</Text>
          </Pressable>
        ) : undefined}
      />

      <MemberSheet visible={!!selected} title={selected?.title ?? ""} onClose={() => setSelected(null)}>
        {!!selected && (
          <View style={styles.detail}>
            <Text textBreakStrategy="simple" style={authStyles.muted}>{fullDate.format(new Date(selected.happenedAt))}</Text>
            <AcsText style={authStyles.body}>{selected.body}</AcsText>
            {!!selected.detail && <AcsText style={authStyles.label}>{selected.detail}</AcsText>}
          </View>
        )}
      </MemberSheet>
    </>
  );
}

function NotificationRow({ item, disabled, onPress }: { item: NotificationItem; disabled: boolean; onPress: () => void }) {
  const Icon = icons[item.kind];
  const notice = item.kind === "notice";
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${item.unread ? "অপঠিত, " : ""}${item.title}, ${dateLabel(item.happenedAt)}`}
      disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.row, notice && styles.notice, pressed && authStyles.pressed]}>
      <Icon size={20} strokeWidth={1.75} color={notice ? colors.gold800 : colors.emerald800} accessible={false} />
      <View style={styles.copy}>
        {notice && <Text textBreakStrategy="simple" style={styles.noticeLabel}>অফিস নোটিশ</Text>}
        <Text textBreakStrategy="simple" style={authStyles.label} numberOfLines={2}>{item.title}</Text>
        <AcsText style={authStyles.muted} numberOfLines={1}>{item.body}</AcsText>
      </View>
      <View style={styles.rowEnd}>
        <Text textBreakStrategy="simple" style={styles.date}>{dateLabel(item.happenedAt)}</Text>
        {item.unread && <View style={styles.dot} />}
        <ChevronRight size={15} strokeWidth={1.7} color={authColors.icon} accessible={false} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: "100%", maxWidth: 560, alignSelf: "center", backgroundColor: colors.paper },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  back: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  title: { flexShrink: 1, color: colors.emerald950, fontFamily: fonts.heading, ...typography.xxl },
  filters: {
    flexDirection: "row", gap: spacing.xs, marginHorizontal: spacing.xl, marginTop: spacing.md,
    padding: 3, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: authColors.border,
  },
  filter: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 3, borderRadius: 9 },
  selectedFilter: { backgroundColor: authColors.selected },
  feedTools: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.xl, marginTop: spacing.sm, minHeight: 48 },
  sectionTitle: { flex: 1, color: authColors.heading, fontFamily: fonts.heading, ...typography.lg },
  action: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.xs },
  list: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
  row: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 76, paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: authColors.border,
  },
  notice: {
    backgroundColor: colors.gold50, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderGold, marginVertical: spacing.xs,
  },
  noticeLabel: { color: colors.gold800, fontFamily: fonts.body, ...typography.xs },
  copy: { flex: 1, minWidth: 0 },
  rowEnd: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  date: { color: authColors.muted, fontFamily: fonts.body, ...typography.xs },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.emerald800 },
  empty: { alignItems: "center", paddingVertical: 44, gap: spacing.sm },
  more: { alignSelf: "center", marginTop: spacing.sm },
  detail: { gap: spacing.sm, paddingBottom: spacing.lg },
});
