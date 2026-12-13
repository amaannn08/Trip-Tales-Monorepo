import Link from "next/link";
import { requireUser, signOut } from "@/features/auth";
import Image from "next/image";
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { full_name, avatar_url } = user.user_metadata;
  return (
    <article className="panel">
      {typeof avatar_url === "string" && avatar_url.startsWith("https://") && (
        <Image
          src={avatar_url}
          alt=""
          unoptimized
          width={72}
          height={72}
          className="rounded-full"
        />
      )}
      <h1>{typeof full_name === "string" ? full_name : "Your account"}</h1>
      <p>{user.email}</p>
      {(await searchParams).error && (
        <div role="alert">Couldn’t sign out. Try again.</div>
      )}
      <div className="chips">
        {[
          "settings",
          "communities",
          "saved",
          "my-posts",
          "plan",
          "travel",
          "moderation",
        ].map((name) => (
          <Link href={"/" + name} key={name}>
            {name}
          </Link>
        ))}
      </div>
      <form action={signOut}>
        <button className="primary">Sign out</button>
      </form>
    </article>
  );
}
