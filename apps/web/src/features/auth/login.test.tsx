import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
afterEach(cleanup);
import { expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Login } from "./login";
import { codeSchema, emailSchema } from "./schema";
import { emailLogin } from "./actions";
vi.mock("./actions", () => ({ emailLogin: vi.fn(), googleLogin: vi.fn() }));
it("validates email and preserves leading zeroes", () => {
  expect(emailSchema.parse(" test@example.com ")).toBe("test@example.com");
  expect(emailSchema.safeParse("bad").success).toBe(false);
  expect(codeSchema.parse("012345")).toBe("012345");
  expect(codeSchema.safeParse("12345").success).toBe(false);
});
it("handles paste, cooldown, retries and corrections", async () => {
  vi.mocked(emailLogin)
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(
      "Invalid or expired code. Check your inbox or request a new code.",
    );
  render(<Login google={false} failed={false} />);
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "test@example.com" },
  });
  fireEvent.click(screen.getByText("Continue with email"));
  const input = await screen.findByLabelText("Verification code");
  expect(screen.getByText(/Resend code/).hasAttribute("disabled")).toBe(true);
  fireEvent.change(input, { target: { value: "012 345" } });
  fireEvent.click(screen.getByText("Verify code"));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(emailLogin).toHaveBeenLastCalledWith("test@example.com", "012345");
  fireEvent.click(screen.getByText("Change email"));
  expect(screen.getByDisplayValue("test@example.com")).toBeTruthy();
});

it("disables submission while waiting for the email provider", async () => {
  vi.mocked(emailLogin).mockReturnValueOnce(new Promise<never>(() => {}));
  const view = render(<Login google failed={false} />);
  const email = view.container.querySelector("input")!;
  fireEvent.change(email, { target: { value: "sample@example.com" } });
  fireEvent.submit(email.form!);
  expect(
    view.container.querySelector(".primary")?.hasAttribute("disabled"),
  ).toBe(true);
});
