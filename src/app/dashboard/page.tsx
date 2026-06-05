"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from "firebase/auth";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type UserProfile = {
  uid?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  role?: string;
  verified?: boolean;
  blocked?: boolean;
  paid?: boolean;
  paymentConfirmed?: boolean;
  status?: string;
  accountStatus?: string;
  accessStatus?: string;
  verificationStatus?: string;
  paymentStatus?: string;
  subscriptionStatus?: string;
  selectedChannels?: string[];
  selectedCounties?: string[];
  selectedPlan?: string;
  selectedPayment?: string;
  checkoutTotalPrice?: number;
};

type ChannelItem = {
  id: string;
  name: string;
  county?: string;
  description?: string;
  icon?: string;
  active?: boolean;
  order?: number;
};

type AdminMessage = {
  id: string;
  title?: string;
  body?: string;
  active?: boolean;
  targetAll?: boolean;
  targetChannels?: string[];
  priority?: "normal" | "important" | "urgent";
  createdAt?: any;
};

function statusLabel(value?: string) {
  const labels: Record<string, string> = {
    profile_created: "Profil utworzony",
    pending_documents: "Oczekuje na dokumenty",
    documents_uploaded: "Dokumenty przesłane",
    waiting_admin_verification: "Oczekuje na administratora",
    pending_verification: "Oczekuje na weryfikację",
    approved: "Zaakceptowany",
    active: "Aktywny",
    rejected: "Odrzucony",
    blocked: "Zablokowany",
    free_trial: "Okres próbny",
    payment_not_started: "Płatność nierozpoczęta",
    waiting_admin_payment_confirmation: "Płatność do potwierdzenia",
    payment_waiting_admin_confirmation: "Płatność do potwierdzenia",
  };

  return labels[value || ""] || value || "-";
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [adminMessages, setAdminMessages] = useState<AdminMessage[]>([]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [authChecking, setAuthChecking] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [message, setMessage] = useState("");

  const selectedChannelNames = useMemo(() => {
    return profile?.selectedChannels || [];
  }, [profile]);

  const userChannels = useMemo(() => {
    if (selectedChannelNames.length === 0) return [];

    return channels.filter((channel) => {
      return (
        selectedChannelNames.includes(channel.name) ||
        selectedChannelNames.includes(channel.county || "") ||
        selectedChannelNames.includes(channel.id)
      );
    });
  }, [channels, selectedChannelNames]);

  const visibleMessages = useMemo(() => {
    return adminMessages
      .filter((item) => item.active !== false)
      .filter((item) => {
        if (item.targetAll) return true;

        const targets = item.targetChannels || [];
        return targets.some((target) => selectedChannelNames.includes(target));
      })
      .sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime;
      });
  }, [adminMessages, selectedChannelNames]);

  const loadUserData = async (currentUser: User) => {
    try {
      setLoadingProfile(true);
      setMessage("");

      const [profileSnapshot, channelsSnapshot, messagesSnapshot] = await Promise.all([
        getDoc(doc(db, "users", currentUser.uid)),
        getDocs(collection(db, "channels")),
        getDocs(collection(db, "adminTextMessages")),
      ]);

      if (profileSnapshot.exists()) {
        setProfile({
          uid: profileSnapshot.id,
          ...(profileSnapshot.data() as UserProfile),
        });
      } else {
        setProfile(null);
        setMessage("Nie znaleziono profilu użytkownika w kolekcji users.");
      }

      setChannels(
        channelsSnapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<ChannelItem, "id">),
        }))
      );

      setAdminMessages(
        messagesSnapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<AdminMessage, "id">),
        }))
      );
    } catch (error) {
      console.log("DASHBOARD_LOAD_ERROR", error);
      setMessage("Nie udało się pobrać danych użytkownika.");
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthChecking(false);

      if (currentUser) {
        await loadUserData(currentUser);
      } else {
        setProfile(null);
        setChannels([]);
        setAdminMessages([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setMessage("Podaj e-mail i hasło.");
      return;
    }

    try {
      setLoggingIn(true);
      setMessage("");
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      console.log("DASHBOARD_LOGIN_ERROR", error);
      setMessage("Nie udało się zalogować. Sprawdź dane logowania.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const fullName =
    profile?.name ||
    `${profile?.firstName || ""} ${profile?.lastName || ""}`.trim() ||
    user?.email ||
    "Użytkownik SWD-Ł";

  const isActive =
    profile?.blocked !== true &&
    profile?.verified === true &&
    (profile?.accessStatus === "active" || profile?.status === "approved");

  if (authChecking) {
    return (
      <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
        <div className="mx-auto max-w-xl rounded-[32px] border border-slate-800 bg-slate-900 p-8 text-center">
          <h1 className="text-2xl font-black">Sprawdzanie sesji...</h1>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
        <div className="mx-auto max-w-xl rounded-[32px] border border-slate-800 bg-slate-900 p-6 shadow-2xl md:p-8">
          <Link href="/" className="text-sm font-bold text-emerald-400 hover:text-emerald-300">
            ← Strona główna
          </Link>

          <p className="mt-6 text-sm font-black uppercase tracking-[0.25em] text-emerald-400">
            Panel użytkownika
          </p>

          <h1 className="mt-3 text-3xl font-black">Logowanie</h1>

          <p className="mt-3 text-sm leading-7 text-slate-300">
            Zaloguj się kontem utworzonym podczas rejestracji na stronie SWD-Ł.
          </p>

          <div className="mt-7 grid gap-4">
            <label className="grid gap-2 text-sm font-bold">
              E-mail
              <input
                type="email"
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="twoj@email.pl"
              />
            </label>

            <label className="grid gap-2 text-sm font-bold">
              Hasło
              <input
                type="password"
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Hasło"
              />
            </label>

            {message ? (
              <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 text-sm font-bold text-slate-200">
                {message}
              </div>
            ) : null}

            <button
              type="button"
              disabled={loggingIn}
              onClick={handleLogin}
              className="rounded-2xl bg-emerald-500 px-5 py-4 text-sm font-black text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingIn ? "Logowanie..." : "Zaloguj"}
            </button>

            <Link
              href="/register"
              className="rounded-2xl border border-slate-700 px-5 py-4 text-center text-sm font-black text-white transition hover:border-emerald-400"
            >
              Nie mam konta — rejestracja
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/" className="text-sm font-bold text-emerald-400 hover:text-emerald-300">
              ← Strona główna
            </Link>

            <h1 className="mt-4 text-3xl font-black md:text-5xl">
              Panel użytkownika
            </h1>

            <p className="mt-3 text-sm leading-7 text-slate-300">
              Dane profilu, kanały i komunikaty są pobierane z Firestore.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => loadUserData(user)}
              className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
            >
              Odśwież
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-red-400 hover:text-red-200"
            >
              Wyloguj
            </button>
          </div>
        </div>

        {message ? (
          <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-4 text-sm font-bold text-slate-200">
            {message}
          </div>
        ) : null}

        {loadingProfile ? (
          <div className="mt-7 rounded-[28px] border border-slate-800 bg-slate-900 p-8 text-center text-sm font-black text-slate-300">
            Ładowanie danych użytkownika...
          </div>
        ) : (
          <>
            <section className="mt-7 grid gap-5 md:grid-cols-3">
              <article className="rounded-[28px] border border-slate-800 bg-slate-900 p-6 shadow-2xl md:col-span-2">
                <p className="text-sm font-black uppercase tracking-[0.25em] text-emerald-400">
                  Profil
                </p>

                <h2 className="mt-3 text-3xl font-black">{fullName}</h2>
                <p className="mt-2 text-sm text-slate-400">{profile?.email || user.email}</p>

                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-xs font-black uppercase text-slate-500">Telefon</p>
                    <p className="mt-1 font-bold">{profile?.phone || "-"}</p>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-xs font-black uppercase text-slate-500">Miejscowość</p>
                    <p className="mt-1 font-bold">{profile?.city || "-"}</p>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-xs font-black uppercase text-slate-500">Plan</p>
                    <p className="mt-1 font-bold">{profile?.selectedPlan || "-"}</p>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-xs font-black uppercase text-slate-500">Kwota</p>
                    <p className="mt-1 font-bold">{profile?.checkoutTotalPrice ?? 0} zł</p>
                  </div>
                </div>
              </article>

              <article
                className={`rounded-[28px] border p-6 shadow-2xl ${
                  isActive
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-amber-500/40 bg-amber-500/10"
                }`}
              >
                <p className="text-sm font-black uppercase tracking-[0.25em]">
                  Status konta
                </p>

                <h2 className="mt-3 text-3xl font-black">
                  {isActive ? "Aktywne" : "Oczekuje"}
                </h2>

                <p className="mt-3 text-sm leading-7">
                  Weryfikacja: {statusLabel(profile?.verificationStatus)}
                  <br />
                  Dostęp: {statusLabel(profile?.accessStatus)}
                  <br />
                  Płatność: {statusLabel(profile?.paymentStatus)}
                  <br />
                  Subskrypcja: {statusLabel(profile?.subscriptionStatus)}
                </p>
              </article>
            </section>

            <section className="mt-7 rounded-[28px] border border-slate-800 bg-slate-900 p-6 shadow-2xl">
              <h2 className="text-2xl font-black">Komunikaty administratora</h2>

              {visibleMessages.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-slate-800 bg-slate-950 p-5 text-sm text-slate-400">
                  Brak aktywnych komunikatów.
                </p>
              ) : (
                <div className="mt-4 grid gap-4">
                  {visibleMessages.map((item) => (
                    <article
                      key={item.id}
                      className={`rounded-2xl border p-5 ${
                        item.priority === "urgent"
                          ? "border-red-500/50 bg-red-500/10"
                          : item.priority === "important"
                            ? "border-amber-500/50 bg-amber-500/10"
                            : "border-slate-800 bg-slate-950"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-xl font-black">{item.title}</h3>
                        <span className="rounded-full border border-slate-700 px-3 py-1 text-xs font-black text-slate-300">
                          {item.priority || "normal"}
                        </span>
                      </div>

                      <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-300">
                        {item.body}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-7 rounded-[28px] border border-slate-800 bg-slate-900 p-6 shadow-2xl">
              <h2 className="text-2xl font-black">Twoje kanały</h2>

              {selectedChannelNames.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-slate-800 bg-slate-950 p-5 text-sm text-slate-400">
                  Nie masz jeszcze przypisanych kanałów. Administrator przypisze je po zatwierdzeniu zgłoszenia.
                </p>
              ) : userChannels.length === 0 ? (
                <div className="mt-4 grid gap-3">
                  {selectedChannelNames.map((name) => (
                    <div key={name} className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
                      <h3 className="text-xl font-black">{name}</h3>
                      <p className="mt-2 text-sm text-slate-400">
                        Kanał jest przypisany w profilu, ale nie znaleziono zgodnego aktywnego dokumentu w kolekcji channels.
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {userChannels.map((channel) => (
                    <article
                      key={channel.id}
                      className="rounded-2xl border border-slate-800 bg-slate-950 p-5"
                    >
                      <div className="text-3xl">{channel.icon || "📡"}</div>
                      <h3 className="mt-3 text-xl font-black">{channel.name}</h3>
                      <p className="mt-1 text-sm font-bold text-slate-300">
                        Powiat: {channel.county || "-"}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {channel.description || "Brak opisu kanału."}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
