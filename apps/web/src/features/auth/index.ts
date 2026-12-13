import { client } from "@/shared/server";
import { redirect } from "next/navigation";
export { signOut } from "./actions";
export { Login } from "./login";
export async function currentUser() {
  return (await (await client()).auth.getUser()).data.user;
}
export async function requireUser(path = "/account") {
  const user = await currentUser();
  if (!user) redirect("/login?next=" + encodeURIComponent(path));
  return user;
}
export { destination } from "./return";
