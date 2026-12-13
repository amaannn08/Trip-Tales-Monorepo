import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { openDatabaseSync } from "expo-sqlite";
export const web = process.env.EXPO_PUBLIC_WEB_URL;
export const auth = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  {
    auth: {
      storage: {
        getItem: SecureStore.getItemAsync,
        setItem: SecureStore.setItemAsync,
        removeItem: SecureStore.deleteItemAsync,
      },
      persistSession: true,
      detectSessionInUrl: false,
      autoRefreshToken: true,
    },
  },
).auth;
const db = openDatabaseSync("trips.db");
db.execSync(
  "create table if not exists cache(user text,key text,value text,primary key(user,key))",
);
export function store(user: string, key: string, value: unknown) {
  db.runSync(
    "insert or replace into cache values(?,?,?)",
    user,
    key,
    JSON.stringify(value),
  );
}
export function read(user: string, key: string) {
  const row = db.getFirstSync<{ value: string }>(
    "select value from cache where user=? and key=?",
    user,
    key,
  );
  return row ? JSON.parse(row.value) : null;
}
export async function api(path: string, method = "GET", body: unknown = {}) {
  const token = (await auth.getSession()).data.session?.access_token;
  const result = await fetch(web + "/api/v1/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
  const data = await result.json();
  if (!result.ok) throw Error(data.error || "Please retry");
  return data;
}
