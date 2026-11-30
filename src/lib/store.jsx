import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, getToken, setToken, setUnauthorizedHandler } from "./api";
import { StoreCtx } from "./storeContext";

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!getToken());
  const [exercises, setExercises] = useState([]);
  const [cardioTypes, setCardioTypes] = useState([]);
  const [plan, setPlan] = useState(null);
  // Rest timer: { endsAt, total } or null
  const [rest, setRest] = useState(null);

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
    setRest(null);
  }, []);

  useEffect(
    () =>
      setUnauthorizedHandler(() => {
        clearSession();
        toast.error("Session expired, please log in again");
      }),
    [clearSession]
  );

  const loadData = useCallback(async () => {
    const [ex, p] = await Promise.all([api("/exercises"), api("/plan")]);
    setExercises(ex.exercises);
    setCardioTypes(ex.cardioTypes);
    setPlan(p);
  }, []);

  // Restore session from a stored token
  useEffect(() => {
    if (!getToken()) return;
    api("/auth/me")
      .then((d) => {
        setUser(d.user);
        loadData().catch(() => {});
      })
      .catch(() => setToken(null))
      .finally(() => setBooting(false));
  }, [loadData]);

  const authenticate = useCallback(
    (data) => {
      setToken(data.accessToken);
      setUser(data.user);
      loadData().catch(() => {});
    },
    [loadData]
  );

  // Server-side logout revokes the token everywhere; clear locally even if the call fails
  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* offline — still clear locally */
    }
    clearSession();
    toast.success("Logged out");
  }, [clearSession]);

  const exerciseMap = useMemo(() => Object.fromEntries(exercises.map((e) => [e.id, e])), [exercises]);

  const savePlan = useCallback(async (next) => {
    const p = await api("/plan", { method: "PUT", body: next });
    setPlan(p);
    return p;
  }, []);

  const startRest = useCallback(
    (seconds) => {
      const s = seconds || user?.restSeconds || 90;
      setRest({ endsAt: Date.now() + s * 1000, total: s });
    },
    [user]
  );

  const value = {
    user, setUser, booting, authenticate, logout,
    exercises, exerciseMap, cardioTypes, plan,
    reloadExercises: loadData, savePlan,
    rest, setRest, startRest,
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
