import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, read, store, type DestinationHub } from "../../api";
import { formatInr, formatMonths, theme } from "../../theme";

export default function ExploreScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hubs, setHubs] = useState<DestinationHub[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadHubs = useCallback(async (q: string, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const cacheKey = `hubs:${q.trim().toLowerCase()}`;
    const cached = read<DestinationHub[]>("public", cacheKey);
    if (cached && !isRefresh) setHubs(cached);

    try {
      const path = q.trim()
        ? `hubs?q=${encodeURIComponent(q.trim())}`
        : "hubs";
      const res = await api<{ items?: DestinationHub[] }>(path);
      const items = res.items ?? [];
      setHubs(items);
      store("public", cacheKey, items);
    } catch {
      if (cached) setHubs(cached);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadHubs(query);
    }, 220);
    return () => clearTimeout(timer);
  }, [query, loadHubs]);

  return (
    <SafeAreaView edges={["top"]} style={s.safe}>
      <View style={s.header}>
        <Text style={s.title}>Explore India</Text>
        <Text style={s.subtitle}>
          Permits, nearest airports, railway gateways &amp; daily budgets
        </Text>
        <View style={s.searchBox}>
          <Ionicons name="search" size={18} color={theme.colors.muted} />
          <TextInput
            style={s.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search Sikkim, Spiti, Meghalaya..."
            placeholderTextColor={theme.colors.muted}
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery("")}
              hitSlop={8}
              accessibilityLabel="Clear search"
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={theme.colors.muted}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {loading && hubs.length === 0 ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
        </View>
      ) : (
        <FlatList
          data={hubs}
          keyExtractor={(item) => item.slug}
          numColumns={2}
          columnWrapperStyle={s.row}
          contentContainerStyle={s.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadHubs(query, true)}
              tintColor={theme.colors.accent}
            />
          }
          renderItem={({ item }) => {
            const airport = item.nearestAirports?.[0];
            const station = item.nearestStations?.[0];
            const hasPermit = Boolean(item.permitsRequired);
            return (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/chat",
                    params: {
                      q: `Plan a trip to ${item.name} (${item.state}) with permits and travel routes`,
                    },
                  })
                }
                android_ripple={{ color: theme.colors.ripple }}
                style={s.card}
              >
                <View style={s.cardTop}>
                  <Text style={s.hubName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <View style={s.statePill}>
                    <Text style={s.hubState} numberOfLines={1}>
                      {item.state}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    s.permitBadge,
                    hasPermit ? s.permitRequired : s.permitFree,
                  ]}
                >
                  <Ionicons
                    name={hasPermit ? "document-text-outline" : "checkmark-circle-outline"}
                    size={12}
                    color={
                      hasPermit
                        ? theme.colors.amberText
                        : theme.colors.successText
                    }
                  />
                  <Text
                    style={[
                      s.permitText,
                      {
                        color: hasPermit
                          ? theme.colors.amberText
                          : theme.colors.successText,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {hasPermit ? "Permit Required" : "No Permit"}
                  </Text>
                </View>

                {item.permitsRequired ? (
                  <Text style={s.permitDetail} numberOfLines={2}>
                    {item.permitsRequired}
                  </Text>
                ) : (
                  <Text style={s.summary} numberOfLines={2}>
                    {item.summary}
                  </Text>
                )}

                <View style={s.metaBlock}>
                  {airport ? (
                    <View style={s.metaLine}>
                      <Ionicons
                        name="airplane-outline"
                        size={12}
                        color={theme.colors.accentHover}
                      />
                      <Text style={s.metaText} numberOfLines={1}>
                        {airport.code} · {airport.distanceKm} km
                      </Text>
                    </View>
                  ) : null}
                  {station ? (
                    <View style={s.metaLine}>
                      <Ionicons
                        name="train-outline"
                        size={12}
                        color={theme.colors.muted}
                      />
                      <Text style={s.metaText} numberOfLines={1}>
                        {station.code} · {station.distanceKm} km
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={s.cardFooter}>
                  <View>
                    <Text style={s.budgetText}>
                      ~{formatInr(item.avgDailyBudgetInr)}/day
                    </Text>
                    {item.bestMonths?.length ? (
                      <Text style={s.monthsText} numberOfLines={1}>
                        {formatMonths(item.bestMonths.slice(0, 3))}
                      </Text>
                    ) : null}
                  </View>
                  <View style={s.planPill}>
                    <Text style={s.planPillText}>Plan</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={12}
                      color={theme.colors.forest}
                    />
                  </View>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={s.emptyBox}>
              <Text style={s.hubName}>No matching hubs</Text>
              <Text style={s.subtitle}>
                Try another state, hill station, or beach hub.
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
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  subtitle: {
    color: theme.colors.muted,
    fontSize: 13,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    marginTop: 6,
    minHeight: 48,
  },
  searchInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 15,
    paddingVertical: 10,
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: 12,
    paddingBottom: 24,
  },
  row: {
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 8,
    shadowColor: theme.colors.forest,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  cardTop: {
    gap: 4,
  },
  hubName: {
    color: theme.colors.text,
    fontSize: 16.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  statePill: {
    alignSelf: "flex-start",
    backgroundColor: theme.colors.mint,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  hubState: {
    color: theme.colors.forest,
    fontSize: 11,
    fontWeight: "700",
  },
  permitBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
  },
  permitRequired: {
    backgroundColor: theme.colors.amberTint,
    borderColor: theme.colors.amberBorder,
  },
  permitFree: {
    backgroundColor: theme.colors.successTint,
    borderColor: theme.colors.successBorder,
  },
  permitText: {
    fontSize: 11,
    fontWeight: "700",
  },
  permitDetail: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  summary: {
    color: theme.colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  metaBlock: {
    gap: 4,
    marginTop: 2,
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    flex: 1,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 10,
    marginTop: "auto",
    gap: 6,
  },
  budgetText: {
    color: theme.colors.primary,
    fontSize: 13.5,
    fontWeight: "700",
  },
  monthsText: {
    color: theme.colors.muted,
    fontSize: 11,
  },
  planPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: theme.colors.mint,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  planPillText: {
    color: theme.colors.forest,
    fontSize: 11.5,
    fontWeight: "700",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBox: {
    backgroundColor: theme.colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    alignItems: "center",
    gap: 6,
  },
});
