import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, isRedditStory, web, type Story } from "../../api";
import { useAuth } from "../../auth-context";
import { formatDateShort, theme } from "../../theme";

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { uid } = useAuth();
  const [post, setPost] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api<Story>(`posts/${id}`)
      .then(setPost)
      .catch((err) => Alert.alert("Unable to load story", (err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={s.center}>
        <Text style={s.title}>Story not found</Text>
      </View>
    );
  }

  const source = post.reddit_story_sources;
  const reddit = isRedditStory(post);
  const redditUrl = source?.url || post.source_url || "";
  const askQuery = [
    `Plan a trip like "${post.title}" to ${post.destination}`,
    post.duration_days ? `for ${post.duration_days} days` : "",
    post.budget_per_person != null
      ? `with budget ${post.currency || "INR"} ${post.budget_per_person}`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <SafeAreaView edges={["bottom"]} style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.topMeta}>
          <View style={s.placeRow}>
            <Ionicons
              name="location"
              size={15}
              color={theme.colors.accentHover}
            />
            <Text style={s.placeText}>
              {post.origin ? `${post.origin} → ` : ""}
              {post.destination}
            </Text>
          </View>
          {reddit ? (
            <View style={s.redditBadge}>
              <Ionicons
                name="logo-reddit"
                size={13}
                color={theme.colors.redditText}
              />
              <Text style={s.redditText}>From Reddit</Text>
            </View>
          ) : null}
        </View>

        <Text style={s.title}>{post.title}</Text>
        <Text style={s.authorText}>
          {post.profiles?.username
            ? `@${post.profiles.username}`
            : post.profiles?.display_name || "Traveller"}{" "}
          · {formatDateShort(post.published_at)}
        </Text>

        {reddit && redditUrl ? (
          <Pressable
            onPress={() => Linking.openURL(redditUrl).catch(() => {})}
            style={s.redditBar}
          >
            <View style={{ flex: 1 }}>
              <Text style={s.redditBarTitle}>
                {source?.subreddit
                  ? `Imported from r/${source.subreddit}`
                  : "Original Reddit Trip Report"}
              </Text>
              <Text style={s.redditBarLink}>Tap to read thread on Reddit</Text>
            </View>
            <Ionicons
              name="open-outline"
              size={18}
              color={theme.colors.redditText}
            />
          </Pressable>
        ) : null}

        {post.post_media?.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.gallery}
          >
            {post.post_media.map((media, i) => (
              <Image
                key={media.id || i}
                source={{ uri: media.url }}
                style={s.photo}
                resizeMode="cover"
              />
            ))}
          </ScrollView>
        ) : null}

        <View style={s.chipsRow}>
          {post.duration_days ? (
            <View style={s.chip}>
              <Text style={s.chipText}>{post.duration_days} days</Text>
            </View>
          ) : null}
          {post.budget_per_person != null ? (
            <View style={s.chip}>
              <Text style={s.chipText}>
                {post.currency || "INR"}{" "}
                {post.budget_per_person.toLocaleString("en-IN")} / person
              </Text>
            </View>
          ) : null}
          {post.travel_group ? (
            <View style={s.chip}>
              <Text style={s.chipText}>{post.travel_group}</Text>
            </View>
          ) : null}
          {post.rating ? (
            <View style={s.chip}>
              <Text style={s.chipText}>★ {post.rating}/5</Text>
            </View>
          ) : null}
        </View>

        <View style={s.actionBar}>
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/(tabs)/chat",
                params: { q: askQuery },
              })
            }
            style={s.askBtn}
          >
            <Ionicons
              name="sparkles"
              size={16}
              color={theme.colors.accentText}
            />
            <Text style={s.askBtnText}>Ask AI about this trip</Text>
          </Pressable>

          <Pressable
            onPress={async () => {
              if (!uid) {
                Alert.alert("Sign in required", "Sign in on Profile to save.");
                return;
              }
              await api(`posts/${post.id}/save`, saved ? "DELETE" : "PUT", {
                collection: "Saved",
              });
              setSaved(!saved);
            }}
            style={s.iconAction}
          >
            <Ionicons
              name={saved ? "bookmark" : "bookmark-outline"}
              size={20}
              color={saved ? theme.colors.accentHover : theme.colors.text}
            />
          </Pressable>

          <Pressable
            onPress={() =>
              Share.share({
                message: `${post.title} — ${web ? `${web}/posts/${post.id}` : ""}`,
              })
            }
            style={s.iconAction}
          >
            <Ionicons
              name="share-outline"
              size={20}
              color={theme.colors.text}
            />
          </Pressable>
        </View>

        <Text style={s.body}>{post.description}</Text>

        {source?.replies && source.replies.length > 0 ? (
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>Community Tips from Replies</Text>
            {source.replies.map((reply, i) => (
              <Pressable
                key={reply.url || i}
                onPress={() => Linking.openURL(reply.url).catch(() => {})}
                style={s.replyBox}
              >
                <Text style={s.replySummary}>{reply.summary}</Text>
                <Text style={s.replyLink}>Open reply {i + 1} on Reddit →</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {post.recommendations ? (
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>Recommendations</Text>
            <Text style={s.body}>{post.recommendations}</Text>
          </View>
        ) : null}

        {post.things_to_avoid ? (
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>Things to Avoid</Text>
            <Text style={s.body}>{post.things_to_avoid}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  center: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    padding: theme.spacing.lg,
    gap: 12,
    paddingBottom: 40,
  },
  topMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  placeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flex: 1,
  },
  placeText: {
    color: theme.colors.accentHover,
    fontSize: 14,
    fontWeight: "700",
  },
  redditBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: theme.colors.redditTint,
    borderColor: theme.colors.redditBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  redditText: {
    color: theme.colors.redditText,
    fontSize: 12,
    fontWeight: "700",
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 30,
  },
  authorText: {
    color: theme.colors.muted,
    fontSize: 13.5,
  },
  redditBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.redditTint,
    borderColor: theme.colors.redditBorder,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: 12,
  },
  redditBarTitle: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  redditBarLink: {
    color: theme.colors.redditText,
    fontSize: 12.5,
    fontWeight: "600",
    marginTop: 2,
  },
  gallery: {
    gap: 10,
  },
  photo: {
    width: 310,
    height: 210,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.card,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  chipText: {
    color: theme.colors.textSecondary,
    fontSize: 12.5,
    fontWeight: "600",
  },
  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 4,
  },
  askBtn: {
    flex: 1,
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
  },
  askBtnText: {
    color: theme.colors.accentText,
    fontSize: 14.5,
    fontWeight: "700",
  },
  iconAction: {
    width: 46,
    height: 46,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    color: theme.colors.textSecondary,
    fontSize: 15.5,
    lineHeight: 24,
  },
  sectionCard: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: 10,
    marginTop: 4,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  replyBox: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 6,
  },
  replySummary: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  replyLink: {
    color: theme.colors.redditText,
    fontSize: 12.5,
    fontWeight: "700",
  },
});
