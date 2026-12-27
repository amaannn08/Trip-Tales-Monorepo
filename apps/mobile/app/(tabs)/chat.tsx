import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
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
import { api, auth, web, type ChatCard, type ChatMessage } from "../../api";
import { useAuth } from "../../auth-context";
import { ChatCards } from "../../components/ChatCards";
import { MarkdownText } from "../../components/MarkdownText";
import { theme } from "../../theme";

const STARTERS = [
  "4-day Sikkim trip from Delhi under ₹20k",
  "Meghalaya in Oct from Kolkata",
  "Goa 3-day budget plan",
] as const;

type Room = { id: string; title: string };

type StreamStoryRef = { id: string; title: string; url?: string };

type StreamEvent = {
  type?: string;
  text?: string;
  delta?: string;
  content?: string;
  cards?: ChatCard[];
  stories?: StreamStoryRef[];
  references?: StreamStoryRef[];
  tools?: string[];
  sources?: ChatMessage["sources"];
  message?: Partial<ChatMessage>;
  id?: string;
  body?: string;
  created_at?: string;
  error?: string;
};

const STREAM_EVENT_TYPES = new Set(["meta", "delta", "done", "error"]);

function bytesToUtf8(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += "%" + bytes[i].toString(16).padStart(2, "0");
  }
  try {
    return decodeURIComponent(hex);
  } catch {
    let out = "";
    for (let i = 0; i < bytes.length; i++) {
      out += String.fromCharCode(bytes[i]);
    }
    return out;
  }
}

export default function ChatScreen() {
  const router = useRouter();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { uid } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const s1 = Keyboard.addListener(showEvent, () => setKeyboardOpen(true));
    const s2 = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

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
    const now = Date.now();
    const tempUserId = `user-${now}`;
    const tempAssistantId = `assistant-${now}`;
    let activeAssistantId = tempAssistantId;
    let accumulatedBody = "";

    setMessages((prev) => [
      ...prev,
      { id: tempUserId, role: "user", body: question },
      { id: tempAssistantId, role: "assistant", body: "" },
    ]);
    setStreamingId(tempAssistantId);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);

    const updateAssistant = (updater: (cur: ChatMessage) => ChatMessage) => {
      const targetId = activeAssistantId;
      setMessages((prev) =>
        prev.map((m) => (m.id === targetId ? updater(m) : m)),
      );
    };

    const applyStreamEvent = (ev: StreamEvent) => {
      if (ev.type === "error") {
        throw new Error(ev.error || "Assistant unavailable");
      }

      if (ev.type === "meta") {
        const metaCards = ev.cards ?? ev.sources?.cards;
        const metaStories =
          ev.stories ??
          ev.sources?.stories ??
          (Array.isArray(ev.references)
            ? ev.references.map((r) => ({
                id: r.id,
                title: r.title,
                ...(r.url ? { url: r.url } : {}),
              }))
            : undefined);
        const metaTools = ev.tools ?? ev.sources?.tools;
        updateAssistant((cur) => ({
          ...cur,
          ...(metaCards ? { cards: metaCards } : {}),
          sources: {
            ...cur.sources,
            ...(metaTools ? { tools: metaTools } : {}),
            ...(metaStories ? { stories: metaStories } : {}),
            ...(metaCards ? { cards: metaCards } : {}),
          },
        }));
        return;
      }

      if (ev.type === "delta") {
        const chunk = ev.text ?? ev.delta ?? ev.content ?? "";
        if (!chunk) return;
        accumulatedBody += chunk;
        const nextBody = accumulatedBody;
        updateAssistant((cur) => ({
          ...cur,
          body: nextBody,
        }));
        return;
      }

      if (ev.type === "done") {
        const finalMsg = ev.message;
        const nextId = finalMsg?.id ?? ev.id;
        const finalBody =
          (typeof finalMsg?.body === "string" && finalMsg.body
            ? finalMsg.body
            : typeof ev.body === "string" && ev.body
              ? ev.body
              : accumulatedBody) || accumulatedBody;
        accumulatedBody = finalBody;
        const finalCards =
          finalMsg?.cards ??
          ev.cards ??
          finalMsg?.sources?.cards ??
          ev.sources?.cards;
        const finalSources = finalMsg?.sources ?? ev.sources;
        updateAssistant((cur) => ({
          ...cur,
          ...(nextId ? { id: nextId } : {}),
          body: finalBody,
          ...(finalMsg?.created_at || ev.created_at
            ? { created_at: finalMsg?.created_at ?? ev.created_at }
            : {}),
          ...(finalCards ? { cards: finalCards } : {}),
          ...(finalSources
            ? { sources: { ...cur.sources, ...finalSources } }
            : {}),
        }));
        if (nextId) {
          activeAssistantId = nextId;
          setStreamingId(nextId);
        }
      }
    };

    const applyJsonMessage = (reply: ChatMessage) => {
      accumulatedBody = reply.body || accumulatedBody;
      const nextId = reply.id;
      updateAssistant((cur) => ({
        ...cur,
        ...reply,
        body: accumulatedBody,
        id: nextId || cur.id,
      }));
      if (nextId) {
        activeAssistantId = nextId;
      }
    };

    try {
      if (!web) {
        throw new Error(
          "EXPO_PUBLIC_WEB_URL is not configured. Set it in your environment or GitHub Secrets.",
        );
      }

      let roomId = activeRoom;
      if (!roomId) {
        const created = await api<{ id: string }>("conversations", "POST", {
          title: question.slice(0, 80),
        });
        roomId = created.id;
        setActiveRoom(roomId);
        void loadRooms();
      }

      const token = (await auth.getSession()).data.session?.access_token;
      const res = await fetch(
        `${web}/api/v1/conversations/${roomId}/messages?stream=1`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}),
          },
          body: JSON.stringify({ message: question }),
        },
      );

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        let errMsg = `Request failed (${res.status})`;
        try {
          const parsedErr = errText
            ? (JSON.parse(errText) as { error?: unknown })
            : {};
          if (typeof parsedErr.error === "string" && parsedErr.error) {
            errMsg = parsedErr.error;
          }
        } catch {
          // ignore JSON parse error on error response
        }
        throw new Error(errMsg);
      }

      const contentType = res.headers.get("content-type") || "";
      const reader =
        !contentType.includes("application/json") &&
        typeof res.body?.getReader === "function"
          ? res.body.getReader()
          : null;

      if (reader) {
        const decoder =
          typeof TextDecoder !== "undefined" ? new TextDecoder() : null;
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (value && value.byteLength > 0) {
            buffer += decoder
              ? decoder.decode(value, { stream: true })
              : bytesToUtf8(value);
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;
              let parsed: unknown;
              try {
                parsed = JSON.parse(trimmed);
              } catch {
                continue;
              }
              if (
                parsed &&
                typeof parsed === "object" &&
                typeof (parsed as StreamEvent).type === "string" &&
                STREAM_EVENT_TYPES.has((parsed as StreamEvent).type!)
              ) {
                applyStreamEvent(parsed as StreamEvent);
              } else if (
                parsed &&
                typeof parsed === "object" &&
                typeof (parsed as ChatMessage).body === "string"
              ) {
                applyJsonMessage(parsed as ChatMessage);
              }
            }
          }
          if (done) break;
        }

        if (decoder) {
          buffer += decoder.decode();
        }
        const trailing = buffer.trim();
        if (trailing) {
          let parsed: unknown = null;
          try {
            parsed = JSON.parse(trailing);
          } catch {
            parsed = null;
          }
          if (
            parsed &&
            typeof parsed === "object" &&
            typeof (parsed as StreamEvent).type === "string" &&
            STREAM_EVENT_TYPES.has((parsed as StreamEvent).type!)
          ) {
            applyStreamEvent(parsed as StreamEvent);
          } else if (
            parsed &&
            typeof parsed === "object" &&
            typeof (parsed as ChatMessage).body === "string"
          ) {
            applyJsonMessage(parsed as ChatMessage);
          }
        }
      } else {
        const rawText = await res.text();
        const lines = rawText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);

        if (lines.length === 1) {
          const single = JSON.parse(lines[0]) as StreamEvent | ChatMessage;
          if (
            typeof (single as StreamEvent).type === "string" &&
            STREAM_EVENT_TYPES.has((single as StreamEvent).type!)
          ) {
            applyStreamEvent(single as StreamEvent);
          } else {
            applyJsonMessage(single as ChatMessage);
          }
        } else {
          for (const line of lines) {
            let parsed: unknown;
            try {
              parsed = JSON.parse(line);
            } catch {
              continue;
            }
            if (
              parsed &&
              typeof parsed === "object" &&
              typeof (parsed as StreamEvent).type === "string" &&
              STREAM_EVENT_TYPES.has((parsed as StreamEvent).type!)
            ) {
              applyStreamEvent(parsed as StreamEvent);
            } else if (
              parsed &&
              typeof parsed === "object" &&
              typeof (parsed as ChatMessage).body === "string"
            ) {
              applyJsonMessage(parsed as ChatMessage);
            }
          }
        }
      }

      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120);
    } catch (err) {
      if (!accumulatedBody) {
        const removeId = activeAssistantId;
        setMessages((prev) => prev.filter((m) => m.id !== removeId));
        setInput(question);
      }
      Alert.alert("Assistant unavailable", (err as Error).message);
    } finally {
      setStreamingId(null);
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
            onContentSizeChange={() => {
              if (streamingId) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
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
              const isStreamingThis = !isUser && streamingId === item.id;
              const cards = item.cards ?? item.sources?.cards ?? [];
              const stories = item.sources?.stories ?? [];
              return (
                <View
                  style={[s.bubble, isUser ? s.userBubble : s.assistantBubble]}
                >
                  <Text style={s.roleLabel}>
                    {isUser ? "You" : "Trip Tales AI"}
                  </Text>
                  {isUser ? (
                    <Text style={s.bodyText}>{item.body}</Text>
                  ) : item.body ? (
                    <MarkdownText text={item.body} streaming={isStreamingThis} />
                  ) : isStreamingThis ? (
                    <View style={s.thinkingRow}>
                      <ActivityIndicator
                        size="small"
                        color={theme.colors.primary}
                      />
                      <Text style={s.thinkingText}>Planning your trip...</Text>
                    </View>
                  ) : null}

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

        <View
          style={[
            s.composerWrap,
            { paddingBottom: keyboardOpen ? 10 : 12 },
          ]}
        >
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
    backgroundColor: theme.colors.bg,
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
    backgroundColor: theme.colors.mint,
    borderColor: theme.colors.accentBorder,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  newChatText: {
    color: theme.colors.forest,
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
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  roomPillActive: {
    borderColor: theme.colors.sea,
    backgroundColor: theme.colors.mint,
  },
  roomText: {
    color: theme.colors.muted,
    fontSize: 12.5,
    fontWeight: "600",
  },
  roomTextActive: {
    color: theme.colors.forest,
    fontWeight: "700",
  },
  authCard: {
    flex: 1,
    margin: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    backgroundColor: theme.colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xxl,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    shadowColor: theme.colors.forest,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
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
    backgroundColor: theme.colors.forest,
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginTop: 6,
  },
  primaryBtnText: {
    color: theme.colors.accentText,
    fontSize: 14,
    fontWeight: "700",
  },
  messagesContent: {
    padding: theme.spacing.lg,
    gap: 14,
    paddingBottom: 24,
  },
  starterWrap: {
    paddingTop: 12,
    gap: 10,
  },
  starterHeading: {
    color: theme.colors.text,
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.3,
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
    gap: 12,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 20,
    padding: 15,
    shadowColor: theme.colors.forest,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 1,
  },
  starterText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  bubble: {
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    gap: 6,
  },
  userBubble: {
    backgroundColor: theme.colors.mint,
    borderColor: theme.colors.accentBorder,
    borderBottomRightRadius: 6,
    alignSelf: "flex-end",
    maxWidth: "88%",
  },
  assistantBubble: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
    alignSelf: "stretch",
    shadowColor: theme.colors.forest,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 1,
  },
  roleLabel: {
    color: theme.colors.muted,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  bodyText: {
    color: theme.colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  thinkingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
  },
  thinkingText: {
    color: theme.colors.muted,
    fontSize: 14,
    fontWeight: "500",
  },
  sourcesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  sourceChip: {
    backgroundColor: theme.colors.mint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: "100%",
  },
  sourceText: {
    color: theme.colors.forest,
    fontSize: 12,
    fontWeight: "600",
  },
  composerWrap: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 8,
    backgroundColor: theme.colors.bg,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    shadowColor: theme.colors.forest,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  input: {
    flex: 1,
    backgroundColor: "transparent",
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: theme.colors.text,
    fontSize: 15,
    maxHeight: 110,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
