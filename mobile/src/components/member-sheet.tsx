import type { ReactNode } from "react";
import { X } from "lucide-react-native";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { authColors, authStyles } from "@/components/auth-ui";
import { colors, fonts } from "@/theme/tokens";

export function MemberSheet({ visible, title, children, footer, onClose, onDismiss, busy = false, expanded = false }: {
  visible: boolean; title: string; children: ReactNode; footer?: ReactNode; onClose: () => void;
  onDismiss?: () => void; busy?: boolean; expanded?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Modal transparent visible={visible} animationType={reduceMotion ? "none" : "fade"}
      onRequestClose={onClose} onDismiss={onDismiss}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalRoot}>
        <Pressable accessible={false} style={styles.scrim} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.sheet, expanded && styles.expandedSheet]}>
          <SafeAreaView edges={["bottom"]} style={[styles.safe, expanded && styles.grow]}>
            <View style={styles.grab} accessible={false} />
            <View style={styles.sheetHeader}>
              <Text accessibilityRole="header" style={styles.sheetTitle}>{title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="বন্ধ করুন"
                onPress={onClose} disabled={busy}
                style={({ pressed }) => [styles.close, pressed && authStyles.pressed]}>
                <X size={20} color={authColors.muted} accessible={false} />
              </Pressable>
            </View>
            <ScrollView style={expanded ? styles.grow : styles.sheetScroll} contentContainerStyle={styles.sheetContent}
              keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
          </SafeAreaView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(20, 41, 31, 0.34)" },
  sheet: {
    width: "100%", maxWidth: 520, maxHeight: "92%", flexShrink: 1, overflow: "hidden",
    backgroundColor: colors.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28,
  },
  expandedSheet: { height: "87%" },
  grow: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 0 },
  safe: { flexShrink: 1, paddingTop: 11 },
  grab: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#C9D4CB", alignSelf: "center" },
  sheetHeader: { paddingHorizontal: 24, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8 },
  sheetTitle: { flex: 1, fontFamily: fonts.heading, fontSize: 25, lineHeight: 34, color: authColors.heading },
  close: {
    width: 44, height: 44, borderRadius: 11, borderWidth: 1, borderColor: authColors.border, backgroundColor: colors.card,
    alignItems: "center", justifyContent: "center",
  },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetContent: { paddingHorizontal: 24, paddingBottom: 16, gap: 12 },
  sheetFooter: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16, gap: 7 },
});
