"use client";

import { ReactNode, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type AdminProfile = {
  uid?: string;
  email?: string;
  role?: string;
  blocked?: boolean;
  verified?: boolean;
};

export default function AdminGuard({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [roleChecking, setRoleChecking] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const loadAdminProfile = async (currentUser: User) => {
    try {
      setRoleChecking(true);
      setMessage("");

      const profileRef = doc(db, "users", currentUser.uid);
      const profileSnapshot = await getDoc(profileRef);

      if (!profileSnapshot.exists()) {
        setAdminProfile(null);
        setMessage("Konto istnieje w Firebase Auth, ale nie ma profilu w kolekcji users.");
        return;
      }

      setAdminProfile({
        uid: profileSnapshot.id,
        ...(profileSnapshot.data() as AdminProfile),
      });
    } catch (error) {
      console.log("ADMIN_PROFILE_LOAD_ERROR", error);
      setAdminProfile(null);
      setMessage("Nie udało się sprawdzić roli administratora w Firestore.");
    } finally {
      setRoleChecking(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAdminProfile(null);
      setAuthChecking(false);

      if (currentUser) {
        await loadAdminProfile(currentUser);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setMessage("");

    if (!email.trim() || !password) {
      setMessage("Podaj e-mail i hasło administratora.");
      return;
    }

    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      console.log("ADMIN_LOGIN_ERROR", error);
      setMessage("Nie udało się zalogować. Sprawdź dane administratora.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setAdminProfile(null);
  };

  const isAdmin = adminProfile?.role === "admin" && adminProfile?.blocked !== true;

  if (authChecking || roleChecking) {
    return (
      <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
        <div className="mx-auto max-w-xl rounded-[32px] border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl">
          <h1 className="text-2xl font-black">Sprawdzanie dostępu...</h1>
          <p className="mt-3 text-sm text-slate-400">
            Trwa weryfikacja sesji oraz roli administratora w Firestore.
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
        <div className="mx-auto max-w-xl rounded-[32px] border border-slate-800 bg-slate-900 p-6 shadow-2xl md:p-8">
          <p className="text-sm font-black uppercase tracking-[0.25em] text-emerald-400">
            Panel administratora
          </p>

          <h1 className="mt-3 text-3xl font-black">Logowanie admina</h1>

          <p className="mt-3 text-sm leading-7 text-slate-300">
            Dostęp wymaga konta, które w Firestore w kolekcji <strong>users</strong> ma pole:
            <strong> role: "admin"</strong>.
          </p>

          <div className="mt-7 grid gap-4">
            <label className="grid gap-2 text-sm font-bold">
              E-mail administratora
              <input
                type="email"
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@email.pl"
              />
            </label>

            <label className="grid gap-2 text-sm font-bold">
              Hasło
              <input
                type="password"
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Hasło administratora"
              />
            </label>

            {message ? (
              <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 text-sm font-bold text-slate-200">
                {message}
              </div>
            ) : null}

            <button
              type="button"
              disabled={loading}
              onClick={handleLogin}
              className="rounded-2xl bg-emerald-500 px-5 py-4 text-sm font-black text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logowanie..." : "Zaloguj do panelu"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
        <div className="mx-auto max-w-xl rounded-[32px] border border-red-500/40 bg-red-500/10 p-6 shadow-2xl md:p-8">
          <p className="text-sm font-black uppercase tracking-[0.25em] text-red-300">
            Brak dostępu
          </p>

          <h1 className="mt-3 text-3xl font-black">To konto nie jest administratorem</h1>

          <p className="mt-3 text-sm leading-7 text-red-100">
            Zalogowano jako: {user.email}. W dokumencie users/{user.uid} pole role musi mieć wartość
            admin.
          </p>

          {message ? (
            <p className="mt-4 rounded-2xl border border-red-400/40 bg-red-950/40 p-4 text-sm font-bold text-red-100">
              {message}
            </p>
          ) : null}

          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 rounded-2xl border border-red-400 px-5 py-3 text-sm font-black text-red-100 transition hover:bg-red-500/20"
          >
            Wyloguj
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      <div className="bg-slate-950 px-5 pt-4 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm md:flex-row md:items-center md:justify-between">
          <div>
            <span className="font-black text-emerald-400">Admin:</span>{" "}
            <span className="text-slate-300">{user.email}</span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-black text-white transition hover:border-red-400 hover:text-red-200"
          >
            Wyloguj admina
          </button>
        </div>
      </div>

      {children}
    </>
  );
}
