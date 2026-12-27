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

  return (
    <SafeAreaView edges={["top"]} style={s.safe}>
      <View style={s.header}>
        <View style={s.brandRow}>
          <Ionicons
            name="trail-sign"
            size={22}
            color={theme.colors.accent}
          />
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

      <View style={s.chipsWrap}>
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
      </View>

      {loading && posts.length === 0 ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <Text style={s.mutedText}>Loading travel stories...</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <PostCard post={item} uid={uid} />}
          contentContainerStyle={s.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadFeed(true)}
              tintColor={theme.colors.accent}
              colors={[theme.colors.accent]}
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
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandTitle: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.4,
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
  chipsWrap: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
  },
  chipsList: {
    paddingHorizontal: theme.spacing.lg,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 38,
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  chipText: {
    color: theme.colors.muted,
    fontSize: 13.5,
    fontWeight: "600",
  },
  chipTextActive: {
    color: theme.colors.accentText,
    fontWeight: "700",
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: 14,
    paddingBottom: 32,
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
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xxl,
    alignItems: "center",
    gap: 10,
    marginTop: 20,
  },
  emptyTitle: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
});
