import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { api, type AgentPackageWithAgent } from "../../api";
import { useAuth } from "../../auth-context";
import { InquiryModal } from "../../components/InquiryModal";
import { formatInr, formatMonths, theme } from "../../theme";

export default function PackageDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { uid } = useAuth();
  const [pkg, setPkg] = useState<AgentPackageWithAgent | null>(null);
  const [loading, setLoading] = useState(true);
  const [quoteOpen, setQuoteOpen] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api<AgentPackageWithAgent>(`packages/${encodeURIComponent(slug)}`)
      .then(setPkg)
      .catch((err) =>
        Alert.alert("Package unavailable", (err as Error).message),
      )
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  if (!pkg) {
    return (
      <View style={s.center}>
        <Text style={s.title}>Package not found</Text>
      </View>
    );
  }

  return (
    <SafeAreaView edges={["bottom"]} style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.agentBadge}>
          <Ionicons
            name="shield-checkmark"
            size={14}
            color={theme.colors.successText}
          />
          <Text style={s.agentBadgeText}>
            Verified Partner · {pkg.agent.name} ({pkg.agent.city})
          </Text>
        </View>

        <Text style={s.title}>{pkg.title}</Text>
        <Text style={s.meta}>
          {pkg.destination} · {pkg.durationDays} Days / {pkg.durationNights}{" "}
          Nights · {pkg.minPax}–{pkg.maxPax} travellers
        </Text>

        <View style={s.priceCard}>
          <View>
            <Text style={s.priceLabel}>Starting Price</Text>
            <Text style={s.priceValue}>
              {formatInr(pkg.priceInr)}{" "}
              <Text style={s.priceScope}>per {pkg.priceScope}</Text>
            </Text>
          </View>
          <Pressable
            onPress={() => setQuoteOpen(true)}
            android_ripple={{ color: theme.colors.ripple }}
            style={s.quoteBtn}
          >
            <Text style={s.quoteBtnText}>Request Quote</Text>
          </Pressable>
        </View>

        {pkg.bestMonths.length > 0 ? (
          <View style={s.infoRow}>
            <Ionicons
              name="calendar-outline"
              size={16}
              color={theme.colors.accentHover}
            />
            <Text style={s.infoText}>
              Best months: {formatMonths(pkg.bestMonths)}
            </Text>
          </View>
        ) : null}

        {pkg.highlights.length > 0 ? (
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>Highlights</Text>
            {pkg.highlights.map((h, i) => (
              <View key={i} style={s.listRow}>
                <Ionicons
                  name="sparkles-outline"
                  size={15}
                  color={theme.colors.accentHover}
                />
                <Text style={s.listText}>{h}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {pkg.itinerarySummary.length > 0 ? (
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>Day-by-Day Itinerary</Text>
            {pkg.itinerarySummary.map((day) => (
              <View key={day.day} style={s.dayRow}>
                <Text style={s.dayNum}>Day {day.day}</Text>
                <Text style={s.dayTitle}>{day.title}</Text>
                <Text style={s.dayDetails}>{day.details}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {pkg.inclusions.length > 0 ? (
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>Inclusions</Text>
            {pkg.inclusions.map((inc, i) => (
              <View key={i} style={s.listRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={theme.colors.successText}
                />
                <Text style={s.listText}>{inc}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {pkg.exclusions.length > 0 ? (
          <View style={s.sectionCard}>
            <Text style={s.sectionTitle}>Exclusions</Text>
            {pkg.exclusions.map((exc, i) => (
              <View key={i} style={s.listRow}>
                <Ionicons
                  name="close-circle-outline"
                  size={16}
                  color={theme.colors.muted}
                />
                <Text style={s.mutedText}>{exc}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={s.sectionCard}>
          <Text style={s.sectionTitle}>About {pkg.agent.name}</Text>
          {pkg.agent.bio ? <Text style={s.listText}>{pkg.agent.bio}</Text> : null}
          <View style={s.contactRow}>
            {pkg.agent.whatsapp ? (
              <Pressable
                onPress={() =>
                  Linking.openURL(
                    `https://wa.me/${pkg.agent.whatsapp!.replace(/[^0-9]/g, "")}`,
                  ).catch(() => {})
                }
                style={s.contactChip}
              >
                <Ionicons
                  name="logo-whatsapp"
                  size={15}
                  color={theme.colors.successText}
                />
                <Text style={s.contactText}>WhatsApp</Text>
              </Pressable>
            ) : null}
            {pkg.agent.email ? (
              <Pressable
                onPress={() =>
                  Linking.openURL(`mailto:${pkg.agent.email}`).catch(() => {})
                }
                style={s.contactChip}
              >
                <Ionicons
                  name="mail-outline"
                  size={15}
                  color={theme.colors.accentHover}
                />
                <Text style={s.contactText}>Email</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </ScrollView>

      <InquiryModal
        pkg={pkg}
        visible={quoteOpen}
        onClose={() => setQuoteOpen(false)}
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
  center: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    padding: theme.spacing.lg,
    gap: 14,
    paddingBottom: 40,
  },
  agentBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: theme.colors.successTint,
    borderColor: theme.colors.successBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
  },
  agentBadgeText: {
    color: theme.colors.successText,
    fontSize: 12.5,
    fontWeight: "700",
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 30,
  },
  meta: {
    color: theme.colors.muted,
    fontSize: 14,
  },
  priceCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
  },
  priceLabel: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  priceValue: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: "800",
  },
  priceScope: {
    color: theme.colors.muted,
    fontSize: 13,
    fontWeight: "500",
  },
  quoteBtn: {
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.accent,
    justifyContent: "center",
  },
  quoteBtnText: {
    color: theme.colors.accentText,
    fontSize: 14.5,
    fontWeight: "700",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoText: {
    color: theme.colors.textSecondary,
    fontSize: 13.5,
    fontWeight: "600",
  },
  sectionCard: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: 10,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: 16.5,
    fontWeight: "700",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  listText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  mutedText: {
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  dayRow: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 4,
  },
  dayNum: {
    color: theme.colors.accentHover,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  dayTitle: {
    color: theme.colors.text,
    fontSize: 14.5,
    fontWeight: "700",
  },
  dayDetails: {
    color: theme.colors.muted,
    fontSize: 13.5,
    lineHeight: 19,
  },
  contactRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  contactChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  contactText: {
    color: theme.colors.text,
    fontSize: 13.5,
    fontWeight: "600",
  },
});
