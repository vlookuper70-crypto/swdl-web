"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type RegistrationItem = {
  id: string;
  uid?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  birthDate?: string;
  city?: string;
  email?: string;
  phone?: string;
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
  selectedPlans?: Record<string, string>;
  checkoutTotalPrice?: number;
  membershipCardUrl?: string;
  facePhotoUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
};

const statusLabels: Record<string, string> = {
  profile_created: "Profil utworzony",
  pending_verification: "Oczekuje na weryfikację",
  pending_documents: "Oczekuje na dokumenty",
  waiting_admin_verification: "Oczekuje na administratora",
  documents_uploaded: "Dokumenty przesłane",
  channels_selected: "Wybrano kanały",
  approved: "Zaakceptowany",
  rejected: "Odrzucony",
  blocked: "Zablokowany",
  active: "Aktywny",
  inactive: "Nieaktywny",
};

export default function AdminRegistrationsPage() {
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionUid, setActionUid] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");

  const loadRegistrations = async () => {
    try {
      setLoading(true);
      setMessage("");

      const snapshot = await getDocs(collection(db, "webRegistrations"));

      const rows = snapshot.docs
        .map((item) => ({
          id: item.id,
          ...(item.data() as Omit<RegistrationItem, "id">),
        }))
        .sort((a, b) => {
          const aTime = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bTime = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bTime - aTime;
        });

      setRegistrations(rows);
    } catch (error) {
      console.log("LOAD_WEB_REGISTRATIONS_ERROR", error);
      setMessage("Nie udało się pobrać zgłoszeń. Sprawdź uprawnienia Firestore.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRegistrations();
  }, []);

  const filteredRegistrations = useMemo(() => {
    if (filter === "all") return registrations;

    return registrations.filter((item) => {
      if (filter === "waiting") {
        return (
          item.status === "waiting_admin_verification" ||
          item.status === "profile_created" ||
          item.verificationStatus === "documents_uploaded" ||
          item.accountStatus === "pending_verification" ||
          item.accessStatus === "pending_verification"
        );
      }

      if (filter === "approved") {
        return item.status === "approved" || item.accessStatus === "active";
      }

      if (filter === "rejected") {
        return item.status === "rejected" || item.status === "blocked";
      }

      return true;
    });
  }, [filter, registrations]);

  const updateRegistrationStatus = async (
    item: RegistrationItem,
    nextStatus: "approved" | "rejected" | "blocked"
  ) => {
    const uid = item.uid || item.id;

    if (!uid) {
      setMessage("Brak UID użytkownika. Nie można zaktualizować profilu.");
      return;
    }

    try {
      setActionUid(uid);
      setMessage("");

      const isApproved = nextStatus === "approved";
      const isBlocked = nextStatus === "blocked";

      const registrationPayload = {
        status: nextStatus,
        accountStatus: isApproved ? "approved" : nextStatus,
        accessStatus: isApproved ? "active" : nextStatus,
        verificationStatus: nextStatus,
        verified: isApproved,
        blocked: isBlocked,
        selectedChannels: item.selectedChannels || [],
        selectedCounties: item.selectedCounties || [],
        approvedAt: isApproved ? serverTimestamp() : null,
        rejectedAt: nextStatus === "rejected" ? serverTimestamp() : null,
        blockedAt: isBlocked ? serverTimestamp() : null,
        updatedAt: serverTimestamp(),
      };

      const userPayload = {
        uid,
        firstName: item.firstName || "",
        lastName: item.lastName || "",
        name:
          item.name ||
          `${item.firstName || ""} ${item.lastName || ""}`.trim() ||
          item.email ||
          "Użytkownik SWD-Ł",
        birthDate: item.birthDate || "",
        city: item.city || "",
        email: item.email || "",
        phone: item.phone || "",
        role: "receiver",
        verified: isApproved,
        blocked: isBlocked,
        paid: isApproved,
        paymentConfirmed: isApproved,
        status: isApproved ? "approved" : nextStatus,
        accountStatus: isApproved ? "approved" : nextStatus,
        accessStatus: isApproved ? "active" : nextStatus,
        verificationStatus: nextStatus,
        paymentStatus: isApproved ? "confirmed" : item.paymentStatus || "pending",
        subscriptionStatus: isApproved ? "active" : item.subscriptionStatus || "pending",
        selectedChannels: item.selectedChannels || [],
        selectedCounties: item.selectedCounties || [],
        selectedPlan: item.selectedPlan || "",
        selectedPayment: item.selectedPayment || "",
        selectedPlans: item.selectedPlans || {},
        source: "swdl-web",
        updatedAt: serverTimestamp(),
      };

      await Promise.all([
        setDoc(doc(db, "webRegistrations", item.id), registrationPayload, { merge: true }),
        setDoc(doc(db, "users", uid), userPayload, { merge: true }),
      ]);

      setRegistrations((previous) =>
        previous.map((row) =>
          row.id === item.id
            ? {
                ...row,
                ...registrationPayload,
                status: nextStatus,
                accountStatus: isApproved ? "approved" : nextStatus,
                accessStatus: isApproved ? "active" : nextStatus,
                verificationStatus: nextStatus,
              }
            : row
        )
      );

      setMessage(
        isApproved
          ? "Użytkownik został zatwierdzony i otrzymał dostęp do wybranych kanałów."
          : nextStatus === "rejected"
            ? "Użytkownik został odrzucony."
            : "Użytkownik został zablokowany."
      );
    } catch (error) {
      console.log("UPDATE_REGISTRATION_STATUS_ERROR", error);
      setMessage("Nie udało się zaktualizować zgłoszenia i profilu użytkownika.");
    } finally {
      setActionUid(null);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/admin" className="text-sm font-bold text-emerald-400 hover:text-emerald-300">
              ← Panel administratora
            </Link>

            <h1 className="mt-4 text-3xl font-black md:text-5xl">
              Panel zgłoszeń użytkowników
            </h1>

            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
              Zgłoszenia są pobierane z kolekcji <strong>webRegistrations</strong>. Zatwierdzenie
              aktualizuje równolegle <strong>webRegistrations/{'{uid}'}</strong> oraz{" "}
              <strong>users/{'{uid}'}</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={loadRegistrations}
            className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
          >
            Odśwież zgłoszenia
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {[
            ["all", "Wszystkie"],
            ["waiting", "Do weryfikacji"],
            ["approved", "Zaakceptowane"],
            ["rejected", "Odrzucone / zablokowane"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-2xl border px-4 py-3 text-sm font-black transition ${
                filter === key
                  ? "border-emerald-400 bg-emerald-500 text-slate-950"
                  : "border-slate-700 bg-slate-900 text-white hover:border-emerald-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {message ? (
          <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-4 text-sm font-bold text-slate-200">
            {message}
          </div>
        ) : null}

        <div className="mt-7">
          {loading ? (
            <div className="rounded-[28px] border border-slate-800 bg-slate-900 p-8 text-center text-sm font-black text-slate-300">
              Ładowanie zgłoszeń...
            </div>
          ) : filteredRegistrations.length === 0 ? (
            <div className="rounded-[28px] border border-slate-800 bg-slate-900 p-8 text-center">
              <h2 className="text-2xl font-black">Brak zgłoszeń</h2>
              <p className="mt-2 text-sm text-slate-400">
                W tej kategorii nie ma jeszcze żadnych rejestracji.
              </p>
            </div>
          ) : (
            <div className="grid gap-5">
              {filteredRegistrations.map((item) => {
                const uid = item.uid || item.id;
                const fullName =
                  item.name ||
                  `${item.firstName || ""} ${item.lastName || ""}`.trim() ||
                  "Użytkownik bez nazwy";

                const status = item.status || "unknown";
                const verificationStatus = item.verificationStatus || "unknown";
                const isBusy = actionUid === uid;

                return (
                  <div
                    key={item.id}
                    className="rounded-[28px] border border-slate-800 bg-slate-900 p-5 shadow-2xl"
                  >
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="text-2xl font-black">{fullName}</h2>

                          <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-black text-emerald-300">
                            {statusLabels[status] || status}
                          </span>

                          <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-black text-amber-300">
                            {statusLabels[verificationStatus] || verificationStatus}
                          </span>
                        </div>

                        <div className="mt-4 grid gap-3 text-sm text-slate-300 md:grid-cols-2 xl:grid-cols-3">
                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">E-mail</p>
                            <p className="mt-1 font-bold">{item.email || "-"}</p>
                          </div>

                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">Telefon</p>
                            <p className="mt-1 font-bold">{item.phone || "-"}</p>
                          </div>

                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">Miejscowość</p>
                            <p className="mt-1 font-bold">{item.city || "-"}</p>
                          </div>

                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">Data urodzenia</p>
                            <p className="mt-1 font-bold">{item.birthDate || "-"}</p>
                          </div>

                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">Kwota</p>
                            <p className="mt-1 font-bold">{item.checkoutTotalPrice || 0} zł</p>
                          </div>

                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">UID</p>
                            <p className="mt-1 break-all text-xs font-bold">{uid}</p>
                          </div>
                        </div>

                        <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950 p-4">
                          <p className="text-xs font-black uppercase text-slate-500">Kanały i plany</p>

                          {item.selectedChannels && item.selectedChannels.length > 0 ? (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {item.selectedChannels.map((channelName) => (
                                <span
                                  key={channelName}
                                  className="rounded-full border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-black text-slate-200"
                                >
                                  {channelName}: {item.selectedPlans?.[channelName] || item.selectedPlan || "brak planu"}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-2 text-sm text-slate-400">Brak wybranych kanałów.</p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-3">
                          {item.membershipCardUrl ? (
                            <a
                              href={item.membershipCardUrl}
                              target="_blank"
                              className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-black text-white transition hover:border-emerald-400"
                            >
                              Otwórz legitymację
                            </a>
                          ) : null}

                          {item.facePhotoUrl ? (
                            <a
                              href={item.facePhotoUrl}
                              target="_blank"
                              className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-black text-white transition hover:border-emerald-400"
                            >
                              Otwórz zdjęcie twarzy
                            </a>
                          ) : null}
                        </div>
                      </div>

                      <div className="grid min-w-[220px] gap-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateRegistrationStatus(item, "approved")}
                          className="rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isBusy ? "Zapisywanie..." : "Zaakceptuj"}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateRegistrationStatus(item, "rejected")}
                          className="rounded-2xl border border-amber-500 bg-amber-500/10 px-5 py-3 text-sm font-black text-amber-200 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Odrzuć
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateRegistrationStatus(item, "blocked")}
                          className="rounded-2xl border border-red-500 bg-red-500/10 px-5 py-3 text-sm font-black text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Zablokuj
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
