import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Toaster } from "sonner";
import { StoreProvider } from "./lib/store";
import { useStore } from "./lib/storeContext";
import Layout from "./components/Layout";
import { Spinner } from "./components/ui";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Day from "./pages/Day";
import Library from "./pages/Library";
import Plan from "./pages/Plan";
import Weight from "./pages/Weight";
import Profile from "./pages/Profile";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

function Routed() {
  const { user, booting } = useStore();
  if (booting) return <Spinner label="Waking up the server…" />;
  if (!user)
    return (
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="day/:date" element={<Day />} />
        <Route path="plan" element={<Plan />} />
        <Route path="library" element={<Library />} />
        <Route path="weight" element={<Weight />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  const app = (
    <BrowserRouter>
      <StoreProvider>
        <Routed />
        <Toaster position="top-center" richColors closeButton theme="system" toastOptions={{ className: "!rounded-2xl" }} />
      </StoreProvider>
    </BrowserRouter>
  );
  return GOOGLE_CLIENT_ID ? <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{app}</GoogleOAuthProvider> : app;
}
