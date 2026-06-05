"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { collection, doc, getDocs, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type ChannelItem = {
  id: string;
  name: string;
  county?: string;
  description?: string;
  icon?: string;
  active?: boolean;
  order?: number;
};

type PlanItem = {
  key: "trial" | "monthly" | "halfyear" | "yearly";
  label: string;
  period: string;
  price: number;
  note: string;
};

const plans: PlanItem[] = [
  { key: "trial", label: "DARMOWY", period: "7 dni", price: 0, note: "Tylko jeden powiat" },
  { key: "monthly", label: "MIESIĘCZNY", period: "1 miesiąc", price: 5, note: "Cena za jeden powiat" },
  { key: "halfyear", label: "PÓŁROCZNY", period: "6 miesięcy", price: 10, note: "Cena za jeden powiat" },
  { key: "yearly", label: "ROCZNY", period: "12 miesięcy", price: 15, note: "Cena za jeden powiat" },
];

const paymentMethods = ["BLIK", "Przelewy24", "Karta płatnicza", "PayPal"];

export default function RegisterPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(true);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<PlanItem["key"]>("trial");
  const [selectedPayment, setSelectedPayment] = useState("BLIK");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadChannels = async () => {
      try {
        setLoadingChannels(true);

        const snapshot = await getDocs(collection(db, "channels"));

        const rows = snapshot.docs
          .map((item) => ({
            id: item.id,
            ...(item.data() as Omit<ChannelItem, "id">),
          }))
          .filter((channel) => channel.active !== false)
          .sort((a, b) => {
            const orderA = typeof a.order === "number" ? a.order : 999;
            const orderB = typeof b.order === "number" ? b.order : 999;

            if (orderA !== orderB) return orderA - orderB;
            return (a.name || "").localeCompare(b.name || "", "pl");
          });

        setChannels(rows);

        if (rows.length > 0) {
          setSelectedChannelIds([rows[0].id]);
        }
      } catch (error) {
        console.log("REGISTER_CHANNELS_LOAD_ERROR", error);
        setMessage("Nie udało się pobrać kanałów. Spróbuj odświeżyć stronę.");
      } finally {
        setLoadingChannels(false);
      }
    };

    loadChannels();
  }, []);

  const selectedPlanData = useMemo(() => {
    return plans.find((plan) => plan.key === selectedPlan) || plans[0];
  }, [selectedPlan]);

  const selectedChannels = useMemo(() => {
    return channels.filter((channel) => selectedChannelIds.includes(channel.id));
  }, [channels, selectedChannelIds]);

  const checkoutTotalPrice = useMemo(() => {
    if (selectedPlan === "trial") return 0;
    return selectedPlanData.price * selectedChannels.length;
  }, [selectedPlan, selectedPlanData.price, selectedChannels.length]);

  const toggleChannel = (channelId: string) => {
    setSelectedChannelIds((previous) => {
      if (previous.includes(channelId)) {
        return previous.length === 1 ? previous : previous.filter((item) => item !== channelId);
      }

      if (selectedPlan === "trial") {
        return [channelId];
      }

      return [...previous, channelId];
    });
  };

  const handlePlanChange = (planKey: PlanItem["key"]) => {
    setSelectedPlan(planKey);

    if (planKey === "trial" && selectedChannelIds.length > 1) {
      setSelectedChannelIds([selectedChannelIds[0]]);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (!firstName.trim() || !lastName.trim() || !birthDate || !city.trim() || !email.trim() || !phone.trim() || !password) {
      setMessage("Uzupełnij wszystkie pola formularza.");
      return;
    }

    if (password.length < 6) {
      setMessage("Hasło musi mieć minimum 6 znaków.");
      return;
    }

    if (!acceptedPrivacy) {
      setMessage("Zaakceptuj regulamin oraz politykę prywatności.");
      return;
    }

    if (selectedChannels.length === 0) {
      setMessage("Wybierz przynajmniej jeden kanał.");
      return;
    }

    if (selectedPlan === "trial" && selectedChannels.length > 1) {
      setMessage("Plan darmowy 7 dni może obejmować tylko jeden powiat.");
      return;
    }

    try {
      setLoading(true);

      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);

      const selectedChannelNames = selectedChannels.map((channel) => channel.name);
      const selectedCounties = selectedChannels.map((channel) => channel.county || channel.name);

      const selectedPlans = selectedChannels.reduce((accumulator: Record<string, string>, channel) => {
        accumulator[channel.name] = selectedPlan;
        return accumulator;
      }, {});

      const userProfileData = {
        uid: credential.user.uid,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        birthDate,
        city: city.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role: "receiver",
        verified: false,
        blocked: false,
        paid: false,
        paymentConfirmed: false,
        status: "profile_created",
        accountStatus: "pending_verification",
        accessStatus: "pending_verification",
        verificationStatus: "pending_documents",
        paymentStatus: selectedPlan === "trial" ? "free_trial_selected" : "payment_not_started",
        subscriptionStatus: selectedPlan === "trial" ? "trial_pending_verification" : "inactive",
        selectedChannels: selectedChannelNames,
        selectedChannelIds,
        selectedCounties,
        selectedPlan,
        selectedPayment,
        selectedPlans,
        checkoutTotalPrice,
        acceptedPrivacy: true,
        source: "swdl-web",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await Promise.all([
        setDoc(doc(db, "webRegistrations", credential.user.uid), userProfileData),
        setDoc(doc(db, "users", credential.user.uid), userProfileData, { merge: true }),
      ]);

      window.location.href = "/verify";
    } catch (error: any) {
      console.log("REGISTER_PROFILE_ERROR", error);

      if (error?.code === "auth/email-already-in-use") {
        setMessage("Ten adres e-mail jest już zarejestrowany.");
      } else if (error?.code === "auth/invalid-email") {
        setMessage("Podany adres e-mail jest nieprawidłowy.");
      } else if (error?.code === "auth/operation-not-allowed") {
        setMessage("Logowanie e-mail/hasło nie jest włączone w Firebase Authentication.");
      } else if (error?.code === "permission-denied") {
        setMessage("Brak uprawnień Firestore do zapisu profilu. Sprawdź reguły Firestore.");
      } else {
        setMessage(`Nie udało się utworzyć profilu: ${error?.code || error?.message || "nieznany błąd"}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="swdl-register-page">
      <header className="swdl-header">
        <Link className="swdl-logo" href="/">
          <span className="swdl-logo-mark">▥</span>
          <span>
            <strong>SWD-Ł</strong>
            <small>System Wspomagania Działań Łączności</small>
          </span>
        </Link>

        <nav className="swdl-nav">
          <Link href="/">Strona główna</Link>
          <Link href="/channels">Kanały</Link>
          <Link href="/status">Pomoc</Link>
          <Link href="/privacy">Polityka Prywatności</Link>
        </nav>
      </header>

      <section className="swdl-register-shell">
        <div className="swdl-register-steps">
          <div className="active">
            <span>1</span>
            <strong>Dane</strong>
            <small>Uzupełnij swoje dane</small>
          </div>

          <div>
            <span>2</span>
            <strong>Weryfikacja</strong>
            <small>Prześlij dokumenty</small>
          </div>

          <div>
            <span>3</span>
            <strong>Plan i subskrypcja</strong>
            <small>Potwierdź dostęp</small>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="swdl-register-grid">
          <section className="swdl-register-card swdl-register-card-active">
            <div className="swdl-register-card-heading">
              <span>👤</span>
              <div>
                <p>ETAP I: DANE</p>
                <h1>Uzupełnij dane konta</h1>
              </div>
            </div>

            <div className="swdl-form-grid">
              <label>
                Imię
                <input value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Wpisz swoje imię" />
              </label>

              <label>
                Nazwisko
                <input value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Wpisz swoje nazwisko" />
              </label>

              <label>
                Data urodzenia
                <input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} />
              </label>

              <label>
                Miejsce zamieszkania
                <input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Wpisz miejscowość" />
              </label>

              <label>
                E-mail
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Wpisz adres e-mail" />
              </label>

              <label>
                Numer telefonu
                <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+48 000 000 000" />
              </label>

              <label className="swdl-form-full">
                Hasło
                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Minimum 6 znaków" />
              </label>
            </div>

            <div className="swdl-register-info swdl-register-info-blue">
              Po rejestracji konto trafi do panelu administratora i będzie oczekiwało na weryfikację.
            </div>

            <label className="swdl-register-accept">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(event) => setAcceptedPrivacy(event.target.checked)}
              />
              <span>
                Akceptuję <Link href="/privacy">politykę prywatności</Link> oraz <Link href="/terms">regulamin</Link>.
              </span>
            </label>
          </section>

          <section className="swdl-register-card">
            <div className="swdl-register-card-heading">
              <span>📡</span>
              <div>
                <p>ETAP II: KANAŁY</p>
                <h2>Wybierz powiaty</h2>
              </div>
            </div>

            <div className="swdl-register-section-title">Aktywne kanały z Firestore</div>

            {loadingChannels ? (
              <div className="swdl-register-info">Ładowanie kanałów...</div>
            ) : channels.length === 0 ? (
              <div className="swdl-register-warning">
                Brak aktywnych kanałów. Administrator musi dodać kanały w panelu admina.
              </div>
            ) : (
              <div className="swdl-county-grid">
                {channels.map((channel) => (
                  <button
                    type="button"
                    key={channel.id}
                    onClick={() => toggleChannel(channel.id)}
                    className={selectedChannelIds.includes(channel.id) ? "selected" : ""}
                  >
                    <span>{selectedChannelIds.includes(channel.id) ? "✓" : "+"}</span>
                    {channel.county || channel.name}
                  </button>
                ))}
              </div>
            )}

            <div className="swdl-register-info swdl-register-info-blue">
              Plan darmowy pozwala wybrać jeden powiat. Płatne plany mogą obejmować więcej kanałów.
            </div>
          </section>

          <section className="swdl-register-card">
            <div className="swdl-register-card-heading">
              <span>💳</span>
              <div>
                <p>ETAP III: PLAN I PŁATNOŚĆ</p>
                <h2>Wybierz dostęp</h2>
              </div>
            </div>

            <div className="swdl-register-section-title">Plan subskrypcji</div>

            <div className="swdl-plan-grid">
              {plans.map((plan) => (
                <button
                  type="button"
                  key={plan.key}
                  onClick={() => handlePlanChange(plan.key)}
                  className={selectedPlan === plan.key ? "selected" : ""}
                >
                  <small>{plan.label}</small>
                  <strong>{plan.period}</strong>
                  <span>{plan.price === 0 ? "0 zł" : `${plan.price} zł`}</span>
                  <em>{plan.note}</em>
                </button>
              ))}
            </div>

            <div className="swdl-register-section-title">Metoda płatności</div>

            <div className="swdl-payment-grid">
              {paymentMethods.map((method) => (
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

            <div className="swdl-register-warning">
              Podsumowanie: {selectedChannels.length} kanał/y × {selectedPlanData.price} zł ={" "}
              <strong>{checkoutTotalPrice} zł</strong>. Płatność zostanie potwierdzona po etapie checkout.
            </div>
          </section>

          {message ? <div className="swdl-register-message">{message}</div> : null}

          <div className="swdl-register-actions">
            <Link href="/" className="swdl-register-back">← Wstecz</Link>

            <button disabled={loading || loadingChannels} className="swdl-register-submit">
              {loading ? "Tworzenie profilu..." : "Utwórz konto i przejdź do weryfikacji →"}
            </button>
          </div>
        </form>
      </section>

      <footer className="swdl-footer">
        <strong>SWD-Ł</strong>
        <span>© 2026 System Wspomagania Działań Łączności. Wszelkie prawa zastrzeżone.</span>
      </footer>
    </main>
  );
}
