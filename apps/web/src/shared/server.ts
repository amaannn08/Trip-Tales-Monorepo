import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { config } from "./config";
export async function client(writable = false) {
  const jar = await cookies();
  const { url, key } = config();
  return createServerClient(url, key, {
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
