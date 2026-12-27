import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { api, type AgentPackageWithAgent } from "../api";
import { formatInr, theme } from "../theme";

type Props = {
  pkg: AgentPackageWithAgent | null;
  visible: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
  uid?: string;
};

export function InquiryModal({
  pkg,
  visible,
  onClose,
  onSubmitted,
  uid,
}: Props) {
  const [originCity, setOriginCity] = useState("Delhi");
  const [travelStart, setTravelStart] = useState("");
  const [pax, setPax] = useState("2");
  const [budgetInr, setBudgetInr] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  if (!pkg) return null;

  async function submit() {
    if (!pkg) return;
    if (!uid) {
      Alert.alert("Sign in required", "Please sign in on the Profile tab first.");
      return;
    }
    if (originCity.trim().length < 2) {
      Alert.alert("Origin city", "Enter your departure city.");
      return;
    }
    const paxCount = Number(pax) || 2;
    setBusy(true);
    try {
      await api("inquiries", "POST", {
        packageId: pkg.id,
        originCity: originCity.trim(),
        ...(travelStart.trim() ? { travelStart: travelStart.trim() } : {}),
        pax: Math.max(1, Math.min(40, paxCount)),
        ...(budgetInr.trim() ? { budgetInr: Number(budgetInr) } : {}),
        notes: notes.trim(),
      });
      Alert.alert(
        "Quote requested",
        `${pkg.agent.name} received your inquiry. Check status in Profile.`,
      );
      setNotes("");
      onSubmitted?.();
      onClose();
    } catch (err) {
      Alert.alert("Unable to send inquiry", (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={s.backdrop}
      >
        <View style={s.sheet}>
          <View style={s.sheetHeader}>
            <View style={{ flex: 1 }}>
              <Text style={s.sheetTitle}>Request Callback & Quote</Text>
              <Text style={s.sheetSubtitle} numberOfLines={1}>
                {pkg.title} · {formatInr(pkg.priceInr)}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Close quote form"
              style={s.closeBtn}
            >
              <Ionicons name="close" size={22} color={theme.colors.text} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.formBody}
          >
            <Text style={s.label}>Origin City *</Text>
            <TextInput
              style={s.input}
              value={originCity}
              onChangeText={setOriginCity}
              placeholder="e.g., Delhi, Mumbai, Kolkata"
              placeholderTextColor={theme.colors.muted}
            />

            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Travellers</Text>
                <TextInput
                  style={s.input}
                  value={pax}
                  onChangeText={setPax}
                  keyboardType="number-pad"
                  placeholder="2"
                  placeholderTextColor={theme.colors.muted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Target Budget (₹)</Text>
                <TextInput
                  style={s.input}
                  value={budgetInr}
                  onChangeText={setBudgetInr}
                  keyboardType="number-pad"
                  placeholder={String(pkg.priceInr)}
                  placeholderTextColor={theme.colors.muted}
                />
              </View>
            </View>

            <Text style={s.label}>Preferred Start Date (YYYY-MM-DD)</Text>
            <TextInput
              style={s.input}
              value={travelStart}
              onChangeText={setTravelStart}
              placeholder="Optional, e.g. 2026-10-15"
              placeholderTextColor={theme.colors.muted}
            />

            <Text style={s.label}>Notes for {pkg.agent.name}</Text>
            <TextInput
              style={[s.input, s.textArea]}
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Hotel preferences, kids/seniors, custom stops..."
              placeholderTextColor={theme.colors.muted}
            />

            <Pressable
              disabled={busy}
              onPress={submit}
              android_ripple={{ color: theme.colors.ripple }}
              style={[s.submitBtn, busy && { opacity: 0.6 }]}
            >
              <Text style={s.submitText}>
                {busy ? "Sending inquiry..." : "Send Quote Inquiry"}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderTopWidth: 1,
    borderColor: theme.colors.borderStrong,
    maxHeight: "88%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: 12,
  },
  sheetTitle: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  sheetSubtitle: {
    color: theme.colors.accentHover,
    fontSize: 13,
    marginTop: 2,
    fontWeight: "600",
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  formBody: {
    padding: theme.spacing.lg,
    gap: 10,
    paddingBottom: 32,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  label: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: theme.colors.text,
    fontSize: 15,
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: "top",
  },
  submitBtn: {
    minHeight: 50,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  submitText: {
    color: theme.colors.accentText,
    fontSize: 15,
    fontWeight: "700",
  },
});
