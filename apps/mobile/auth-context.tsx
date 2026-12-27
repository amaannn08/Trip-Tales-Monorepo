import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { auth } from "./api";

type AuthState = {
  uid: string;
  email: string;
  ready: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  uid: "",
  email: "",
  ready: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState("");
  const [email, setEmail] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setUid(data.session?.user.id ?? "");
        setEmail(data.session?.user.email ?? "");
        setReady(true);
      })
      .catch(() => {
        if (mounted) setReady(true);
      });

    const { data } = auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUid(session?.user.id ?? "");
      setEmail(session?.user.email ?? "");
      setReady(true);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    await auth.signOut({ scope: "local" });
  }

  return (
    <AuthContext.Provider value={{ uid, email, ready, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
