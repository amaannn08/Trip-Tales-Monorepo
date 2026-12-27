import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, read, store, type Story } from "../../api";
import { useAuth } from "../../auth-context";
import { PostCard } from "../../components/PostCard";
import { theme } from "../../theme";

const DESTINATIONS = [
  "All",
  "Sikkim",
  "Meghalaya",
  "Goa",
  "Ladakh",
  "Darjeeling",
  "Arunachal",
  "Spiti",
] as const;

export default function FeedScreen() {
  const router = useRouter();
  const { uid } = useAuth();
  const [selected, setSelected] = useState<string>("All");
  const [posts, setPosts] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [offlineFallback, setOfflineFallback] = useState(false);

  const cacheKey = `feed:${selected}`;

  const loadFeed = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const cached = read<Story[]>("public", cacheKey);
      if (cached && !isRefresh) {
        setPosts(cached);
      }

      try {
        const path =
          selected === "All"
            ? "feed"
            : `search?destination=${encodeURIComponent(selected)}`;
        const result = await api<{ items?: Story[] }>(path);
        const items = result.items ?? [];
        setPosts(items);
        store("public", cacheKey, items);
        setOfflineFallback(false);
      } catch {
        if (cached && cached.length > 0) {
          setPosts(cached);
          setOfflineFallback(true);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [cacheKey, selected],
  );

  useEffect(() => {
    void loadFeed(false);
  }, [loadFeed]);

  const headerContent = (
    <View style={s.feedHeaderStack}>
      <View style={s.heroCard}>
        <View style={s.heroGlow} />
        <View style={s.heroInnerFrame} />
        <View style={s.heroEyebrowRow}>
          <Ionicons name="sparkles" size={14} color={theme.colors.sea} />
          <Text style={s.heroEyebrow}>EXPLORE INDIA</Text>
        </View>
        <Text style={s.heroTitle}>Where to next?</Text>
        <Text style={s.heroSubtitle}>
          Tell us your dates &amp; budget. Real journeys, permits &amp; routes
          built for India.
        </Text>
        <View style={s.heroActions}>
          <Pressable
            onPress={() => router.push("/(tabs)/chat")}
            android_ripple={{ color: theme.colors.ripple }}
            style={s.heroPrimaryBtn}
          >
            <Ionicons name="sparkles" size={16} color={theme.colors.forest} />
            <Text style={s.heroPrimaryText}>Ask AI</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/(tabs)/explore")}
            android_ripple={{ color: "rgba(255,255,255,0.2)" }}
            style={s.heroGlassBtn}
          >
            <Ionicons
              name="compass-outline"
              size={16}
              color={theme.colors.accentText}
            />
            <Text style={s.heroGlassText}>Explore India</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.chipsList}
      >
        {DESTINATIONS.map((dest) => {
          const active = selected === dest;
          return (
            <Pressable
              key={dest}
              onPress={() => setSelected(dest)}
              android_ripple={{ color: theme.colors.ripple }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[s.chip, active && s.chipActive]}
            >
              <Text style={[s.chipText, active && s.chipTextActive]}>
                {dest}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>Travel stories</Text>
        <Text style={s.sectionSub}>
          From the community, for your next journey.
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={s.safe}>
      <View style={s.header}>
        <View style={s.brandRow}>
          <View style={s.brandIconBox}>
            <Ionicons
              name="trail-sign"
              size={18}
              color={theme.colors.forest}
            />
          </View>
          <Text style={s.brandTitle}>Trip Tales</Text>
        </View>
        {offlineFallback ? (
          <View style={s.offlineBadge}>
            <Ionicons
              name="cloud-offline-outline"
              size={13}
              color={theme.colors.amberText}
            />
            <Text style={s.offlineText}>Cached</Text>
          </View>
        ) : null}
      </View>

      {loading && posts.length === 0 ? (
        <View style={s.loadingWrap}>
          {headerContent}
          <View style={s.center}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={s.mutedText}>Loading travel stories...</Text>
          </View>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={headerContent}
          renderItem={({ item }) => <PostCard post={item} uid={uid} />}
          contentContainerStyle={s.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadFeed(true)}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={s.emptyBox}>
              <Ionicons
                name="compass-outline"
                size={36}
                color={theme.colors.muted}
              />
              <Text style={s.emptyTitle}>No stories for {selected} yet</Text>
              <Text style={s.mutedText}>
                Pull to refresh or check another Indian destination above.
              </Text>
            </View>
          }
        />
      )}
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
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: theme.colors.mint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    color: theme.colors.forest,
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  offlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: theme.colors.amberTint,
    borderColor: theme.colors.amberBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  offlineText: {
    color: theme.colors.amberText,
    fontSize: 12,
    fontWeight: "700",
  },
  loadingWrap: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
  },
  feedHeaderStack: {
    gap: 16,
  },
  heroCard: {
    backgroundColor: theme.colors.forest,
    borderRadius: 24,
    padding: 20,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: "rgba(103, 185, 154, 0.35)",
    shadowColor: theme.colors.forest,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 5,
  },
  heroGlow: {
    position: "absolute",
    top: -48,
    right: -32,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: theme.colors.primary,
    opacity: 0.42,
  },
  heroInnerFrame: {
    position: "absolute",
    top: 8,
    right: 8,
    bottom: 8,
    left: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(226, 242, 233, 0.16)",
  },
  heroEyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  heroEyebrow: {
    color: theme.colors.mint,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  heroTitle: {
    color: theme.colors.accentText,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.9,
    lineHeight: 34,
  },
  heroSubtitle: {
    color: theme.colors.mint,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  heroActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 16,
  },
  heroPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: theme.colors.bg,
    borderRadius: 16,
    paddingHorizontal: 16,
    minHeight: 46,
  },
  heroPrimaryText: {
    color: theme.colors.forest,
    fontSize: 14,
    fontWeight: "700",
  },
  heroGlassBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "rgba(35, 123, 98, 0.52)",
    borderWidth: 1,
    borderColor: "rgba(226, 242, 233, 0.38)",
    borderRadius: 16,
    paddingHorizontal: 16,
    minHeight: 46,
  },
  heroGlassText: {
    color: theme.colors.accentText,
    fontSize: 14,
    fontWeight: "700",
  },
  chipsList: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 38,
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: theme.colors.mint,
    borderColor: theme.colors.sea,
  },
  chipText: {
    color: theme.colors.muted,
    fontSize: 13.5,
    fontWeight: "600",
  },
  chipTextActive: {
    color: theme.colors.forest,
    fontWeight: "700",
  },
  sectionHead: {
    gap: 2,
  },
  sectionTitle: {
    color: theme.colors.forest,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  sectionSub: {
    color: theme.colors.muted,
    fontSize: 13,
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: 16,
    paddingBottom: 104,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  mutedText: {
    color: theme.colors.muted,
    fontSize: 14,
    textAlign: "center",
  },
  emptyBox: {
    backgroundColor: theme.colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xxl,
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  emptyTitle: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
});
