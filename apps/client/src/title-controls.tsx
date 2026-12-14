import { type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronRight, X, type LucideIcon } from "lucide-react-native";
import { Button, dim, row, T } from "./ui";

export const line = "#ffffff18";

export function Sheet({
  title,
  subtitle,
  close,
  children,
}: {
  title: string;
  subtitle: string;
  close: () => void;
  children: ReactNode;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 680;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: wide ? "center" : "flex-end",
          alignItems: "center",
          backgroundColor: "#030509b8",
        }}
      >
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: Math.min(height * 0.89, height - insets.top - 12),
            width: wide ? 500 : "100%",
            borderRadius: wide ? 24 : 0,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingBottom: wide ? 8 : Math.max(insets.bottom, 10),
            backgroundColor: "#191b22",
            overflow: "hidden",
            borderWidth: 1,
            borderColor: line,
          }}
        >
          <View
            style={{
              ...row,
              paddingHorizontal: 20,
              paddingVertical: 17,
              borderBottomWidth: 1,
              borderColor: line,
            }}
          >
            <View style={{ flex: 1, gap: 3 }}>
              <T variant="heading" size={22}>
                {title}
              </T>
              <T size={13} color={dim} numberOfLines={1}>
                {subtitle}
              </T>
            </View>
            <Button name="Close" icon={X} style={{ borderRadius: 24 }} on={close} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Shortcut({
  icon: Icon,
  text,
  on,
  active,
  opensPanel = true,
}: {
  icon: LucideIcon;
  text: string;
  on: () => void;
  active?: string;
  opensPanel?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityHint={opensPanel ? "Opens " + text : undefined}
      onPress={on}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flex: 1,
        minHeight: 66,
        paddingVertical: 9,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        backgroundColor: pressed || hovered ? "#ffffff0e" : "transparent",
        opacity: pressed ? 0.65 : 1,
      })}
    >
      <Icon size={21} color={active || "#ececf1"} />
      <T weight="bold" size={12} color={active || "#d4d4dc"}>
        {text}
      </T>
    </Pressable>
  );
}

export function Item({
  icon: Icon,
  title,
  detail,
  on,
  accent,
  checked,
  external = false,
  arrow = false,
}: {
  icon?: LucideIcon;
  title: string;
  detail?: string;
  on: () => void;
  accent?: string;
  checked?: boolean;
  external?: boolean;
  arrow?: boolean;
}) {
  const color = accent || "#f0f0f6";
  return (
    <Pressable
      accessibilityRole={external ? "link" : "button"}
      accessibilityLabel={title}
      accessibilityState={checked === undefined ? undefined : { selected: checked }}
      onPress={on}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        ...row,
        gap: 14,
        minHeight: 54,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: line,
        backgroundColor: pressed || hovered ? "#ffffff0c" : "transparent",
      })}
    >
      {Icon && <Icon color={color} size={20} />}
      <View style={{ flex: 1, gap: 3 }}>
        <T weight="bold" size={15} color={color}>
          {title}
        </T>
        {!!detail && (
          <T color={dim} size={13}>
            {detail}
          </T>
        )}
      </View>
      {checked && <Check size={19} color={color} />}
      {arrow && <ChevronRight color={dim} size={18} />}
    </Pressable>
  );
}

export function Choices({
  options,
  value,
  choose,
  accent,
}: {
  options: { label: string; value: string }[];
  value: string;
  choose: (value: string) => void;
  accent: string;
}) {
  return (
    <View style={{ ...row, gap: 3, backgroundColor: "#0e1016", borderRadius: 14, padding: 4 }}>
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => choose(o.value)}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
              flex: 1,
              minHeight: 43,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 11,
              backgroundColor: selected
                ? accent + "24"
                : pressed || hovered
                  ? "#ffffff12"
                  : "transparent",
            })}
          >
            <T
              weight="bold"
              color={selected ? accent : "#c0c1ca"}
              size={13}
              style={{ textAlign: "center" }}
            >
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}
