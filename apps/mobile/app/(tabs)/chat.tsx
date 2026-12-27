import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, type ChatMessage } from "../../api";
import { useAuth } from "../../auth-context";
import { ChatCards } from "../../components/ChatCards";
import { theme } from "../../theme";

const STARTERS = [
  "4-day Sikkim trip from Delhi under ₹20k",
  "Meghalaya in Oct from Kolkata",
  "Goa 3-day budget plan",
] as const;

type Room = { id: string; title: string };

export default function ChatScreen() {
  const router = useRouter();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { uid } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (typeof q === "string" && q.trim()) {
      setInput(q.trim());
    }
  }, [q]);

  const loadRooms = useCallback(async () => {
    if (!uid) {
      setRooms([]);
      return;
    }
    try {
      const list = await api<Room[]>("conversations");
      setRooms(Array.isArray(list) ? list : []);
    } catch {
      // ignore initial load error
    }
  }, [uid]);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  async function selectRoom(id: string) {
    setActiveRoom(id);
    if (!id) {
      setMessages([]);
      return;
    }
    try {
      const history = await api<ChatMessage[]>(`conversations/${id}`);
      setMessages(Array.isArray(history) ? history : []);
    } catch (err) {
      Alert.alert("Could not load chat", (err as Error).message);
    }
  }

  async function sendMessage(text: string) {
    const question = text.trim();
    if (!question || sending) return;
    if (!uid) {
      Alert.alert("Sign in required", "Sign in on Profile to chat with Trip Tales AI.", [
        { text: "Cancel", style: "cancel" },
        { text: "Sign in", onPress: () => router.push("/(tabs)/profile") },
      ]);
      return;
    }

    setSending(true);
    setInput("");
    const tempUserId = `user-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempUserId, role: "user", body: question },
    ]);

    try {
      let roomId = activeRoom;
      if (!roomId) {
        const created = await api<{ id: string }>("conversations", "POST", {
          title: question.slice(0, 80),
        });
        roomId = created.id;
        setActiveRoom(roomId);
        void loadRooms();
      }
      const reply = await api<ChatMessage>(
        `conversations/${roomId}/messages`,
        "POST",
        { message: question },
      );
      setMessages((prev) => [...prev, reply]);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120);
    } catch (err) {
      Alert.alert("Assistant unavailable", (err as Error).message);
      setInput(question);
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={s.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 12}
      >
        <View style={s.header}>
          <View style={s.titleRow}>
            <Ionicons name="sparkles" size={20} color={theme.colors.accent} />
            <Text style={s.title}>Ask Trip Tales AI</Text>
          </View>
          <Pressable
            onPress={() => void selectRoom("")}
            android_ripple={{ color: theme.colors.ripple }}
            style={s.newChatBtn}
          >
            <Ionicons name="add" size={16} color={theme.colors.accentHover} />
            <Text style={s.newChatText}>New</Text>
          </Pressable>
        </View>

        {rooms.length > 0 ? (
          <View style={s.roomsWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.roomsRow}
            >
              {rooms.slice(0, 12).map((room) => {
                const selected = room.id === activeRoom;
                return (
                  <Pressable
                    key={room.id}
                    onPress={() => void selectRoom(room.id)}
                    style={[s.roomPill, selected && s.roomPillActive]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[s.roomText, selected && s.roomTextActive]}
                    >
                      {room.title}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {!uid ? (
          <View style={s.authCard}>
            <Ionicons
              name="lock-closed-outline"
              size={32}
              color={theme.colors.accent}
            />
            <Text style={s.authTitle}>Sign in to plan with AI</Text>
            <Text style={s.authBody}>
              Ask in English or Hinglish for routes, ILP/PAP permits, trains,
              flights &amp; verified Indian tour packages.
            </Text>
            <Pressable
              onPress={() => router.push("/(tabs)/profile")}
              style={s.primaryBtn}
            >
              <Text style={s.primaryBtnText}>Sign in with Email OTP</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={s.messagesContent}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={s.starterWrap}>
                <Text style={s.starterHeading}>
                  Try asking in English or Hinglish
                </Text>
                <Text style={s.starterSub}>
                  Get permits, live train/flight links, day-by-day budgets, and
                  verified partner packages.
                </Text>
                <View style={s.starterChips}>
                  {STARTERS.map((prompt) => (
                    <Pressable
                      key={prompt}
                      onPress={() => void sendMessage(prompt)}
                      android_ripple={{ color: theme.colors.ripple }}
                      style={s.starterChip}
                    >
                      <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={15}
                        color={theme.colors.accentHover}
                      />
                      <Text style={s.starterText}>{prompt}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            }
            renderItem={({ item }) => {
              const isUser = item.role === "user";
              const cards = item.cards ?? item.sources?.cards ?? [];
              const stories = item.sources?.stories ?? [];
              return (
                <View
                  style={[s.bubble, isUser ? s.userBubble : s.assistantBubble]}
                >
                  <Text style={s.roleLabel}>
                    {isUser ? "You" : "Trip Tales AI"}
                  </Text>
                  <Text style={s.bodyText}>{item.body}</Text>

                  {!isUser && cards.length > 0 ? (
                    <ChatCards cards={cards} uid={uid} />
                  ) : null}

                  {!isUser && stories.length > 0 ? (
                    <View style={s.sourcesRow}>
                      {stories.map((src, i) => (
                        <Pressable
                          key={`${src.id}-${i}`}
                          onPress={() => {
                            if (src.url?.startsWith("https://")) {
                              Linking.openURL(src.url).catch(() => {});
                            } else if (!src.id.startsWith("knowledge:")) {
                              router.push(`/post/${src.id}`);
                            }
                          }}
                          style={s.sourceChip}
                        >
                          <Text style={s.sourceText} numberOfLines={1}>
                            [{i + 1}] {src.title}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            }}
          />
        )}

        <View style={s.composer}>
          <TextInput
            style={s.input}
            value={input}
            onChangeText={setInput}
            placeholder="Delhi se 4 din Sikkim budget?"
            placeholderTextColor={theme.colors.muted}
            multiline
            maxLength={2000}
            editable={!sending}
          />
          <Pressable
            disabled={sending || !input.trim()}
            onPress={() => void sendMessage(input)}
            android_ripple={{ color: theme.colors.ripple }}
            accessibilityLabel="Send message"
            style={[
              s.sendBtn,
              (sending || !input.trim()) && { opacity: 0.45 },
            ]}
          >
            {sending ? (
              <ActivityIndicator size="small" color={theme.colors.accentText} />
            ) : (
              <Ionicons name="send" size={18} color={theme.colors.accentText} />
            )}
          </Pressable>
        </View>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  newChatBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: theme.colors.accentTint,
    borderColor: theme.colors.accentBorder,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  newChatText: {
    color: theme.colors.accentHover,
    fontSize: 13,
    fontWeight: "700",
  },
  roomsWrap: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingVertical: 8,
  },
  roomsRow: {
    paddingHorizontal: theme.spacing.lg,
    gap: 8,
  },
  roomPill: {
    maxWidth: 180,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  roomPillActive: {
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.accentTint,
  },
  roomText: {
    color: theme.colors.muted,
    fontSize: 12.5,
    fontWeight: "600",
  },
  roomTextActive: {
    color: theme.colors.accentHover,
  },
  authCard: {
    flex: 1,
    margin: theme.spacing.lg,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xxl,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  authTitle: {
    color: theme.colors.text,
    fontSize: 19,
    fontWeight: "700",
    textAlign: "center",
  },
  authBody: {
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  primaryBtn: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 6,
  },
  primaryBtnText: {
    color: theme.colors.accentText,
    fontSize: 14,
    fontWeight: "700",
  },
  messagesContent: {
    padding: theme.spacing.lg,
    gap: 12,
    paddingBottom: 24,
  },
  starterWrap: {
    paddingTop: 12,
    gap: 10,
  },
  starterHeading: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  starterSub: {
    color: theme.colors.muted,
    fontSize: 13.5,
    lineHeight: 19,
  },
  starterChips: {
    gap: 10,
    marginTop: 6,
  },
  starterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 14,
  },
  starterText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  bubble: {
    borderRadius: theme.radius.lg,
    padding: 14,
    borderWidth: 1,
    gap: 6,
  },
  userBubble: {
    backgroundColor: theme.colors.accentTint,
    borderColor: theme.colors.accentBorder,
    alignSelf: "flex-end",
    maxWidth: "88%",
  },
  assistantBubble: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
    alignSelf: "stretch",
  },
  roleLabel: {
    color: theme.colors.muted,
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  bodyText: {
    color: theme.colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  sourcesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  sourceChip: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: "100%",
  },
  sourceText: {
    color: theme.colors.accentHover,
    fontSize: 12,
    fontWeight: "600",
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: theme.colors.text,
    fontSize: 15,
    maxHeight: 110,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: theme.colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
});
