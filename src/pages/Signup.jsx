import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/storeContext";
import { useAuthStatus } from "../lib/useAuthStatus";
import { inputCls } from "../lib/cx";
import { Button, ErrorNote, PasswordInput } from "../components/ui";
import AuthLayout, { GoogleButton } from "../components/AuthLayout";

export default function Signup() {
  const { authenticate } = useStore();
  const { regOpen, offline, error: statusError, retry } = useAuthStatus();
  const [form, setForm] = useState({ userName: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError("Passwords don't match");
    setBusy(true);
    setError("");
    try {
      const { userName, email, password } = form;
      authenticate(await api("/auth/register", { method: "POST", body: { userName, email, password } }));
      toast.success("Account created — welcome!");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const google = async (credential) => {
    setError("");
    try {
      authenticate(await api("/auth/google", { method: "POST", body: { credential } }));
      toast.success("Account created with Google — welcome!");
    } catch (err) {
      setError(err.message);
    }
  };

  const footer = (
    <>
      Already have an account?{" "}
      <Link to="/login" className="font-semibold text-violet-600 hover:underline dark:text-violet-400">
        Log in
      </Link>
    </>
  );

  // Single-account app: once the owner exists, sign-up is closed
  if (regOpen === false)
    return (
      <AuthLayout title="Sign-up is closed" subtitle="GYM is a personal app and already has its owner." footer={footer}>
        <div className="mt-6 flex items-center gap-3 rounded-2xl bg-zinc-100 p-4 text-sm text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
          <Lock size={18} className="shrink-0" />
          If this is your app, log in with your username, email or Google.
        </div>
        <Link to="/login" className="mt-4 block">
          <Button variant="accent" size="lg" className="w-full">
            Go to log in
          </Button>
        </Link>
      </AuthLayout>
    );

  return (
    <AuthLayout
      title="Create your account"
      subtitle={regOpen === null ? "Connecting… the server may take ~30s to wake up." : "Personal app — sign-up closes after this account."}
      offline={offline}
      error={statusError}
      onRetry={retry}
      footer={footer}
    >
      <GoogleButton onCredential={google} onError={() => setError("Google sign-up was cancelled or failed")} text="signup_with" />

      <form onSubmit={submit} className="mt-6 space-y-3">
        <input className={inputCls} placeholder="Username" value={form.userName} onChange={set("userName")} required autoComplete="username" autoFocus />
        <input className={inputCls} type="email" placeholder="Email" value={form.email} onChange={set("email")} required autoComplete="email" />
        <PasswordInput placeholder="Password (min 6 characters)" value={form.password} onChange={set("password")} required minLength={6} autoComplete="new-password" />
        <PasswordInput placeholder="Confirm password" value={form.confirm} onChange={set("confirm")} required minLength={6} autoComplete="new-password" />
        <ErrorNote error={error} />
        <Button variant="accent" size="lg" className="w-full" disabled={busy || regOpen === null}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
}
