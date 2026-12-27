import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { api, read, store, type ChatCard, type Trip, type TripPlan } from "../api";
import { formatInr, formatInrMinor, formatMonths, theme } from "../theme";

function openSafeUrl(url?: string) {
  if (!url) return;
  if (url.startsWith("https://") || url.startsWith("http://")) {
    Linking.openURL(url).catch(() => {});
  }
}

function defaultIsoDate(daysOffset: number): string {
  const d = new Date(Date.now() + daysOffset * 86400000);
  return d.toISOString().slice(0, 10);
}

export function ChatCards({
  cards,
  uid,
}: {
  cards: ChatCard[];
  uid?: string;
}) {
  const router = useRouter();
  const [savedIndexes, setSavedIndexes] = useState<Record<number, boolean>>({});
  const [savingIndex, setSavingIndex] = useState<number | null>(null);

  if (!cards.length) return null;

  return (
    <View style={s.stack}>
      {cards.map((card, index) => {
        if (card.type === "permit_alert") {
          const permitText =
            card.permits ||
            card.permitsRequired ||
            card.permit ||
            card.details ||
            "";
          const monthsLabel = Array.isArray(card.bestMonths)
            ? formatMonths(card.bestMonths)
            : card.bestMonths || "";
          return (
            <View key={`permit-${index}`} style={s.permitCard}>
              <View style={s.cardHeader}>
                <Ionicons
                  name="alert-circle"
                  size={18}
                  color={theme.colors.amberText}
                />
                <Text style={s.permitTitle}>
                  {card.title ||
                    (card.destination
                      ? `${card.destination} Permit Alert`
                      : "Permit & Entry Alert")}
                </Text>
              </View>
              {permitText ? (
                <Text style={s.permitBody}>{permitText}</Text>
              ) : null}
              <View style={s.metaRow}>
                {monthsLabel ? (
                  <View style={s.inlinePill}>
                    <Ionicons
                      name="calendar-outline"
                      size={13}
                      color={theme.colors.amberText}
                    />
                    <Text style={s.permitMeta}>Best: {monthsLabel}</Text>
                  </View>
                ) : null}
                {card.avgDailyBudgetInr ? (
                  <Text style={s.permitMeta}>
                    ~{formatInr(card.avgDailyBudgetInr)}/day
                  </Text>
                ) : null}
              </View>
              {card.note ? <Text style={s.mutedNote}>{card.note}</Text> : null}
            </View>
          );
        }

        if (card.type === "flights" || card.type === "trains") {
          const isFlight = card.type === "flights";
          const fromCode = card.originCode || card.fromCode;
          const toCode = card.destCode || card.toCode;
          const routeLabel =
            card.route ||
            (fromCode && toCode
              ? `${fromCode} → ${toCode}`
              : card.origin && card.destination
                ? `${card.origin} → ${card.destination}`
                : isFlight
                  ? "Flight Options"
                  : "Train Options");
          const lastMile = card.guidance || card.lastMileNote;
          const fallbackLinks = isFlight
            ? [
                {
                  provider: "Skyscanner",
                  label: "Skyscanner",
                  url: "https://www.skyscanner.co.in/",
                },
                {
                  provider: "Google Flights",
                  label: "Google Flights",
                  url: "https://www.google.com/travel/flights",
                },
              ]
            : [
                {
                  provider: "IRCTC",
                  label: "IRCTC",
                  url: "https://www.irctc.co.in/",
                },
                {
                  provider: "ConfirmTkt",
                  label: "ConfirmTkt",
                  url: "https://www.confirmtkt.com/",
                },
              ];
          const links = card.deepLinks?.length ? card.deepLinks : fallbackLinks;

          return (
            <View key={`${card.type}-${index}`} style={s.card}>
              <View style={s.cardHeader}>
                <Ionicons
                  name={isFlight ? "airplane-outline" : "train-outline"}
                  size={18}
                  color={theme.colors.accentHover}
                />
                <Text style={s.cardTitle}>{routeLabel}</Text>
              </View>

              {card.offers && card.offers.length > 0 ? (
                <View style={s.offerList}>
                  {card.offers.slice(0, 4).map((offer, i) => {
                    const priceText =
                      offer.priceInr != null
                        ? formatInr(offer.priceInr)
                        : offer.amountMinor != null
                          ? formatInrMinor(offer.amountMinor)
                          : null;
                    return (
                      <Pressable
                        key={offer.id || `${offer.provider}-${i}`}
                        onPress={() => openSafeUrl(offer.url)}
                        android_ripple={{ color: theme.colors.rippleNeutral }}
                        style={s.offerRow}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={s.offerTitle} numberOfLines={1}>
                            {offer.title || offer.provider}
                          </Text>
                          {offer.details ? (
                            <Text style={s.offerDetails} numberOfLines={2}>
                              {offer.details}
                            </Text>
                          ) : null}
                        </View>
                        {priceText ? (
                          <Text style={s.offerPrice}>{priceText}</Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              <View style={s.deepLinkRow}>
                {links.map((link, i) => (
                  <Pressable
                    key={`${link.provider}-${i}`}
                    onPress={() => openSafeUrl(link.url)}
                    android_ripple={{ color: theme.colors.ripple }}
                    style={s.linkChip}
                  >
                    <Text style={s.linkChipText}>
                      {link.label || link.provider}
                    </Text>
                    <Ionicons
                      name="open-outline"
                      size={13}
                      color={theme.colors.accentHover}
                    />
                  </Pressable>
                ))}
              </View>

              {lastMile ? (
                <View style={s.noteBox}>
                  <Ionicons
                    name="car-outline"
                    size={14}
                    color={theme.colors.muted}
                  />
                  <Text style={s.mutedNote}>{lastMile}</Text>
                </View>
              ) : null}
            </View>
          );
        }

        if (card.type === "agent_packages") {
          const list = card.packages || card.items || [];
          if (!list.length) return null;
          return (
            <View key={`pkgs-${index}`} style={s.pkgSection}>
              <Text style={s.sectionLabel}>
                {card.title ||
                  (card.destination
                    ? `Verified ${card.destination} Packages`
                    : "Verified Travel Partner Packages")}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.pkgScroll}
              >
                {list.map((pkg) => {
                  const partnerName =
                    pkg.agentName || pkg.agent?.name || "Verified Partner";
                  const priceDisplay =
                    pkg.priceInrMinor != null
                      ? formatInrMinor(pkg.priceInrMinor)
                      : formatInr(pkg.priceInr ?? 0);
                  return (
                    <Pressable
                      key={pkg.id}
                      onPress={() => router.push(`/package/${pkg.slug}`)}
                      android_ripple={{ color: theme.colors.ripple }}
                      style={s.pkgCard}
                    >
                      <View style={s.pkgTopRow}>
                        <View style={s.verifiedPill}>
                          <Ionicons
                            name="shield-checkmark"
                            size={12}
                            color={theme.colors.successText}
                          />
                          <Text style={s.verifiedText} numberOfLines={1}>
                            {partnerName}
                          </Text>
                        </View>
                      </View>
                      <Text style={s.pkgTitle} numberOfLines={2}>
                        {pkg.title}
                      </Text>
                      <Text style={s.pkgMeta}>
                        {pkg.destination} · {pkg.durationDays}D/
                        {pkg.durationNights}N
                      </Text>
                      <View style={s.pkgFooter}>
                        <Text style={s.pkgPrice}>
                          {priceDisplay}
                          <Text style={s.pkgScope}>
                            /{pkg.priceScope === "couple" ? "couple" : "person"}
                          </Text>
                        </Text>
                        <View style={s.viewPkgBtn}>
                          <Text style={s.viewPkgText}>View Package</Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          );
        }

        if (card.type === "itinerary_action") {
          const isSaved = Boolean(savedIndexes[index]);
          const isSaving = savingIndex === index;
          const destName =
            card.plan?.destination || card.destination || "Your Trip";
          return (
            <View key={`itin-${index}`} style={s.card}>
              <View style={s.cardHeader}>
                <Ionicons
                  name="map-outline"
                  size={18}
                  color={theme.colors.accentHover}
                />
                <Text style={s.cardTitle}>
                  {card.title ||
                    (card.plan
                      ? `${destName} · ${card.plan.days.length} Days`
                      : `Save ${destName} Itinerary`)}
                </Text>
              </View>
              <Pressable
                disabled={isSaved || isSaving}
                onPress={async () => {
                  if (!uid) {
                    Alert.alert(
                      "Sign in required",
                      "Sign in on Profile to save trips to your account.",
                    );
                    return;
                  }
                  setSavingIndex(index);
                  try {
                    let planToSave: TripPlan | undefined = card.plan;
                    if (!planToSave) {
                      const start = card.start || defaultIsoDate(14);
                      const end = card.end || defaultIsoDate(17);
                      planToSave = await api<TripPlan>(
                        "itineraries/generate",
                        "POST",
                        {
                          origin: card.origin || "Delhi",
                          destination: destName,
                          start,
                          end,
                          people: card.people || 2,
                          rooms: 1,
                          currency: "INR",
                          budget: Math.round((card.budgetInr || 20000) * 100),
                          scope: "person",
                          pace: "Balanced",
                          interests: "",
                        },
                      );
                    }
                    const created = await api<Trip>("itineraries", "POST", {
                      plan: planToSave,
                    });
                    const cached = read<Trip[]>(uid, "trips") || [];
                    store(uid, "trips", [created, ...cached]);
                    setSavedIndexes((prev) => ({ ...prev, [index]: true }));
                  } catch (err) {
                    Alert.alert("Could not save trip", (err as Error).message);
                  } finally {
                    setSavingIndex(null);
                  }
                }}
                android_ripple={{ color: theme.colors.ripple }}
                style={[s.saveTripBtn, isSaved && s.saveTripBtnDone]}
              >
                <Ionicons
                  name={isSaved ? "checkmark-circle" : "bookmark-outline"}
                  size={17}
                  color={
                    isSaved
                      ? theme.colors.successText
                      : theme.colors.accentText
                  }
                />
                <Text
                  style={[
                    s.saveTripText,
                    isSaved && { color: theme.colors.successText },
                  ]}
                >
                  {isSaved
                    ? "Saved to My Trips (Offline Ready)"
                    : isSaving
                      ? "Saving..."
                      : card.label || "Save to My Trips"}
                </Text>
              </Pressable>
            </View>
          );
        }

        return null;
      })}
    </View>
  );
}

const s = StyleSheet.create({
  stack: {
    gap: 10,
    marginTop: 10,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    gap: 10,
  },
  permitCard: {
    backgroundColor: theme.colors.amberTint,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.amberBorder,
    padding: 12,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  permitTitle: {
    color: theme.colors.amberText,
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  permitBody: {
    color: theme.colors.text,
    fontSize: 13.5,
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
  },
  inlinePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  permitMeta: {
    color: theme.colors.amberText,
    fontSize: 12.5,
    fontWeight: "600",
  },
  offerList: {
    gap: 8,
  },
  offerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 10,
  },
  offerTitle: {
    color: theme.colors.text,
    fontSize: 13.5,
    fontWeight: "600",
  },
  offerDetails: {
    color: theme.colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  offerPrice: {
    color: theme.colors.accentHover,
    fontSize: 14,
    fontWeight: "700",
  },
  deepLinkRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  linkChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: theme.colors.accentTint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  linkChipText: {
    color: theme.colors.accentHover,
    fontSize: 12.5,
    fontWeight: "700",
  },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    paddingTop: 4,
  },
  mutedNote: {
    color: theme.colors.muted,
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  pkgSection: {
    gap: 8,
  },
  sectionLabel: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  pkgScroll: {
    gap: 10,
  },
  pkgCard: {
    width: 240,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    gap: 8,
  },
  pkgTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: theme.colors.successTint,
    borderColor: theme.colors.successBorder,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
    maxWidth: "100%",
  },
  verifiedText: {
    color: theme.colors.successText,
    fontSize: 11,
    fontWeight: "700",
  },
  pkgTitle: {
    color: theme.colors.text,
    fontSize: 14.5,
    fontWeight: "700",
    lineHeight: 19,
  },
  pkgMeta: {
    color: theme.colors.muted,
    fontSize: 12.5,
  },
  pkgFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  pkgPrice: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  pkgScope: {
    color: theme.colors.muted,
    fontSize: 11.5,
    fontWeight: "500",
  },
  viewPkgBtn: {
    backgroundColor: theme.colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
  },
  viewPkgText: {
    color: theme.colors.accentText,
    fontSize: 11.5,
    fontWeight: "700",
  },
  saveTripBtn: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
  },
  saveTripBtnDone: {
    backgroundColor: theme.colors.successTint,
    borderWidth: 1,
    borderColor: theme.colors.successBorder,
  },
  saveTripText: {
    color: theme.colors.accentText,
    fontSize: 14,
    fontWeight: "700",
  },
});
