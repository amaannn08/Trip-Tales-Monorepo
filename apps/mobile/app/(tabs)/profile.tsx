import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Picker from "expo-image-picker";
import { useRouter } from "expo-router";
import {
  api,
  auth,
  hasAuthConfig,
  read,
  store,
  type PackageInquiryWithDetails,
} from "../../api";
import { useAuth } from "../../auth-context";
import { formatDateShort, formatInr, theme } from "../../theme";

type Draft = {
  id?: string;
  content_version?: number;
  title: string;
  destination: string;
  duration_days: string;
  budget_per_person: string;
  description: string;
};

const emptyDraft: Draft = {
  title: "",
  destination: "",
  duration_days: "",
  budget_per_person: "",
  description: "",
};

export default function ProfileScreen() {
  const router = useRouter();
  const { uid, email, signOut } = useAuth();
  const [loginEmail, setLoginEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [inquiries, setInquiries] = useState<PackageInquiryWithDetails[]>([]);
  const [loadingInq, setLoadingInq] = useState(false);

  const loadInquiries = useCallback(async () => {
    if (!uid) {
      setInquiries([]);
      return;
    }
    setLoadingInq(true);
    try {
      const res = await api<{ items?: PackageInquiryWithDetails[] }>(
        "inquiries",
      );
      setInquiries(res.items ?? []);
    } catch {
      // ignore offline error
    } finally {
      setLoadingInq(false);
    }
  }, [uid]);

  useEffect(() => {
    if (uid) {
      const cachedDraft = read<Draft>(uid, "draft");
      if (cachedDraft) setDraft(cachedDraft);
      void loadInquiries();
    } else {
      setDraft(emptyDraft);
      setInquiries([]);
    }
  }, [uid, loadInquiries]);

  function updateDraft(next: Draft) {
    setDraft(next);
    if (uid) store(uid, "draft", next);
  }

  async function saveDraftToServer() {
    const payload: Record<string, unknown> = {
      title: draft.title.trim(),
      destination: draft.destination.trim(),
      description: draft.description.trim(),
      currency: "INR",
    };
    if (draft.duration_days.trim()) {
      payload.duration_days = Number(draft.duration_days);
    }
    if (draft.budget_per_person.trim()) {
      payload.budget_per_person = Number(draft.budget_per_person);
    }
    if (draft.content_version) {
      payload.content_version = draft.content_version;
    }

    const res = await api<{ id: string; content_version: number }>(
      draft.id ? `posts/${draft.id}` : "posts",
      draft.id ? "PATCH" : "POST",
      payload,
    );
    const updated = {
      ...draft,
      id: res.id,
      content_version: res.content_version,
    };
    updateDraft(updated);
    return updated;
  }

  async function handlePhoto(useCamera: boolean) {
    const result = useCamera
      ? await Picker.launchCameraAsync({ quality: 0.75 })
      : await Picker.launchImageLibraryAsync({ quality: 0.75 });
    if (result.canceled || !result.assets?.[0]) return;

    setBusy(true);
    try {
      const saved = await saveDraftToServer();
      const mediaPath = `posts/${saved.id}/media`;
      const { url, upload } = await api<{ url: string; upload: string }>(
        mediaPath,
        "POST",
        {},
      );
      const asset = result.assets[0];
      const blob = await (await fetch(asset.uri)).blob();
      const putRes = await fetch(url, {
        method: "PUT",
        body: blob,
        headers: { "Content-Type": asset.mimeType || "image/jpeg" },
      });
      if (!putRes.ok) throw new Error("Photo upload failed.");
      await api(mediaPath, "POST", { upload });
      Alert.alert("Photo attached", "Your travel photo is saved to this draft.");
    } catch (err) {
      Alert.alert("Upload failed", (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    if (draft.title.trim().length < 5) {
      Alert.alert("Title too short", "Use at least 5 characters.");
      return;
    }
    if (draft.destination.trim().length < 2) {
      Alert.alert("Destination needed", "Enter the destination name.");
      return;
    }
    if (draft.description.trim().length < 30) {
      Alert.alert(
        "Tell a bit more",
        "Write at least 30 characters about your trip.",
      );
      return;
    }

    setBusy(true);
    try {
      const saved = await saveDraftToServer();
      await api(`posts/${saved.id}/publish`, "POST", {
        ...saved,
        duration_days: saved.duration_days ? Number(saved.duration_days) : null,
        budget_per_person: saved.budget_per_person
          ? Number(saved.budget_per_person)
          : null,
        currency: "INR",
      });
      updateDraft(emptyDraft);
      Alert.alert("Story published", "Your story is now live in the feed.");
      router.push("/(tabs)");
    } catch (err) {
      Alert.alert("Publish failed", (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendOtp() {
    if (!hasAuthConfig) {
      Alert.alert(
        "Missing configuration",
        "EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY are required.",
      );
      return;
    }
    if (!loginEmail.trim()) return;
    setBusy(true);
    try {
      const { error } = await auth.signInWithOtp({
        email: loginEmail.trim(),
        options: { emailRedirectTo: "triptales://auth/callback" },
      });
      if (error) throw error;
      setSent(true);
    } catch (err) {
      Alert.alert("OTP error", (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    if (!otp.trim()) return;
    setBusy(true);
    try {
      const { error } = await auth.verifyOtp({
        email: loginEmail.trim(),
        token: otp.trim(),
        type: "email",
      });
      if (error) throw error;
      setSent(false);
      setOtp("");
    } catch (err) {
      Alert.alert("Verification failed", (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={s.safe}>
      <View style={s.header}>
        <Text style={s.title}>Profile &amp; Studio</Text>
        <Text style={s.subtitle}>
          Account, story studio &amp; package inquiries
        </Text>
      </View>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
        >

          {!uid ? (
            <View style={s.card}>
              <View style={s.rowHeader}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={theme.colors.accent}
                />
                <Text style={s.cardTitle}>Sign in with Email</Text>
              </View>
              <Text style={s.muted}>
                No passwords needed. We&apos;ll send a sign-in link to your
                email so you can publish stories, ask AI &amp; save trips.
              </Text>
              <TextInput
                style={s.input}
                value={loginEmail}
                onChangeText={setLoginEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.colors.muted}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!sent && !busy}
              />
              {sent ? (
                <>
                  <Text style={s.muted}>
                    Tap the sign-in link in your email, or enter the 6-digit
                    code if your email includes one:
                  </Text>
                  <TextInput
                    style={s.input}
                    value={otp}
                    onChangeText={setOtp}
                    placeholder="6-digit verification code (optional)"
                    placeholderTextColor={theme.colors.muted}
                    keyboardType="number-pad"
                    maxLength={8}
                  />
                </>
              ) : null}
              <Pressable
                disabled={busy}
                onPress={() => void (sent ? handleVerifyOtp() : handleSendOtp())}
                android_ripple={{ color: theme.colors.ripple }}
                style={s.primaryBtn}
              >
                {busy ? (
                  <ActivityIndicator color={theme.colors.accentText} />
                ) : (
                  <Text style={s.primaryText}>
                    {sent ? "Verify Code" : "Send Sign-in Email"}
                  </Text>
                )}
              </Pressable>
              {sent ? (
                <Pressable
                  onPress={() => {
                    setSent(false);
                    setOtp("");
                  }}
                  style={s.secondaryBtn}
                >
                  <Text style={s.secondaryText}>Use a different email</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <>
              <View style={s.accountCard}>
                <View style={s.avatar}>
                  <Text style={s.avatarText}>
                    {(email || "T")[0].toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardTitle} numberOfLines={1}>
                    {email || "Signed in traveller"}
                  </Text>
                  <Text style={s.muted}>Drafts &amp; trips sync automatically</Text>
                </View>
                <Pressable
                  onPress={() => void signOut()}
                  style={s.signOutBtn}
                >
                  <Ionicons
                    name="log-out-outline"
                    size={18}
                    color={theme.colors.dangerText}
                  />
                </Pressable>
              </View>

              <View style={s.card}>
                <View style={s.rowHeader}>
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={theme.colors.accent}
                  />
                  <Text style={s.cardTitle}>Write a Trip Story</Text>
                </View>
                <TextInput
                  style={s.input}
                  value={draft.title}
                  onChangeText={(v) => updateDraft({ ...draft, title: v })}
                  placeholder="Title (e.g., 5 days in North Sikkim under ₹18k)"
                  placeholderTextColor={theme.colors.muted}
                />
                <TextInput
                  style={s.input}
                  value={draft.destination}
                  onChangeText={(v) =>
                    updateDraft({ ...draft, destination: v })
                  }
                  placeholder="Destination (e.g., Sikkim, Spiti, Goa)"
                  placeholderTextColor={theme.colors.muted}
                />
                <View style={s.twoCol}>
                  <TextInput
                    style={[s.input, { flex: 1 }]}
                    value={draft.duration_days}
                    onChangeText={(v) =>
                      updateDraft({ ...draft, duration_days: v })
                    }
                    placeholder="Days"
                    placeholderTextColor={theme.colors.muted}
                    keyboardType="number-pad"
                  />
                  <TextInput
                    style={[s.input, { flex: 1 }]}
                    value={draft.budget_per_person}
                    onChangeText={(v) =>
                      updateDraft({ ...draft, budget_per_person: v })
                    }
                    placeholder="Budget (₹/person)"
                    placeholderTextColor={theme.colors.muted}
                    keyboardType="number-pad"
                  />
                </View>
                <TextInput
                  style={[s.input, s.textArea]}
                  value={draft.description}
                  onChangeText={(v) =>
                    updateDraft({ ...draft, description: v })
                  }
                  multiline
                  placeholder="Share route tips, permit costs, transport & what worked..."
                  placeholderTextColor={theme.colors.muted}
                />

                <View style={s.twoCol}>
                  <Pressable
                    disabled={busy}
                    onPress={() => void handlePhoto(true)}
                    style={[s.secondaryBtn, { flex: 1 }]}
                  >
                    <Ionicons
                      name="camera-outline"
                      size={17}
                      color={theme.colors.text}
                    />
                    <Text style={s.secondaryText}>Camera</Text>
                  </Pressable>
                  <Pressable
                    disabled={busy}
                    onPress={() => void handlePhoto(false)}
                    style={[s.secondaryBtn, { flex: 1 }]}
                  >
                    <Ionicons
                      name="images-outline"
                      size={17}
                      color={theme.colors.text}
                    />
                    <Text style={s.secondaryText}>Gallery</Text>
                  </Pressable>
                </View>

                <Pressable
                  disabled={busy}
                  onPress={() => void handlePublish()}
                  android_ripple={{ color: theme.colors.ripple }}
                  style={s.primaryBtn}
                >
                  {busy ? (
                    <ActivityIndicator color={theme.colors.accentText} />
                  ) : (
                    <Text style={s.primaryText}>Publish Story</Text>
                  )}
                </Pressable>
              </View>

              <View style={s.card}>
                <View style={s.rowBetween}>
                  <View style={s.rowHeader}>
                    <Ionicons
                      name="receipt-outline"
                      size={20}
                      color={theme.colors.accent}
                    />
                    <Text style={s.cardTitle}>My Package Inquiries</Text>
                  </View>
                  <Pressable onPress={() => void loadInquiries()}>
                    <Ionicons
                      name="refresh"
                      size={18}
                      color={theme.colors.accentHover}
                    />
                  </Pressable>
                </View>

                {loadingInq ? (
                  <ActivityIndicator color={theme.colors.accent} />
                ) : inquiries.length === 0 ? (
                  <Text style={s.muted}>
                    No quote requests yet. Browse Packages to request a custom
                    quote from a verified local agent.
                  </Text>
                ) : (
                  inquiries.map((inq) => (
                    <View key={inq.id} style={s.inqItem}>
                      <View style={s.rowBetween}>
                        <Text style={s.inqTitle} numberOfLines={1}>
                          {inq.package?.title || "Package Inquiry"}
                        </Text>
                        <View style={s.statusPill}>
                          <Text style={s.statusText}>{inq.status}</Text>
                        </View>
                      </View>
                      <Text style={s.muted}>
                        From {inq.originCity} · {inq.pax} pax ·{" "}
                        {formatDateShort(inq.createdAt)}
                        {inq.budgetInr
                          ? ` · Target ${formatInr(inq.budgetInr)}`
                          : ""}
                      </Text>
                      {inq.agent?.whatsapp ? (
                        <Pressable
                          onPress={() =>
                            Linking.openURL(
                              `https://wa.me/${inq.agent!.whatsapp!.replace(/[^0-9]/g, "")}`,
                            ).catch(() => {})
                          }
                          style={s.whatsappLink}
                        >
                          <Ionicons
                            name="logo-whatsapp"
                            size={14}
                            color={theme.colors.successText}
                          />
                          <Text style={s.whatsappText}>
                            Message {inq.agent.name}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ))
                )}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
  },
  scroll: {
    padding: theme.spacing.lg,
    gap: 16,
    paddingBottom: 24,
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: {
    color: theme.colors.muted,
    fontSize: 13,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    gap: 10,
  },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.accentTint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: theme.colors.accentHover,
    fontSize: 18,
    fontWeight: "800",
  },
  signOutBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.dangerTint,
    alignItems: "center",
    justifyContent: "center",
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  muted: {
    color: theme.colors.muted,
    fontSize: 13.5,
    lineHeight: 19,
  },
  twoCol: {
    flexDirection: "row",
    gap: 10,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: theme.colors.text,
    fontSize: 15,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryText: {
    color: theme.colors.accentText,
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryBtn: {
    minHeight: 44,
    flexDirection: "row",
    gap: 6,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  secondaryText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  inqItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    gap: 6,
  },
  inqTitle: {
    color: theme.colors.text,
    fontSize: 14.5,
    fontWeight: "700",
    flex: 1,
  },
  statusPill: {
    backgroundColor: theme.colors.accentTint,
    borderColor: theme.colors.accentBorder,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  statusText: {
    color: theme.colors.accentHover,
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  whatsappLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 2,
  },
  whatsappText: {
    color: theme.colors.successText,
    fontSize: 13,
    fontWeight: "600",
  },
});
