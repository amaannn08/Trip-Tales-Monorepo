import { createServerClient } from "@supabase/ssr";
import { headers, cookies } from "next/headers";
import { config } from "./config";
export async function client(writable = false) {
  const jar = await cookies();
  const { url, key } = config();
  const authorization = (await headers()).get("authorization");
  return createServerClient(url, key, {
    ...(authorization?.startsWith("Bearer ")
      ? { global: { headers: { Authorization: authorization } } }
      : {}),
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        if (writable)
          for (const { name, value, options } of values)
            jar.set(name, value, options);
      },
    },
  });
}
