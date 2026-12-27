import {
  Alert,
  Image,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { api, isRedditStory, web, type Story } from "../api";
import { formatDateShort, theme } from "../theme";

type Props = {
  post: Story;
  uid?: string;
};

export function PostCard({ post, uid }: Props) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const reddit = isRedditStory(post);
  const authorName = post.profiles?.username
    ? `@${post.profiles.username}`
    : post.profiles?.display_name || "Traveller";
  const initial = (post.community || post.destination || "T")[0].toUpperCase();
  const heroUrl = post.post_media?.[0]?.url;

  const askPrompt = [
    `Tell me more about ${post.destination || post.title}`,
    post.duration_days ? `for ${post.duration_days} days` : "",
    post.budget_per_person != null
      ? `around ${post.currency || "INR"} ${post.budget_per_person}`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  async function handleSave() {
    if (!uid) {
      Alert.alert("Sign in required", "Sign in on Profile to save stories.", [
        { text: "Cancel", style: "cancel" },
        { text: "Go to Profile", onPress: () => router.push("/(tabs)/profile") },
      ]);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      await api(`posts/${post.id}/save`, saved ? "DELETE" : "PUT", {
        collection: "Saved",
      });
      setSaved(!saved);
    } catch (err) {
      Alert.alert("Save failed", (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleShare() {
    const shareUrl = web ? `${web}/posts/${post.id}` : post.title;
    try {
      await Share.share({
        title: post.title,
        message: `${post.title} (${post.destination}) — ${shareUrl}`,
      });
    } catch {
      // User dismissed share sheet
    }
  }

  return (
    <View style={s.card}>
      <Pressable
        onPress={() => router.push(`/post/${post.id}`)}
        android_ripple={{ color: theme.colors.rippleNeutral }}
        accessibilityRole="button"
        accessibilityLabel={`Open story: ${post.title}`}
        style={({ pressed }) => [s.mainTap, pressed && s.pressed]}
      >
        <View style={s.headerRow}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initial}</Text>
          </View>
          <View style={s.headerMeta}>
            <Text style={s.communityText} numberOfLines={1}>
              {post.community ? `t/${post.community}` : post.post_type || "Story"}
            </Text>
            <Text style={s.authorText} numberOfLines={1}>
              {authorName} · {formatDateShort(post.published_at)}
            </Text>
          </View>
          {!reddit ? (
            <View style={s.typeBadge}>
              <Text style={s.typeText}>
                {post.pinned ? "Pinned" : post.flair || post.post_type || "Story"}
              </Text>
            </View>
          ) : post.flair ? (
            <View style={s.typeBadge}>
              <Text style={s.typeText}>{post.flair}</Text>
            </View>
          ) : null}
        </View>

        {heroUrl ? (
          <Image
            source={{ uri: heroUrl }}
            style={s.hero}
            resizeMode="cover"
            accessibilityLabel={`${post.destination} photo`}
          />
        ) : null}

        <Text style={s.title} numberOfLines={2}>
          {post.title}
        </Text>
        <Text style={s.description} numberOfLines={3}>
          {post.description}
        </Text>

        <View style={s.chipsRow}>
          {post.destination ? (
            <View style={[s.chip, s.chipAccent]}>
              <Ionicons
                name="location-outline"
                size={13}
                color={theme.colors.accentHover}
              />
              <Text style={[s.chipText, s.chipAccentText]}>
                {post.destination}
              </Text>
            </View>
          ) : null}
          {post.duration_days ? (
            <View style={s.chip}>
              <Ionicons
                name="calendar-outline"
                size={13}
                color={theme.colors.muted}
              />
              <Text style={s.chipText}>{post.duration_days} days</Text>
            </View>
          ) : null}
          {post.budget_per_person != null ? (
            <View style={s.chip}>
              <Ionicons
                name="wallet-outline"
                size={13}
                color={theme.colors.muted}
              />
              <Text style={s.chipText}>
                {post.currency || "INR"}{" "}
                {post.budget_per_person.toLocaleString("en-IN")}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>

      <View style={s.actionsRow}>
        <Pressable
          onPress={handleShare}
          hitSlop={6}
          android_ripple={{ color: theme.colors.rippleNeutral }}
          accessibilityRole="button"
          accessibilityLabel="Share story"
          style={s.actionBtn}
        >
          <Ionicons
            name="share-outline"
            size={17}
            color={theme.colors.muted}
          />
          <Text style={s.actionText}>Share</Text>
        </Pressable>

        <Pressable
          onPress={handleSave}
          disabled={saving}
          hitSlop={6}
          android_ripple={{ color: theme.colors.rippleNeutral }}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Unsave story" : "Save story"}
          style={s.actionBtn}
        >
          <Ionicons
            name={saved ? "bookmark" : "bookmark-outline"}
            size={17}
            color={saved ? theme.colors.accentHover : theme.colors.muted}
          />
          <Text style={[s.actionText, saved && s.actionTextActive]}>
            {saved ? "Saved" : "Save"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() =>
            router.push({
              pathname: "/(tabs)/chat",
              params: { q: askPrompt },
            })
          }
          hitSlop={6}
          android_ripple={{ color: theme.colors.ripple }}
          accessibilityRole="button"
          accessibilityLabel="Ask AI about this trip"
          style={[s.actionBtn, s.askAiBtn]}
        >
          <Ionicons
            name="sparkles-outline"
            size={16}
            color={theme.colors.primary}
          />
          <Text style={s.askAiText}>Ask AI</Text>
        </Pressable>
      </View>

      {reddit ? (
        <View style={s.redditFooter}>
          <Ionicons
            name="logo-reddit"
            size={12}
            color={theme.colors.muted}
          />
          <Text style={s.redditFooterText}>Via Reddit</Text>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden",
    shadowColor: theme.colors.forest,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  mainTap: {
    padding: theme.spacing.lg,
    gap: 12,
  },
  pressed: {
    opacity: 0.94,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.mint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: theme.colors.forest,
    fontWeight: "700",
    fontSize: 14,
  },
  headerMeta: {
    flex: 1,
  },
  communityText: {
    color: theme.colors.text,
    fontWeight: "700",
    fontSize: 14,
  },
  authorText: {
    color: theme.colors.muted,
    fontSize: 12,
    marginTop: 1,
  },
  typeBadge: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  typeText: {
    color: theme.colors.muted,
    fontSize: 11.5,
    fontWeight: "600",
  },
  hero: {
    width: "100%",
    aspectRatio: 16 / 10,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
  },
  title: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  description: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
  },
  chipAccent: {
    backgroundColor: theme.colors.mint,
    borderColor: theme.colors.accentBorder,
  },
  chipText: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  chipAccentText: {
    color: theme.colors.forest,
    fontWeight: "700",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    gap: 6,
  },
  actionBtn: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: theme.radius.pill,
  },
  actionText: {
    color: theme.colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  actionTextActive: {
    color: theme.colors.primary,
  },
  askAiBtn: {
    marginLeft: "auto",
    backgroundColor: theme.colors.mint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    paddingHorizontal: 14,
    minHeight: 38,
  },
  askAiText: {
    color: theme.colors.forest,
    fontSize: 13,
    fontWeight: "700",
  },
  redditFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 10,
    paddingTop: 2,
  },
  redditFooterText: {
    color: theme.colors.muted,
    fontSize: 11.5,
    fontWeight: "500",
  },
});
