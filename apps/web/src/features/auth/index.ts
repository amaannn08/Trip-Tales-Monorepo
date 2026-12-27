import { headers } from "next/headers";
import { client } from "@/shared/server";
import { redirect } from "next/navigation";
export { signOut } from "./actions";
export { Login } from "./login";
export async function currentUser() {
  const token = (await headers())
    .get("authorization")
    ?.match(/^Bearer (.+)$/)?.[1];
  return (await (await client()).auth.getUser(token)).data.user;
}
export async function requireUser(path = "/account") {
  const user = await currentUser();
  if (!user) redirect("/login?next=" + encodeURIComponent(path));
  return user;
}
export { destination } from "./return";
export { callbackOrigin, completeAuthCallback } from "./callback";
