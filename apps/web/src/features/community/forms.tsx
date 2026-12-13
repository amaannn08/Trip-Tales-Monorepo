"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./controls";
type Profile = {
  username?: string;
  display_name?: string;
  bio?: string;
  avatar_url?: string;
};
type Preferences = {
  city?: string;
  language?: string;
  currency?: string;
  interests?: string[];
  personalized?: boolean;
  notifications?: boolean;
};
export function Settings({
  profile,
  settings = {},
  create = false,
}: {
  profile?: Profile;
  settings?: Preferences;
  create?: boolean;
}) {
  const router = useRouter(),
    [error, setError] = useState("");
  return (
    <form
      className="settings"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const body = Object.fromEntries(data);
        try {
          const result = await api(
            create ? "communities" : "me/profile",
            create ? "POST" : "PATCH",
            create
              ? { ...body, restricted: data.has("restricted") }
              : {
                  ...body,
                  avatar_url: body.avatar_url || null,
                  interests: String(body.interests)
                    .toLowerCase()
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                  notifications: data.has("notifications"),
                  personalized: data.has("personalized"),
                },
          );
          router.push(
            create ? "/t/" + result.community : "/u/" + result.username,
          );
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
        }
      }}
    >
      {create ? (
        <>
          <label>
            Community name
            <input
              required
              name="name"
              pattern="[a-zA-Z0-9_]{2,40}"
              placeholder="IndiaTravel"
            />
          </label>
          <label>
            Description
            <textarea required name="description" />
          </label>
          <label>
            Rules
            <textarea name="rules" />
          </label>
          <label>
            <input name="restricted" type="checkbox" />
            Only members can post
          </label>
        </>
      ) : (
        <>
          <label>
            Username
            <input
              required
              pattern="[a-z0-9_]{3,30}"
              defaultValue={profile?.username || ""}
              name="username"
            />
          </label>
          <label>
            Display name
            <input
              required
              name="display_name"
              defaultValue={profile?.display_name || "Traveller"}
            />
          </label>
          <label>
            Bio
            <textarea name="bio" defaultValue={profile?.bio || ""} />
          </label>
          <label>
            Profile picture URL
            <input
              type="url"
              name="avatar_url"
              defaultValue={profile?.avatar_url || ""}
            />
          </label>
          <label>
            Home city
            <input name="city" defaultValue={settings.city} />
          </label>
          <label>
            Interests
            <input
              name="interests"
              placeholder="mountains, budget, food"
              defaultValue={settings.interests?.join(", ")}
            />
          </label>
          <label>
            Currency
            <input name="currency" defaultValue={settings.currency || "INR"} />
          </label>
          <label>
            Language
            <select name="language" defaultValue={settings.language}>
              {["English", "Hindi", "Hinglish"].map((lang) => (
                <option key={lang}>{lang}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              name="personalized"
              defaultChecked={settings.personalized !== false}
            />
            Personalize my feed
          </label>
          <label>
            <input
              type="checkbox"
              name="notifications"
              defaultChecked={settings.notifications !== false}
            />
            In-app notifications
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="cta">
        {create ? "Create community" : "Save settings"}
      </button>
    </form>
  );
}
