"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type PlanKey = "trial" | "monthly" | "halfyear" | "yearly";

type UserProfile = {
  uid?: string;
  name?: string;
  email?: string;
  selectedChannels?: string[];
  selectedPlan?: PlanKey;
  selectedPayment?: string;
  checkoutTotalPrice?: number;
  paymentStatus?: string;
  subscriptionStatus?: string;
};

const plans: Array<{
  key: PlanKey;
  label: string;
  period: string;
  price: number;
  note: string;
}> = [
  { key: "trial", label: "DARMOWY", period: "7 dni", price: 0, note: "Jeden powiat, dostęp testowy" },
  { key: "monthly", label: "MIESIĘCZNY", period: "1 miesiąc", price: 5, note: "Cena za jeden powiat" },
  { key: "halfyear", label: "PÓŁROCZNY", period: "6 miesięcy", price: 10, note: "Cena za jeden powiat" },
  { key: "yearly", label: "ROCZNY", period: "12 miesięcy", price: 15, note: "Cena za jeden powiat" },
];

const methods = ["BLIK", "Przelewy24", "Karta płatnicza", "PayPal"];

export default function CheckoutPage() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [selectedPlan, setSelectedPlan] = useState<PlanKey>("trial");
  const [selectedPayment, setSelectedPayment] = useState("BLIK");

  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setChecking(false);
        return;
      }

      try {
        const snapshot = await getDoc(doc(db, "users", currentUser.uid));

        if (snapshot.exists()) {
          const data = snapshot.data() as UserProfile;
          setProfile(data);

          if (data.selectedPlan) setSelectedPlan(data.selectedPlan);
          if (data.selectedPayment) setSelectedPayment(data.selectedPayment);
        }
      } catch (error) {
        console.log("CHECKOUT_PROFILE_LOAD_ERROR", error);
        setMessage("Nie udało się pobrać danych profilu.");
      } finally {
        setChecking(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const selectedPlanData = useMemo(() => {
    return plans.find((plan) => plan.key === selectedPlan) || plans[0];
  }, [selectedPlan]);

  const selectedChannelsCount = profile?.selectedChannels?.length || 0;

  const totalPrice = useMemo(() => {
    if (selectedPlan === "trial") return 0;
    return selectedPlanData.price * Math.max(selectedChannelsCount, 1);
  }, [selectedPlan, selectedPlanData.price, selectedChannelsCount]);

  const confirmCheckout = async () => {
    if (!user) {
      setMessage("Nie jesteś zalogowany.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const payload = {
        selectedPlan,
        selectedPayment,
        checkoutTotalPrice: totalPrice,
        paymentStatus: selectedPlan === "trial" ? "free_trial" : "waiting_admin_payment_confirmation",
        subscriptionStatus: selectedPlan === "trial" ? "trial_waiting_admin_verification" : "payment_waiting_admin_confirmation",
        status: "waiting_admin_verification",
        accountStatus: "waiting_admin_verification",
        accessStatus: "waiting_admin_verification",
        updatedAt: serverTimestamp(),
      };

      await Promise.all([
        setDoc(doc(db, "users", user.uid), payload, { merge: true }),
        setDoc(doc(db, "webRegistrations", user.uid), payload, { merge: true }),
      ]);

      window.location.href = "/dashboard";
    } catch (error) {
      console.log("CHECKOUT_SAVE_ERROR", error);
      setMessage("Nie udało się zapisać wyboru płatności.");
    } finally {
      setSaving(false);
    }
  };

  if (checking) {
    return (
      <main className="swdl-public-page">
        <section className="swdl-simple-hero">
          <p>Plan i płatność</p>
          <h1>Ładowanie danych...</h1>
        </section>
      </main>
    );
  }

  return (
    <main className="swdl-public-page">
      <header className="swdl-header">
        <Link className="swdl-logo" href="/">
          <span className="swdl-logo-mark">▥</span>
          <span>
            <strong>SWD-Ł</strong>
            <small>System Wspomagania Działań Łączności</small>
          </span>
        </Link>

        <nav className="swdl-nav">
          <Link href="/dashboard">Panel</Link>
          <Link href="/status">Pomoc</Link>
          <Link href="/privacy">Polityka Prywatności</Link>
        </nav>
      </header>

      <section className="swdl-checkout-shell">
        <div className="swdl-section-heading">
          <p>Plan i płatność</p>
          <h2>Potwierdź subskrypcję SWD-Ł</h2>
          <span>Wybór zostanie zapisany w Firestore i będzie widoczny w panelu administratora.</span>
        </div>

        {!user ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm font-bold text-red-700">
            Nie jesteś zalogowany. Najpierw utwórz konto.
            <div className="mt-4">
              <Link href="/register" className="swdl-primary-action">
                Przejdź do rejestracji
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mx-auto mb-8 max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
              <strong>Użytkownik:</strong> {profile?.name || profile?.email || user.email}
              <br />
              <strong>Wybrane kanały:</strong>{" "}
              {profile?.selectedChannels && profile.selectedChannels.length > 0
                ? profile.selectedChannels.join(", ")
                : "brak kanałów"}
            </div>

            <div className="swdl-checkout-grid">
              {plans.map((plan) => (
                <article key={plan.key} className={selectedPlan === plan.key ? "selected" : ""}>
                  <small>{plan.label}</small>
                  <h3>{plan.period}</h3>
                  <strong>{plan.price === 0 ? "0 zł" : `${plan.price} zł`}</strong>
                  <p>{plan.note}</p>
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan.key)}
                    className="mt-4 rounded-2xl bg-red-600 px-5 py-3 text-sm font-black text-white transition hover:bg-red-700"
                  >
                    Wybierz plan
                  </button>
                </article>
              ))}
            </div>

            <div className="swdl-payment-methods">
              {methods.map((method) => (
                <button
                  type="button"
                  key={method}
                  onClick={() => setSelectedPayment(method)}
                  className={selectedPayment === method ? "selected" : ""}
                >
                  {method}
                </button>
              ))}
            </div>

            <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <h3 className="text-2xl font-black text-slate-950">Podsumowanie</h3>
              <p className="mt-3 text-sm text-slate-600">
                Plan: <strong>{selectedPlanData.label}</strong> | Metoda:{" "}
                <strong>{selectedPayment}</strong> | Kwota: <strong>{totalPrice} zł</strong>
              </p>

              {message ? (
                <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
                  {message}
                </div>
              ) : null}

              <button
                type="button"
                disabled={saving}
                onClick={confirmCheckout}
                className="mt-5 rounded-2xl bg-red-600 px-7 py-4 text-sm font-black text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Zapisywanie..." : "Zapisz wybór i przejdź do panelu"}
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
