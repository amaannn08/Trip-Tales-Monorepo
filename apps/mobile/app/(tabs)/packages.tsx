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
import { api, type AgentPackageWithAgent } from "../../api";
import { useAuth } from "../../auth-context";
import { InquiryModal } from "../../components/InquiryModal";
import { formatInr, theme } from "../../theme";

const DEST_FILTERS = [
  "All",
  "Sikkim",
  "Meghalaya",
  "Goa",
  "Ladakh",
  "Spiti",
  "Darjeeling",
] as const;

const BUDGET_FILTERS = [
  { label: "Any Budget", value: "" },
  { label: "Under ₹15k", value: "15000" },
  { label: "Under ₹25k", value: "25000" },
  { label: "Under ₹40k", value: "40000" },
] as const;

export default function PackagesScreen() {
  const router = useRouter();
  const { uid } = useAuth();
  const [dest, setDest] = useState<string>("All");
  const [maxBudget, setMaxBudget] = useState<string>("");
  const [packages, setPackages] = useState<AgentPackageWithAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPkg, setSelectedPkg] =
    useState<AgentPackageWithAgent | null>(null);

  const loadPackages = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const params = new URLSearchParams();
        if (dest !== "All") params.set("destination", dest);
        if (maxBudget) params.set("maxBudgetInr", maxBudget);
        const qs = params.toString();
        const res = await api<{ items?: AgentPackageWithAgent[] }>(
          qs ? `packages?${qs}` : "packages",
        );
        setPackages(res.items ?? []);
      } catch {
        // retain prior state on transient failure
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [dest, maxBudget],
  );

  useEffect(() => {
    void loadPackages(false);
  }, [loadPackages]);

  return (
    <SafeAreaView edges={["top"]} style={s.safe}>
      <View style={s.header}>
        <Text style={s.title}>Verified Packages</Text>
        <Text style={s.subtitle}>
          Local Indian travel partners · transparent INR quotes
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filterRow}
        >
          {DEST_FILTERS.map((d) => {
            const active = dest === d;
            return (
              <Pressable
                key={d}
                onPress={() => setDest(d)}
                style={[s.pill, active && s.pillActive]}
              >
                <Text style={[s.pillText, active && s.pillTextActive]}>
                  {d}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filterRow}
        >
          {BUDGET_FILTERS.map((b) => {
            const active = maxBudget === b.value;
            return (
              <Pressable
                key={b.label}
                onPress={() => setMaxBudget(b.value)}
                style={[s.pill, active && s.pillBudgetActive]}
              >
                <Text
                  style={[
                    s.pillText,
                    active && { color: theme.colors.accentHover },
                  ]}
                >
                  {b.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && packages.length === 0 ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
        </View>
      ) : (
        <FlatList
          data={packages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={s.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadPackages(true)}
              tintColor={theme.colors.accent}
            />
          }
          renderItem={({ item }) => (
            <View style={s.card}>
              <View style={s.topRow}>
                <View style={s.verifiedBadge}>
                  <Ionicons
                    name="shield-checkmark"
                    size={13}
                    color={theme.colors.successText}
                  />
                  <Text style={s.verifiedText}>{item.agent.name}</Text>
                </View>
                <Text style={s.ratingText}>
                  ★ {item.agent.ratingAvg.toFixed(1)}
                </Text>
              </View>

              <Pressable onPress={() => router.push(`/package/${item.slug}`)}>
                <Text style={s.pkgTitle}>{item.title}</Text>
                <Text style={s.pkgMeta}>
                  {item.destination} · {item.durationDays} Days /{" "}
                  {item.durationNights} Nights
                </Text>
              </Pressable>

              {item.highlights.length > 0 ? (
                <View style={s.highlights}>
                  {item.highlights.slice(0, 3).map((h, i) => (
                    <View key={i} style={s.highlightRow}>
                      <Ionicons
                        name="checkmark-circle"
                        size={14}
                        color={theme.colors.accentHover}
                      />
                      <Text style={s.highlightText} numberOfLines={1}>
                        {h}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={s.footer}>
                <View>
                  <Text style={s.price}>{formatInr(item.priceInr)}</Text>
                  <Text style={s.scope}>per {item.priceScope}</Text>
                </View>
                <View style={s.ctaGroup}>
                  <Pressable
                    onPress={() => router.push(`/package/${item.slug}`)}
                    style={s.secondaryBtn}
                  >
                    <Text style={s.secondaryText}>Details</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setSelectedPkg(item)}
                    android_ripple={{ color: theme.colors.ripple }}
                    style={s.primaryBtn}
                  >
                    <Text style={s.primaryText}>Get Quote</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={s.emptyBox}>
              <Ionicons
                name="briefcase-outline"
                size={34}
                color={theme.colors.muted}
              />
              <Text style={s.pkgTitle}>No packages match these filters</Text>
              <Text style={s.subtitle}>
                Try resetting the destination or budget filter.
              </Text>
            </View>
          }
        />
      )}

      <InquiryModal
        pkg={selectedPkg}
        visible={Boolean(selectedPkg)}
        onClose={() => setSelectedPkg(null)}
        uid={uid}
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
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: "800",
    paddingHorizontal: theme.spacing.lg,
  },
  subtitle: {
    color: theme.colors.muted,
    fontSize: 13,
    paddingHorizontal: theme.spacing.lg,
  },
  filterRow: {
    paddingHorizontal: theme.spacing.lg,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pillActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  pillBudgetActive: {
    backgroundColor: theme.colors.accentTint,
    borderColor: theme.colors.accentBorder,
  },
  pillText: {
    color: theme.colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  pillTextActive: {
    color: theme.colors.accentText,
    fontWeight: "700",
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: 14,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    gap: 10,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: theme.colors.successTint,
    borderColor: theme.colors.successBorder,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
  },
  verifiedText: {
    color: theme.colors.successText,
    fontSize: 12,
    fontWeight: "700",
  },
  ratingText: {
    color: theme.colors.amberText,
    fontSize: 13,
    fontWeight: "700",
  },
  pkgTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 23,
  },
  pkgMeta: {
    color: theme.colors.muted,
    fontSize: 13.5,
    marginTop: 2,
  },
  highlights: {
    gap: 5,
    paddingTop: 4,
  },
  highlightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  highlightText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    flex: 1,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 12,
    marginTop: 4,
  },
  price: {
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  scope: {
    color: theme.colors.muted,
    fontSize: 12,
  },
  ctaGroup: {
    flexDirection: "row",
    gap: 8,
  },
  secondaryBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    backgroundColor: theme.colors.surface,
    justifyContent: "center",
  },
  secondaryText: {
    color: theme.colors.text,
    fontSize: 13.5,
    fontWeight: "600",
  },
  primaryBtn: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.accent,
    justifyContent: "center",
  },
  primaryText: {
    color: theme.colors.accentText,
    fontSize: 13.5,
    fontWeight: "700",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBox: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xxl,
    alignItems: "center",
    gap: 8,
  },
});
