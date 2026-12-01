import { useState, useRef, useCallback, useEffect } from "react";
import MenuAdmin from "@/components/admin/MenuAdmin";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload, LogOut, FileText, CheckCircle, AlertCircle,
  Trash2, Eye, EyeOff, Lock, User, UtensilsCrossed, Plus, Pencil, X, Image,
  CalendarCheck, Bell, BellOff, Phone, Mail, Users, Clock, Calendar,
  RefreshCw, ChevronLeft, ChevronRight,
  ChevronUp, ChevronDown, Settings, Instagram, Copy, Search, MapPin, Megaphone, BookOpen, PartyPopper,
} from "lucide-react";

const API = "/api";
const GOLD = "#c5a485";
const POLL_INTERVAL = 2000;

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
}

function formatReservDate(iso: string) {
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit", month: "long", year: "numeric",
  }).format(new Date(iso + "T12:00:00"));
}

function playAlertBeep() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const playTone = (freq: number, start: number, dur: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = freq;
      o.type = "sine";
      g.gain.setValueAtTime(0, ctx.currentTime + start);
      g.gain.linearRampToValueAtTime(0.4, ctx.currentTime + start + 0.01);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + start + dur);
      o.start(ctx.currentTime + start);
      o.stop(ctx.currentTime + start + dur + 0.05);
    };
    playTone(880, 0, 0.15);
    playTone(1100, 0.2, 0.15);
    playTone(880, 0.4, 0.15);
    playTone(1100, 0.6, 0.25);
  } catch (_) {}
}

interface Dish { id: string; name: string; desc: string; imageUrl: string; }
interface Event { id: string; title: string; description: string; imageUrl: string; pdfUrl: string; order: number; active?: boolean; }

interface Reservation {
  id: string; date: string; time: string; guests: string;
  firstName: string; lastName: string; phone: string; email: string;
  notes: string; createdAt: string; seen: boolean;
  status: "neu" | "bestätigt" | "storniert";
}

type Tab = "mittagstisch" | "sonderaktion" | "speisekarte" | "gerichte" | "feiern" | "reservierungen" | "einstellungen" | "seo";

const STATUS_LABELS: Record<Reservation["status"], string> = {
  neu: "Neu", bestätigt: "Bestätigt", storniert: "Storniert",
};
const STATUS_COLORS: Record<Reservation["status"], string> = {
  neu: "text-amber-400 bg-amber-500/10 border-amber-500/30",
  bestätigt: "text-green-400 bg-green-500/10 border-green-500/30",
  storniert: "text-red-400 bg-red-500/10 border-red-500/30",
};

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem("admin_token") ?? "");
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [tab, setTab] = useState<Tab>("mittagstisch");

  const [uploadedAt, setUploadedAt] = useState<string | null>(null);
  const [pdfAvailable, setPdfAvailable] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [selectedPdf, setSelectedPdf] = useState<File | null>(null);
  const pdfRef = useRef<HTMLInputElement>(null);

  const [sonderaktionUploadedAt, setSonderaktionUploadedAt] = useState<string | null>(null);
  const [sonderaktionAvailable, setSonderaktionAvailable] = useState(false);
  const [sonderaktionStatus, setSonderaktionStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [sonderaktionUploading, setSonderaktionUploading] = useState(false);
  const [sonderaktionDragOver, setSonderaktionDragOver] = useState(false);
  const [selectedSonderaktionPdf, setSelectedSonderaktionPdf] = useState<File | null>(null);
  const sonderaktionRef = useRef<HTMLInputElement>(null);
  const [sonderaktionLabel, setSonderaktionLabel] = useState("Sonderaktion");
  const [sonderaktionLabelInput, setSonderaktionLabelInput] = useState("Sonderaktion");
  const [savingLabel, setSavingLabel] = useState(false);
  const [labelStatus, setLabelStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const [dishes, setDishes] = useState<Dish[]>([]);
  const [dishStatus, setDishStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [dishForm, setDishForm] = useState({ name: "", desc: "", imageUrl: "" });
  const [dishFile, setDishFile] = useState<File | null>(null);
  const [dishDragOver, setDishDragOver] = useState(false);
  const [dishUploading, setDishUploading] = useState(false);
  const dishFileRef = useRef<HTMLInputElement>(null);

  // ── Feiern / Events state ──────────────────────────────────────────────────
  const [events, setEvents] = useState<Event[]>([]);
  const [eventStatus, setEventStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventForm, setEventForm] = useState({ title: "", description: "", active: true });
  const [eventImageFile, setEventImageFile] = useState<File | null>(null);
  const [eventPdfFile, setEventPdfFile] = useState<File | null>(null);
  const [eventUploading, setEventUploading] = useState(false);
  const [eventImgDragOver, setEventImgDragOver] = useState(false);
  const [eventPdfDragOver, setEventPdfDragOver] = useState(false);
  const eventImageRef = useRef<HTMLInputElement>(null);
  const eventPdfRef = useRef<HTMLInputElement>(null);

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastCount, setLastCount] = useState<number | null>(null);
  const [newBadge, setNewBadge] = useState(0);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [calendarDate, setCalendarDate] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [emailPreview, setEmailPreview] = useState<{ reservation: Reservation; newStatus: Reservation["status"] } | null>(null);


  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const lastCountRef = useRef<number | null>(null);
  void lastCount; void setLastCount;

  const authHeaders = useCallback(() => ({ Authorization: `Bearer ${token}` }), [token]);

  // Wrapper: otomatik çıkış on 401
  const authedFetch = useCallback(async (url: string, opts: RequestInit = {}): Promise<Response> => {
    const t = tokenRef.current;
    const headers = { ...(opts.headers as Record<string, string> ?? {}), Authorization: `Bearer ${t}` };
    const r = await fetch(url, { ...opts, headers });
    if (r.status === 401) {
      sessionStorage.removeItem("admin_token");
      setToken("");
    }
    return r;
  }, []);

  const fetchPdfStatus = useCallback(async (t: string) => {
    const r = await fetch(`${API}/mittagstisch`, { headers: { Authorization: `Bearer ${t}` } });
    if (r.ok) { const d = await r.json(); setPdfAvailable(d.available); setUploadedAt(d.uploadedAt); }
  }, []);

  const fetchSonderaktionStatus = useCallback(async (t: string) => {
    const r = await fetch(`${API}/sonderaktion`, { headers: { Authorization: `Bearer ${t}` } });
    if (r.ok) {
      const d = await r.json();
      setSonderaktionAvailable(d.available); setSonderaktionUploadedAt(d.uploadedAt);
      setSonderaktionLabel(d.label); setSonderaktionLabelInput(d.label);
    }
  }, []);

  const fetchDishes = useCallback(async () => {
    const r = await fetch(`${API}/dishes`);
    if (r.ok) setDishes(await r.json());
  }, []);

  // Admin-Liste enthält auch inaktive Veranstaltungen (public /events nur aktive)
  const fetchEvents = useCallback(async () => {
    const r = await authedFetch(`${API}/admin/events`);
    if (r.ok) setEvents(await r.json());
  }, [authedFetch]);


  const fetchReservations = useCallback(async (silent = false) => {
    const t = tokenRef.current;
    if (!t) return;
    try {
      const r = await fetch(`${API}/admin/reservations`, { headers: { Authorization: `Bearer ${t}` } });
      if (r.status === 401) { sessionStorage.removeItem("admin_token"); setToken(""); return; }
      if (!r.ok) return;
      const data: Reservation[] = await r.json();
      setReservations(data);
      if (!silent) setLastRefresh(new Date());
      const unseenCount = data.filter(r => !r.seen).length;
      setNewBadge(unseenCount);
      if (lastCountRef.current !== null && unseenCount > lastCountRef.current) {
        if (soundRef.current) playAlertBeep();
      }
      lastCountRef.current = unseenCount;
    } catch (_) {}
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true); setLoginError("");
    try {
      const r = await fetch(`${API}/admin/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Fehler");
      sessionStorage.setItem("admin_token", d.token);
      setToken(d.token);
      fetchPdfStatus(d.token);
      fetchDishes();
    } catch (err: any) { setLoginError(err.message ?? "Anmeldung fehlgeschlagen"); }
    finally { setLoginLoading(false); }
  };

  useEffect(() => {
    if (token) { fetchPdfStatus(token); fetchSonderaktionStatus(token); fetchDishes(); fetchEvents(); fetchReservations(); }
  }, [token, fetchPdfStatus, fetchSonderaktionStatus, fetchDishes, fetchEvents, fetchReservations]);

  useEffect(() => {
    if (!token) return;
    pollRef.current = setInterval(() => fetchReservations(true), POLL_INTERVAL);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [token, fetchReservations]);

  const handleLogout = () => { sessionStorage.removeItem("admin_token"); setToken(""); };

  const handleTabChange = async (t: Tab) => {
    setTab(t);
    if (t === "reservierungen" && newBadge > 0) {
      const unseen = reservations.filter(r => !r.seen);
      await Promise.all(unseen.map(r =>
        authedFetch(`${API}/admin/reservations/${r.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ seen: true }),
        })
      ));
      setNewBadge(0);
      lastCountRef.current = 0;
      setReservations(prev => prev.map(r => ({ ...r, seen: true })));
    }
  };

  const updateReservationStatus = async (id: string, status: Reservation["status"]) => {
    await authedFetch(`${API}/admin/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setReservations(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  };

  const requestStatusChange = (reservation: Reservation, newStatus: Reservation["status"]) => {
    setEmailPreview({ reservation, newStatus });
  };

  const confirmStatusChange = async () => {
    if (!emailPreview) return;
    await updateReservationStatus(emailPreview.reservation.id, emailPreview.newStatus);
    setEmailPreview(null);
  };

  const deleteReservation = async (id: string) => {
    if (!confirm("Reservierung löschen?")) return;
    await authedFetch(`${API}/admin/reservations/${id}`, { method: "DELETE" });
    setReservations(prev => prev.filter(r => r.id !== id));
  };

  const handlePdfUpload = async (file: File) => {
    if (file.type !== "application/pdf") { setPdfStatus({ type: "error", msg: "Bitte eine gültige PDF-Datei auswählen." }); return; }
    setUploading(true); setPdfStatus(null);
    const form = new FormData(); form.append("pdf", file);
    try {
      const r = await authedFetch(`${API}/admin/mittagstisch`, { method: "POST", body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Upload fehlgeschlagen");
      setPdfStatus({ type: "success", msg: "PDF erfolgreich hochgeladen!" });
      setSelectedPdf(null); fetchPdfStatus(token);
    } catch (err: any) { setPdfStatus({ type: "error", msg: err.message }); }
    finally { setUploading(false); }
  };

  const handlePdfDelete = async () => {
    if (!confirm("Aktuelles PDF löschen?")) return;
    await authedFetch(`${API}/admin/mittagstisch`, { method: "DELETE" });
    setPdfStatus({ type: "success", msg: "PDF gelöscht." }); fetchPdfStatus(token);
  };

  const handleSonderaktionUpload = async (file: File) => {
    if (file.type !== "application/pdf") { setSonderaktionStatus({ type: "error", msg: "Bitte eine gültige PDF-Datei auswählen." }); return; }
    setSonderaktionUploading(true); setSonderaktionStatus(null);
    const form = new FormData(); form.append("pdf", file);
    try {
      const r = await authedFetch(`${API}/admin/sonderaktion`, { method: "POST", body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Upload fehlgeschlagen");
      setSonderaktionStatus({ type: "success", msg: "PDF erfolgreich hochgeladen!" });
      setSelectedSonderaktionPdf(null); fetchSonderaktionStatus(token);
    } catch (err: any) { setSonderaktionStatus({ type: "error", msg: err.message }); }
    finally { setSonderaktionUploading(false); }
  };

  const handleSonderaktionDelete = async () => {
    if (!confirm("Aktuelles PDF löschen?")) return;
    await authedFetch(`${API}/admin/sonderaktion`, { method: "DELETE" });
    setSonderaktionStatus({ type: "success", msg: "PDF gelöscht." }); fetchSonderaktionStatus(token);
  };

  const handleSonderaktionLabelSave = async () => {
    if (!sonderaktionLabelInput.trim()) return;
    setSavingLabel(true); setLabelStatus(null);
    try {
      const r = await authedFetch(`${API}/admin/sonderaktion/label`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: sonderaktionLabelInput.trim() }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Fehler beim Speichern");
      setSonderaktionLabel(d.label);
      setLabelStatus({ type: "success", msg: "Button-Text gespeichert!" });
    } catch (err: any) { setLabelStatus({ type: "error", msg: err.message }); }
    finally { setSavingLabel(false); }
  };

  const openNewForm = () => {
    setEditingDish(null); setDishForm({ name: "", desc: "", imageUrl: "" });
    setDishFile(null); setDishStatus(null); setShowForm(true);
  };
  const openEditForm = (dish: Dish) => {
    setEditingDish(dish); setDishForm({ name: dish.name, desc: dish.desc, imageUrl: dish.imageUrl });
    setDishFile(null); setDishStatus(null); setShowForm(true);
  };
  const handleDishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDishUploading(true); setDishStatus(null);
    const form = new FormData();
    form.append("name", dishForm.name); form.append("desc", dishForm.desc);
    if (dishFile) form.append("image", dishFile);
    else if (dishForm.imageUrl) form.append("imageUrl", dishForm.imageUrl);
    try {
      const url = editingDish ? `${API}/dishes/${editingDish.id}` : `${API}/dishes`;
      const method = editingDish ? "PUT" : "POST";
      const r = await authedFetch(url, { method, body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Fehler");
      setDishStatus({ type: "success", msg: editingDish ? "Gericht aktualisiert." : "Gericht hinzugefügt." });
      setShowForm(false); fetchDishes();
    } catch (err: any) { setDishStatus({ type: "error", msg: err.message }); }
    finally { setDishUploading(false); }
  };
  const handleDishDelete = async (id: string) => {
    if (!confirm("Dieses Gericht löschen?")) return;
    await authedFetch(`${API}/dishes/${id}`, { method: "DELETE" });
    fetchDishes();
  };

  // ── LOGIN ──
  if (!token) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center px-4">
        <motion.div initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-md">
          <div className="text-center mb-10">
            <img src="/logo.png" alt="Quindici" className="h-20 w-auto mx-auto mb-6 opacity-90" />
            <h1 className="text-2xl font-semibold text-white tracking-wide">Admin-Bereich</h1>
            <p className="text-zinc-400 text-sm mt-1">Melden Sie sich an, um fortzufahren</p>
          </div>
          <form onSubmit={handleLogin} className="bg-[#1a1a1a] border border-white/8 p-6 sm:p-8 shadow-2xl">
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">Benutzername</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input type="text" value={loginForm.username} onChange={e => setLoginForm(f => ({ ...f, username: e.target.value }))}
                    className="w-full bg-[#111] border border-white/10 text-white pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-[#c5a485] transition-colors" placeholder="admin" required />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">Passwort</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input type="password" value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))}
                    className="w-full bg-[#111] border border-white/10 text-white pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-[#c5a485] transition-colors" placeholder="••••••••" required />
                </div>
              </div>
            </div>
            <AnimatePresence>
              {loginError && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  className="mt-4 flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 px-3 py-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />{loginError}
                </motion.div>
              )}
            </AnimatePresence>
            <button type="submit" disabled={loginLoading}
              className="mt-6 w-full py-3 text-sm font-semibold uppercase tracking-widest text-black transition-all disabled:opacity-50"
              style={{ backgroundColor: GOLD }}>
              {loginLoading ? "Wird geprüft…" : "Anmelden"}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  // ── ADMIN PANEL ──
  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">

      {/* Topbar */}
      <div className="border-b border-white/8 bg-[#1a1a1a]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img src="/logo.png" alt="Quindici" className="h-7 sm:h-9 w-auto opacity-80 shrink-0" />
            <span className="text-xs sm:text-sm text-zinc-400 font-medium truncate">Admin-Panel</span>
          </div>
          <button onClick={handleLogout}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors uppercase tracking-widest shrink-0">
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Abmelden</span>
          </button>
        </div>
      </div>

      {/* Navigation — alle Bereiche auf einen Blick (Raster statt Scroll-Leiste) */}
      <nav aria-label="Admin-Bereiche" className="border-b border-white/8 bg-[#151515]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
            {(
              [
                ["mittagstisch", "PDF", "Mittagstisch PDF", FileText, 0],
                ["sonderaktion", "Aktion", "Sonderaktion PDF", Megaphone, 0],
                ["reservierungen", "Reserv.", "Reservierungen", CalendarCheck, newBadge],
                ["speisekarte", "Karte", "Speisekarte", BookOpen, 0],
                ["gerichte", "Gerichte", "Lieblingsgerichte", UtensilsCrossed, 0],
                ["feiern", "Feiern", "Feiern & Events", PartyPopper, 0],
                ["einstellungen", "Einst.", "Einstellungen", Settings, 0],
                ["seo", "SEO", "SEO & Analytics", Search, 0],
              ] as const
            ).map(([id, shortLabel, fullLabel, Icon, badge]) => {
              const active = tab === id;
              return (
                <button key={id} onClick={() => handleTabChange(id as Tab)} aria-current={active ? "page" : undefined}
                  className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 min-h-[56px] sm:min-h-[48px] px-1.5 sm:px-4 rounded-xl border text-[11px] sm:text-[13px] font-semibold leading-tight transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c5a485]/60 ${active ? "bg-[#c5a485]/15 border-[#c5a485]/50 text-[#c5a485] shadow-[0_4px_18px_-6px_rgba(197,164,133,0.45)]" : "bg-white/[0.03] border-white/8 text-zinc-400 hover:text-white hover:bg-white/[0.07] hover:border-white/20"}`}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline truncate">{fullLabel}</span>
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 flex items-center justify-center text-[10px] font-bold rounded-full text-black leading-none ring-2 ring-[#151515]"
                      style={{ backgroundColor: GOLD }}>{badge}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">

        {/* ── MITTAGSTISCH ── */}
        {tab === "mittagstisch" && (
          <>
            <div className="mb-6 sm:mb-8">
              <h2 className="text-lg sm:text-xl font-semibold">Mittagstisch PDF</h2>
              <p className="text-zinc-400 text-sm mt-1">Laden Sie jede Woche das aktuelle Mittagstisch-PDF hoch.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
              {/* Status */}
              <div className="bg-[#1a1a1a] border border-white/8 p-5 sm:p-6">
                <h3 className="text-xs uppercase tracking-widest text-zinc-400 mb-4">Aktueller Status</h3>
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className={`p-2.5 sm:p-3 shrink-0 ${pdfAvailable ? "bg-green-500/10" : "bg-zinc-800"}`}>
                    <FileText className={`w-5 h-5 sm:w-6 sm:h-6 ${pdfAvailable ? "text-green-400" : "text-zinc-500"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{pdfAvailable ? "PDF verfügbar" : "Kein PDF hochgeladen"}</p>
                    <p className="text-xs text-zinc-500 mt-0.5 break-words">
                      {pdfAvailable ? `Hochgeladen: ${formatDate(uploadedAt)}` : "Noch keine Datei vorhanden"}
                    </p>
                  </div>
                </div>
                {pdfAvailable && (
                  <div className="flex flex-wrap gap-2 mt-4 sm:mt-5">
                    <a href="/api/mittagstisch/pdf" target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs px-3 py-2 border border-[#c5a485]/40 text-[#c5a485] hover:bg-[#c5a485]/10 transition-colors">
                      <Eye className="w-3.5 h-3.5" />Vorschau
                    </a>
                    <button onClick={handlePdfDelete}
                      className="flex items-center gap-1.5 text-xs px-3 py-2 border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />Löschen
                    </button>
                  </div>
                )}
              </div>
              {/* Upload */}
              <div className="bg-[#1a1a1a] border border-white/8 p-5 sm:p-6">
                <h3 className="text-xs uppercase tracking-widest text-zinc-400 mb-4">Neues PDF hochladen</h3>
                <div onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) setSelectedPdf(f); }}
                  onClick={() => { if (pdfRef.current) pdfRef.current.value = ""; pdfRef.current?.click(); }}
                  className={`border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-all ${dragOver ? "border-[#c5a485] bg-[#c5a485]/5" : selectedPdf ? "border-green-500/50 bg-green-500/5" : "border-white/15 hover:border-white/30"}`}>
                  <input ref={pdfRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={e => e.target.files?.[0] && setSelectedPdf(e.target.files[0])} />
                  {selectedPdf ? (
                    <div><CheckCircle className="w-7 h-7 sm:w-8 sm:h-8 text-green-400 mx-auto mb-2" />
                      <p className="text-sm font-medium truncate">{selectedPdf.name}</p>
                      <p className="text-xs text-zinc-500 mt-1">{(selectedPdf.size / 1024).toFixed(0)} KB</p>
                    </div>
                  ) : (
                    <div><Upload className="w-7 h-7 sm:w-8 sm:h-8 text-zinc-500 mx-auto mb-2" />
                      <p className="text-sm text-zinc-300">PDF hierher ziehen</p>
                      <p className="text-xs text-zinc-500 mt-1">oder klicken zum Auswählen</p>
                    </div>
                  )}
                </div>
                <AnimatePresence>
                  {pdfStatus && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      className={`mt-3 flex items-start gap-2 text-sm px-3 py-2 ${pdfStatus.type === "success" ? "bg-green-500/10 border border-green-500/20 text-green-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
                      {pdfStatus.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                      {pdfStatus.msg}
                    </motion.div>
                  )}
                </AnimatePresence>
                <button disabled={!selectedPdf || uploading} onClick={() => selectedPdf && handlePdfUpload(selectedPdf)}
                  className="mt-4 w-full py-3 text-sm font-semibold uppercase tracking-widest text-black transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ backgroundColor: GOLD }}>
                  {uploading ? "Wird hochgeladen…" : "PDF hochladen"}
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── SONDERAKTION ── */}
        {tab === "sonderaktion" && (
          <>
            <div className="mb-6 sm:mb-8">
              <h2 className="text-lg sm:text-xl font-semibold">Sonderaktion PDF</h2>
              <p className="text-zinc-400 text-sm mt-1">Laden Sie das PDF für die aktuelle Sonderaktion hoch.</p>
            </div>

            {/* Button-Text */}
            <div className="bg-[#1a1a1a] border border-white/8 p-5 sm:p-6 mb-4 sm:mb-6">
              <h3 className="text-xs uppercase tracking-widest text-zinc-400 mb-1">Button-Text auf der Website</h3>
              <p className="text-xs text-zinc-500 mb-4">
                Text auf dem Startseiten-Button (aktuell: "{sonderaktionLabel}"). Kann jederzeit geändert werden, z. B. jede Woche neu.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={sonderaktionLabelInput}
                  onChange={e => setSonderaktionLabelInput(e.target.value)}
                  maxLength={40}
                  placeholder="Sonderaktion"
                  className="flex-1 bg-black/30 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#c5a485]/60"
                />
                <button
                  disabled={!sonderaktionLabelInput.trim() || savingLabel || sonderaktionLabelInput.trim() === sonderaktionLabel}
                  onClick={handleSonderaktionLabelSave}
                  className="px-6 py-3 text-sm font-semibold uppercase tracking-widest text-black transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  style={{ backgroundColor: GOLD }}>
                  {savingLabel ? "Speichert…" : "Speichern"}
                </button>
              </div>
              <AnimatePresence>
                {labelStatus && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className={`mt-3 flex items-start gap-2 text-sm px-3 py-2 ${labelStatus.type === "success" ? "bg-green-500/10 border border-green-500/20 text-green-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
                    {labelStatus.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                    {labelStatus.msg}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
              {/* Status */}
              <div className="bg-[#1a1a1a] border border-white/8 p-5 sm:p-6">
                <h3 className="text-xs uppercase tracking-widest text-zinc-400 mb-4">Aktueller Status</h3>
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className={`p-2.5 sm:p-3 shrink-0 ${sonderaktionAvailable ? "bg-green-500/10" : "bg-zinc-800"}`}>
                    <FileText className={`w-5 h-5 sm:w-6 sm:h-6 ${sonderaktionAvailable ? "text-green-400" : "text-zinc-500"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{sonderaktionAvailable ? "PDF verfügbar" : "Kein PDF hochgeladen"}</p>
                    <p className="text-xs text-zinc-500 mt-0.5 break-words">
                      {sonderaktionAvailable ? `Hochgeladen: ${formatDate(sonderaktionUploadedAt)}` : "Noch keine Datei vorhanden"}
                    </p>
                  </div>
                </div>
                {sonderaktionAvailable && (
                  <div className="flex flex-wrap gap-2 mt-4 sm:mt-5">
                    <a href="/api/sonderaktion/pdf" target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs px-3 py-2 border border-[#c5a485]/40 text-[#c5a485] hover:bg-[#c5a485]/10 transition-colors">
                      <Eye className="w-3.5 h-3.5" />Vorschau
                    </a>
                    <button onClick={handleSonderaktionDelete}
                      className="flex items-center gap-1.5 text-xs px-3 py-2 border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />Löschen
                    </button>
                  </div>
                )}
              </div>
              {/* Upload */}
              <div className="bg-[#1a1a1a] border border-white/8 p-5 sm:p-6">
                <h3 className="text-xs uppercase tracking-widest text-zinc-400 mb-4">Neues PDF hochladen</h3>
                <div onDragOver={e => { e.preventDefault(); setSonderaktionDragOver(true); }} onDragLeave={() => setSonderaktionDragOver(false)}
                  onDrop={e => { e.preventDefault(); setSonderaktionDragOver(false); const f = e.dataTransfer.files[0]; if (f) setSelectedSonderaktionPdf(f); }}
                  onClick={() => { if (sonderaktionRef.current) sonderaktionRef.current.value = ""; sonderaktionRef.current?.click(); }}
                  className={`border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-all ${sonderaktionDragOver ? "border-[#c5a485] bg-[#c5a485]/5" : selectedSonderaktionPdf ? "border-green-500/50 bg-green-500/5" : "border-white/15 hover:border-white/30"}`}>
                  <input ref={sonderaktionRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={e => e.target.files?.[0] && setSelectedSonderaktionPdf(e.target.files[0])} />
                  {selectedSonderaktionPdf ? (
                    <div><CheckCircle className="w-7 h-7 sm:w-8 sm:h-8 text-green-400 mx-auto mb-2" />
                      <p className="text-sm font-medium truncate">{selectedSonderaktionPdf.name}</p>
                      <p className="text-xs text-zinc-500 mt-1">{(selectedSonderaktionPdf.size / 1024).toFixed(0)} KB</p>
                    </div>
                  ) : (
                    <div><Upload className="w-7 h-7 sm:w-8 sm:h-8 text-zinc-500 mx-auto mb-2" />
                      <p className="text-sm text-zinc-300">PDF hierher ziehen</p>
                      <p className="text-xs text-zinc-500 mt-1">oder klicken zum Auswählen</p>
                    </div>
                  )}
                </div>
                <AnimatePresence>
                  {sonderaktionStatus && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      className={`mt-3 flex items-start gap-2 text-sm px-3 py-2 ${sonderaktionStatus.type === "success" ? "bg-green-500/10 border border-green-500/20 text-green-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
                      {sonderaktionStatus.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                      {sonderaktionStatus.msg}
                    </motion.div>
                  )}
                </AnimatePresence>
                <button disabled={!selectedSonderaktionPdf || sonderaktionUploading} onClick={() => selectedSonderaktionPdf && handleSonderaktionUpload(selectedSonderaktionPdf)}
                  className="mt-4 w-full py-3 text-sm font-semibold uppercase tracking-widest text-black transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ backgroundColor: GOLD }}>
                  {sonderaktionUploading ? "Wird hochgeladen…" : "PDF hochladen"}
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── SPEISEKARTE ── */}
        {tab === "speisekarte" && <MenuAdmin authedFetch={authedFetch} />}

        {/* ── GERICHTE ── */}
        {tab === "gerichte" && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 sm:mb-8">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold">Lieblingsgerichte</h2>
                <p className="text-zinc-400 text-sm mt-1">Gerichte im Carousel verwalten – hinzufügen, bearbeiten, löschen.</p>
              </div>
              <button onClick={openNewForm}
                className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-widest text-black w-full sm:w-auto"
                style={{ backgroundColor: GOLD }}>
                <Plus className="w-4 h-4" />Neues Gericht
              </button>
            </div>
            <AnimatePresence>
              {dishStatus && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  className={`mb-4 flex items-start gap-2 text-sm px-3 py-2 ${dishStatus.type === "success" ? "bg-green-500/10 border border-green-500/20 text-green-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
                  {dishStatus.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  {dishStatus.msg}
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {showForm && (
                <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="bg-[#1a1a1a] border border-white/8 p-5 sm:p-6 mb-6">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-zinc-300">
                      {editingDish ? "Gericht bearbeiten" : "Neues Gericht"}
                    </h3>
                    <button onClick={() => setShowForm(false)} className="text-zinc-500 hover:text-white transition-colors p-1">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <form onSubmit={handleDishSubmit} className="grid sm:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">Name *</label>
                        <input type="text" value={dishForm.name} onChange={e => setDishForm(f => ({ ...f, name: e.target.value }))} required
                          className="w-full bg-[#111] border border-white/10 text-white px-4 py-2.5 text-sm focus:outline-none focus:border-[#c5a485] transition-colors" placeholder="z.B. Margherita" />
                      </div>
                      <div>
                        <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">Beschreibung</label>
                        <textarea value={dishForm.desc} onChange={e => setDishForm(f => ({ ...f, desc: e.target.value }))} rows={3}
                          className="w-full bg-[#111] border border-white/10 text-white px-4 py-2.5 text-sm focus:outline-none focus:border-[#c5a485] transition-colors resize-none"
                          placeholder="Zutaten oder kurze Beschreibung" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">Foto</label>
                      <div onDragOver={e => { e.preventDefault(); setDishDragOver(true); }} onDragLeave={() => setDishDragOver(false)}
                        onDrop={e => { e.preventDefault(); setDishDragOver(false); const f = e.dataTransfer.files[0]; if (f) setDishFile(f); }}
                        onClick={() => dishFileRef.current?.click()}
                        className={`border-2 border-dashed p-5 text-center cursor-pointer transition-all h-[130px] sm:h-[140px] flex flex-col items-center justify-center ${dishDragOver ? "border-[#c5a485] bg-[#c5a485]/5" : dishFile ? "border-green-500/50 bg-green-500/5" : "border-white/15 hover:border-white/30"}`}>
                        <input ref={dishFileRef} type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && setDishFile(e.target.files[0])} />
                        {dishFile
                          ? (<><CheckCircle className="w-6 h-6 text-green-400 mb-1.5" /><p className="text-xs font-medium truncate max-w-full px-2">{dishFile.name}</p></>)
                          : editingDish?.imageUrl
                          ? (<><img src={editingDish.imageUrl} alt="" className="h-14 w-14 object-cover mb-1.5" /><p className="text-xs text-zinc-500">Klicken zum Ersetzen</p></>)
                          : (<><Image className="w-6 h-6 text-zinc-500 mb-1.5" /><p className="text-xs text-zinc-400">Bild hochladen</p></>)}
                      </div>
                      {!dishFile && (
                        <div className="mt-2">
                          <input type="text" value={dishForm.imageUrl} onChange={e => setDishForm(f => ({ ...f, imageUrl: e.target.value }))}
                            className="w-full bg-[#111] border border-white/10 text-white px-3 py-2 text-xs focus:outline-none focus:border-[#c5a485] transition-colors"
                            placeholder="oder Bild-URL eingeben" />
                        </div>
                      )}
                    </div>
                    <div className="sm:col-span-2 flex flex-col sm:flex-row gap-3 sm:justify-end pt-2">
                      <button type="button" onClick={() => setShowForm(false)}
                        className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-zinc-400 border border-white/10 hover:border-white/25 transition-colors">
                        Abbrechen
                      </button>
                      <button type="submit" disabled={dishUploading}
                        className="w-full sm:w-auto px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-black disabled:opacity-50"
                        style={{ backgroundColor: GOLD }}>
                        {dishUploading ? "Wird gespeichert…" : editingDish ? "Speichern" : "Hinzufügen"}
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {dishes.map(dish => (
                <motion.div key={dish.id} layout className="bg-[#1a1a1a] border border-white/8 overflow-hidden group">
                  <div className="relative h-40 sm:h-44 overflow-hidden">
                    <img src={dish.imageUrl} alt={dish.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="p-4">
                    <p className="font-semibold text-sm text-white leading-tight mb-1">{dish.name}</p>
                    <p className="text-xs text-zinc-400 leading-snug line-clamp-2">{dish.desc}</p>
                    <div className="flex gap-2 mt-4">
                      <button onClick={() => openEditForm(dish)}
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-[#c5a485]/40 text-[#c5a485] hover:bg-[#c5a485]/10 transition-colors">
                        <Pencil className="w-3 h-3" />Bearbeiten
                      </button>
                      <button onClick={() => handleDishDelete(dish.id)}
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors">
                        <Trash2 className="w-3 h-3" />Löschen
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}

        {/* ── FEIERN ── */}
        {tab === "feiern" && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 sm:mb-8">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold">Feiern & Events</h2>
                <p className="text-zinc-400 text-sm mt-1">Veranstaltungen verwalten – hinzufügen, bearbeiten, sortieren, aktiv/inaktiv schalten oder löschen. Nur aktive erscheinen auf der Website.</p>
              </div>
              <button onClick={() => { setEditingEvent(null); setEventForm({ title: "", description: "", active: true }); setEventImageFile(null); setEventPdfFile(null); setShowEventForm(true); }}
                className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-widest text-black w-full sm:w-auto"
                style={{ backgroundColor: GOLD }}>
                <Plus className="w-4 h-4" />Neue Veranstaltung
              </button>
            </div>

            <AnimatePresence>
              {eventStatus && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  className={`mb-4 flex items-start gap-2 text-sm px-3 py-2 ${eventStatus.type === "success" ? "bg-green-500/10 border border-green-500/20 text-green-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
                  {eventStatus.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  {eventStatus.msg}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Form */}
            <AnimatePresence>
              {showEventForm && (
                <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="bg-[#1a1a1a] border border-white/8 p-5 sm:p-6 mb-6">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-zinc-300">
                      {editingEvent ? "Veranstaltung bearbeiten" : "Neue Veranstaltung"}
                    </h3>
                    <button onClick={() => setShowEventForm(false)} className="text-zinc-500 hover:text-white transition-colors p-1"><X className="w-4 h-4" /></button>
                  </div>
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    setEventUploading(true); setEventStatus(null);
                    try {
                      const fd = new FormData();
                      fd.append("title", eventForm.title);
                      fd.append("description", eventForm.description);
                      fd.append("active", String(eventForm.active));
                      if (eventImageFile) fd.append("image", eventImageFile);
                      if (eventPdfFile) fd.append("pdf", eventPdfFile);
                      const url = editingEvent ? `${API}/admin/events/${editingEvent.id}` : `${API}/admin/events`;
                      const r = await authedFetch(url, { method: editingEvent ? "PUT" : "POST", body: fd });
                      if (!r.ok) throw new Error((await r.json()).error ?? "Fehler");
                      await fetchEvents();
                      setShowEventForm(false);
                      setEventStatus({ type: "success", msg: editingEvent ? "Gespeichert." : "Hinzugefügt." });
                    } catch (err: any) { setEventStatus({ type: "error", msg: err.message }); }
                    finally { setEventUploading(false); }
                  }} className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">Titel *</label>
                        <input type="text" value={eventForm.title} onChange={e => setEventForm(f => ({ ...f, title: e.target.value }))} required
                          className="w-full bg-[#111] border border-white/10 text-white px-4 py-2.5 text-sm focus:outline-none focus:border-[#c5a485] transition-colors"
                          placeholder="z.B. Hochzeit, Geburtstag…" />
                      </div>
                      <div>
                        <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">Beschreibung</label>
                        <textarea value={eventForm.description} onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))} rows={2}
                          className="w-full bg-[#111] border border-white/10 text-white px-4 py-2.5 text-sm focus:outline-none focus:border-[#c5a485] transition-colors resize-none"
                          placeholder="Kurze Beschreibung der Veranstaltung" />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {/* Image upload */}
                      <div>
                        <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">Foto</label>
                        <div onDragOver={e => { e.preventDefault(); setEventImgDragOver(true); }} onDragLeave={() => setEventImgDragOver(false)}
                          onDrop={e => { e.preventDefault(); setEventImgDragOver(false); const f = e.dataTransfer.files[0]; if (f?.type.startsWith("image/")) setEventImageFile(f); }}
                          onClick={() => eventImageRef.current?.click()}
                          className={`border-2 border-dashed p-5 text-center cursor-pointer transition-all h-[120px] flex flex-col items-center justify-center ${eventImgDragOver ? "border-[#c5a485] bg-[#c5a485]/5" : eventImageFile ? "border-green-500/50 bg-green-500/5" : "border-white/15 hover:border-white/30"}`}>
                          <input ref={eventImageRef} type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && setEventImageFile(e.target.files[0])} />
                          {eventImageFile ? (<><CheckCircle className="w-5 h-5 text-green-400 mb-1" /><p className="text-xs truncate max-w-full px-2">{eventImageFile.name}</p></>)
                            : editingEvent?.imageUrl ? (<><img src={editingEvent.imageUrl} alt="" className="h-12 w-12 object-cover mb-1" /><p className="text-xs text-zinc-500">Klicken zum Ersetzen</p></>)
                            : (<><Image className="w-5 h-5 text-zinc-500 mb-1" /><p className="text-xs text-zinc-400">Bild hochladen</p></>)}
                        </div>
                      </div>
                      {/* PDF upload */}
                      <div>
                        <label className="block text-xs text-zinc-400 uppercase tracking-widest mb-2">PDF (Mehr erfahren)</label>
                        <div onDragOver={e => { e.preventDefault(); setEventPdfDragOver(true); }} onDragLeave={() => setEventPdfDragOver(false)}
                          onDrop={e => { e.preventDefault(); setEventPdfDragOver(false); const f = e.dataTransfer.files[0]; if (f?.type === "application/pdf") setEventPdfFile(f); }}
                          onClick={() => eventPdfRef.current?.click()}
                          className={`border-2 border-dashed p-5 text-center cursor-pointer transition-all h-[120px] flex flex-col items-center justify-center ${eventPdfDragOver ? "border-[#c5a485] bg-[#c5a485]/5" : eventPdfFile ? "border-green-500/50 bg-green-500/5" : "border-white/15 hover:border-white/30"}`}>
                          <input ref={eventPdfRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={e => e.target.files?.[0] && setEventPdfFile(e.target.files[0])} />
                          {eventPdfFile ? (<><CheckCircle className="w-5 h-5 text-green-400 mb-1" /><p className="text-xs truncate max-w-full px-2">{eventPdfFile.name}</p></>)
                            : editingEvent?.pdfUrl ? (<><FileText className="w-5 h-5 text-[#c5a485] mb-1" /><p className="text-xs text-zinc-400">PDF vorhanden. Klicken zum Ersetzen</p></>)
                            : (<><FileText className="w-5 h-5 text-zinc-500 mb-1" /><p className="text-xs text-zinc-400">PDF hochladen</p></>)}
                        </div>
                      </div>
                    </div>
                    <label className="flex items-center gap-3 cursor-pointer select-none w-fit">
                      <input type="checkbox" checked={eventForm.active}
                        onChange={e => setEventForm(f => ({ ...f, active: e.target.checked }))}
                        className="w-4 h-4 accent-[#c5a485]" />
                      <span className="text-sm text-zinc-300">Auf der Website anzeigen (aktiv)</span>
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3 sm:justify-end pt-1">
                      <button type="button" onClick={() => setShowEventForm(false)}
                        className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-zinc-400 border border-white/10 hover:border-white/25 transition-colors">
                        Abbrechen
                      </button>
                      <button type="submit" disabled={eventUploading}
                        className="w-full sm:w-auto px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-black disabled:opacity-50"
                        style={{ backgroundColor: GOLD }}>
                        {eventUploading ? "Wird gespeichert…" : editingEvent ? "Speichern" : "Hinzufügen"}
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Event list with reorder */}
            <div className="space-y-3">
              {events.length === 0 && (
                <p className="text-zinc-500 text-sm text-center py-12">Noch keine Veranstaltungen. Klicken Sie auf „Neue Veranstaltung".</p>
              )}
              {events.map((ev, idx) => (
                <motion.div key={ev.id} layout className="bg-[#1a1a1a] border border-white/8 flex gap-4 p-4 items-start">
                  {/* Reorder buttons */}
                  <div className="flex flex-col gap-1 shrink-0 mt-0.5">
                    <button onClick={async () => {
                      if (idx === 0) return;
                      const ids = events.map(e => e.id);
                      [ids[idx - 1], ids[idx]] = [ids[idx], ids[idx - 1]];
                      const r = await authedFetch(`${API}/admin/events/reorder`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
                      if (r.ok) setEvents(await r.json());
                    }} disabled={idx === 0} className="p-1 text-zinc-500 hover:text-white disabled:opacity-20 transition-colors">
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={async () => {
                      if (idx === events.length - 1) return;
                      const ids = events.map(e => e.id);
                      [ids[idx], ids[idx + 1]] = [ids[idx + 1], ids[idx]];
                      const r = await authedFetch(`${API}/admin/events/reorder`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
                      if (r.ok) setEvents(await r.json());
                    }} disabled={idx === events.length - 1} className="p-1 text-zinc-500 hover:text-white disabled:opacity-20 transition-colors">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {/* Image thumbnail */}
                  {ev.imageUrl && (
                    <div className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 overflow-hidden bg-zinc-800 transition-opacity ${ev.active === false ? "opacity-40" : ""}`}>
                      <img src={ev.imageUrl} alt={ev.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  {/* Info */}
                  <div className={`flex-1 min-w-0 transition-opacity ${ev.active === false ? "opacity-50" : ""}`}>
                    <p className="font-semibold text-sm text-white leading-tight">
                      {ev.title}
                      {ev.active === false && (
                        <span className="ml-2 align-middle px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-zinc-700 text-zinc-300">Inaktiv</span>
                      )}
                    </p>
                    <p className="text-xs text-zinc-400 mt-1 leading-snug line-clamp-2">{ev.description}</p>
                    {ev.pdfUrl && (
                      <a href={ev.pdfUrl} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] mt-2 text-[#c5a485] hover:underline">
                        <FileText className="w-3 h-3" />PDF anzeigen
                      </a>
                    )}
                  </div>
                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                    <button onClick={async () => {
                      const next = ev.active === false;
                      const r = await authedFetch(`${API}/admin/events/${ev.id}/active`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ active: next }),
                      });
                      if (r.ok) {
                        setEvents(prev => prev.map(e => e.id === ev.id ? { ...e, active: next } : e));
                        setEventStatus({ type: "success", msg: next ? "Auf der Website sichtbar." : "Auf der Website ausgeblendet." });
                      } else {
                        setEventStatus({ type: "error", msg: "Status konnte nicht geändert werden." });
                      }
                    }}
                      title={ev.active === false ? "Aktivieren (auf der Website anzeigen)" : "Deaktivieren (auf der Website ausblenden)"}
                      className={`flex items-center gap-1.5 text-xs px-3 py-1.5 border transition-colors ${ev.active === false ? "border-green-500/30 text-green-400 hover:bg-green-500/10" : "border-zinc-500/40 text-zinc-300 hover:bg-white/5"}`}>
                      {ev.active === false ? <><Eye className="w-3 h-3" />Aktivieren</> : <><EyeOff className="w-3 h-3" />Deaktivieren</>}
                    </button>
                    <button onClick={() => { setEditingEvent(ev); setEventForm({ title: ev.title, description: ev.description, active: ev.active !== false }); setEventImageFile(null); setEventPdfFile(null); setShowEventForm(true); }}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-[#c5a485]/40 text-[#c5a485] hover:bg-[#c5a485]/10 transition-colors">
                      <Pencil className="w-3 h-3" />Bearbeiten
                    </button>
                    <button onClick={async () => {
                      if (!confirm("Veranstaltung löschen?")) return;
                      const r = await authedFetch(`${API}/admin/events/${ev.id}`, { method: "DELETE" });
                      if (r.ok) { setEvents(prev => prev.filter(e => e.id !== ev.id)); setEventStatus({ type: "success", msg: "Gelöscht." }); }
                    }} className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 className="w-3 h-3" />Löschen
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}

        {/* ── RESERVIERUNGEN ── */}
        {tab === "reservierungen" && (() => {
          /* ── calendar helpers ── */
          const year = calendarDate.getFullYear();
          const month = calendarDate.getMonth();
          const firstWeekday = new Date(year, month, 1).getDay(); // 0=Sun
          // shift so Monday=0
          const startOffset = (firstWeekday + 6) % 7;
          const daysInMonth = new Date(year, month + 1, 0).getDate();
          const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

          // per-day counts
          const countsByDay: Record<string, { bestätigt: number; neu: number; total: number }> = {};
          reservations.forEach(r => {
            if (!countsByDay[r.date]) countsByDay[r.date] = { bestätigt: 0, neu: 0, total: 0 };
            countsByDay[r.date].total++;
            if (r.status === "bestätigt") countsByDay[r.date].bestätigt++;
            if (r.status === "neu") countsByDay[r.date].neu++;
          });

          const todayStr = new Date().toISOString().slice(0, 10);
          const monthNames = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
          const dayLabels = ["Mo","Di","Mi","Do","Fr","Sa","So"];

          const filteredReservations = selectedDay
            ? reservations.filter(r => r.date === selectedDay)
            : reservations;

          return (
            <>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
                <div>
                  <h2 className="text-lg sm:text-xl font-semibold">Reservierungen</h2>
                  <p className="text-zinc-400 text-sm mt-1 flex items-center gap-1.5 flex-wrap">
                    <RefreshCw className="w-3 h-3 animate-spin shrink-0" style={{ animationDuration: "3s" }} />
                    Echtzeit alle 2 Sek.
                    {lastRefresh && <span className="text-zinc-600">— {lastRefresh.toLocaleTimeString("de-DE")}</span>}
                  </p>
                </div>
                <button
                  onClick={() => setSoundEnabled(s => !s)}
                  className={`flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-widest border transition-colors shrink-0 ${soundEnabled ? "border-[#c5a485]/40 text-[#c5a485]" : "border-white/10 text-zinc-500"}`}>
                  {soundEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                  {soundEnabled ? "Ton an" : "Ton aus"}
                </button>
              </div>

              {/* ── CALENDAR ── */}
              <div className="bg-[#1a1a1a] border border-white/8 rounded-xl p-4 sm:p-5 mb-6">
                {/* Month nav */}
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={() => setCalendarDate(d => { const n = new Date(d); n.setMonth(n.getMonth() - 1); return n; })}
                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/6 rounded-lg transition-colors">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold tracking-wide">{monthNames[month]} {year}</span>
                  <button
                    onClick={() => setCalendarDate(d => { const n = new Date(d); n.setMonth(n.getMonth() + 1); return n; })}
                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/6 rounded-lg transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Day labels */}
                <div className="grid grid-cols-7 mb-1">
                  {dayLabels.map(d => (
                    <div key={d} className="text-center text-[10px] uppercase tracking-widest text-zinc-600 pb-2">{d}</div>
                  ))}
                </div>

                {/* Day cells */}
                <div className="grid grid-cols-7 gap-0.5">
                  {Array.from({ length: totalCells }).map((_, i) => {
                    const dayNum = i - startOffset + 1;
                    if (dayNum < 1 || dayNum > daysInMonth) {
                      return <div key={i} className="aspect-square" />;
                    }
                    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                    const counts = countsByDay[dateStr];
                    const isToday = dateStr === todayStr;
                    const isSelected = selectedDay === dateStr;

                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedDay(prev => prev === dateStr ? null : dateStr)}
                        className={`relative aspect-square flex flex-col items-center justify-center rounded-lg transition-all text-xs font-medium
                          ${isSelected ? "ring-2 ring-[#c5a485] bg-[#c5a485]/15 text-white"
                            : isToday ? "bg-white/6 text-white"
                            : counts ? "hover:bg-white/6 text-zinc-200"
                            : "hover:bg-white/4 text-zinc-600"}`}
                      >
                        <span className={`text-[11px] sm:text-xs leading-none mb-0.5 ${isToday && !isSelected ? "font-bold" : ""}`}>{dayNum}</span>
                        {counts && (
                          <div className="flex gap-0.5 mt-0.5">
                            {counts.bestätigt > 0 && (
                              <span className="inline-flex items-center justify-center min-w-[14px] h-3.5 px-1 rounded-full text-[9px] font-bold bg-green-500/80 text-white leading-none">
                                {counts.bestätigt}
                              </span>
                            )}
                            {counts.neu > 0 && (
                              <span className="inline-flex items-center justify-center min-w-[14px] h-3.5 px-1 rounded-full text-[9px] font-bold text-black leading-none"
                                style={{ backgroundColor: GOLD }}>
                                {counts.neu}
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex items-center gap-4 mt-4 pt-3 border-t border-white/6 text-[10px] text-zinc-500">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500/80 inline-block" />Bestätigt
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: GOLD }} />Neu / Ausstehend
                  </span>
                  {selectedDay && (
                    <button onClick={() => setSelectedDay(null)}
                      className="ml-auto flex items-center gap-1 text-[#c5a485] hover:text-white transition-colors">
                      <X className="w-3 h-3" />Filter aufheben
                    </button>
                  )}
                </div>
              </div>

              {/* Selected day heading */}
              {selectedDay && (
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="w-4 h-4 shrink-0" style={{ color: GOLD }} />
                  <span className="text-sm font-semibold">{formatReservDate(selectedDay)}</span>
                  <span className="text-xs text-zinc-500">
                    — {filteredReservations.length} {filteredReservations.length === 1 ? "Reservierung" : "Reservierungen"}
                  </span>
                </div>
              )}

              {/* List */}
              {filteredReservations.length === 0 ? (
                <div className="text-center py-14 bg-[#1a1a1a] border border-white/8 rounded-xl">
                  <CalendarCheck className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400 text-sm">
                    {selectedDay ? "Keine Reservierungen für diesen Tag." : "Noch keine Reservierungen eingegangen."}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReservations.map(r => (
                    <motion.div
                      key={r.id}
                      layout
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`bg-[#1a1a1a] border p-4 sm:p-5 transition-colors rounded-xl ${!r.seen ? "border-[#c5a485]/40" : "border-white/8"}`}
                    >
                      <div className="flex items-center gap-2 flex-wrap mb-3">
                        {!r.seen && (
                          <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 text-black rounded-sm"
                            style={{ backgroundColor: GOLD }}>NEU</span>
                        )}
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 border rounded-sm ${STATUS_COLORS[r.status]}`}>
                          {STATUS_LABELS[r.status]}
                        </span>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2 mb-3">
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                          <span className="flex items-center gap-1.5 font-semibold text-white">
                            <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: GOLD }} />
                            {formatReservDate(r.date)}
                          </span>
                          <span className="flex items-center gap-1.5 text-zinc-300">
                            <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />{r.time} Uhr
                          </span>
                          <span className="flex items-center gap-1.5 text-zinc-300">
                            <Users className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                            {r.guests} {r.guests === "1" ? "Person" : "Personen"}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-zinc-300">
                          <span className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 shrink-0" />{r.firstName} {r.lastName}
                          </span>
                          <a href={`tel:${r.phone}`} className="flex items-center gap-1.5 hover:text-[#c5a485] transition-colors">
                            <Phone className="w-3.5 h-3.5 shrink-0" />{r.phone}
                          </a>
                          <a href={`mailto:${r.email}`} className="flex items-center gap-1.5 hover:text-[#c5a485] transition-colors break-all">
                            <Mail className="w-3.5 h-3.5 shrink-0" />{r.email}
                          </a>
                        </div>
                      </div>

                      {r.notes && <p className="text-sm text-zinc-400 italic mb-2">"{r.notes}"</p>}
                      <p className="text-xs text-zinc-500 mb-3">Eingegangen: {formatDate(r.createdAt)}</p>

                      <div className="flex flex-wrap gap-2 pt-3 border-t border-white/6">
                        {r.status !== "bestätigt" && (
                          <button onClick={() => requestStatusChange(r, "bestätigt")}
                            className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-green-500/30 text-green-400 hover:bg-green-500/10 transition-colors">
                            <CheckCircle className="w-3 h-3" />Bestätigen
                          </button>
                        )}
                        {r.status !== "storniert" && (
                          <button onClick={() => requestStatusChange(r, "storniert")}
                            className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors">
                            <X className="w-3 h-3" />Stornieren
                          </button>
                        )}
                        <button onClick={() => deleteReservation(r.id)}
                          className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-white/10 text-zinc-500 hover:text-red-400 hover:border-red-500/30 transition-colors">
                          <Trash2 className="w-3 h-3" />Löschen
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </>
          );
        })()}

        {/* ── EINSTELLUNGEN ── */}
        {tab === "einstellungen" && (
          <SettingsPanel adminToken={sessionStorage.getItem("admin_token") ?? ""} />
        )}

        {tab === "seo" && <SeoTab authedFetch={authedFetch} />}

      </div>

      {/* ── EMAIL PREVIEW MODAL ── */}
      <AnimatePresence>
        {emailPreview && (() => {
          const { reservation: r, newStatus } = emailPreview;
          const isConfirmed = newStatus === "bestätigt";
          const isCancelled = newStatus === "storniert";

          const subject = isConfirmed
            ? `Reservierung bestätigt – ${r.date} um ${r.time} Uhr`
            : isCancelled
            ? `Reservierung storniert – ${r.date} um ${r.time} Uhr`
            : `Ihre Reservierung wurde aktualisiert – ${r.date} um ${r.time} Uhr`;

          const heading = isConfirmed
            ? "Ihre Reservierung wurde bestätigt"
            : isCancelled
            ? "Ihre Reservierung wurde storniert"
            : "Ihre Reservierung wurde aktualisiert";

          const bodySnippet = isConfirmed
            ? `Wir freuen uns, Ihnen mitteilen zu können, dass Ihre Reservierung bei uns bestätigt wurde.`
            : isCancelled
            ? `Wir möchten Sie darüber informieren, dass Ihre Reservierung leider storniert wurde.`
            : `Wir möchten Sie darüber informieren, dass Ihre Reservierung aktualisiert wurde.`;

          const accentColor = isConfirmed ? "text-green-400" : isCancelled ? "text-red-400" : "text-amber-400";
          const badgeCls = isConfirmed
            ? "text-green-400 bg-green-500/10 border-green-500/30"
            : isCancelled
            ? "text-red-400 bg-red-500/10 border-red-500/30"
            : "text-amber-400 bg-amber-500/10 border-amber-500/30";

          return (
            <motion.div
              key="email-preview-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
              onClick={() => setEmailPreview(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.18 }}
                className="relative w-full max-w-md bg-[#111] border border-white/12 rounded-2xl shadow-2xl overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                {/* Modal header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 shrink-0" style={{ color: GOLD }} />
                    <span className="text-sm font-semibold text-white">E-Mail-Vorschau</span>
                  </div>
                  <button
                    onClick={() => setEmailPreview(null)}
                    className="p-1 text-zinc-500 hover:text-white transition-colors rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Preview content */}
                <div className="px-5 py-4 space-y-4">
                  {/* Status badge */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500 uppercase tracking-widest">Neuer Status</span>
                    <span className={`text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 border rounded-sm ${badgeCls}`}>
                      {STATUS_LABELS[newStatus]}
                    </span>
                  </div>

                  {/* Envelope summary */}
                  <div className="bg-[#1a1a1a] border border-white/8 rounded-xl p-4 space-y-3 text-sm">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-0.5">An</p>
                      <p className="text-white font-medium">{r.firstName} {r.lastName}</p>
                      <p className="text-zinc-400 text-xs">{r.email}</p>
                    </div>
                    <div className="border-t border-white/6 pt-3">
                      <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-0.5">Betreff</p>
                      <p className="text-zinc-200 leading-snug">{subject}</p>
                    </div>
                    <div className="border-t border-white/6 pt-3">
                      <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Inhalt</p>
                      <p className={`text-xs font-semibold mb-1 ${accentColor}`}>{heading}</p>
                      <p className="text-zinc-400 text-xs leading-relaxed">{bodySnippet}</p>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-[9px] uppercase tracking-widest text-zinc-600 mb-0.5">Datum</p>
                          <p className="text-zinc-300">{r.date}</p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-widest text-zinc-600 mb-0.5">Uhrzeit</p>
                          <p className="text-zinc-300">{r.time} Uhr</p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-widest text-zinc-600 mb-0.5">Personen</p>
                          <p className="text-zinc-300">{r.guests}</p>
                        </div>
                      </div>
                      {r.notes && (
                        <div className="mt-2">
                          <p className="text-[9px] uppercase tracking-widest text-zinc-600 mb-0.5">Anmerkungen</p>
                          <p className="text-zinc-400 text-xs italic">"{r.notes}"</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-500">
                    Diese E-Mail wird nach der Bestätigung automatisch an den Gast gesendet.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2 px-5 pb-5">
                  <button
                    onClick={() => setEmailPreview(null)}
                    className="flex-1 text-xs px-4 py-2.5 border border-white/10 text-zinc-400 hover:text-white hover:border-white/20 transition-colors rounded-lg"
                  >
                    Abbrechen
                  </button>
                  <button
                    onClick={confirmStatusChange}
                    className={`flex-1 text-xs px-4 py-2.5 font-semibold rounded-lg transition-colors ${
                      isConfirmed
                        ? "bg-green-600 hover:bg-green-500 text-white"
                        : isCancelled
                        ? "bg-red-700 hover:bg-red-600 text-white"
                        : "bg-[#c5a485] hover:bg-[#d4b394] text-black"
                    }`}
                  >
                    {isConfirmed ? "Bestätigen & E-Mail senden" : isCancelled ? "Stornieren & E-Mail senden" : "Speichern & E-Mail senden"}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════ SETTINGS PANEL ═══════════════════════════════ */
function SettingsPanel({ adminToken }: { adminToken: string }) {
  return (
    <div className="max-w-2xl mx-auto space-y-3">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-1" style={{ fontFamily: "'Playfair Display', serif" }}>
          Einstellungen
        </h2>
        <p className="text-sm text-zinc-500">Website-Konfiguration und Integrationen verwalten.</p>
      </div>
      <ContactInfoSettings adminToken={adminToken} />
      <InstagramPostPicker adminToken={adminToken} />
      <InstagramSettings adminToken={adminToken} />
    </div>
  );
}

/* ─────────────────────── Contact Info Settings ──────────────────────── */
interface RestaurantInfo { name: string; address: string; phone: string; email: string; lat: number; lng: number }

function ContactInfoSettings({ adminToken }: { adminToken: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<RestaurantInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (form !== null) return;
    setLoading(true); setError(null);
    try {
      const r = await fetch(`${API}/admin/info`, { headers: { Authorization: `Bearer ${adminToken}` } });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Fehler beim Laden");
      setForm(d);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true); setSaved(false); setError(null);
    try {
      const r = await fetch(`${API}/admin/info`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ ...form, lat: Number(form.lat), lng: Number(form.lng) }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Fehler beim Speichern");
      setForm(d);
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  }

  useEffect(() => { if (open) load(); }, [open]);

  function field(key: keyof RestaurantInfo, label: string, icon: React.ReactNode, type = "text") {
    return (
      <div className="space-y-1">
        <label className="text-xs text-zinc-400 flex items-center gap-1.5">{icon}{label}</label>
        <input
          type={type}
          step={type === "number" ? "any" : undefined}
          value={form?.[key] ?? ""}
          onChange={(e) => setForm((f) => f ? { ...f, [key]: type === "number" ? e.target.value : e.target.value } : f)}
          className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#c5a485] transition-colors"
        />
      </div>
    );
  }

  return (
    <div className="border border-white/8 rounded-xl overflow-hidden bg-[#111]">
      <button onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(197,164,133,0.15)" }}>
            <MapPin className="w-4 h-4" style={{ color: "#c5a485" }} />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-white">Kontaktdaten &amp; Standort</p>
            <p className="text-xs text-zinc-500 mt-0.5">Name, Adresse, Telefon, E-Mail und GPS-Koordinaten</p>
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="px-5 pb-5 pt-1 border-t border-white/8">
              {loading && (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-5 h-5 animate-spin text-zinc-500" />
                  <span className="ml-2 text-sm text-zinc-500">Wird geladen…</span>
                </div>
              )}
              {error && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-900/20 border border-red-800/30 rounded-lg px-3 py-2 mt-3">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />{error}
                </div>
              )}
              {!loading && form && (
                <form onSubmit={handleSave} className="space-y-3 pt-3">
                  {field("name", "Restaurantname", <UtensilsCrossed className="w-3 h-3" />)}
                  {field("address", "Adresse", <MapPin className="w-3 h-3" />)}
                  <div className="grid grid-cols-2 gap-3">
                    {field("phone", "Telefon", <Phone className="w-3 h-3" />)}
                    {field("email", "E-Mail", <Mail className="w-3 h-3" />, "email")}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {field("lat", "Breitengrad (lat)", <MapPin className="w-3 h-3" />, "number")}
                    {field("lng", "Längengrad (lng)", <MapPin className="w-3 h-3" />, "number")}
                  </div>

                  <button type="submit" disabled={saving}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-opacity disabled:opacity-40 mt-1"
                    style={{ backgroundColor: GOLD, color: "#1c1917" }}>
                    {saving ? <><RefreshCw className="w-4 h-4 animate-spin" /> Wird gespeichert…</> : <><CheckCircle className="w-4 h-4" /> Änderungen speichern</>}
                  </button>

                  {saved && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="flex items-center gap-2 text-xs text-green-400 bg-green-900/20 border border-green-800/30 rounded-lg px-3 py-2">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Kontaktdaten wurden gespeichert.
                    </motion.div>
                  )}
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────── Instagram Post Picker ──────────────────────── */
interface IGPost { id: string; media_type: string; media_url: string; thumbnail_url?: string; permalink: string; caption?: string; timestamp?: string }

function InstagramPostPicker({ adminToken }: { adminToken: string }) {
  const [open, setOpen] = useState(false);
  const [posts, setPosts] = useState<IGPost[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (posts.length > 0) return;
    setLoading(true); setError(null);
    try {
      const r = await fetch("/api/admin/instagram/all-posts", { headers: { Authorization: `Bearer ${adminToken}` } });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Fehler");
      setPosts(d.posts ?? []);
      setPinnedIds(d.pinnedIds ?? []);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  function toggle(id: string) {
    setPinnedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }

  async function save() {
    setSaving(true); setSaved(false);
    try {
      const r = await fetch("/api/admin/instagram/pinned", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ ids: pinnedIds }),
      });
      if (!r.ok) throw new Error("Fehler beim Speichern");
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  }

  useEffect(() => { if (open) load(); }, [open]);

  return (
    <div className="border border-white/8 rounded-xl overflow-hidden bg-[#111]">
      <button onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(197,164,133,0.15)" }}>
            <Image className="w-4 h-4" style={{ color: "#c5a485" }} />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-white">Angezeigte Beiträge</p>
            <p className="text-xs text-zinc-500 mt-0.5">
              {pinnedIds.length > 0 ? `${pinnedIds.length} Beitrag${pinnedIds.length > 1 ? "e" : ""} ausgewählt` : "Automatisch (neueste 3)"}
            </p>
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="px-5 pb-5 pt-1 border-t border-white/8 space-y-4">
              <p className="text-xs text-zinc-500 leading-relaxed pt-2">
                Wählen Sie bis zu <strong className="text-zinc-300">3 Beiträge</strong> aus, die auf der Website angezeigt werden sollen. Die Reihenfolge entspricht Ihrer Auswahl.
              </p>

              {loading && (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-5 h-5 animate-spin text-zinc-500" />
                  <span className="ml-2 text-sm text-zinc-500">Beiträge werden geladen…</span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-900/20 border border-red-800/30 rounded-lg px-3 py-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {error}
                </div>
              )}

              {!loading && posts.length > 0 && (
                <>
                  {/* Selection order indicator */}
                  {pinnedIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      {pinnedIds.map((id, i) => {
                        const p = posts.find((x) => x.id === id);
                        const thumb = p?.media_type === "VIDEO" ? p.thumbnail_url : p?.media_url;
                        return (
                          <div key={id} className="relative">
                            <div className="w-12 h-12 rounded-lg overflow-hidden border-2" style={{ borderColor: "#c5a485" }}>
                              {thumb ? <img src={thumb} className="w-full h-full object-cover" alt="" /> : <div className="w-full h-full bg-zinc-800" />}
                            </div>
                            <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center text-black"
                              style={{ backgroundColor: "#c5a485" }}>{i + 1}</span>
                          </div>
                        );
                      })}
                      <button onClick={() => setPinnedIds([])} className="text-xs text-zinc-600 hover:text-zinc-400 ml-1">Auswahl zurücksetzen</button>
                    </div>
                  )}

                  {/* Grid of all posts */}
                  <div className="grid grid-cols-4 gap-2">
                    {posts.map((post) => {
                      const thumb = post.media_type === "VIDEO" ? post.thumbnail_url : post.media_url;
                      const idx = pinnedIds.indexOf(post.id);
                      const selected = idx !== -1;
                      return (
                        <button key={post.id} onClick={() => toggle(post.id)}
                          className="relative aspect-square rounded-lg overflow-hidden group"
                          style={{ border: selected ? "2px solid #c5a485" : "2px solid transparent", outline: "none" }}>
                          {thumb
                            ? <img src={thumb} alt="" className="w-full h-full object-cover" />
                            : <div className="w-full h-full bg-zinc-800 flex items-center justify-center"><Instagram className="w-4 h-4 text-zinc-600" /></div>}
                          {/* overlay */}
                          <div className={`absolute inset-0 transition-colors ${selected ? "bg-black/30" : "bg-black/0 group-hover:bg-black/20"}`} />
                          {selected && (
                            <span className="absolute top-1 left-1 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center text-black z-10"
                              style={{ backgroundColor: "#c5a485" }}>{idx + 1}</span>
                          )}
                          {post.media_type === "VIDEO" && (
                            <span className="absolute bottom-1 right-1 text-[8px] bg-black/60 text-white px-1 rounded font-bold">REEL</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button onClick={save} disabled={saving}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-opacity disabled:opacity-40"
                    style={{ backgroundColor: "#c5a485", color: "#1c1917" }}>
                    {saving ? <><RefreshCw className="w-4 h-4 animate-spin" /> Wird gespeichert…</> : <><CheckCircle className="w-4 h-4" /> Auswahl speichern</>}
                  </button>

                  {saved && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="flex items-center gap-2 text-xs text-green-400 bg-green-900/20 border border-green-800/30 rounded-lg px-3 py-2">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Auswahl gespeichert. Die Website zeigt jetzt Ihre ausgewählten Beiträge.
                    </motion.div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────── Instagram Settings Card ──────────────────────── */
function InstagramSettings({ adminToken }: { adminToken: string }) {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ configured: boolean; savedAt: string | null; expiresInDays: number | null } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/admin/instagram/status", { headers: { Authorization: `Bearer ${adminToken}` } })
      .then((r) => r.json())
      .then((d) => setStatus(d))
      .catch(() => {});
  }, [saved]);

  async function handleSave() {
    if (!token.trim()) return;
    setLoading(true); setError(null); setSaved(false);
    try {
      const res = await fetch("/api/admin/instagram/save-token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ shortToken: token.trim() }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Fehler beim Speichern");
      setSaved(true);
      setToken("");
      setTimeout(() => setSaved(false), 4000);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const daysLeft = status?.expiresInDays ?? null;
  const isExpiringSoon = daysLeft !== null && daysLeft < 10;

  return (
    <div className="border border-white/8 rounded-xl overflow-hidden bg-[#111]">
      {/* Card Header */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(197,164,133,0.15)" }}>
            <Instagram className="w-4 h-4" style={{ color: "#c5a485" }} />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-white">Instagram-Feed</p>
            <p className="text-xs text-zinc-500 mt-0.5">
              {status === null
                ? "Wird geladen…"
                : status.configured
                  ? `Verbunden · ${daysLeft !== null ? `noch ${daysLeft} Tage gültig` : "aktiv"}`
                  : "Nicht verbunden"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {status?.configured && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${isExpiringSoon ? "bg-amber-900/40 text-amber-400" : "bg-green-900/40 text-green-400"}`}>
              {isExpiringSoon ? "Bald ablaufend" : "Aktiv"}
            </span>
          )}
          <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </div>
      </button>

      {/* Expanded Content */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-1 space-y-5 border-t border-white/8">

              {/* Current status detail */}
              {status?.configured && status.savedAt && (
                <div className="flex items-start gap-3 bg-white/[0.03] rounded-lg px-4 py-3 text-xs text-zinc-400">
                  <CheckCircle className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                  <div>
                    <p>Token aktiv seit <span className="text-zinc-200">{new Date(status.savedAt).toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" })}</span></p>
                    {daysLeft !== null && (
                      <p className="mt-0.5">
                        Gültig noch ca. <span className={isExpiringSoon ? "text-amber-400 font-semibold" : "text-zinc-200"}>{daysLeft} Tage</span>
                        {isExpiringSoon && " — Bitte Token erneuern!"}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Instructions */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Token erneuern</p>
                <ol className="text-xs text-zinc-500 space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>
                    <a href="https://developers.facebook.com/tools/explorer" target="_blank" rel="noopener noreferrer"
                      className="underline hover:text-zinc-300 transition-colors" style={{ color: "#c5a485" }}>
                      Graph API Explorer
                    </a>
                    {" "}öffnen → App auswählen
                  </li>
                  <li>Berechtigung <code className="bg-zinc-800 px-1 rounded">instagram_basic</code> hinzufügen</li>
                  <li><strong className="text-zinc-300">Token generieren</strong> → kopieren → unten einfügen</li>
                </ol>
              </div>

              {/* Token input */}
              <div className="space-y-2">
                <div className="relative">
                  <input
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="IGAA… Token hier einfügen"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#c5a485] pr-10 font-mono"
                  />
                  {token && (
                    <button onClick={() => { navigator.clipboard.writeText(token); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  onClick={handleSave}
                  disabled={loading || !token.trim()}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-opacity disabled:opacity-40"
                  style={{ backgroundColor: "#c5a485", color: "#1c1917" }}
                >
                  {loading
                    ? <><RefreshCw className="w-4 h-4 animate-spin" /> Wird gespeichert…</>
                    : <><Instagram className="w-4 h-4" /> Token speichern & aktivieren</>}
                </button>
              </div>

              {/* Feedback */}
              {saved && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-xs text-green-400 bg-green-900/20 border border-green-800/30 rounded-lg px-3 py-2">
                  <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                  Token erfolgreich gespeichert. Instagram-Feed ist jetzt aktiv.
                </motion.div>
              )}
              {error && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-xs text-red-400 bg-red-900/20 border border-red-800/30 rounded-lg px-3 py-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {error}
                </motion.div>
              )}

              <p className="text-[11px] text-zinc-700 leading-relaxed">
                Der Token wird sicher auf dem Server gespeichert und ist ca. 60 Tage gültig.
                Nach Ablauf einfach einen neuen Token generieren und hier einfügen.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────── SEO Tab ─────────────────────────── */

interface SeoPage { title: string; description: string; keywords: string; }
interface SeoConfig {
  pages: Record<string, SeoPage>;
  google: { analyticsId: string; adsId: string; searchConsoleVerification: string; };
}

const PAGES_META = [
  { key: "home",        label: "Startseite",  path: "/" },
  { key: "speisekarte", label: "Speisekarte", path: "/speisekarte" },
  { key: "ueber-uns",   label: "Über Uns",    path: "/ueber-uns" },
  { key: "kontakt",     label: "Kontakt",     path: "/kontakt" },
  { key: "impressum",   label: "Impressum",   path: "/impressum" },
  { key: "datenschutz", label: "Datenschutz", path: "/datenschutz" },
];

const EMPTY_PAGE: SeoPage = { title: "", description: "", keywords: "" };

function SeoTab({ authedFetch }: { authedFetch: (url: string, opts?: RequestInit) => Promise<Response> }) {
  const [cfg, setCfg] = useState<SeoConfig>({
    pages: Object.fromEntries(PAGES_META.map(p => [p.key, { ...EMPTY_PAGE }])),
    google: { analyticsId: "", adsId: "", searchConsoleVerification: "" },
  });
  const [seoLoading, setSeoLoading] = useState(true);
  const [seoSaving, setSeoSaving] = useState(false);
  const [seoSaved, setSeoSaved] = useState(false);
  const [seoError, setSeoError] = useState("");
  const [openPage, setOpenPage] = useState<string>("home");

  useEffect(() => {
    authedFetch(`${API}/admin/seo`)
      .then(r => r.json())
      .then(data => { setCfg(data); setSeoLoading(false); })
      .catch(() => setSeoLoading(false));
  }, []);

  const setPageField = (key: string, field: keyof SeoPage, value: string) =>
    setCfg(prev => ({
      ...prev,
      pages: { ...prev.pages, [key]: { ...(prev.pages[key] ?? EMPTY_PAGE), [field]: value } },
    }));

  const setGoogleField = (field: keyof SeoConfig["google"], value: string) =>
    setCfg(prev => ({ ...prev, google: { ...prev.google, [field]: value } }));

  const handleSeoSave = async () => {
    setSeoSaving(true); setSeoError(""); setSeoSaved(false);
    try {
      const r = await authedFetch(`${API}/admin/seo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cfg),
      });
      if (!r.ok) throw new Error();
      setSeoSaved(true);
      setTimeout(() => setSeoSaved(false), 3000);
    } catch {
      setSeoError("Fehler beim Speichern. Bitte erneut versuchen.");
    } finally {
      setSeoSaving(false);
    }
  };

  const inp = "w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#c5a485]";
  const lbl = "text-xs text-zinc-400 uppercase tracking-wider mb-1 block";

  if (seoLoading) return (
    <div className="flex items-center justify-center py-24">
      <RefreshCw className="w-5 h-5 animate-spin text-zinc-500" />
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
      className="space-y-6">
      <div className="mb-6 sm:mb-8">
        <h2 className="text-lg sm:text-xl font-semibold flex items-center gap-2">
          <Search className="w-5 h-5" style={{ color: GOLD }} />
          SEO &amp; Analytics
        </h2>
        <p className="text-zinc-400 text-sm mt-1">Meta-Tags pro Seite und Google-Tracking-IDs verwalten.</p>
      </div>

      {/* Per-page */}
      <div className="bg-[#1a1a1a] border border-white/8">
        <div className="px-5 py-4 border-b border-white/8">
          <h3 className="text-xs uppercase tracking-widest text-zinc-400">Seiten-Meta-Tags</h3>
        </div>
        <div className="divide-y divide-white/5">
          {PAGES_META.map(page => (
            <div key={page.key}>
              <button
                onClick={() => setOpenPage(openPage === page.key ? "" : page.key)}
                className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/3 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-zinc-200">{page.label}</span>
                  <span className="text-xs text-zinc-600">{page.path}</span>
                </div>
                {openPage === page.key
                  ? <ChevronUp className="w-4 h-4 text-zinc-500 shrink-0" />
                  : <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />}
              </button>
              <AnimatePresence initial={false}>
                {openPage === page.key && (
                  <motion.div key="body"
                    initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                    className="overflow-hidden">
                    <div className="px-5 pb-5 space-y-4 bg-zinc-900/30 pt-4">
                      <div>
                        <label className={lbl}>Title <span className="normal-case text-zinc-600">(Browser-Tab &amp; Google)</span></label>
                        <input className={inp}
                          value={cfg.pages[page.key]?.title ?? ""}
                          onChange={e => setPageField(page.key, "title", e.target.value)}
                          placeholder="z.B. Quindici Trattoria Pizzeria – Ludwigsburg" maxLength={70} />
                        <p className="text-[11px] text-zinc-600 mt-1">{(cfg.pages[page.key]?.title ?? "").length}/70 Zeichen</p>
                      </div>
                      <div>
                        <label className={lbl}>Description <span className="normal-case text-zinc-600">(Google-Snippet)</span></label>
                        <textarea className={`${inp} resize-none`} rows={2}
                          value={cfg.pages[page.key]?.description ?? ""}
                          onChange={e => setPageField(page.key, "description", e.target.value)}
                          placeholder="z.B. Authentische italienische Küche in Ludwigsburg." maxLength={160} />
                        <p className="text-[11px] text-zinc-600 mt-1">{(cfg.pages[page.key]?.description ?? "").length}/160 Zeichen</p>
                      </div>
                      <div>
                        <label className={lbl}>Keywords <span className="normal-case text-zinc-600">(kommagetrennt)</span></label>
                        <input className={inp}
                          value={cfg.pages[page.key]?.keywords ?? ""}
                          onChange={e => setPageField(page.key, "keywords", e.target.value)}
                          placeholder="z.B. Pizza Ludwigsburg, Trattoria, Italienisch essen" />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Google */}
      <div className="bg-[#1a1a1a] border border-white/8">
        <div className="px-5 py-4 border-b border-white/8">
          <h3 className="text-xs uppercase tracking-widest text-zinc-400">Google-Tags</h3>
        </div>
        <div className="p-5 space-y-5">
          <div>
            <label className={lbl}>Google Analytics Measurement ID</label>
            <input className={inp} value={cfg.google.analyticsId}
              onChange={e => setGoogleField("analyticsId", e.target.value)}
              placeholder="G-XXXXXXXXXX" spellCheck={false} />
            <p className="text-[11px] text-zinc-600 mt-1">Format: <code className="bg-zinc-800 px-1 rounded">G-XXXXXXXXXX</code> — aus Google Analytics „Datenstrom" kopieren.</p>
          </div>
          <div>
            <label className={lbl}>Google Ads Conversion ID</label>
            <input className={inp} value={cfg.google.adsId}
              onChange={e => setGoogleField("adsId", e.target.value)}
              placeholder="AW-XXXXXXXXXX" spellCheck={false} />
            <p className="text-[11px] text-zinc-600 mt-1">Format: <code className="bg-zinc-800 px-1 rounded">AW-XXXXXXXXXX</code> — aus Google Ads „Conversion-Tracking" kopieren.</p>
          </div>
          <div>
            <label className={lbl}>Google Search Console Verification</label>
            <input className={inp} value={cfg.google.searchConsoleVerification}
              onChange={e => setGoogleField("searchConsoleVerification", e.target.value)}
              placeholder="abc123XYZ..." spellCheck={false} />
            <p className="text-[11px] text-zinc-600 mt-1">
              Nur den <code className="bg-zinc-800 px-1 rounded">content="…"</code>-Wert aus dem{" "}
              <code className="bg-zinc-800 px-1 rounded">{'<meta name="google-site-verification">'}</code>-Tag einfügen.
            </p>
          </div>
        </div>
      </div>

      {/* Save */}
      <div className="flex flex-col gap-3 pb-10">
        <button onClick={handleSeoSave} disabled={seoSaving}
          className="flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-opacity disabled:opacity-50"
          style={{ backgroundColor: GOLD, color: "#1c1917" }}>
          {seoSaving
            ? <><RefreshCw className="w-4 h-4 animate-spin" /> Wird gespeichert…</>
            : <><CheckCircle className="w-4 h-4" /> SEO-Einstellungen speichern</>}
        </button>
        {seoSaved && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 text-xs text-green-400 bg-green-900/20 border border-green-800/30 rounded-lg px-3 py-2">
            <CheckCircle className="w-3.5 h-3.5 shrink-0" />
            Erfolgreich gespeichert. Änderungen sind sofort aktiv.
          </motion.div>
        )}
        {seoError && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 text-xs text-red-400 bg-red-900/20 border border-red-800/30 rounded-lg px-3 py-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {seoError}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
