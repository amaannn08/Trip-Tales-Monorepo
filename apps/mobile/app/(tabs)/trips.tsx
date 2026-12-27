import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api, read, store, type Trip } from "../../api";
import { useAuth } from "../../auth-context";
import { formatInrMinor, theme } from "../../theme";

export default function TripsScreen() {
  const router = useRouter();
  const { uid } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const cacheUser = uid || "guest";

  const syncTrips = useCallback(
    async (isRefresh = false) => {
      const cached = read<Trip[]>(cacheUser, "trips");
      if (cached && !isRefresh) setTrips(cached);

      if (!uid) return;
      setSyncing(true);
      try {
        const remote = await api<Trip[]>("itineraries");
        const list = Array.isArray(remote) ? remote : [];
        store(uid, "trips", list);
        setTrips(list);
        setOfflineOnly(false);
      } catch {
        if (cached) {
          setTrips(cached);
          setOfflineOnly(true);
        }
      } finally {
        setSyncing(false);
      }
    },
    [cacheUser, uid],
  );

  useEffect(() => {
    void syncTrips(false);
  }, [syncTrips]);

  return (
    <SafeAreaView edges={["top"]} style={s.safe}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>My Trips</Text>
          <View style={s.badgeRow}>
            <View style={s.offlineReadyBadge}>
              <Ionicons
                name={offlineOnly ? "cloud-offline" : "download-outline"}
                size={13}
                color={
                  offlineOnly
                    ? theme.colors.amberText
                    : theme.colors.successText
                }
              />
              <Text
                style={[
                  s.badgeText,
                  {
                    color: offlineOnly
                      ? theme.colors.amberText
                      : theme.colors.successText,
                  },
                ]}
              >
                {offlineOnly
                  ? "Offline Mode · Reading SQLite Cache"
                  : "Offline Ready · Cached for Sikkim & Ladakh"}
              </Text>
            </View>
          </View>
        </View>
        {uid ? (
          <Pressable
            onPress={() => void syncTrips(true)}
            disabled={syncing}
            style={s.syncBtn}
          >
            {syncing ? (
              <ActivityIndicator size="small" color={theme.colors.accentHover} />
            ) : (
              <Ionicons
                name="refresh"
                size={18}
                color={theme.colors.accentHover}
              />
            )}
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={trips}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.listContent}
        refreshControl={
          <RefreshControl
            refreshing={syncing}
            onRefresh={() => syncTrips(true)}
            tintColor={theme.colors.accent}
          />
        }
        renderItem={({ item }) => {
          const isOpen = expanded[item.id] ?? true;
          return (
            <View style={s.card}>
              <Pressable
                onPress={() =>
                  setExpanded((prev) => ({ ...prev, [item.id]: !isOpen }))
                }
                style={s.cardHeader}
              >
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={s.destTitle}>
                    {item.plan.origin ? `${item.plan.origin} → ` : ""}
                    {item.plan.destination}
                  </Text>
                  <Text style={s.tripMeta}>
                    {item.plan.start}
                    {item.plan.end ? ` to ${item.plan.end}` : ""} ·{" "}
                    {item.plan.days.length} days
                    {item.plan.budget
                      ? ` · Budget ${formatInrMinor(item.plan.budget)}`
                      : ""}
                  </Text>
                </View>
                <Ionicons
                  name={isOpen ? "chevron-up" : "chevron-down"}
                  size={20}
                  color={theme.colors.muted}
                />
              </Pressable>

              {isOpen ? (
                <View style={s.daysList}>
                  {item.plan.days.map((day, idx) => (
                    <View key={idx} style={s.dayBlock}>
                      <Text style={s.dayTitle}>Day {idx + 1}</Text>
                      {day.map((act, j) => (
                        <View key={j} style={s.actRow}>
                          <Text style={s.actTime}>{act.start}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={s.actTitle}>{act.title}</Text>
                            {act.notes ? (
                              <Text style={s.actNotes}>{act.notes}</Text>
                            ) : null}
                          </View>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <Ionicons name="map-outline" size={36} color={theme.colors.muted} />
            <Text style={s.destTitle}>
              {uid ? "No saved itineraries yet" : "Sign in to sync your trips"}
            </Text>
            <Text style={s.emptyBody}>
              Ask AI for a trip plan and tap “Save to My Trips” to cache it
              offline on your phone.
            </Text>
            <Pressable
              onPress={() =>
                router.push(uid ? "/(tabs)/chat" : "/(tabs)/profile")
              }
              style={s.primaryBtn}
            >
              <Text style={s.primaryBtnText}>
                {uid ? "Plan with AI" : "Sign in on Profile"}
              </Text>
            </Pressable>
          </View>
        }
      />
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
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    gap: 10,
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: "800",
  },
  badgeRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  offlineReadyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  syncBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: 14,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    gap: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  destTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  tripMeta: {
    color: theme.colors.muted,
    fontSize: 13,
  },
  daysList: {
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 12,
  },
  dayBlock: {
    gap: 6,
  },
  dayTitle: {
    color: theme.colors.accentHover,
    fontSize: 13.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  actRow: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    padding: 10,
  },
  actTime: {
    color: theme.colors.muted,
    fontSize: 12.5,
    fontWeight: "700",
    width: 44,
  },
  actTitle: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  actNotes: {
    color: theme.colors.muted,
    fontSize: 12.5,
    marginTop: 2,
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
  emptyBody: {
    color: theme.colors.muted,
    fontSize: 13.5,
    textAlign: "center",
    lineHeight: 19,
  },
  primaryBtn: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 11,
    marginTop: 4,
  },
  primaryBtnText: {
    color: theme.colors.accentText,
    fontSize: 14,
    fontWeight: "700",
  },
});
