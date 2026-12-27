import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MarkdownContent, type MarkdownReference } from "./markdown";

afterEach(cleanup);

describe("MarkdownContent", () => {
  it("renders headings (# to ####) cleanly with zero raw # markers", () => {
    const md = [
      "# Sikkim Travel Plan",
      "## Overview",
      "### Day 1: Arrival & Gangtok",
      "#### Evening Walk",
    ].join("\n\n");

    const { container } = render(<MarkdownContent content={md} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Sikkim Travel Plan" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Overview" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Day 1: Arrival & Gangtok",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 4, name: "Evening Walk" }),
    ).toBeTruthy();
    expect(container.textContent).not.toContain("#");
  });

  it("renders bold, italic, inline code, blockquotes, and horizontal rules without raw markers", () => {
    const md = [
      "Carry **warm layers** and *waterproof shoes* near `MG Marg`.",
      "",
      "> Official PAP permit is mandatory for **Tsomgo Lake**.",
      "",
      "---",
      "",
      "Keep #Sikkim hashtags untouched.",
    ].join("\n");

    const { container } = render(<MarkdownContent content={md} />);

    const boldItems = container.querySelectorAll("strong");
    expect(Array.from(boldItems).map((el) => el.textContent)).toEqual([
      "warm layers",
      "Tsomgo Lake",
    ]);
    expect(container.querySelector("em")?.textContent).toBe("waterproof shoes");
    expect(container.querySelector("code")?.textContent).toBe("MG Marg");
    expect(container.querySelector("blockquote")?.textContent).toContain(
      "Official PAP permit is mandatory for Tsomgo Lake.",
    );
    expect(container.querySelector("hr")).toBeTruthy();
    expect(container.textContent).not.toContain("**");
    expect(container.textContent).not.toContain("---");
    expect(container.textContent).not.toContain("> ");
    expect(container.textContent).toContain("#Sikkim");
  });

  it("renders bullet lists and numbered lists cleanly with zero raw list markers", () => {
    const md = [
      "- **Morning:** Shared Sumo from NJP",
      "* **Afternoon:** Check in near MG Marg",
      "  - Grab momos at Taste of Tibet",
      "",
      "1. Obtain Protected Area Permit",
      "2. Start early at 7:30 AM",
    ].join("\n");

    const { container } = render(<MarkdownContent content={md} />);

    const uls = container.querySelectorAll("ul");
    const ols = container.querySelectorAll("ol");
    expect(uls.length).toBe(2); // outer ul + nested ul
    expect(ols.length).toBe(1);
    expect(container.querySelectorAll("ol > li").length).toBe(2);
    expect(container.textContent).toContain("Shared Sumo from NJP");
    expect(container.textContent).toContain("Grab momos at Taste of Tibet");
    expect(container.textContent).toContain("Obtain Protected Area Permit");
    expect(container.textContent).not.toContain("- **");
    expect(container.textContent).not.toContain("* **");
    expect(container.textContent).not.toContain("1. ");
  });

  it("renders markdown tables as structured HTML tables without raw pipes", () => {
    const md = [
      "| Category | Estimated Cost | Notes |",
      "| :--- | ---: | :--- |",
      "| **Stay (3N)** | ₹6,000 | Twin sharing |",
      "| **Shared Cab** | ₹3,500 | NJP → Gangtok |",
    ].join("\n");

    const { container } = render(<MarkdownContent content={md} />);

    const table = container.querySelector("table");
    expect(table).toBeTruthy();
    expect(
      Array.from(container.querySelectorAll("th")).map((th) => th.textContent),
    ).toEqual(["Category", "Estimated Cost", "Notes"]);
    expect(container.querySelectorAll("tbody tr").length).toBe(2);
    expect(container.querySelector("tbody strong")?.textContent).toBe(
      "Stay (3N)",
    );
    expect(container.textContent).not.toContain("|");
    expect(container.textContent).not.toContain(":---");
  });

  it("renders [1] and [2] citations as clickable badges linking to references", () => {
    const references: MarkdownReference[] = [
      {
        id: "knowledge:pap",
        title: "Sikkim PAP Rules · Sikkim Tourism",
        url: "https://sikkimtourism.gov.in/permits",
        sourceType: "official",
      },
      {
        id: "55555555-5555-4555-8555-555555555501",
        title: "NJP to Gangtok shared cab fare",
        sourceType: "traveller_report",
      },
    ];

    const md =
      "Permits are required for Nathula [1], and shared cabs leave from NJP [2].";

    const { container } = render(
      <MarkdownContent content={md} references={references} />,
    );

    const cite1 = screen.getByRole("link", {
      name: /Citation 1: Sikkim PAP Rules/i,
    });
    expect(cite1.getAttribute("href")).toBe(
      "https://sikkimtourism.gov.in/permits",
    );
    expect(cite1.getAttribute("target")).toBe("_blank");
    expect(cite1.textContent).toBe("1");

    const cite2 = screen.getByRole("link", {
      name: /Citation 2: NJP to Gangtok shared cab fare/i,
    });
    expect(cite2.getAttribute("href")).toBe(
      "/posts/55555555-5555-4555-8555-555555555501",
    );
    expect(cite2.textContent).toBe("2");

    expect(container.textContent).not.toContain("[1]");
    expect(container.textContent).not.toContain("[2]");
  });

  it("allows safe https links and strips unsafe javascript links", () => {
    const md =
      "Check [IRCTC](https://www.irctc.co.in) and ignore [bad](javascript:alert(1)).";

    const { container } = render(<MarkdownContent content={md} />);

    const safeLink = screen.getByRole("link", { name: "IRCTC" });
    expect(safeLink.getAttribute("href")).toBe("https://www.irctc.co.in/");
    expect(safeLink.getAttribute("target")).toBe("_blank");

    expect(screen.queryByRole("link", { name: "bad" })).toBeNull();
    expect(container.textContent).toContain("bad");
    expect(container.textContent).not.toContain("javascript:");
  });

  it("handles missing spaces after headings, varied bullets, **bold:**, and unclosed streaming markers", () => {
    const md = [
      "###Heading Without Space",
      "##Overview",
      "*   Spaced star item",
      "• Unicode bullet item",
      "- **Morning:** Reach Gangtok",
      "Carry **warm lay",
      "Trailing **",
    ].join("\n");

    const { container } = render(<MarkdownContent content={md} />);

    expect(
      screen.getByRole("heading", { level: 3, name: "Heading Without Space" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Overview" }),
    ).toBeTruthy();
    expect(container.querySelectorAll("li").length).toBe(3);
    const strongs = Array.from(container.querySelectorAll("strong")).map(
      (el) => el.textContent,
    );
    expect(strongs).toContain("Morning:");
    expect(strongs).toContain("warm lay");
    expect(container.textContent).not.toContain("###");
    expect(container.textContent).not.toContain("**");
    expect(container.textContent).not.toContain("• ");
  });

  it("strips accidental JSON answer wrapper in both complete and partial streaming outputs", () => {
    const completeJson = JSON.stringify({
      answer: "### Sikkim Plan\n- **Day 1:** Arrive at NJP",
    });
    const first = render(<MarkdownContent content={completeJson} />);
    expect(
      screen.getByRole("heading", { level: 3, name: "Sikkim Plan" }),
    ).toBeTruthy();
    expect(first.container.textContent).not.toContain('{"answer"');
    cleanup();

    const partialJson = '{"answer":"### Sikkim Plan\\n- **Day 1:** Arrive';
    const second = render(<MarkdownContent content={partialJson} />);
    expect(
      screen.getByRole("heading", { level: 3, name: "Sikkim Plan" }),
    ).toBeTruthy();
    expect(second.container.textContent).toContain("Arrive");
    expect(second.container.textContent).not.toContain('{"answer"');
  });
});
