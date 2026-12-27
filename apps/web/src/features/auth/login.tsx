"use client";
import { Button } from "../../shared/ui/button";
import { useState, useEffect } from "react";
import { ArrowRight, Mail, MailCheck } from "lucide-react";
import { emailLogin, googleLogin } from "./actions";
import { useFormStatus } from "react-dom";
function Google() {
  const { pending } = useFormStatus();
  return (
    <Button variant="outline" disabled={pending}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
        <path
          fill="#4285F4"
          d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.34v2.76h3.56c2.09-1.92 3.3-4.75 3.3-8.11Z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.3-2.64l-3.56-2.76a6.6 6.6 0 0 1-10-3.51H2.06v2.84A11 11 0 0 0 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.74 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.06a11 11 0 0 0 0 9.86Z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.08.56 4.22 1.65l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.94 6.07l3.68 2.84A6.6 6.6 0 0 1 12 5.38Z"
        />
      </svg>
      {pending ? "Connecting…" : "Continue with Google"}
    </Button>
  );
}
export function Login({
  next = "/",
  google,
  failed,
}: {
  google: boolean;
  next?: string;
  failed: boolean;
}) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    failed ? "Google sign-in was interrupted. Please try again." : "",
  );
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  async function submit(verify: boolean) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const message = await emailLogin(email, verify ? code : undefined);
      if (message) setError(message);
      else if (verify) {
        window.location.replace(next);
        return;
      } else {
        setSent(true);
        setSeconds(60);
        setCode("");
      }
    } catch {
      setError("Check your connection and try again.");
    }
    setBusy(false);
  }
  return (
    <>
      {sent && <MailCheck size={36} />}
      <h1>{sent ? "Check your email" : "Welcome to Trip Tales"}</h1>
      <p>
        {sent ? (
          <>
            We sent a sign-in link to <strong>{email}</strong>. Click the link
            in your email to sign in, or enter a 6-digit code if your email
            includes one.
          </>
        ) : (
          "Sign in or create an account to share your travels."
        )}
      </p>
      {google && !sent && (
        <>
          <form action={googleLogin.bind(null, next)}>
            <Google />
          </form>
          <div className="divider">or</div>
        </>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit(sent);
        }}
      >
        {sent ? (
          <label>
            Verification code
            <input
              key="otp"
              autoFocus
              className="code"
              autoComplete="one-time-code"
              inputMode="numeric"
              required
              pattern="[0-9]{6}"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
            />
          </label>
        ) : (
          <label>
            Email address
            <div className="field">
              <Mail size={19} />
              <input
                required
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>
        )}
        {error && <div role="alert">{error}</div>}
        <Button disabled={busy}>
          {busy ? "Please wait…" : sent ? "Verify code" : "Continue with email"}
          <ArrowRight size={19} />
        </Button>
      </form>
      {sent ? (
        <div className="links">
          <Button
            variant="link"
            disabled={busy || seconds > 0}
            onClick={() => submit(false)}
          >
            Resend code{seconds > 0 ? " in " + seconds + "s" : ""}
          </Button>
          <Button
            variant="link"
            disabled={busy}
            onClick={() => {
              setSent(false);
              setCode("");
              setError("");
            }}
          >
            Change email
          </Button>
        </div>
      ) : (
        <small>We’ll email you a magic sign-in link (or 6-digit code).</small>
      )}
    </>
  );
}
