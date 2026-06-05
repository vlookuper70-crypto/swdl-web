"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

type ChannelItem = {
  id: string;
  name: string;
  county?: string;
  description?: string;
  icon?: string;
  iconUrl?: string;
  active?: boolean;
  order?: number;
};

export default function ChannelsPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const activeChannels = useMemo(() => {
    return channels
      .filter((channel) => channel.active !== false)
      .sort((a, b) => {
        const orderA = typeof a.order === "number" ? a.order : 999;
        const orderB = typeof b.order === "number" ? b.order : 999;

        if (orderA !== orderB) return orderA - orderB;
        return (a.name || "").localeCompare(b.name || "", "pl");
      });
  }, [channels]);

  useEffect(() => {
    const loadChannels = async () => {
      try {
        setLoading(true);
        setMessage("");

        const snapshot = await getDocs(collection(db, "channels"));

        const rows = snapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<ChannelItem, "id">),
        }));

        setChannels(rows);
      } catch (error) {
        console.log("PUBLIC_CHANNELS_LOAD_ERROR", error);
        setMessage("Nie udało się pobrać kanałów z bazy danych.");
      } finally {
        setLoading(false);
      }
    };

    loadChannels();
  }, []);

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
          <Link href="/register">Zarejestruj się</Link>
          <Link href="/status">Pomoc</Link>
          <Link href="/privacy">Polityka Prywatności</Link>
        </nav>
      </header>

      <section className="swdl-simple-hero">
        <p>Dostępne powiaty</p>
        <h1>Wybierz kanał komunikatów</h1>
        <span>Lista kanałów jest pobierana bezpośrednio z Firestore.</span>
      </section>

      {message ? (
        <section className="mx-auto max-w-5xl px-5">
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm font-bold text-red-100">
            {message}
          </div>
        </section>
      ) : null}

      {loading ? (
        <section className="mx-auto max-w-5xl px-5 pb-12">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-sm font-black text-slate-300">
            Ładowanie kanałów...
          </div>
        </section>
      ) : activeChannels.length === 0 ? (
        <section className="mx-auto max-w-5xl px-5 pb-12">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-white">
            <h2 className="text-2xl font-black">Brak aktywnych kanałów</h2>
            <p className="mt-2 text-sm text-slate-400">
              Administrator może dodać i aktywować kanały w panelu admina.
            </p>
          </div>
        </section>
      ) : (
        <section className="swdl-channel-grid">
          {activeChannels.map((channel) => (
            <article key={channel.id}>
              <div className="swdl-channel-icon">
                {channel.iconUrl ? (
                  <img src={channel.iconUrl} alt="" />
                ) : (
                  channel.icon || "📡"
                )}
              </div>

              <h2>{channel.county || channel.name}</h2>

              <p>{channel.description || `Dostęp do komunikatów: ${channel.name}.`}</p>

              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-800">
                {channel.name}
              </div>

              <Link
                href="/register"
                className="mt-4 block rounded-2xl bg-red-600 px-5 py-3 text-center text-sm font-black text-white transition hover:bg-red-700"
              >
                Wybierz powiat
              </Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
