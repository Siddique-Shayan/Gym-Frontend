import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/storeContext";
import { useAuthStatus } from "../lib/useAuthStatus";
import { inputCls } from "../lib/cx";
import { Button, ErrorNote, PasswordInput } from "../components/ui";
import AuthLayout, { GoogleButton } from "../components/AuthLayout";

export default function Login() {
  const { authenticate } = useStore();
  const { regOpen, offline, error: statusError, retry } = useAuthStatus();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      authenticate(await api("/auth/login", { method: "POST", body: form }));
      toast.success("Welcome back!");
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
      toast.success("Signed in with Google");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle={regOpen === null ? "Connecting… the server may take ~30s to wake up." : "Log in to continue your training."}
      offline={offline}
      error={statusError}
      onRetry={retry}
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/signup" className="font-semibold text-violet-600 hover:underline dark:text-violet-400">
            Sign up
          </Link>
        </>
      }
    >
      {regOpen && (
        <Link
          to="/signup"
          className="mt-6 flex items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-3 text-sm text-violet-800 transition hover:bg-violet-50 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-200"
        >
          <Sparkles size={18} className="shrink-0" />
          <span>
            No account exists yet. <b className="font-semibold">Create yours →</b>
          </span>
        </Link>
      )}

      <GoogleButton onCredential={google} onError={() => setError("Google sign-in was cancelled or failed")} text="signin_with" />

      <form onSubmit={submit} className="mt-6 space-y-3">
        <input className={inputCls} placeholder="Username or email" value={form.identifier} onChange={set("identifier")} required autoComplete="username" autoFocus />
        <PasswordInput placeholder="Password" value={form.password} onChange={set("password")} required minLength={6} autoComplete="current-password" />
        <ErrorNote error={error} />
        <Button variant="accent" size="lg" className="w-full" disabled={busy || regOpen === null}>
          {busy ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </AuthLayout>
  );
}
