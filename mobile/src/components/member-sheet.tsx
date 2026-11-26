import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react-native";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/app-text";
import { authColors, authStyles } from "@/components/auth-ui";
import { colors, fonts } from "@/theme/tokens";

const OPEN_DURATION = 300;
const CLOSE_DURATION = 240;

export function MemberSheet({
  visible,
  title,
  children,
  footer,
  onClose,
  onDismiss,
  busy = false,
  expanded = false,
}: {
  visible: boolean;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  onDismiss?: () => void;
  busy?: boolean;
  expanded?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const { height: windowHeight } = useWindowDimensions();
  const [rendered, setRendered] = useState(visible);

  if (visible && !reduceMotion && !rendered) {
    setRendered(true);
  }

  const modalVisible = reduceMotion ? visible : rendered;
  const visibleRef = useRef(visible);
  const sheetHeightRef = useRef(0);
  const enteredRef = useRef(visible);

  const backdrop = useSharedValue(visible ? 1 : 0);
  const translateY = useSharedValue(visible ? 0 : windowHeight);

  const finishClose = useCallback(() => {
    if (!visibleRef.current) {
      setRendered(false);
    }
  }, []);

  const handleSheetLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const measuredHeight = event.nativeEvent.layout.height;
      if (measuredHeight <= 0) return;
      sheetHeightRef.current = measuredHeight;

      if (visibleRef.current && !enteredRef.current) {
        enteredRef.current = true;
        if (reduceMotion) {
          translateY.set(0);
        } else {
          translateY.set(measuredHeight);
          translateY.set(
            withTiming(0, {
              duration: OPEN_DURATION,
              easing: Easing.out(Easing.cubic),
            }),
          );
        }
      }
    },
    [reduceMotion, translateY],
  );

  useEffect(() => {
    visibleRef.current = visible;
    cancelAnimation(backdrop);
    cancelAnimation(translateY);

    if (reduceMotion) {
      enteredRef.current = visible;
      backdrop.set(visible ? 1 : 0);
      translateY.set(visible ? 0 : windowHeight);
      return;
    }

    if (visible) {
      backdrop.set(
        withTiming(1, {
          duration: 240,
          easing: Easing.out(Easing.quad),
        }),
      );

      if (sheetHeightRef.current > 0 && !enteredRef.current) {
        enteredRef.current = true;
        translateY.set(sheetHeightRef.current);
        translateY.set(
          withTiming(0, {
            duration: OPEN_DURATION,
            easing: Easing.out(Easing.cubic),
          }),
        );
      } else if (!enteredRef.current) {
        translateY.set(windowHeight);
      }
      return;
    }

    if (!rendered) return;

    enteredRef.current = false;
    const exitDistance = sheetHeightRef.current > 0 ? sheetHeightRef.current : windowHeight;
    backdrop.set(
      withTiming(0, {
        duration: 210,
        easing: Easing.in(Easing.quad),
      }),
    );
    translateY.set(
      withTiming(
        exitDistance,
        {
          duration: CLOSE_DURATION,
          easing: Easing.in(Easing.cubic),
        },
        (finished) => {
          if (finished) {
            runOnJS(finishClose)();
          }
        },
      ),
    );
  }, [backdrop, finishClose, reduceMotion, rendered, translateY, visible, windowHeight]);

  const scrimAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value,
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal
      transparent
      visible={modalVisible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalRoot}>
        <Animated.View style={[styles.scrim, scrimAnimatedStyle]}>
          <Pressable accessible={false} style={styles.scrimPress} onPress={onClose} />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          onLayout={handleSheetLayout}
          style={[styles.sheet, expanded && styles.expandedSheet, sheetAnimatedStyle]}
        >
          <SafeAreaView edges={["bottom"]} style={[styles.safe, expanded && styles.grow]}>
            <View style={styles.grab} accessible={false} />
            <View style={styles.sheetHeader}>
              <AppText accessibilityRole="header" style={styles.sheetTitle}>
                {title}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="বন্ধ করুন"
                onPress={onClose}
                disabled={busy}
                style={({ pressed }) => [styles.close, pressed && authStyles.pressed]}
              >
                <X size={20} color={authColors.muted} accessible={false} />
              </Pressable>
            </View>
            <ScrollView
              style={expanded ? styles.grow : styles.sheetScroll}
              contentContainerStyle={styles.sheetContent}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
            {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
          </SafeAreaView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(20, 41, 31, 0.34)" },
  scrimPress: { flex: 1 },
  sheet: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "92%",
    flexShrink: 1,
    overflow: "hidden",
    backgroundColor: colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  expandedSheet: { height: "87%" },
  grow: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 0 },
  safe: { flexShrink: 1, paddingTop: 11 },
  grab: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#C9D4CB", alignSelf: "center" },
  sheetHeader: { paddingHorizontal: 24, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 },
  sheetTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.heading,
    fontSize: 25,
    lineHeight: 36,
    color: authColors.heading,
    paddingRight: 4,
  },
  close: {
    width: 44,
    height: 44,
    flexShrink: 0,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: authColors.border,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetContent: { paddingHorizontal: 24, paddingBottom: 20, gap: 12 },
  sheetFooter: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16, gap: 7 },
});
