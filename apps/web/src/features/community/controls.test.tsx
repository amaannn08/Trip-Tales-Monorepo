import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Interactions } from "./controls";
import { Detail } from "../posts/detail";
import { Cards } from "../posts/feed";
import type { Story } from "../posts/schema";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const sampleStory: Story = {
  id: "11111111-1111-4111-8111-111111111111",
  author_id: "22222222-2222-4222-8222-222222222222",
  content_version: 1,
  community: "spiti",
  post_type: "Experience",
  flair: null,
  extras: {},
  title: "A Spiti circuit via Reckong Peo",
  description: "Great road conditions through Kinnaur and Spiti valley.",
  destination: "Spiti",
  origin: "Shimla",
  start_date: null,
  end_date: null,
  duration_days: 7,
  budget_per_person: 18000,
  currency: "INR",
  rating: 5,
  travel_group: "Solo",
  recommendations: null,
  things_to_avoid: null,
  transport_modes: ["Bus"],
  tags: ["spiti"],
  status: "published",
  published_at: "2026-01-10T00:00:00Z",
  profiles: { display_name: "Ananya", username: "ananya" },
  post_media: [],
  reddit_story_sources: {
    subreddit: "SoloTravel_India",
    url: "https://www.reddit.com/r/SoloTravel_India/comments/1gsm55l/spiti/",
    posted_on: "2025-11-12",
    replies: [],
  },
};

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

it("opens Save to collection modal with quick chips and closes on Escape", () => {
  const promptSpy = vi.spyOn(window, "prompt").mockImplementation(() => null);
  const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});

  render(<Interactions post={sampleStory} reload={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  expect(
    screen.getByRole("dialog", { name: "Save to collection" }),
  ).toBeTruthy();
  for (const chip of ["Saved", "Bucket List", "Weekend Trips", "India 2026"]) {
    expect(screen.getByRole("button", { name: chip })).toBeTruthy();
  }

  fireEvent.click(screen.getByRole("button", { name: "Bucket List" }));
  expect(
    (screen.getByLabelText("Collection name") as HTMLInputElement).value,
  ).toBe("Bucket List");

  fireEvent.keyDown(window, { key: "Escape" });
  expect(
    screen.queryByRole("dialog", { name: "Save to collection" }),
  ).toBeNull();
  expect(promptSpy).not.toHaveBeenCalled();
  expect(alertSpy).not.toHaveBeenCalled();
});

it("shows inline Sign in link when Save returns 401 instead of alert", async () => {
  const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
  vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(JSON.stringify({ error: "Sign in to continue." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    }),
  );

  render(<Interactions post={sampleStory} reload={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  const dialog = screen.getByRole("dialog", { name: "Save to collection" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

  const alertBox = await screen.findByRole("alert");
  expect(alertBox.textContent).toContain("Sign in");
  const signInLink = screen.getByRole("link", { name: "Sign in" });
  expect(signInLink.getAttribute("href")).toBe("/login");
  expect(alertSpy).not.toHaveBeenCalled();
});

it("renders quiet Reddit attribution without loud From Reddit badges or bars", () => {
  const detailView = render(<Detail item={sampleStory} />);
  expect(detailView.container.querySelector(".detail-reddit-bar")).toBeNull();
  expect(detailView.container.querySelector(".reddit-badge")).toBeNull();
  expect(screen.queryByText("From Reddit")).toBeNull();
  const threadLink = screen.getByRole("link", {
    name: "Read the original Reddit thread",
  });
  expect(threadLink.getAttribute("href")).toBe(
    sampleStory.reddit_story_sources!.url,
  );
  expect(detailView.container.querySelector(".detail-source-footer")).toBeTruthy();

  cleanup();

  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify({}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
  const feedView = render(<Cards items={[sampleStory]} />);
  expect(feedView.container.querySelector(".reddit-badge")).toBeNull();
  expect(screen.queryByText("From Reddit")).toBeNull();
  expect(screen.getByText("Via Reddit", { exact: true })).toBeTruthy();
});
