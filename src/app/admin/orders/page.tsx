"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type OrderItem = {
  id: string;
  uid?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  selectedChannels?: string[];
  selectedPlans?: Record<string, string>;
  checkoutTotalPrice?: number;
  paymentStatus?: string;
  status?: string;
  verificationStatus?: string;
  createdAt?: any;
  updatedAt?: any;
};

const planLabels: Record<string, string> = {
  month: "Miesiąc",
  sixMonths: "6 miesięcy",
  year: "Rok",
};

const paymentLabels: Record<string, string> = {
  pending: "Oczekuje",
  paid: "Opłacone",
  cancelled: "Anulowane",
  refunded: "Zwrócone",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");

  const loadOrders = async () => {
    try {
      setLoading(true);
      setMessage("");

      const registrationsQuery = query(
        collection(db, "webRegistrations"),
        orderBy("createdAt", "desc")
      );

      const snapshot = await getDocs(registrationsQuery);

      const rows = snapshot.docs
        .map((item) => ({
          id: item.id,
          ...(item.data() as any),
        }))
        .filter((item: OrderItem) => {
          return item.selectedChannels && item.selectedChannels.length > 0;
        });

      setOrders(rows);
    } catch (error) {
      console.log("LOAD_ADMIN_ORDERS_ERROR", error);
      setMessage("Nie udało się pobrać zamówień. Sprawdź uprawnienia Firestore.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    if (filter === "all") return orders;

    return orders.filter((item) => {
      const paymentStatus = item.paymentStatus || "pending";
      return paymentStatus === filter;
    });
  }, [filter, orders]);

  const updatePaymentStatus = async (
    orderId: string,
    nextStatus: "pending" | "paid" | "cancelled" | "refunded"
  ) => {
    try {
      setMessage("");

      await updateDoc(doc(db, "webRegistrations", orderId), {
        paymentStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });

      setOrders((previous) =>
        previous.map((item) =>
          item.id === orderId ? { ...item, paymentStatus: nextStatus } : item
        )
      );

      setMessage("Status płatności został zaktualizowany.");
    } catch (error) {
      console.log("UPDATE_PAYMENT_STATUS_ERROR", error);
      setMessage("Nie udało się zaktualizować statusu płatności.");
    }
  };

  const totalValue = filteredOrders.reduce(
    (sum, item) => sum + Number(item.checkoutTotalPrice || 0),
    0
  );

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/" className="text-sm font-bold text-emerald-400 hover:text-emerald-300">
              ← Strona główna
            </Link>

            <h1 className="mt-4 text-3xl font-black md:text-5xl">
              Zamówienia i płatności
            </h1>

            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
              Lista użytkowników, którzy wybrali kanały i plany. Administrator może ręcznie oznaczyć
              płatność jako opłaconą, oczekującą, anulowaną lub zwróconą.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/registrations"
              className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
            >
              Zgłoszenia
            </Link>

            <Link
              href="/admin/channels"
              className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
            >
              Kanały
            </Link>

            <button
              type="button"
              onClick={loadOrders}
              className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
            >
              Odśwież
            </button>
          </div>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-3">
          <div className="rounded-[26px] border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">
              Liczba zamówień
            </p>
            <p className="mt-2 text-4xl font-black">{filteredOrders.length}</p>
          </div>

          <div className="rounded-[26px] border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">
              Wartość zamówień
            </p>
            <p className="mt-2 text-4xl font-black text-emerald-400">{totalValue} zł</p>
          </div>

          <div className="rounded-[26px] border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">
              Tryb płatności
            </p>
            <p className="mt-2 text-lg font-black">Ręczna obsługa</p>
            <p className="mt-1 text-sm text-slate-400">Do czasu podłączenia bramki płatniczej.</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {[
            ["all", "Wszystkie"],
            ["pending", "Oczekujące"],
            ["paid", "Opłacone"],
            ["cancelled", "Anulowane"],
            ["refunded", "Zwrócone"],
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
              Ładowanie zamówień...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-[28px] border border-slate-800 bg-slate-900 p-8 text-center">
              <h2 className="text-2xl font-black">Brak zamówień</h2>
              <p className="mt-2 text-sm text-slate-400">
                Nie ma jeszcze użytkowników z wybranymi kanałami i planami.
              </p>
            </div>
          ) : (
            <div className="grid gap-5">
              {filteredOrders.map((item) => {
                const fullName = `${item.firstName || ""} ${item.lastName || ""}`.trim();
                const paymentStatus = item.paymentStatus || "pending";

                return (
                  <div
                    key={item.id}
                    className="rounded-[28px] border border-slate-800 bg-slate-900 p-5 shadow-2xl"
                  >
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="text-2xl font-black">
                            {fullName || "Użytkownik"}
                          </h2>

                          <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-black text-emerald-300">
                            {paymentLabels[paymentStatus] || paymentStatus}
                          </span>

                          <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-black text-slate-300">
                            {item.checkoutTotalPrice || 0} zł
                          </span>
                        </div>

                        <div className="mt-4 grid gap-3 text-sm text-slate-300 md:grid-cols-2 xl:grid-cols-4">
                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">E-mail</p>
                            <p className="mt-1 break-all font-bold">{item.email || "-"}</p>
                          </div>

                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">Telefon</p>
                            <p className="mt-1 font-bold">{item.phone || "-"}</p>
                          </div>

                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">Status konta</p>
                            <p className="mt-1 font-bold">{item.status || "-"}</p>
                          </div>

                          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                            <p className="text-xs font-black uppercase text-slate-500">Weryfikacja</p>
                            <p className="mt-1 font-bold">{item.verificationStatus || "-"}</p>
                          </div>
                        </div>

                        <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950 p-4">
                          <p className="text-xs font-black uppercase text-slate-500">Kanały i plany</p>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {(item.selectedChannels || []).map((channelName) => {
                              const planKey = item.selectedPlans?.[channelName] || "month";

                              return (
                                <span
                                  key={channelName}
                                  className="rounded-full border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-black text-slate-200"
                                >
                                  {channelName}: {planLabels[planKey] || planKey}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="grid min-w-[230px] gap-3">
                        <button
                          type="button"
                          onClick={() => updatePaymentStatus(item.id, "paid")}
                          className="rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 transition hover:bg-emerald-400"
                        >
                          Oznacz jako opłacone
                        </button>

                        <button
                          type="button"
                          onClick={() => updatePaymentStatus(item.id, "pending")}
                          className="rounded-2xl border border-slate-700 bg-slate-950 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
                        >
                          Oznacz jako oczekujące
                        </button>

                        <button
                          type="button"
                          onClick={() => updatePaymentStatus(item.id, "cancelled")}
                          className="rounded-2xl border border-amber-500 bg-amber-500/10 px-5 py-3 text-sm font-black text-amber-200 transition hover:bg-amber-500/20"
                        >
                          Anuluj
                        </button>

                        <button
                          type="button"
                          onClick={() => updatePaymentStatus(item.id, "refunded")}
                          className="rounded-2xl border border-red-500 bg-red-500/10 px-5 py-3 text-sm font-black text-red-200 transition hover:bg-red-500/20"
                        >
                          Zwrot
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
