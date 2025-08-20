import React, { useState, useEffect, useMemo, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, ArrowUpRight, ArrowDownRight, Tag, CreditCard, Calendar as CalendarIcon } from "lucide-react";
import { WalletIcon, ChartPieIcon, CalendarDaysIcon } from "@heroicons/react/24/solid";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

// FIX 2025-08-19: Bilanciati tutti i tag JSX (chiusure <div>/DialogContent) nella sezione "Spese fisse e previste" per risolvere l'errore di parsing.
// Utils -------------------------------------------------



// Detect PWA installed (standalone) on Android/iOS
const useStandalone = () => {
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    const check = () =>
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (window.navigator && 'standalone' in window.navigator && window.navigator.standalone);
    const update = () => setStandalone(!!check());
    update();
    window.addEventListener('visibilitychange', update);
    window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', update);
    window.addEventListener('appinstalled', update);
    return () => {
      window.removeEventListener('visibilitychange', update);
      window.matchMedia?.('(display-mode: standalone)').removeEventListener?.('change', update);
      window.removeEventListener('appinstalled', update);
    };
  }, []);
  return standalone;
};


const currency = (n) => Number(n || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
const fmtISO = (d) => new Date(d).toISOString().slice(0, 10);
const now = new Date();
const firstDayThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
const isSameMonth = (d) => { const x = new Date(d); return x.getMonth() === now.getMonth() && x.getFullYear() === now.getFullYear(); };
const last4digits = (s) => String(s).replace(/\D/g, "").slice(-4);
const num = (s) => parseFloat(String(s ?? '').replace(",", "."));
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };

// Safe localStorage hook (SSR-friendly)
const useLocal = (key, init, json = true) => {
  const read = () => {
    try {
      if (typeof window === "undefined" || !window.localStorage) return init;
      const v = window.localStorage.getItem(key);
      if (v == null) return init;
      return json ? JSON.parse(v) : v;
    } catch {
      return init;
    }
  };
  const [val, setVal] = useState(read);
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, json ? JSON.stringify(val) : String(val));
      }
    } catch {}
  }, [key, val, json]);
  return [val, setVal];
};

// Seeds -------------------------------------------------
const defaultAccounts = [
  { id: "1", brand: "Mastercard", last4: "4879", color: "bg-indigo-600", balance: 3873.0 },
  { id: "2", brand: "VISA",       last4: "1328", color: "bg-emerald-500", balance: 12329.45 },
  { id: "3", brand: "Amex",       last4: "9022", color: "bg-cyan-500", balance: 2560.12 },
];
const defaultTxs = [
  { id: 1, title: "Pagamento ricevuto da Alexander", subtitle: "Adesso", icon: "A",  positive: true,  amount: 250,   accountId: "1", dateISO: new Date().toISOString(), category: "Entrate" },
  { id: 2, title: "Pagamento mensile Dropbox",        subtitle: "30 min fa", icon: "DB", positive: false, amount: 9.99,  accountId: "1", dateISO: new Date().toISOString(), category: "Abbonamenti" },
  { id: 3, title: "Spesa supermercato",                subtitle: "Ieri",      icon: "🛒", positive: false, amount: 72.4,  accountId: "2", dateISO: new Date().toISOString(), category: "Spesa" },
];
const defaultCats = [
  { id: "c1", name: "Generale",    color: "bg-gray-300" },
  { id: "c2", name: "Spesa",       color: "bg-rose-300" },
  { id: "c3", name: "Trasporti",   color: "bg-amber-300" },
  { id: "c4", name: "Abbonamenti", color: "bg-indigo-300" },
  { id: "c5", name: "Entrate",     color: "bg-emerald-300" },
];
const defaultRec = [
  { id: "r1", title: "Affitto", amount: 800, category: "Casa", accountId: "1", freq: "monthly", nextISO: fmtISO(addMonths(new Date(), 0)) },
  { id: "r2", title: "Assicurazione auto", amount: 480, category: "Trasporti", accountId: "2", freq: "yearly", nextISO: fmtISO(new Date(new Date().getFullYear(), 11, 10)) },
  { id: "r3", title: "Visita dentista", amount: 120, category: "Salute", accountId: "1", freq: "once", nextISO: fmtISO(addDays(new Date(), 12)) },
];
const colorOptions = ["bg-gray-300","bg-rose-300","bg-amber-300","bg-indigo-300","bg-emerald-300","bg-cyan-300","bg-purple-300","bg-yellow-300"];
const accountColorOptions = ["bg-indigo-600","bg-emerald-500","bg-cyan-500","bg-pink-500","bg-orange-500","bg-sky-500","bg-purple-600","bg-lime-600"];
const K = { ACCOUNTS: "ft_accounts", TXS: "ft_transactions", SELECTED: "ft_selected", CATS: "ft_categories", REC: "ft_recurring" };

// Map tailwind bg-* to HEX for Recharts (subset)
const twHex = {
  "bg-gray-300":"#d1d5db","bg-rose-300":"#fca5a5","bg-amber-300":"#fcd34d","bg-indigo-300":"#a5b4fc",
  "bg-emerald-300":"#6ee7b7","bg-cyan-300":"#67e8f9","bg-purple-300":"#c4b5fd","bg-yellow-300":"#fde047",
  "bg-indigo-600":"#4f46e5","bg-emerald-500":"#10b981","bg-cyan-500":"#06b6d4"
};

// Small UI helpers ------------------------------------
const Dot = ({ color, className = "w-3 h-3" }) => (
  <span className={`inline-block rounded-full ${className} ${color}`}></span>
);
const CategoryOptions = ({ categories }) => (
  <>
    {categories.map((c) => (
      <SelectItem key={c.id} value={c.name}>
        <Dot color={c.color} className="w-3 h-3 mr-2" />{c.name}
      </SelectItem>
    ))}
  </>
);
const AccountOptions = ({ accounts }) => (
  <>
    {accounts.map((a) => (
      <SelectItem key={a.id} value={a.id}>{a.brand} · •••• {a.last4}</SelectItem>
    ))}
  </>
);
const ColorItems = ({ list }) => (
  <>
    {list.map((col) => (
      <SelectItem key={col} value={col}>
        <Dot color={col} className="w-4 h-4" />
        <span className="sr-only">{col}</span>
      </SelectItem>
    ))}
  </>
);
const SelectField = ({ label, value, onChange, children, triggerClassName = "" }) => (
  <div>
    {label && <Label>{label}</Label>}
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={triggerClassName}><SelectValue /></SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  </div>
);
const DateRangeRow = ({ start, end, onStart, onEnd, className = "grid grid-cols-[1fr_auto_1fr] gap-2" }) => (
  <div className={className}>
    <Input type="date" className="h-9" value={start} max={end} onChange={(e) => onStart(e.target.value)} />
    <span className="text-xs text-gray-500 grid place-content-center">→</span>
    <Input type="date" className="h-9" value={end} min={start} onChange={(e) => onEnd(e.target.value)} />
  </div>
);
const GlassPanel = ({ className = "", children }) => (
  <div className={`relative overflow-hidden rounded-3xl p-4 border border-slate-200/70 bg-white/70 backdrop-blur shadow-sm ${className}`}>
    {children}
    <div className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full bg-gradient-to-br from-white/40 to-transparent blur-2xl -z-10"></div>
  </div>
);
const cardShadow = (color) => ({ boxShadow: `0 2px 6px ${(twHex[color] || '#d1d5db')}33` });
const ListCard = ({ colorClass, onClick, className = "", children }) => (
  <Card className={`border-0 rounded-2xl relative overflow-hidden ${className}`} style={cardShadow(colorClass)}>
    <span className={`absolute left-0 top-0 bottom-0 w-3 ${colorClass}`}></span>
    <CardContent className="p-3 pl-7">
  <div
    onClick={onClick}
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(e); } } : undefined}
  >
    {children}
  </div>
</CardContent>

  </Card>
);

// Gradients -------------------------------------------
const gradientFrom = (color) => (
  color?.includes('indigo') ? 'from-indigo-500 to-violet-700'
  : color?.includes('emerald') ? 'from-emerald-500 to-teal-700'
  : color?.includes('cyan') ? 'from-cyan-500 to-sky-700'
  : color?.includes('pink') ? 'from-pink-500 to-rose-700'
  : color?.includes('orange') ? 'from-orange-500 to-amber-700'
  : color?.includes('sky') ? 'from-sky-500 to-blue-700'
  : color?.includes('purple') ? 'from-purple-600 to-indigo-800'
  : color?.includes('lime') ? 'from-lime-600 to-green-800'
  : 'from-slate-500 to-slate-700'
);

// Component --------------------------------------------
export default function FinanceHome() {
  // State (persisted)
  const [accounts, setAccounts] = useLocal(K.ACCOUNTS, defaultAccounts);
  const [transactions, setTransactions] = useLocal(K.TXS, defaultTxs);
  const [categories, setCategories] = useLocal(K.CATS, defaultCats);
  const [recItems, setRecItems] = useLocal(K.REC, defaultRec);
  const [selectedId, setSelectedId] = useLocal(K.SELECTED, "1", false);
  const selectedAccount = useMemo(() => accounts.find((a) => a.id === selectedId) || accounts[0], [accounts, selectedId]);

  const isStandalone = useStandalone();

const outerCls = isStandalone
  ? "min-h-[100dvh] w-full bg-white"
  : "min-h-[100dvh] w-full bg-white";

const shellCls = isStandalone
  ? "relative w-full h-[100dvh] rounded-none bg-white overflow-hidden flex flex-col"
  : "relative w-full min-h-[100dvh] bg-white overflow-hidden flex flex-col";


  // Navigation (volatile)
  const [page, setPage] = useState("home"); // home | report | rec

  // UI state
  const [openAdd, setOpenAdd] = useState(false);
  const [openCats, setOpenCats] = useState(false);
  const [openAccs, setOpenAccs] = useState(false);
  const [accToEdit, setAccToEdit] = useState(null);
  const [accEditing, setAccEditing] = useState({ id: null, field: null });
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState("bg-gray-300");
  const [newAcc, setNewAcc] = useState({ brand: "", last4: "", color: accountColorOptions[0], balance: "" });
  const [openEdit, setOpenEdit] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [openRec, setOpenRec] = useState(false);
  const [recToDelete, setRecToDelete] = useState(null);
  const [accToDelete, setAccToDelete] = useState(null);
  const [txToDelete, setTxToDelete] = useState(null);
  const [recForm, setRecForm] = useState({ id: null, title: "", amount: "", category: "Generale", accountId: selectedId, freq: "monthly", nextISO: fmtISO(new Date()) });
  useEffect(() => setRecForm((f) => ({ ...f, accountId: selectedId })), [selectedId]);

  const resetRecForm = () => setRecForm({ id: null, title: "", amount: "", category: "Generale", accountId: selectedId, freq: "monthly", nextISO: fmtISO(new Date()) });

  // ✅ Add / Update recurring item
  const addOrUpdateRec = (e) => {
    e?.preventDefault();
    const amount = num(recForm.amount);
    if (!recForm.title?.trim() || isNaN(amount)) return;
    const payload = {
      id: recForm.id || String(Date.now()),
      title: recForm.title.trim(),
      amount: amount,
      category: recForm.category,
      accountId: recForm.accountId,
      freq: recForm.freq,
      nextISO: recForm.nextISO,
    };
    setRecItems((prev) => recForm.id ? prev.map((it) => (it.id === recForm.id ? payload : it)) : [payload, ...prev]);
    setOpenRec(false);
    resetRecForm();
  };

  // ✅ Confirm delete recurring item
  const confirmDeleteRec = () => {
    if (!recToDelete) return;
    setRecItems((prev) => prev.filter((it) => it.id !== recToDelete.id));
    setRecToDelete(null);
  };

  // Toast undo (eliminazione carta)
  const [toastOpen, setToastOpen] = useState(false);
  const [toastText, setToastText] = useState('');
  const toastUndo = useRef(null);
  const toastTimer = useRef(0);
  const lastDeletedRef = useRef(null);
  const showUndoToast = (text, onUndo) => {
    try { if (toastTimer.current) clearTimeout(toastTimer.current); } catch {}
    setToastText(text);
    toastUndo.current = onUndo;
    setToastOpen(true);
    toastTimer.current = setTimeout(() => setToastOpen(false), 5000);
  };
  useEffect(() => () => { try { if (toastTimer.current) clearTimeout(toastTimer.current); } catch {} }, []);

  // Selezione multipla voci ricorrenti
  const [recSelected, setRecSelected] = useState([]);
  const toggleRecSelected = (id, checked) => setRecSelected((prev) => checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id));
  const toggleSelectAll = (checked) => setRecSelected(checked ? recItems.map((r) => r.id) : []);
  const clearRecSelected = () => setRecSelected([]);
  const allRecSelected = recItems.length > 0 && recSelected.length === recItems.length;
  useEffect(() => { setRecSelected((prev) => prev.filter((id) => recItems.some((r) => r.id === id))); }, [recItems]);
  const selectedRecItems = useMemo(() => recItems.filter((r) => recSelected.includes(r.id)), [recItems, recSelected]);
  const selectedRecTotal = useMemo(() => selectedRecItems.reduce((s, it) => s + it.amount, 0), [selectedRecItems]);

  // Filtri transazioni
  const [txQ, setTxQ] = useState("");
  const [txCat, setTxCat] = useState("all");
  const [txType, setTxType] = useState("all"); // all | income | expense
  const [txRangeMode, setTxRangeMode] = useState("all"); // all | month | last30 | custom
  const [txStart, setTxStart] = useState(fmtISO(firstDayThisMonth));
  const [txEnd, setTxEnd] = useState(fmtISO(new Date()));
  const [txSort, setTxSort] = useState("date_desc");

  // Helper range (riuso tra filtri e report)
  const buildInRange = (mode, startISO, endISO) => (iso) => {
    const d = new Date(iso); const today = new Date();
    if (mode === "all") return true;
    if (mode === "month") return d >= firstDayThisMonth && d <= today;
    if (mode === "last30") { const from = new Date(); from.setDate(from.getDate()-30); return d >= from && d <= today; }
    const s = new Date(startISO), e = new Date(endISO); e.setHours(23,59,59,999); return d >= s && d <= e;
  };
  const inTxRange = useMemo(() => buildInRange(txRangeMode, txStart, txEnd), [txRangeMode, txStart, txEnd]);

  // Snap pagination (Home + Report)
  const scrollerRef = useRef(null), rafRef = useRef(0);
  const handleScroll = () => {
    const c = scrollerRef.current; if (!c) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const center = c.getBoundingClientRect().left + c.clientWidth / 2;
      let best = Infinity, id = selectedId;
      c.querySelectorAll('[data-acc-id]').forEach((el) => {
        if (el.dataset.accId === 'add') return;
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - center);
        if (d < best) { best = d; id = el.dataset.accId; }
      });
      if (id !== selectedId) setSelectedId(id);
    });
  };
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);
  useEffect(() => { if (page === 'home' || page === 'report') handleScroll(); }, [page]);

  // Summary mese corrente (per carta selezionata)
  const summary = useMemo(() => {
    const monthTx = transactions.filter((t) => t.accountId === selectedAccount?.id && isSameMonth(t.dateISO));
    const s = monthTx.reduce((acc, t) => (t.positive ? (acc.i += t.amount) : (acc.o += t.amount), acc), { i:0, o:0 });
    return { incomes: s.i, spendings: s.o, total: selectedAccount?.balance ?? 0 };
  }, [transactions, selectedAccount]);

  // Nuova transazione
  const [form, setForm] = useState({ type: "expense", amount: "", category: "Generale", accountId: selectedId, dateISO: fmtISO(new Date()), title: "" });
  useEffect(() => setForm((f) => ({ ...f, accountId: selectedId })), [selectedId]);
  const submitTx = (e) => {
    e?.preventDefault();
    const amount = num(form.amount), positive = form.type === "income";
    if (!amount || !form.accountId) return;
    const tx = { id: Date.now(), title: form.title || (positive ? "Entrata" : "Uscita"), subtitle: new Date(form.dateISO).toLocaleDateString("it-IT", { day: "2-digit", month: "short" }), icon: positive ? "⬆" : "⬇", positive, amount, accountId: form.accountId, dateISO: new Date(form.dateISO).toISOString(), category: form.category };
    setAccounts((a) => a.map((x) => (x.id === form.accountId ? { ...x, balance: positive ? x.balance + amount : x.balance - amount } : x)));
    setTransactions((t) => [tx, ...t]); setOpenAdd(false); setForm({ ...form, amount: "", title: "" });
  };

  // --- Edit transazione ---
  const openEditTx = (t) =>
    setEditForm({
      id: t.id,
      type: t.positive ? "income" : "expense",
      amount: String(t.amount),
      category: t.category,
      accountId: t.accountId,
      dateISO: fmtISO(t.dateISO),
      title: t.title,
    });
  const submitEdit = (e) => {
    e?.preventDefault();
    if (!editForm) return;
    const amount = num(editForm.amount);
    const positive = editForm.type === "income";
    if (!amount || !editForm.accountId) return;
    setTransactions((prev) => {
      const old = prev.find((x) => x.id === editForm.id);
      if (!old) return prev;
      const deltas = {}; const addD = (id, d) => (deltas[id] = (deltas[id] || 0) + d);
      addD(old.accountId, old.positive ? -old.amount : +old.amount);
      addD(editForm.accountId, positive ? +amount : -amount);
      setAccounts((accs) => accs.map((a) => (deltas[a.id] ? { ...a, balance: a.balance + deltas[a.id] } : a)));
      const updated = { ...old, title: editForm.title || (positive ? "Entrata" : "Uscita"), positive, amount, accountId: editForm.accountId, dateISO: new Date(editForm.dateISO).toISOString(), category: editForm.category, icon: positive ? "⬆" : "⬇" };
      return prev.map((x) => (x.id === old.id ? updated : x));
    });
    setOpenEdit(false); setEditForm(null);
  };
  const deleteCurrentTx = (id) => {
    const targetId = id ?? editForm?.id;
    if (!targetId) return;
    setTransactions((prev) => {
      const old = prev.find((x) => x.id === targetId);
      if (!old) return prev;
      setAccounts((accs) => accs.map((a) => (
        a.id === old.accountId ? { ...a, balance: a.balance + (old.positive ? -old.amount : +old.amount) } : a
      )));
      return prev.filter((x) => x.id !== old.id);
    });
    setOpenEdit(false);
    setEditForm(null);
  };

  // Categorie
  const addCategory = (name, color = "bg-gray-300") => { const n = name?.trim(); if (!n) return; setCategories((p) => [{ id: String(Date.now()), name: n, color }, ...p]); };
  const updateCategory = (id, patch) => setCategories((p) => p.map((c) => (c.id === id ? (() => { const u = { ...c, ...patch }; if (patch.name) setTransactions((tx) => tx.map((t) => (t.category === c.name ? { ...t, category: patch.name } : t))); return u; })() : c)));
  const deleteCategory = (id) => { const c = categories.find((x) => x.id === id); if (!c) return; setTransactions((tx) => tx.map((t) => (t.category === c.name ? { ...t, category: "Generale" } : t))); setCategories((p) => p.filter((x) => x.id !== id)); setForm((f) => (f.category === c.name ? { ...f, category: "Generale" } : f)); };

  // Carte
  const updateAccount = (id, patch) => setAccounts((a) => a.map((x) => x.id === id ? { ...x, ...patch, ...(patch.last4 !== undefined && { last4: last4digits(patch.last4) }), ...(patch.balance !== undefined && !isNaN(num(patch.balance)) && { balance: num(patch.balance) }) } : x));
  const addAccount = () => { const brand = newAcc.brand.trim(), last4 = last4digits(newAcc.last4), balance = num(newAcc.balance); if (!brand || last4.length !== 4 || isNaN(balance)) return; const acc = { id: String(Date.now()), brand, last4, color: newAcc.color, balance }; setAccounts((p) => [acc, ...p]); setNewAcc({ brand: "", last4: "", color: accountColorOptions[0], balance: "" }); setSelectedId(acc.id); };
  const deleteAccount = (id) => {
    if (accounts.length <= 1) return;
    const acc = accounts.find((a) => a.id === id);
    if (!acc) return;
    const rest = accounts.filter((a) => a.id !== id);
    const nextId = rest[0]?.id;
    const affectedTxIds = transactions.filter((t) => t.accountId === id).map((t) => t.id);
    const prevSelected = selectedId;
    setTransactions((tx) => tx.map((t) => (t.accountId === id ? { ...t, accountId: nextId } : t)));
    setAccounts(rest);
    if (selectedId === id) setSelectedId(nextId);
    lastDeletedRef.current = { acc, affectedTxIds, prevSelected };
    showUndoToast('Carta eliminata', () => {
      const payload = lastDeletedRef.current; if (!payload) return;
      setAccounts((prev) => [payload.acc, ...prev]);
      setTransactions((tx) => tx.map((t) => (payload.affectedTxIds.includes(t.id) ? { ...t, accountId: payload.acc.id } : t)));
      if (payload.prevSelected === payload.acc.id) setSelectedId(payload.acc.id);
      lastDeletedRef.current = null;
    });
  };

  // Transazioni carta selezionata
  const txForSelected = useMemo(() => transactions.filter((t) => t.accountId === selectedAccount?.id), [transactions, selectedAccount]);

  // Applica filtri
  const txFiltered = useMemo(() => {
    const q = txQ.trim().toLowerCase();
    const filtered = txForSelected.filter((t) => { if (!inTxRange(t.dateISO)) return false; if (txCat !== "all" && t.category !== txCat) return false; if (txType !== "all" && ((txType === "income") !== t.positive)) return false; if (q && !(t.title || "").toLowerCase().includes(q)) return false; return true; });
    const out = [...filtered].sort((a, b) => { switch (txSort) { case "date_asc": return new Date(a.dateISO) - new Date(b.dateISO); case "amount_desc": return b.amount - a.amount; case "amount_asc": return a.amount - b.amount; case "title_asc": return (a.title || "").localeCompare(b.title || "", "it", { sensitivity: "base" }); case "title_desc": return (b.title || "").localeCompare(a.title || "", "it", { sensitivity: "base" }); default: return new Date(b.dateISO) - new Date(a.dateISO); } });
    return out;
  }, [txForSelected, txQ, txCat, txType, inTxRange, txSort]);
  const resetTxFilters = () => { setTxQ(""); setTxCat("all"); setTxType("all"); setTxRangeMode("all"); setTxStart(fmtISO(firstDayThisMonth)); setTxEnd(fmtISO(new Date())); };

  // Report: periodo + pie
  const RANGE_OPTIONS = [{ id: "month", label: "Mese corrente" }, { id: "last30", label: "Ultimi 30 gg" }, { id: "custom", label: "Intervallo" }];
  const [rangeMode, setRangeMode] = useState("month"), [rangeStart, setRangeStart] = useState(fmtISO(firstDayThisMonth)), [rangeEnd, setRangeEnd] = useState(fmtISO(new Date()));
  const inSelectedRange = useMemo(() => buildInRange(rangeMode, rangeStart, rangeEnd), [rangeMode, rangeStart, rangeEnd]);
  const pieData = useMemo(() => {
    const grouped = transactions
      .filter((t) => t.accountId === selectedAccount?.id && !t.positive && inSelectedRange(t.dateISO))
      .reduce((acc, t) => { const c = categories.find((x) => x.name === t.category) || { name: t.category || "Senza categoria", color: "bg-gray-300" }; acc[c.name] = acc[c.name] || { name: c.name, value: 0, color: c.color }; acc[c.name].value += t.amount; return acc; }, {});
    return Object.values(grouped).sort((a,b) => b.value - a.value || a.name.localeCompare(b.name));
  }, [transactions, selectedAccount, categories, inSelectedRange]);
  const periodTotal = useMemo(() => pieData.reduce((s, d) => s + d.value, 0), [pieData]);
  const rangeLabel = useMemo(() => {
    if (rangeMode === 'month') return 'Mese corrente';
    if (rangeMode === 'last30') return 'Ultimi 30 gg';
    if (rangeMode === 'custom') {
      const s = new Date(rangeStart), e = new Date(rangeEnd);
      const f = (d) => d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
      return `${f(s)} – ${f(e)}`;
    }
    return 'Periodo';
  }, [rangeMode, rangeStart, rangeEnd]);
  const topCat = useMemo(() => pieData[0] || null, [pieData]);
  const topShare = useMemo(() => topCat ? Math.round((topCat.value / (periodTotal || 1)) * 100) : 0, [topCat, periodTotal]);
  const donut = { r: 34, c: 2 * Math.PI * 34 };
  // Totale spese del mese per ogni carta (indipendente dai filtri del report)
  const monthSpentMap = useMemo(() => {
    const map = Object.fromEntries(accounts.map(a => [a.id, 0]));
    transactions.forEach(t => {
      if (!t.positive && isSameMonth(t.dateISO)) {
        map[t.accountId] = (map[t.accountId] || 0) + t.amount;
      }
    });
    return map;
  }, [transactions, accounts]);

  // ---- UI helpers from categories (optimization) ----
  const catMap = useMemo(() => Object.fromEntries(categories.map(c => [c.name, c.color])), [categories]);
  const catColorOf = (name) => catMap[name] || 'bg-gray-300';

  // Evidenzia riga carta in dialog quando aperta da icona penna
  useEffect(() => {
    if (openAccs && accToEdit) {
      setTimeout(() => {
        const el = document.querySelector(`[data-acc-edit="${accToEdit}"]`);
        el?.scrollIntoView({ block: 'center' });
      }, 50);
    }
  }, [openAccs, accToEdit]);

  // UI --------------------------------------------------
  // DEV self-checks
  useEffect(() => {
    try {
      console.groupCollapsed('%cDEV self-checks','color:#2563eb');
      console.assert(gradientFrom('bg-indigo-600').includes('from-'), 'gradientFrom mapping');
      console.assert(last4digits('abcd1234') === '1234', 'last4digits keeps 4 digits');
      console.assert(Math.abs(num('12,34') - 12.34) < 1e-6, 'num parses comma decimals');
      console.assert(Array.isArray(categories), 'categories array present');
      console.assert(Array.isArray(accounts) && accounts.length > 0, 'accounts loaded');
      const _g = [{accountId:'1',positive:false,amount:1,dateISO:new Date().toISOString(),category:'X'}]
        .reduce((acc,t)=>{ const c = { name:t.category||'Senza categoria', color:'bg-gray-300' }; acc[c.name]=acc[c.name]||{name:c.name,value:0,color:c.color}; acc[c.name].value+=t.amount; return acc; },{});
      console.assert(Array.isArray(Object.values(_g)), 'grouping to array works');
      console.assert(Array.isArray(pieData) && pieData.every(d => typeof d.value === 'number'), 'pieData values are numbers');
      console.groupEnd();
    } catch (e) { console.error('DEV self-checks error', e); }
  }, []);

  // DEV GUARD: warn on dialogs missing <DialogTitle> (helps catch unclosed/mismatched JSX)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isProd = (typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'production') || (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.MODE === 'production');
    if (isProd) return;
    const checkDialogs = (root = document) => {
      try {
        root.querySelectorAll('[role="dialog"]').forEach((dlg) => {
          const hasTitle = dlg.querySelector('[data-title]');
          if (!hasTitle) console.warn('%c[DEV GUARD]', 'color:#ef4444', 'Dialog senza <DialogTitle> o tag non chiuso. Aggiungi <DialogTitle data-title="">...</DialogTitle>.', dlg);
        });
      } catch {}
    };
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        m.addedNodes.forEach((n) => {
          if (n && n.nodeType === 1) {
            const el = n;
            if (el.matches?.('[role="dialog"]') || el.querySelector?.('[role="dialog"]')) checkDialogs(document);
          }
        });
      }
    });
    try { mo.observe(document.body, { childList: true, subtree: true }); } catch {}
    checkDialogs();
    return () => { try { mo.disconnect(); } catch {} };
  }, []);

  // UI --------------------------------------------------
  return (
    <div className={outerCls}>
  <style>{`
    .hide-scrollbar::-webkit-scrollbar { display: none; }
    .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    :root { --sat: env(safe-area-inset-top); --sab: env(safe-area-inset-bottom); }
    .safe-top { padding-top: max(var(--sat), 0px); }
    .safe-bottom { padding-bottom: max(var(--sab), 0px); }
  `}</style>
<div className={shellCls}>        {/* Header + Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 pb-0 safe-top">

            <div className="flex items-center justify-between mb-3">
              <div aria-hidden className="w-9 h-9" />
              <h1 className="text-lg font-semibold">{page === 'home' ? 'Le mie carte' : (page === 'report' ? 'Report' : 'Spese fisse e previste')}</h1>
              <div aria-hidden className="w-9 h-9" />
            </div>

            {page === 'home' && (
              <>
                {/* Account selector (solo Home) */}
                <div ref={scrollerRef} onScroll={handleScroll} className="flex overflow-x-auto hide-scrollbar pb-0 snap-x snap-mandatory scroll-smooth">
                  {[...accounts, { id: 'add-sentinel', isAdd: true }].map((a) => (
                    a.isAdd ? (
                      <div key="add" data-acc-id="add" className="flex-shrink-0 w-full min-w-full px-4 snap-center">
                        <button
                          type="button"
                          onClick={() => { setAccToEdit(null); setOpenAccs(true); }}
                          className="block w-full h-44 rounded-3xl border-2 border-dashed border-gray-300 grid place-content-center text-gray-400 hover:text-gray-600 hover:border-gray-400"
                          aria-label="Aggiungi carta"
                        >
                          <Plus className="w-8 h-8" />
                        </button>
                      </div>
                    ) : (
                      <div key={a.id} data-acc-id={a.id} className="flex-shrink-0 w-full min-w-full px-4 snap-center">
                        <div className={`relative block w-full h-44 rounded-3xl p-4 text-left text-white shadow transition-transform bg-gradient-to-br ${gradientFrom(a.color)} ${selectedId === a.id ? 'scale-100' : 'scale-95 opacity-50'}`}>
                          <button
                            type="button"
                            aria-label="Modifica carta"
                            onClick={(e) => { e.stopPropagation(); setAccToEdit(a.id); setOpenAccs(true); }}
                            className="absolute bottom-3 right-3 z-10 grid place-items-center w-9 h-9 rounded-xl backdrop-blur bg-white/25 hover:bg-white/35 text-white shadow"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <div className="flex items-center justify-between pr-4">
                            <div className="text-sm/none font-medium tracking-wide">{a.brand}</div>
                          </div>
                          <div className="mt-6 text-3xl font-bold tracking-tight">{currency(a.balance)}</div>
                          <div className="absolute bottom-3 left-4 text-sm tracking-[0.3em] opacity-95">•••• {a.last4}</div>
                        </div>
                      </div>
                    )
                  ))}
                </div>

              </>
            )}
          </div>

          {/* ===== HOME PAGE ===== */}
          {page === 'home' && (
            <>
              {/* Summary */}
              <div className="px-6 mt-3">
                <GlassPanel>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTxType((p) => (p === 'income' ? 'all' : 'income'))}
                      className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 transition-all active:scale-[0.98] ${txType==='income' ? 'bg-emerald-600 text-white shadow ring-1 ring-emerald-700' : 'bg-emerald-50 text-emerald-700'}`}
                      aria-pressed={txType==='income'}
                      aria-label="Filtra entrate"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                      <span className="text-xs font-medium">Entrate</span>
                      <span className="text-xs font-medium">+{currency(summary.incomes)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTxType((p) => (p === 'expense' ? 'all' : 'expense'))}
                      className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 transition-all active:scale-[0.98] ${txType==='expense' ? 'bg-rose-600 text-white shadow ring-1 ring-rose-700' : 'bg-rose-50 text-rose-700'}`}
                      aria-pressed={txType==='expense'}
                      aria-label="Filtra uscite"
                    >
                      <ArrowDownRight className="w-4 h-4" />
                      <span className="text-xs font-medium">Uscite</span>
                      <span className="text-xs font-medium">-{currency(summary.spendings)}</span>
                    </button>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Composizione mese</span>
                      <span className={`${summary.incomes - summary.spendings >= 0 ? 'text-emerald-600' : 'text-rose-600'} font-medium`}>
                        Netto: {summary.incomes - summary.spendings >= 0 ? '+' : ''}{currency(Math.abs(summary.incomes - summary.spendings))}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200/80 overflow-hidden flex">
                      <div style={{ width: `${(summary.incomes / (summary.incomes + summary.spendings || 1)) * 100}%` }} className="h-full bg-emerald-500/80"></div>
                      <div style={{ width: `${(summary.spendings / (summary.incomes + summary.spendings || 1)) * 100}%` }} className="h-full bg-rose-500/80"></div>
                    </div>
                  </div>
                </GlassPanel>
              </div>

              {/* Transactions */}
              <div className="px-6 mt-4 mb-28">
                <div className="flex items-center justify-between mb-2"><h3 className="text-lg font-semibold">Transazioni</h3></div>
                {/* Filtri transazioni */}
                <div className="mb-3 space-y-2">
                  <div className="flex gap-2">
                    <Input placeholder="Cerca descrizione..." className="h-9 flex-1" value={txQ} onChange={(e) => setTxQ(e.target.value)} />
                    <Button variant="ghost" size="sm" onClick={resetTxFilters}>Pulisci</Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <Select value={txCat} onValueChange={setTxCat}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Categoria" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutte le categorie</SelectItem>
                        <CategoryOptions categories={categories} />
                      </SelectContent>
                    </Select>
                    <Select value={txType} onValueChange={setTxType}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Tipo" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Entrate + Uscite</SelectItem>
                        <SelectItem value="income">Solo Entrate</SelectItem>
                        <SelectItem value="expense">Solo Uscite</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={txRangeMode} onValueChange={setTxRangeMode}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Periodo" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutto</SelectItem>
                        <SelectItem value="month">Mese corrente</SelectItem>
                        <SelectItem value="last30">Ultimi 30 gg</SelectItem>
                        <SelectItem value="custom">Intervallo</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={txSort} onValueChange={setTxSort}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Ordina" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date_desc">Più recenti</SelectItem>
                        <SelectItem value="date_asc">Meno recenti</SelectItem>
                        <SelectItem value="amount_desc">Importo ↓</SelectItem>
                        <SelectItem value="amount_asc">Importo ↑</SelectItem>
                        <SelectItem value="title_asc">Titolo A→Z</SelectItem>
                        <SelectItem value="title_desc">Titolo Z→A</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {txRangeMode === "custom" && (
                    <DateRangeRow start={txStart} end={txEnd} onStart={setTxStart} onEnd={setTxEnd} />
                  )}
                </div>
                <div className="space-y-2">
                  {txFiltered.length === 0 && (<div className="text-sm text-gray-500 py-6 text-center">Nessuna transazione per i filtri applicati.</div>)}
                  {txFiltered.map((t) => {
                    const catColor = catColorOf(t.category);
                    return (
                      <div key={t.id} className="relative">
                        <ListCard colorClass={catColor} onClick={() => { openEditTx(t); setOpenEdit(true); }}>
                          <div className="flex items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <div className="truncate text-sm font-medium leading-tight">{t.title}</div>
                                <div className={`shrink-0 rounded-xl px-2.5 py-1 text-xs font-semibold ${t.positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                  {t.positive ? '+' : '-'}{currency(t.amount)}
                                </div>
                              </div>
                              <div className="mt-1 flex items-center gap-2 text-[11px] text-gray-500">
                                <span className="inline-flex items-center gap-1">
                                  <span className={`w-2.5 h-2.5 rounded-full ${catColor}`}></span>
                                  {t.category}
                                </span>
                                <span>•</span>
                                <span>{new Date(t.dateISO).toLocaleDateString('it-IT')}</span>
                              </div>
                            </div>
                          </div>
                        </ListCard>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* FAB */}
              <div className="absolute right-6 bottom-20"><Button onClick={() => setOpenAdd(true)} className="rounded-full h-14 w-14 shadow-xl bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center"><Plus className="h-6 w-6 text-white" /></Button></div>
            </>
          )}

          {/* ===== REPORT PAGE ===== */}
          {page === 'report' && (
            <div className="px-6 mt-0 mb-28">
              {/* Account selector via swipe (come Home) */}
              <div ref={scrollerRef} onScroll={handleScroll} className="flex overflow-x-auto hide-scrollbar pb-0 snap-x snap-mandatory scroll-smooth mb-3">
                {[...accounts, { id: 'add-sentinel', isAdd: true }].map((a) => (
                  a.isAdd ? (
                    <div key="add" data-acc-id="add" className="flex-shrink-0 w-full min-w-full px-4 snap-center">
                      <button
                        type="button"
                        onClick={() => { setAccToEdit(null); setOpenAccs(true); }}
                        className="block w-full h-44 rounded-3xl border-2 border-dashed border-gray-300 grid place-content-center text-gray-400 hover:text-gray-600 hover:border-gray-400"
                        aria-label="Aggiungi carta"
                      >
                        <Plus className="w-8 h-8" />
                      </button>
                    </div>
                  ) : (
                    <div key={a.id} data-acc-id={a.id} className="flex-shrink-0 w-full min-w-full px-4 snap-center">
                      <div className={`relative block w-full h-44 rounded-3xl p-4 text-left text-white shadow transition-transform bg-gradient-to-br ${gradientFrom(a.color)} ${selectedId === a.id ? 'scale-100' : 'scale-95 opacity-50'}`}>
                        <button
                          type="button"
                          aria-label="Modifica carta"
                          onClick={(e) => { e.stopPropagation(); setAccToEdit(a.id); setOpenAccs(true); }}
                          className="absolute bottom-3 right-3 z-10 grid place-items-center w-9 h-9 rounded-xl backdrop-blur bg-white/25 hover:bg-white/35 text-white shadow"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <div className="flex items-center justify-between pr-4">
                          <div className="text-sm/none font-medium tracking-wide">{a.brand}</div>
                          <div className="text-[10px] bg-white/20 rounded-full px-2 py-0.5 backdrop-blur">Mese corrente</div>
                        </div>
                        <div className="mt-6 pr-4">
                          <div className="text-[10px] opacity-90">Totale spese (mese)</div>
                          <div className="text-3xl font-bold tracking-tight">{currency(monthSpentMap[a.id] || 0)}</div>
                        </div>
                        <div className="absolute bottom-3 left-4 text-sm tracking-[0.3em] opacity-95">•••• {a.last4}</div>
                      </div>
                    </div>
                  )
                ))}
              </div>

              <GlassPanel>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                    <div className="min-w-[140px]">
                      <Select value={rangeMode} onValueChange={setRangeMode}>
                        <SelectTrigger className="h-8 w-40"><SelectValue /></SelectTrigger>
                        <SelectContent>{[{id:'month',label:'Mese corrente'},{id:'last30',label:'Ultimi 30 gg'},{id:'custom',label:'Intervallo'}].map((r) => (<SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>))}</SelectContent>
                      </Select>
                    </div>
                    {rangeMode === "custom" && (
                      <DateRangeRow
                        start={rangeStart}
                        end={rangeEnd}
                        onStart={setRangeStart}
                        onEnd={setRangeEnd}
                        className="grid w-full items-center gap-2 grid-cols-1 sm:grid-cols-[1fr_auto_1fr]"
                      />
                    )}
                  </div>

                {pieData.length === 0 ? (
                  <div className="text-sm text-gray-500 py-6 text-center">Nessuna spesa nel periodo selezionato per questa carta.</div>
                ) : (
                  <div className="w-full" style={{ height: 240 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Tooltip formatter={(v) => currency(Number(v))} />
                        <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={50} strokeWidth={1}>
                          {pieData.map((e, i) => (<Cell key={i} fill={twHex[e.color] || "#ccc"} />))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {pieData.length > 0 && (
                  <ul role="list" className="mt-3 rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
                    {pieData.map((d) => (
                      <li key={d.name} className="p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`inline-block w-3.5 h-3.5 rounded-full ${d.color}`}></span>
                            <span className="text-sm truncate">{d.name}</span>
                          </div>
                          <div className="flex items-baseline gap-2 shrink-0">
                            <span className="text-sm font-semibold">{currency(d.value)}</span>
                            {periodTotal > 0 && (
                              <span className="text-[11px] text-gray-500">{Math.round((d.value / (periodTotal || 1)) * 100)}%</span>
                            )}
                          </div>
                        </div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${Math.round((d.value / (periodTotal || 1)) * 100)}%`, backgroundColor: twHex[d.color] || '#94a3b8' }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </GlassPanel>
            </div>
          )}

          {/* ===== Spese fisse e previste PAGE ===== */}
          {page === 'rec' && (
            <div className="px-6 mt-0 mb-28">
              <GlassPanel className="mb-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="inline-flex items-center gap-2 text-sm px-2 py-1 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100">
                      <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={allRecSelected} onChange={(e) => toggleSelectAll(e.target.checked)} />
                      Seleziona tutto
                    </label>
                  </div>
                </div>
              </GlassPanel>

              {recSelected.length > 0 && (
                <div className="mb-3">
                  <div className={`relative block w-full h-28 rounded-3xl p-4 text-left text-white shadow bg-gradient-to-br ${gradientFrom(selectedAccount?.color)}`}>
                    <div className="text-[10px] opacity-90">Totale selezionato</div>
                    <div className="mt-2 text-3xl font-bold tracking-tight">{currency(selectedRecTotal)}</div>
                    <button type="button" onClick={clearRecSelected} className="absolute top-3 right-3 text-xs bg-white/20 hover:bg-white/30 text-white rounded-full px-2 py-0.5">Pulisci</button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {recItems.length === 0 && (<div className="text-sm text-gray-500 py-6 text-center">Nessuna voce. Aggiungi una spesa fissa o prevista.</div>)}
                {recItems.map((it) => {
                  const catColor = catColorOf(it.category);
                  return (
                    <ListCard key={it.id} colorClass={catColor}>
                      <div className="flex items-center gap-3">
                        <input type="checkbox" className="h-4 w-4 accent-indigo-600 mt-0.5" checked={recSelected.includes(it.id)} onChange={(e) => toggleRecSelected(it.id, e.target.checked)} />
                        <div className="flex-1">
                          <div className="text-sm font-medium leading-tight">{it.title}</div>
                          <div className="text-[11px] text-gray-500 flex items-center gap-2">
                            <span>Frequenza: {({ monthly: 'Mensile', weekly: 'Settimanale', yearly: 'Annuale', once: 'Una tantum' }[it.freq] || it.freq)}</span>
                            <span>Prossima: {new Date(it.nextISO).toLocaleDateString('it-IT')}</span>
                            <span>Categoria: {it.category || 'Generale'}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold text-rose-600">-{currency(it.amount)}</div>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-3 justify-end">
                        <Button size="sm" variant="secondary" onClick={() => { setRecForm({ ...it, amount: String(it.amount) }); setOpenRec(true); }}>Modifica</Button>
                        <Button size="sm" variant="destructive" onClick={(e) => { e.stopPropagation(); setRecToDelete(it); }}>Elimina</Button>
                      </div>
                    </ListCard>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Tab Bar (fixed) */}
        <div className="h-16 bg-white border-t shrink-0 safe-bottom">
          <div className="grid grid-cols-3 h-full">
            <button type="button" onClick={() => setPage('home')} className="grid place-items-center group" aria-label="Home">
              <span className={`${page === 'home' ? 'bg-blue-600 text-white shadow' : 'text-blue-600'} grid place-items-center w-11 h-11 rounded-2xl transition-all`}>
                <WalletIcon className="w-6 h-6" />
              </span>
            </button>
            <button type="button" onClick={() => setPage('report')} className="grid place-items-center group" aria-label="Report">
              <span className={`${page === 'report' ? 'bg-blue-600 text-white shadow' : 'text-blue-600'} grid place-items-center w-11 h-11 rounded-2xl transition-all`}>
                <ChartPieIcon className="w-6 h-6" />
              </span>
            </button>
            <button type="button" onClick={() => setPage('rec')} className="grid place-items-center group" aria-label="Spese fisse e previste">
              <span className={`${page === 'rec' ? 'bg-blue-600 text-white shadow' : 'text-blue-600'} grid place-items-center w-11 h-11 rounded-2xl transition-all`}>
                <CalendarDaysIcon className="w-6 h-6" />
              </span>
            </button>
          </div>
        </div>

        {/* Add Tx Dialog */}
        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle data-title="">Nuova transazione</DialogTitle>
            </DialogHeader>
            <form onSubmit={submitTx} className="space-y-3">
              <SelectField label="Tipo" value={form.type} onChange={(v) => setForm({ ...form, type: v })}>
                <SelectItem value="income">Entrata</SelectItem>
                <SelectItem value="expense">Uscita</SelectItem>
              </SelectField>
              <div>
                <Label>Importo</Label>
                <Input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div>
                <Label>Titolo</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <Label>Categoria</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectGroup><CategoryOptions categories={categories} /></SelectGroup></SelectContent>
                </Select>
                <Button type="button" variant="outline" size="sm" className="mt-1" onClick={() => setOpenCats(true)}>Gestisci categorie</Button>
              </div>
              <div>
                <Label>Carta</Label>
                <Select value={form.accountId} onValueChange={(v) => setForm({ ...form, accountId: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><AccountOptions accounts={accounts} /></SelectContent>
                </Select>
              </div>
              <div>
                <Label>Data</Label>
                <Input type="date" value={form.dateISO} onChange={(e) => setForm({ ...form, dateISO: e.target.value })} />
              </div>
              <DialogFooter><Button type="submit">Aggiungi</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Tx Dialog */}
        <Dialog open={openEdit} onOpenChange={(v) => { setOpenEdit(v); if (!v) setEditForm(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle data-title="">Modifica transazione</DialogTitle>
            </DialogHeader>
            {editForm && (
              <form onSubmit={submitEdit} className="space-y-4">
                {/* Tipo: segmented control */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2">
                  <div className="grid grid-cols-2 rounded-xl bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, type: 'income' })}
                      className={`h-9 rounded-lg text-sm font-medium transition ${editForm.type==='income' ? 'bg-emerald-600 text-white shadow ring-1 ring-emerald-700' : 'text-emerald-700'}`}
                    >Entrata</button>
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, type: 'expense' })}
                      className={`h-9 rounded-lg text-sm font-medium transition ${editForm.type==='expense' ? 'bg-rose-600 text-white shadow ring-1 ring-rose-700' : 'text-rose-700'}`}
                    >Uscita</button>
                  </div>
                </div>

                {/* Importo prominente */}
                <div className="rounded-2xl border border-slate-200 p-3 flex items-center justify-between">
                  <span className="text-sm text-slate-500">Importo</span>
                  <Input
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    value={editForm.amount}
                    onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                    className={`h-12 w-40 text-3xl font-semibold tracking-tight text-right bg-transparent border-0 focus-visible:ring-0 focus:outline-none ${editForm.type==='income' ? 'text-emerald-700' : 'text-rose-700'}`}
                    placeholder="0,00"
                  />
                </div>

                {/* Titolo */}
                <div className="rounded-xl border border-slate-200 p-2 flex items-center gap-3">
                  <Tag className="w-4 h-4 text-slate-500" />
                  <Input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} placeholder="Descrizione" className="h-9 border-0 shadow-none focus-visible:ring-0" />
                </div>

                {/* Categoria */}
                <div className="rounded-xl border border-slate-200 p-2 flex items-center gap-3">
                  <span className={`inline-block w-3 h-3 rounded-full ${categories.find((c)=>c.name===editForm.category)?.color || 'bg-gray-300'}`}></span>
                  <Select value={editForm.category} onValueChange={(v) => setEditForm({ ...editForm, category: v })}>
                    <SelectTrigger className="h-9 border-0 shadow-none bg-transparent px-0"><SelectValue placeholder="Categoria" /></SelectTrigger>
                    <SelectContent><SelectGroup><CategoryOptions categories={categories} /></SelectGroup></SelectContent>
                  </Select>
                </div>

                {/* Carta */}
                <div className="rounded-xl border border-slate-200 p-2 flex items-center gap-3">
                  <CreditCard className="w-4 h-4 text-slate-500" />
                  <Select value={editForm.accountId} onValueChange={(v) => setEditForm({ ...editForm, accountId: v })}>
                    <SelectTrigger className="h-9 border-0 shadow-none bg-transparent px-0"><SelectValue placeholder="Carta" /></SelectTrigger>
                    <SelectContent><AccountOptions accounts={accounts} /></SelectContent>
                  </Select>
                </div>

                {/* Data */}
                <div className="rounded-xl border border-slate-200 p-2 flex items-center gap-3">
                  <CalendarIcon className="w-4 h-4 text-slate-500" />
                  <Input type="date" value={editForm.dateISO} onChange={(e) => setEditForm({ ...editForm, dateISO: e.target.value })} className="h-9 border-0 shadow-none focus-visible:ring-0" />
                </div>

                <DialogFooter>
                  <Button type="button" variant="destructive" onClick={() => setTxToDelete(editForm)}>Elimina</Button>
                  <Button type="submit">Salva modifiche</Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {/* Recurring Dialog */}
        <Dialog
          open={openRec}
          onOpenChange={(v) => {
            setOpenRec(v);
            if (!v) { resetRecForm(); }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle data-title="">{recForm.id ? 'Modifica voce' : 'Nuova voce'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={addOrUpdateRec} className="space-y-3">
              <div>
                <Label>Nome</Label>
                <Input value={recForm.title} onChange={(e) => setRecForm({ ...recForm, title: e.target.value })} />
              </div>
              <div>
                <Label>Importo</Label>
                <Input value={recForm.amount} onChange={(e) => setRecForm({ ...recForm, amount: e.target.value })} />
              </div>
              <SelectField label="Categoria" value={recForm.category} onChange={(v) => setRecForm({ ...recForm, category: v })}>
                <SelectGroup><CategoryOptions categories={categories} /></SelectGroup>
              </SelectField>
              <SelectField label="Carta" value={recForm.accountId} onChange={(v) => setRecForm({ ...recForm, accountId: v })}>
                <AccountOptions accounts={accounts} />
              </SelectField>
              <SelectField label="Frequenza" value={recForm.freq} onChange={(v) => setRecForm({ ...recForm, freq: v })}>
                <SelectItem value="monthly">Mensile</SelectItem>
                <SelectItem value="weekly">Settimanale</SelectItem>
                <SelectItem value="yearly">Annuale</SelectItem>
                <SelectItem value="once">Una tantum</SelectItem>
              </SelectField>
              <div>
                <Label>{recForm.freq === 'once' ? 'Data prevista' : 'Prossima scadenza'}</Label>
                <Input type="date" value={recForm.nextISO} onChange={(e) => setRecForm({ ...recForm, nextISO: e.target.value })} />
              </div>
              <DialogFooter><Button type="submit">{recForm.id ? 'Salva' : 'Aggiungi'}</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Confirm delete Rec Dialog */}
        <Dialog open={!!recToDelete} onOpenChange={(v) => { if (!v) setRecToDelete(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle data-title="">Conferma eliminazione</DialogTitle>
            </DialogHeader>
            <p>Eliminare "{recToDelete?.title}"?</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRecToDelete(null)}>Annulla</Button>
              <Button variant="destructive" onClick={confirmDeleteRec}>Elimina</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Confirm delete Account Dialog */}
        <Dialog open={!!accToDelete} onOpenChange={(v) => { if (!v) setAccToDelete(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle data-title="">Elimina carta</DialogTitle>
            </DialogHeader>
            <p>Eliminare "{accToDelete?.brand} · •••• {accToDelete?.last4}"? Le transazioni verranno spostate alla carta successiva.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAccToDelete(null)}>Annulla</Button>
              <Button variant="destructive" onClick={() => { deleteAccount(accToDelete.id); setAccToDelete(null); }}>Elimina</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Confirm delete Tx Dialog */}
        <Dialog open={!!txToDelete} onOpenChange={(v) => { if (!v) setTxToDelete(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle data-title="">Elimina transazione</DialogTitle>
            </DialogHeader>
            <p>Eliminare "{txToDelete?.title}"?</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setTxToDelete(null)}>Annulla</Button>
              <Button variant="destructive" onClick={() => { deleteCurrentTx(txToDelete?.id); setTxToDelete(null); }}>Elimina</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Accounts Dialog */}
        <Dialog open={openAccs} onOpenChange={(v) => { setOpenAccs(v); if (!v) setAccToEdit(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle data-title="">Le mie carte</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 max-h-[60vh] overflow-auto pr-1">
              {accounts.map((a) => (
                <div key={a.id} data-acc-edit={a.id} className={`relative rounded-2xl p-4 h-40 text-white bg-gradient-to-br ${gradientFrom(a.color)} ${accToEdit===a.id ? 'ring-2 ring-indigo-400' : ''}`}>
                  <button
                    type="button"
                    aria-label="Elimina carta"
                    onClick={() => { if (accounts.length > 1) setAccToDelete(a); }}
                    className="absolute top-3 right-3 z-10 grid place-items-center w-8 h-8 rounded-full backdrop-blur bg-white/25 hover:bg-white/35 text-white"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="flex items-center justify-between pr-10">
                    <div className="min-w-0">
                      {accEditing.id===a.id && accEditing.field==='brand' ? (
                        <Input
                          autoFocus
                          value={a.brand}
                          onBlur={() => setAccEditing({ id: null, field: null })}
                          onChange={(e)=>updateAccount(a.id,{ brand: e.target.value })}
                          className="h-7 bg-white/20 text-white placeholder-white/70 border-white/30 focus:bg-white/25"
                        />
                      ) : (
                        <button type="button" onClick={()=>setAccEditing({ id:a.id, field:'brand' })} className="text-sm font-medium tracking-wide">
                          {a.brand || 'Brand'}
                        </button>
                      )}
                    </div>
                    <span className="text-[10px] opacity-90">Saldo disponibile</span>
                  </div>
                  <div className="mt-4">
                    {accEditing.id===a.id && accEditing.field==='balance' ? (
                      <Input
                        autoFocus
                        type="number"
                        step="0.01"
                        value={a.balance}
                        onBlur={() => setAccEditing({ id: null, field: null })}
                        onChange={(e)=>updateAccount(a.id,{ balance: e.target.value })}
                        className="text-2xl font-bold tracking-tight bg-white/20 text-white border-white/30 focus:bg-white/25"
                      />
                    ) : (
                      <button type="button" onClick={()=>setAccEditing({ id:a.id, field:'balance' })} className="text-3xl font-bold tracking-tight">
                        {currency(a.balance)}
                      </button>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-4">
                    {accEditing.id===a.id && accEditing.field==='last4' ? (
                      <Input
                        autoFocus
                        inputMode="numeric"
                        maxLength={4}
                        value={a.last4}
                        onBlur={() => setAccEditing({ id: null, field: null })}
                        onChange={(e)=>updateAccount(a.id,{ last4: e.target.value })}
                        className="h-7 w-28 bg-white/20 text-white border-white/30 tracking-[0.3em] focus:bg-white/25"
                      />
                    ) : (
                      <button type="button" onClick={()=>setAccEditing({ id:a.id, field:'last4' })} className="text-sm tracking-[0.3em] opacity-95">
                        •••• {a.last4 || '0000'}
                      </button>
                    )}
                  </div>
                  <div className="absolute bottom-3 right-3 flex gap-1">
                    {accountColorOptions.map((col)=> (
                      <button
                        key={col}
                        type="button"
                        onClick={()=>updateAccount(a.id,{ color: col })}
                        className={`w-5 h-5 rounded-full border border-white/30 ${col} ${a.color===col ? 'ring-2 ring-white/90' : ''}`}
                        aria-label={`Colore ${col}`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-2">
              <Label>Nuova carta</Label>
              <div className={`relative rounded-2xl p-4 h-40 text-white bg-gradient-to-br ${gradientFrom(newAcc.color)}`}>
                <div className="flex items-center justify-between">
                  <Input
                    placeholder="Brand"
                    value={newAcc.brand}
                    onChange={(e)=>setNewAcc({ ...newAcc, brand: e.target.value })}
                    className="h-7 bg-white/20 text-white placeholder-white/70 border-white/30 w-40 focus:bg-white/25"
                  />
                  <span className="text-[10px] opacity-90">Saldo disponibile</span>
                </div>
                <div className="mt-4">
                  <Input
                    placeholder="Saldo"
                    type="number"
                    step="0.01"
                    value={newAcc.balance}
                    onChange={(e)=>setNewAcc({ ...newAcc, balance: e.target.value })}
                    className="text-2xl font-bold tracking-tight bg-white/20 text-white border-white/30 w-48 focus:bg-white/25"
                  />
                </div>
                <div className="absolute bottom-3 left-4 flex items-center gap-2">
                  <span className="text-sm opacity-95">••••</span>
                  <Input
                    placeholder="0000"
                    inputMode="numeric"
                    maxLength={4}
                    value={newAcc.last4}
                    onChange={(e)=>setNewAcc({ ...newAcc, last4: e.target.value })}
                    className="h-7 w-24 bg-white/20 text-white border-white/30 tracking-[0.3em] focus:bg-white/25"
                  />
                </div>
                <div className="absolute bottom-3 right-3 flex gap-1">
                  {accountColorOptions.map((col)=> (
                    <button
                      key={col}
                      type="button"
                      onClick={()=>setNewAcc({ ...newAcc, color: col })}
                      className={`w-5 h-5 rounded-full border border-white/30 ${col} ${newAcc.color===col ? 'ring-2 ring-white/90' : ''}`}
                      aria-label={`Colore ${col}`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-end"><Button onClick={addAccount}>Aggiungi carta</Button></div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Categories Dialog */}
        <Dialog open={openCats} onOpenChange={setOpenCats}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle data-title="">Categorie</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              {categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between border rounded-lg p-2">
                  <span className="flex items-center gap-2"><span className={`inline-block w-4 h-4 rounded-full ${c.color}`}></span>{c.name}</span>
                  <div className="flex items-center gap-2">
                    <Input className="w-36" value={c.name} onChange={(e) => updateCategory(c.id, { name: e.target.value })} />
                    <Select value={c.color} onValueChange={(v) => updateCategory(c.id, { color: v })}>
                      <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                      <SelectContent><ColorItems list={colorOptions} /></SelectContent>
                    </Select>
                    <Button size="sm" variant="destructive" onClick={() => deleteCategory(c.id)}>Elimina</Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <Label>Nuova categoria</Label>
              <div className="flex gap-2 items-center">
                <Input placeholder="Nome" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
                <Select value={newCatColor} onValueChange={setNewCatColor}>
                  <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                  <SelectContent><ColorItems list={colorOptions} /></SelectContent>
                </Select>
                <Button onClick={() => { addCategory(newCatName, newCatColor); setNewCatName(""); setNewCatColor("bg-gray-300"); }}>Aggiungi</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {page === 'rec' && (
          <div className="absolute right-6 bottom-20">
            <Button onClick={() => { resetRecForm(); setOpenRec(true); }} className="rounded-full h-14 w-14 shadow-xl bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center">
              <Plus className="h-6 w-6 text-white" />
            </Button>
          </div>
        )}
        {/* Undo Toast */}
        <div className={`${toastOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'} absolute left-1/2 -translate-x-1/2 bottom-16 transition-all`}>
          <div className="bg-gray-900 text-white rounded-full px-3 py-2 text-sm shadow-lg flex items-center gap-3">
            <span>{toastText}</span>
            <button className="underline" onClick={() => { if (toastUndo.current) toastUndo.current(); setToastOpen(false); }}>Annulla</button>
          </div>
        </div>

      </div>
    </div>
  );
}
