import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Linking,
  Share,
  StyleSheet,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Picker from "expo-image-picker";
import { auth, api, read, store, web } from "../api";
type Story = {
  id: string;
  title: string;
  destination: string;
  description: string;
  post_media: { url: string }[];
};
type Trip = {
  id: string;
  plan: {
    destination: string;
    start: string;
    days: { title: string; start: string }[][];
  };
};
type Draft = {
  title: string;
  destination: string;
  description: string;
  id?: string;
  content_version?: number;
};
const empty: Draft = { title: "", destination: "", description: "" };
const tabs = ["Home", "Explore", "Write", "Ask AI", "Trips", "Me"];
function Button({ text, press }: { text: string; press: () => void }) {
  return (
    <TouchableOpacity accessibilityRole="button" onPress={press} style={s.btn}>
      <Text style={{ color: "white", fontWeight: "600" }}>{text}</Text>
    </TouchableOpacity>
  );
}
export default function Home() {
  const [tab, setTab] = useState("Home"),
    [uid, setUid] = useState(""),
    [email, setEmail] = useState(""),
    [otp, setOTP] = useState(""),
    [sent, setSent] = useState(false);
  const [posts, setPosts] = useState<Story[]>([]),
    [trips, setTrips] = useState<Trip[]>([]),
    [query, setQuery] = useState(""),
    [draft, setDraft] = useState<Draft>(empty);
  const [groups, setGroups] = useState<{ name: string; slug: string }[]>([]),
    [messages, setMessages] = useState<string[]>([]),
    [room, setRoom] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (e) {
      Alert.alert("Trip Tales", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    const { data } = auth.onAuthStateChange((event, session) => {
      const user = session?.user.id || "";
      if (event === "TOKEN_REFRESHED") return;
      setUid(user);
      setDraft(read(user, "draft") || empty);
      setTrips(read(user, "trips") || []);
      setMessages([]);
      setRoom("");
      setTab("Home");
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let active = true;
    if (tab === "Home")
      api("feed")
        .then((r) => {
          if (active) setPosts(r.items);
        })
        .catch(() => {});
    if (tab === "Explore") {
      setPosts([]);
      api("communities")
        .then(setGroups)
        .catch(() => {});
    }
    if (tab === "Trips" && uid)
      api("itineraries")
        .then((r) => {
          if (active) {
            store(uid, "trips", r);
            setTrips(r);
          }
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [tab, uid]);
  function persist(next: Draft) {
    setDraft(next);
    store(uid, "draft", next);
  }
  async function save() {
    const result = await api(
      "posts" + (draft.id ? "/" + draft.id : ""),
      draft.id ? "PATCH" : "POST",
      draft,
    );
    const next = {
      ...draft,
      id: result.id,
      content_version: result.content_version,
    };
    persist(next);
    return next;
  }
  async function photo(camera: boolean) {
    const result = camera
      ? await Picker.launchCameraAsync({ quality: 0.75 })
      : await Picker.launchImageLibraryAsync({ quality: 0.75 });
    if (result.canceled) return;
    const item = await save();
    const path = "posts/" + item.id + "/media";
    const { url, upload } = await api(path, "POST");
    const blob = await (await fetch(result.assets[0].uri)).blob();
    const response = await fetch(url, {
      method: "PUT",
      body: blob,
      headers: { "Content-Type": result.assets[0].mimeType || "image/jpeg" },
    });
    if (!response.ok) throw Error("Upload failed");
    await api(path, "POST", { upload });
    Alert.alert("Photo added");
  }
  return (
    <SafeAreaView
      edges={["bottom"]}
      style={{ flex: 1, backgroundColor: "#f4f7f6" }}
    >
      <ScrollView
        key={tab}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.heading}>{tab}</Text>
        {!uid && ["Write", "Trips", "Ask AI", "Me"].includes(tab) ? (
          <>
            <TextInput
              style={s.input}
              placeholder="Email address"
              autoCapitalize="none"
              editable={!sent}
              value={email}
              onChangeText={setEmail}
            />
            {sent && (
              <TextInput
                style={s.input}
                placeholder="Six-digit code"
                value={otp}
                onChangeText={setOTP}
                keyboardType="numeric"
              />
            )}
            <Button
              text={sent ? "Verify code" : "Email a code"}
              press={() =>
                run(async () => {
                  const { error } = sent
                    ? await auth.verifyOtp({ email, token: otp, type: "email" })
                    : await auth.signInWithOtp({ email });
                  if (error) throw error;
                  setSent(!sent);
                  setOTP("");
                })
              }
            />
            {sent && <Button text="Start over" press={() => setSent(false)} />}
          </>
        ) : (
          <>
            {tab === "Explore" && (
              <>
                <TextInput
                  style={s.input}
                  placeholder="Search experiences"
                  value={query}
                  onChangeText={setQuery}
                />
                <Button
                  text="Search"
                  press={() =>
                    run(async () =>
                      setPosts(
                        (await api("search?q=" + encodeURIComponent(query)))
                          .items,
                      ),
                    )
                  }
                />
                <ScrollView horizontal>
                  {groups.map((g) => (
                    <Button
                      key={g.slug}
                      text={"t/" + g.name}
                      press={() =>
                        run(async () =>
                          setPosts(
                            (await api("feed?community=" + g.slug)).items,
                          ),
                        )
                      }
                    />
                  ))}
                </ScrollView>
              </>
            )}
            {["Home", "Explore"].includes(tab) &&
              posts.map((p) => (
                <View style={s.card} key={p.id}>
                  <Text style={s.heading}>{p.title}</Text>
                  <Text>{p.destination}</Text>
                  {p.post_media[0]?.url && (
                    <Image
                      style={{ height: 220, borderRadius: 12 }}
                      source={{ uri: p.post_media[0].url }}
                    />
                  )}
                  <Text numberOfLines={6}>{p.description}</Text>
                  <View style={s.row}>
                    <Button
                      text="Read"
                      press={() => Linking.openURL(web + "/posts/" + p.id)}
                    />
                    <Button
                      text="Share"
                      press={() =>
                        Share.share({ message: web + "/posts/" + p.id })
                      }
                    />
                    {uid && (
                      <Button
                        text="Save"
                        press={() =>
                          run(async () => {
                            await api("posts/" + p.id + "/save", "PUT");
                            Alert.alert("Saved");
                          })
                        }
                      />
                    )}
                  </View>
                </View>
              ))}
            {tab === "Write" && (
              <>
                {(["title", "destination", "description"] as const).map(
                  (field) => (
                    <TextInput
                      key={field}
                      style={s.input}
                      multiline={field === "description"}
                      placeholder={field}
                      value={draft[field]}
                      onChangeText={(v) => persist({ ...draft, [field]: v })}
                    />
                  ),
                )}
                <Text>Draft saved on this device</Text>
                <View style={s.row}>
                  <Button text="Camera" press={() => run(() => photo(true))} />
                  <Button
                    text="Gallery"
                    press={() => run(() => photo(false))}
                  />
                </View>
                <Button
                  text="Publish"
                  press={() =>
                    run(async () => {
                      const item = await save();
                      await api("posts/" + item.id + "/publish", "POST", item);
                      persist(empty);
                      setTab("Home");
                    })
                  }
                />
              </>
            )}
            {tab === "Ask AI" && (
              <>
                {messages.map((text, i) => (
                  <Text key={i} style={s.card}>
                    {text}
                  </Text>
                ))}
                <TextInput
                  style={s.input}
                  placeholder="Ask about your trip"
                  value={query}
                  onChangeText={setQuery}
                />
                <Button
                  text="Send"
                  press={() =>
                    run(async () => {
                      const id =
                        room ||
                        (
                          await api("conversations", "POST", {
                            title: query.slice(0, 80),
                          })
                        ).id;
                      setRoom(id);
                      const result = await api(
                        "conversations/" + id + "/messages",
                        "POST",
                        { message: query },
                      );
                      setMessages([...messages, query, result.body]);
                      setQuery("");
                    })
                  }
                />
              </>
            )}
            {tab === "Trips" && (
              <>
                <Text>Saved plans are available offline after syncing.</Text>
                {trips.map((t) => (
                  <View key={t.id} style={s.card}>
                    <Text style={s.heading}>
                      {t.plan.destination} · {t.plan.start}
                    </Text>
                    {t.plan.days.map((day, i) => (
                      <View key={i}>
                        <Text>Day {i + 1}</Text>
                        {day.map((a, j) => (
                          <Text key={j}>
                            {a.start} {a.title}
                          </Text>
                        ))}
                      </View>
                    ))}
                  </View>
                ))}
              </>
            )}
            {tab === "Me" && (
              <Button
                text="Sign out"
                press={() =>
                  run(async () => {
                    await auth.signOut({ scope: "local" });
                  })
                }
              />
            )}
          </>
        )}
        {busy && <Text>Working…</Text>}
      </ScrollView>
      <View style={s.nav}>
        {tabs.map((t) => (
          <TouchableOpacity key={t} onPress={() => setTab(t)}>
            <Text
              style={{
                fontWeight: "600",
                color: tab === t ? "#10695e" : "#626e6a",
              }}
            >
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  nav: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 18,
    backgroundColor: "white",
  },
  heading: { fontWeight: "700", fontSize: 22, color: "#17302d" },
  btn: {
    backgroundColor: "#10695e",
    borderRadius: 20,
    padding: 12,
    alignItems: "center",
    marginRight: 4,
  },
  input: {
    backgroundColor: "white",
    padding: 14,
    borderRadius: 12,
    fontSize: 16,
    color: "#17302d",
  },
  card: { backgroundColor: "white", borderRadius: 16, padding: 16, gap: 12 },
});
