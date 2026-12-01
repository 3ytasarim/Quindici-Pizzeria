import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle, CheckCircle, ChevronDown, ChevronUp, Eye, EyeOff, Pencil, Plus, Trash2, X,
} from "lucide-react";
import type { MenuCategory, MenuItem } from "@/lib/menu";

const API = "/api";
const GOLD = "#c5a485";

type AuthedFetch = (url: string, opts?: RequestInit) => Promise<Response>;
type Status = { type: "success" | "error"; msg: string };
type FormState = { mode: "add" | "edit"; itemId?: string; name: string; description: string; price: string; active: boolean };

const isActive = (i: MenuItem) => i.active !== false;

const inputCls =
  "w-full bg-[#111] border border-white/10 text-white px-4 py-2.5 text-sm focus:outline-none focus:border-[#c5a485] transition-colors";

export default function MenuAdmin({ authedFetch }: { authedFetch: AuthedFetch }) {
  const [menu, setMenu] = useState<MenuCategory[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const r = await authedFetch(`${API}/admin/menu`);
      if (!r.ok) throw new Error("Speisekarte konnte nicht geladen werden.");
      const data: MenuCategory[] = await r.json();
      setMenu(data);
      setSelectedId((cur) => cur ?? data[0]?.id ?? null);
    } catch (e: any) {
      setLoadError(e.message ?? "Fehler beim Laden.");
    }
  }, [authedFetch]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!status) return;
    const t = setTimeout(() => setStatus(null), 4000);
    return () => clearTimeout(t);
  }, [status]);

  const category = useMemo(() => menu?.find((c) => c.id === selectedId) ?? null, [menu, selectedId]);

  const replaceCategory = (updated: MenuCategory) =>
    setMenu((prev) => prev?.map((c) => (c.id === updated.id ? updated : c)) ?? prev);

  /** Führt eine Änderung aus, übernimmt die zurückgegebene Kategorie und meldet das Ergebnis. */
  async function mutate(url: string, init: RequestInit, successMsg: string): Promise<boolean> {
    try {
      const r = await authedFetch(url, init);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error ?? "Aktion fehlgeschlagen.");
      replaceCategory(data as MenuCategory);
      setStatus({ type: "success", msg: successMsg });
      return true;
    } catch (e: any) {
      setStatus({ type: "error", msg: e.message ?? "Aktion fehlgeschlagen." });
      return false;
    }
  }

  const json = (method: string, body: unknown): RequestInit => ({
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const openAdd = () => {
    setForm({ mode: "add", name: "", description: "", price: "", active: true });
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  const openEdit = (item: MenuItem) => {
    setForm({ mode: "edit", itemId: item.id, name: item.name, description: item.description ?? "", price: item.price, active: isActive(item) });
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    if (!form || !category) return;
    setSaving(true);
    const body = { name: form.name, description: form.description, price: form.price, active: form.active };
    const ok = form.mode === "add"
      ? await mutate(`${API}/admin/menu/${category.id}/items`, json("POST", body), "Hinzugefügt.")
      : await mutate(`${API}/admin/menu/${category.id}/items/${form.itemId}`, json("PUT", body), "Gespeichert.");
    setSaving(false);
    if (ok) setForm(null);
  }

  const toggleActive = (item: MenuItem) =>
    category && mutate(
      `${API}/admin/menu/${category.id}/items/${item.id}/active`,
      json("PATCH", { active: !isActive(item) }),
      isActive(item) ? `„${item.name}" ist jetzt ausgeblendet.` : `„${item.name}" ist wieder sichtbar.`,
    );

  const remove = (item: MenuItem) => {
    if (!category) return;
    if (!confirm(`„${item.name}" endgültig löschen?\n\nTipp: Mit „Ausblenden" bleibt der Eintrag erhalten und lässt sich später wieder einblenden.`)) return;
    if (form?.itemId === item.id) setForm(null);
    mutate(`${API}/admin/menu/${category.id}/items/${item.id}`, { method: "DELETE" }, "Gelöscht.");
  };

  const move = (idx: number, delta: -1 | 1) => {
    if (!category) return;
    const ids = category.items.map((i) => i.id);
    const target = idx + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    mutate(`${API}/admin/menu/${category.id}/reorder`, json("PUT", { ids }), "Reihenfolge gespeichert.");
  };

  if (loadError) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400 text-sm mb-4">{loadError}</p>
        <button onClick={load} className="px-4 py-2 text-xs font-semibold uppercase tracking-widest text-black" style={{ backgroundColor: GOLD }}>
          Erneut versuchen
        </button>
      </div>
    );
  }
  if (!menu) return <p className="text-zinc-500 text-sm text-center py-12">Wird geladen…</p>;

  const groups: { label: string; kind: MenuCategory["kind"] }[] = [
    { label: "Speisen", kind: "food" },
    { label: "Getränke", kind: "drink" },
  ];

  return (
    <>
      <div className="mb-6 sm:mb-8">
        <h2 className="text-lg sm:text-xl font-semibold">Speisekarte</h2>
        <p className="text-zinc-400 text-sm mt-1">
          Gerichte und Getränke hinzufügen, ändern, sortieren, aus- und einblenden oder löschen.
          Nur eingeblendete Einträge erscheinen auf der Website.
        </p>
      </div>

      {/* Kategorie-Auswahl */}
      <div className="space-y-3 mb-6">
        {groups.map(({ label, kind }) => (
          <div key={kind}>
            <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-1.5">{label}</p>
            <div className="flex flex-wrap gap-1.5">
              {menu.filter((c) => c.kind === kind).map((c) => {
                const hidden = c.items.filter((i) => !isActive(i)).length;
                return (
                  <button key={c.id} onClick={() => { setSelectedId(c.id); setForm(null); }}
                    className={`px-3 py-1.5 text-xs border transition-colors ${selectedId === c.id ? "border-[#c5a485] text-[#c5a485] bg-[#c5a485]/10" : "border-white/10 text-zinc-400 hover:text-white hover:border-white/25"}`}>
                    {c.title}
                    <span className="ml-1.5 text-[10px] opacity-70">
                      {c.items.length}{hidden > 0 ? ` · ${hidden} aus` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {status && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            role="status"
            className={`mb-4 flex items-start gap-2 text-sm px-3 py-2 ${status.type === "success" ? "bg-green-500/10 border border-green-500/20 text-green-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
            {status.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
            {status.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {category && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold">{category.title}</h3>
              {category.subtitle && <p className="text-xs text-zinc-500">{category.subtitle}</p>}
            </div>
            <button onClick={openAdd}
              className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-widest text-black w-full sm:w-auto"
              style={{ backgroundColor: GOLD }}>
              <Plus className="w-4 h-4" />Neuer Eintrag
            </button>
          </div>

          {/* Formular */}
          <AnimatePresence>
            {form && (
              <motion.div ref={formRef} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                className="bg-[#1a1a1a] border border-white/8 p-5 sm:p-6 mb-4">
                <div className="flex items-center justify-between mb-5">
                  <h4 className="text-sm font-semibold uppercase tracking-widest text-zinc-300">
                    {form.mode === "add" ? `Neuer Eintrag in „${category.title}"` : "Eintrag bearbeiten"}
                  </h4>
                  <button type="button" onClick={() => setForm(null)} aria-label="Schließen" className="text-zinc-500 hover:text-white transition-colors p-1">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={submitForm} className="space-y-4">
                  <div className="grid sm:grid-cols-[1fr_160px] gap-4">
                    <div>
                      <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2" htmlFor="menu-name">Name *</label>
                      <input id="menu-name" type="text" required maxLength={120} value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="z. B. Pizza Margherita" />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2" htmlFor="menu-price">Preis *</label>
                      <input id="menu-price" type="text" required maxLength={40} value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })} className={inputCls} placeholder="z. B. 12,50 €" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2" htmlFor="menu-desc">Beschreibung</label>
                    <textarea id="menu-desc" rows={2} maxLength={400} value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className={`${inputCls} resize-none`} placeholder="Zutaten oder Hinweise (optional)" />
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer select-none w-fit">
                    <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="w-4 h-4 accent-[#c5a485]" />
                    <span className="text-sm text-zinc-300">Auf der Website anzeigen (aktiv)</span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3 sm:justify-end pt-1">
                    <button type="button" onClick={() => setForm(null)}
                      className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-zinc-400 border border-white/10 hover:border-white/25 transition-colors">
                      Abbrechen
                    </button>
                    <button type="submit" disabled={saving}
                      className="w-full sm:w-auto px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-black disabled:opacity-50"
                      style={{ backgroundColor: GOLD }}>
                      {saving ? "Wird gespeichert…" : form.mode === "add" ? "Hinzufügen" : "Speichern"}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Liste */}
          <div className="space-y-2">
            {category.items.length === 0 && (
              <p className="text-zinc-500 text-sm text-center py-10">
                Diese Kategorie ist leer und erscheint nicht auf der Website. Mit „Neuer Eintrag" ergänzen.
              </p>
            )}
            {category.items.map((item, idx) => {
              const active = isActive(item);
              return (
                <div key={item.id} className="bg-[#1a1a1a] border border-white/8 flex gap-3 p-3 sm:p-4 items-start">
                  <div className="flex flex-col shrink-0">
                    <button onClick={() => move(idx, -1)} disabled={idx === 0} aria-label="Nach oben"
                      className="p-1 text-zinc-500 hover:text-white disabled:opacity-20 transition-colors"><ChevronUp className="w-3.5 h-3.5" /></button>
                    <button onClick={() => move(idx, 1)} disabled={idx === category.items.length - 1} aria-label="Nach unten"
                      className="p-1 text-zinc-500 hover:text-white disabled:opacity-20 transition-colors"><ChevronDown className="w-3.5 h-3.5" /></button>
                  </div>

                  <div className={`flex-1 min-w-0 transition-opacity ${active ? "" : "opacity-50"}`}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-semibold text-sm text-white leading-tight break-words">
                        {item.name}
                        {!active && <span className="ml-2 align-middle px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-zinc-700 text-zinc-300">Ausgeblendet</span>}
                      </p>
                      <span className="shrink-0 text-sm font-semibold text-[#c5a485] whitespace-nowrap">{item.price}</span>
                    </div>
                    {item.description && <p className="text-xs text-zinc-400 mt-1 leading-snug line-clamp-2">{item.description}</p>}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                    <button onClick={() => toggleActive(item)}
                      title={active ? "Auf der Website ausblenden" : "Auf der Website wieder anzeigen"}
                      className={`flex items-center justify-center gap-1.5 text-xs px-2.5 py-1.5 border transition-colors ${active ? "border-zinc-500/40 text-zinc-300 hover:bg-white/5" : "border-green-500/30 text-green-400 hover:bg-green-500/10"}`}>
                      {active ? <><EyeOff className="w-3 h-3" />Ausblenden</> : <><Eye className="w-3 h-3" />Einblenden</>}
                    </button>
                    <button onClick={() => openEdit(item)}
                      className="flex items-center justify-center gap-1.5 text-xs px-2.5 py-1.5 border border-[#c5a485]/40 text-[#c5a485] hover:bg-[#c5a485]/10 transition-colors">
                      <Pencil className="w-3 h-3" />Bearbeiten
                    </button>
                    <button onClick={() => remove(item)}
                      className="flex items-center justify-center gap-1.5 text-xs px-2.5 py-1.5 border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 className="w-3 h-3" />Löschen
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
