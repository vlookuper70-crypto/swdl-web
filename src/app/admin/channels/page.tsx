"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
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
  createdAt?: unknown;
  updatedAt?: unknown;
};

type ChannelForm = {
  name: string;
  county: string;
  description: string;
  icon: string;
  iconUrl: string;
  order: string;
};

const initialForm: ChannelForm = {
  name: "",
  county: "",
  description: "",
  icon: "📡",
  iconUrl: "",
  order: "1",
};

export default function AdminChannelsPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [form, setForm] = useState<ChannelForm>(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const sortedChannels = useMemo(() => {
    return [...channels].sort((a, b) => {
      const orderA = typeof a.order === "number" ? a.order : 999;
      const orderB = typeof b.order === "number" ? b.order : 999;

      if (orderA !== orderB) return orderA - orderB;
      return (a.name || "").localeCompare(b.name || "", "pl");
    });
  }, [channels]);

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
      console.log("LOAD_ADMIN_CHANNELS_ERROR", error);
      setMessage("Nie udało się pobrać kanałów. Sprawdź reguły Firestore.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChannels();
  }, []);

  const updateForm = (key: keyof ChannelForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const startEdit = (channel: ChannelItem) => {
    setEditingId(channel.id);
    setForm({
      name: channel.name || "",
      county: channel.county || "",
      description: channel.description || "",
      icon: channel.icon || "📡",
      iconUrl: channel.iconUrl || "",
      order: String(channel.order ?? 1),
    });
    setMessage("Tryb edycji kanału.");
  };

  const handleSaveChannel = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    const cleanName = form.name.trim();
    const cleanCounty = form.county.trim();
    const cleanDescription = form.description.trim();
    const cleanIcon = form.icon.trim() || "📡";
    const cleanIconUrl = form.iconUrl.trim();
    const cleanOrder = Number(form.order);

    if (!cleanName) {
      setMessage("Podaj nazwę kanału.");
      return;
    }

    if (!cleanCounty) {
      setMessage("Podaj powiat kanału, np. Konin, Koło albo Turek.");
      return;
    }

    if (!Number.isFinite(cleanOrder)) {
      setMessage("Kolejność musi być liczbą.");
      return;
    }

    const payload = {
      name: cleanName,
      county: cleanCounty,
      description: cleanDescription || `Komunikaty powiatu ${cleanCounty}.`,
      icon: cleanIcon,
      iconUrl: cleanIconUrl,
      active: true,
      order: cleanOrder,
      source: "swdl-web-admin",
      updatedAt: serverTimestamp(),
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateDoc(doc(db, "channels", editingId), payload);
        setMessage("Kanał został zaktualizowany.");
      } else {
        await addDoc(collection(db, "channels"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setMessage("Kanał został dodany.");
      }

      resetForm();
      await loadChannels();
    } catch (error) {
      console.log("SAVE_CHANNEL_ERROR", error);
      setMessage("Nie udało się zapisać kanału.");
    } finally {
      setSaving(false);
    }
  };

  const toggleChannelStatus = async (channel: ChannelItem) => {
    try {
      const nextActive = channel.active === false;

      await updateDoc(doc(db, "channels", channel.id), {
        active: nextActive,
        updatedAt: serverTimestamp(),
      });

      setChannels((previous) =>
        previous.map((item) =>
          item.id === channel.id ? { ...item, active: nextActive } : item
        )
      );

      setMessage(nextActive ? "Kanał został aktywowany." : "Kanał został wyłączony.");
    } catch (error) {
      console.log("TOGGLE_CHANNEL_STATUS_ERROR", error);
      setMessage("Nie udało się zmienić statusu kanału.");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/admin" className="text-sm font-bold text-emerald-400 hover:text-emerald-300">
              ← Panel administratora
            </Link>

            <h1 className="mt-4 text-3xl font-black md:text-5xl">
              Zarządzanie kanałami
            </h1>

            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
              Kanały są zapisywane w kolekcji Firestore <strong>channels</strong>. Ta sama kolekcja
              powinna być używana przez aplikację mobilną SWD-Ł.
            </p>
          </div>

          <Link
            href="/admin/registrations"
            className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
          >
            Panel zgłoszeń
          </Link>
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-[420px_1fr]">
          <form
            onSubmit={handleSaveChannel}
            className="rounded-[28px] border border-slate-800 bg-slate-900 p-6 shadow-2xl"
          >
            <h2 className="text-2xl font-black">
              {editingId ? "Edytuj kanał" : "Dodaj kanał"}
            </h2>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Nazwa kanału
              <input
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                placeholder="np. Kanał Konin"
              />
            </label>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Powiat
              <input
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={form.county}
                onChange={(event) => updateForm("county", event.target.value)}
                placeholder="np. Konin"
              />
            </label>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Opis kanału
              <textarea
                className="min-h-[120px] rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={form.description}
                onChange={(event) => updateForm("description", event.target.value)}
                placeholder="Komunikaty powiatu konińskiego"
              />
            </label>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 text-sm font-bold">
                Ikona
                <input
                  className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                  value={form.icon}
                  onChange={(event) => updateForm("icon", event.target.value)}
                  placeholder="📡"
                />
              </label>

              <label className="grid gap-2 text-sm font-bold">
                Kolejność
                <input
                  type="number"
                  className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                  value={form.order}
                  onChange={(event) => updateForm("order", event.target.value)}
                  placeholder="1"
                />
              </label>
            </div>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Icon URL opcjonalnie
              <input
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={form.iconUrl}
                onChange={(event) => updateForm("iconUrl", event.target.value)}
                placeholder="https://..."
              />
            </label>

            {message ? (
              <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-950 p-4 text-sm font-bold text-slate-200">
                {message}
              </div>
            ) : null}

            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <button
                disabled={saving}
                className="rounded-2xl bg-emerald-500 px-5 py-4 text-sm font-black text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Zapisywanie..." : editingId ? "Zapisz zmiany" : "Dodaj kanał"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-2xl border border-slate-700 px-5 py-4 text-sm font-black text-white transition hover:border-emerald-400"
              >
                Wyczyść
              </button>
            </div>
          </form>

          <div className="rounded-[28px] border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <h2 className="text-2xl font-black">Lista kanałów</h2>

              <button
                type="button"
                onClick={loadChannels}
                className="rounded-2xl border border-slate-700 px-4 py-3 text-sm font-black text-white transition hover:border-emerald-400"
              >
                Odśwież
              </button>
            </div>

            {loading ? (
              <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950 p-5 text-sm font-black text-slate-300">
                Ładowanie kanałów...
              </div>
            ) : sortedChannels.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950 p-5">
                <h3 className="text-xl font-black">Brak kanałów</h3>
                <p className="mt-2 text-sm text-slate-400">
                  Dodaj pierwszy kanał, np. Kanał Konin.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-4">
                {sortedChannels.map((channel) => (
                  <div
                    key={channel.id}
                    className="rounded-2xl border border-slate-800 bg-slate-950 p-5"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-2xl">{channel.icon || "📡"}</span>
                          <h3 className="text-xl font-black">{channel.name}</h3>

                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-black ${
                              channel.active === false
                                ? "border-red-500 bg-red-500/10 text-red-200"
                                : "border-emerald-500 bg-emerald-500/10 text-emerald-300"
                            }`}
                          >
                            {channel.active === false ? "Wyłączony" : "Aktywny"}
                          </span>
                        </div>

                        <p className="mt-2 text-sm font-bold text-slate-300">
                          Powiat: {channel.county || "-"} | Kolejność: {channel.order ?? "-"}
                        </p>

                        <p className="mt-2 text-sm leading-6 text-slate-400">
                          {channel.description || "Brak opisu kanału."}
                        </p>

                        <p className="mt-3 break-all text-xs text-slate-600">
                          ID: {channel.id}
                        </p>
                      </div>

                      <div className="grid gap-3 md:min-w-[180px]">
                        <button
                          type="button"
                          onClick={() => startEdit(channel)}
                          className="rounded-2xl border border-slate-700 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
                        >
                          Edytuj
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleChannelStatus(channel)}
                          className={`rounded-2xl px-5 py-3 text-sm font-black transition ${
                            channel.active === false
                              ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                              : "border border-red-500 bg-red-500/10 text-red-200 hover:bg-red-500/20"
                          }`}
                        >
                          {channel.active === false ? "Aktywuj" : "Wyłącz"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
