import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

// Asks the server whether the single account exists yet.
// Returns { regOpen: true|false|null (loading), offline, error, retry }
export function useAuthStatus() {
  const [state, setState] = useState({ regOpen: null, offline: false, error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    api("/auth/status")
      .then((d) => setState({ regOpen: d.registrationOpen, offline: false, error: "" }))
      .catch((e) => setState({ regOpen: null, offline: true, error: e.message }));
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
