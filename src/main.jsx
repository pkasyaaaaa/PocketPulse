import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownRight, ArrowUpRight, Banknote, Bell, CalendarDays, CheckCircle2,
  ChevronDown, ChevronRight, Clock, Coffee, CreditCard, Database, Download,
  Edit2, ExternalLink, Filter, Flame, Heart, Info, LayoutDashboard,
  MoreHorizontal, PieChart as PieIcon, Plus, RefreshCw, RotateCcw,
  Search, Server, Settings, ShoppingBag, Sparkles, Target, Trash2,
  TrendingDown, TrendingUp, UploadCloud, Utensils, Wallet, X, Zap, ShieldCheck
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell
} from "recharts";
import logoImg from "./assets/logo-pocketpulse.jpg";
import {
  checkBackendHealth, fetchExpensesFromBackend, saveExpenseToBackend,
  updateExpenseInBackend, deleteExpenseFromBackend, fetchGoalsFromBackend,
  saveGoalToBackend, goalActionInBackend, deleteGoalFromBackend, syncAllToPostgres
} from "./api";
import "./styles.css";

const CATEGORIES = [
  { id: "food", label: "Food & Dining", icon: Utensils, color: "#3b82f6", bg: "bg-blue-50 text-blue-600 border-blue-100" },
  { id: "transport", label: "Transport & Fuel", icon: Zap, color: "#0ea5e9", bg: "bg-sky-50 text-sky-600 border-sky-100" },
  { id: "coffee", label: "Coffee & Drinks", icon: Coffee, color: "#8b5cf6", bg: "bg-purple-50 text-purple-600 border-purple-100" },
  { id: "shopping", label: "Shopping & Retail", icon: ShoppingBag, color: "#ec4899", bg: "bg-pink-50 text-pink-600 border-pink-100" },
  { id: "software", label: "Tech & Bills", icon: CreditCard, color: "#06b6d4", bg: "bg-cyan-50 text-cyan-600 border-cyan-100" },
  { id: "entertainment", label: "Entertainment", icon: Sparkles, color: "#f59e0b", bg: "bg-amber-50 text-amber-600 border-amber-100" },
  { id: "other", label: "Other / Misc", icon: MoreHorizontal, color: "#64748b", bg: "bg-slate-50 text-slate-600 border-slate-200" }
];

const seedExpenses = [
  { id: 1, amount: 12.5, category: "food", note: "Nasi Lemak Ayam Berempah", mood: "worth", date: new Date().toISOString().split("T")[0], time: "12:42 PM" },
  { id: 2, amount: 5.2, category: "coffee", note: "Iced Spanish Latte", mood: "worth", date: new Date().toISOString().split("T")[0], time: "10:15 AM" },
  { id: 3, amount: 8.0, category: "transport", note: "Grab to LRT Station", mood: "neutral", date: new Date(Date.now() - 86400000).toISOString().split("T")[0], time: "08:21 AM" },
  { id: 4, amount: 35.0, category: "shopping", note: "Uniqlo AIRism Oversized Tee", mood: "worth", date: new Date(Date.now() - 172800000).toISOString().split("T")[0], time: "04:15 PM" },
  { id: 5, amount: 15.9, category: "software", note: "iCloud+ Storage Plan", mood: "worth", date: new Date(Date.now() - 259200000).toISOString().split("T")[0], time: "09:00 AM" },
  { id: 6, amount: 22.0, category: "food", note: "Late Night Delivery Snacks", mood: "regret", date: new Date(Date.now() - 345600000).toISOString().split("T")[0], time: "11:30 PM" }
];

const seedGoals = [
  { id: 1, title: "iPhone 16 Pro Fund", target_amount: 4500, current_amount: 1850, category: "gadgets", deadline: "2026-11-30", color: "#2563eb" },
  { id: 2, title: "Japan Autumn Trip", target_amount: 3000, current_amount: 1200, category: "travel", deadline: "2026-12-15", color: "#ec4899" },
  { id: 3, title: "Emergency Safety Net", target_amount: 2000, current_amount: 950, category: "safety", deadline: "2026-10-31", color: "#10b981" }
];

function App() {
  const [tab, setTab] = useState("overview"); // overview, expenses, goals, analytics, settings
  const [currency, setCurrency] = useState(() => localStorage.getItem("pocketpulse_currency") || "RM");
  const [userName, setUserName] = useState(() => localStorage.getItem("pocketpulse_username") || "Pika");
  const [budget, setBudget] = useState(() => Number(localStorage.getItem("pocketpulse_budget")) || 50);

  const [expenses, setExpenses] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pocketpulse_expenses")) || seedExpenses;
    } catch { return seedExpenses; }
  });

  const [goals, setGoals] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pocketpulse_goals")) || seedGoals;
    } catch { return seedGoals; }
  });

  // DB Connection & Status
  const [dbStatus, setDbStatus] = useState({
    online: false,
    postgresConnected: false,
    database: "local",
    message: "Checking Docker / PostgreSQL..."
  });
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals & Forms
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [goalDepositModal, setGoalDepositModal] = useState(null);
  const [depositAmount, setDepositAmount] = useState("");
  const [showDbGuide, setShowDbGuide] = useState(false);
  const [toast, setToast] = useState("");

  // Filters for Transactions Tab
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [filterMood, setFilterMood] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Form State for Expense
  const [form, setForm] = useState({
    amount: "",
    category: "food",
    note: "",
    mood: "worth",
    date: new Date().toISOString().split("T")[0]
  });

  // Form State for Goal
  const [goalForm, setGoalForm] = useState({
    title: "",
    target_amount: "",
    current_amount: "0",
    deadline: "",
    color: "#2563eb"
  });

  const formatMoney = (n) => `${currency} ${Number(n || 0).toFixed(2)}`;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  // Check PostgreSQL Database on boot
  const verifyDb = async () => {
    const status = await checkBackendHealth();
    setDbStatus(status);
    if (status.online && status.postgresConnected) {
      try {
        const remoteExpenses = await fetchExpensesFromBackend();
        const remoteGoals = await fetchGoalsFromBackend();
        if (remoteExpenses && remoteExpenses.length > 0) setExpenses(remoteExpenses);
        if (remoteGoals && remoteGoals.length > 0) setGoals(remoteGoals);
      } catch (e) {
        console.warn("Could not sync from PostgreSQL backend on boot:", e);
      }
    }
  };

  useEffect(() => {
    verifyDb();
  }, []);

  // Save to LocalStorage as cache
  useEffect(() => {
    localStorage.setItem("pocketpulse_expenses", JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem("pocketpulse_goals", JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem("pocketpulse_budget", String(budget));
  }, [budget]);

  useEffect(() => {
    localStorage.setItem("pocketpulse_currency", currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem("pocketpulse_username", userName);
  }, [userName]);

  // Calculations
  const todayStr = new Date().toISOString().split("T")[0];
  const todayExpenses = expenses.filter(e => e.date === todayStr || e.date === "Today");
  const todaySpent = todayExpenses.reduce((s, e) => s + Number(e.amount), 0);
  const todayRemaining = Math.max(budget - todaySpent, 0);
  const totalSpent = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const progress = Math.min((todaySpent / Math.max(budget, 1)) * 100, 100);
  const savedMicro = expenses.reduce((s, e) => s + (Math.ceil(Number(e.amount)) - Number(e.amount)), 0);

  // Total saved in goals
  const totalGoalsSaved = goals.reduce((s, g) => s + Number(g.current_amount || 0), 0);
  const totalGoalsTarget = goals.reduce((s, g) => s + Number(g.target_amount || 0), 0) || 1;
  const totalGoalsPct = Math.min(Math.round((totalGoalsSaved / totalGoalsTarget) * 100), 100);

  // 7-day spending trend
  const weeklyTrend = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().split("T")[0];
      const dayName = i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" });
      const dayTotal = expenses.filter(e => e.date === ds || (i === 0 && e.date === "Today")).reduce((s, e) => s + Number(e.amount), 0);
      days.push({ day: dayName, date: ds, amount: Number(dayTotal.toFixed(2)) });
    }
    return days;
  }, [expenses]);

  // Category totals
  const categoryStats = useMemo(() => {
    return CATEGORIES.map(c => {
      const catExpenses = expenses.filter(e => e.category === c.id);
      const total = catExpenses.reduce((s, e) => s + Number(e.amount), 0);
      const count = catExpenses.length;
      return { ...c, total, count };
    }).filter(c => c.total > 0 || tab === "analytics").sort((a, b) => b.total - a.total);
  }, [expenses, tab]);

  // Mood Stats
  const moodStats = useMemo(() => {
    const worth = expenses.filter(e => e.mood === "worth").reduce((s, e) => s + Number(e.amount), 0);
    const neutral = expenses.filter(e => e.mood === "neutral").reduce((s, e) => s + Number(e.amount), 0);
    const regret = expenses.filter(e => e.mood === "regret").reduce((s, e) => s + Number(e.amount), 0);
    const total = worth + neutral + regret || 1;
    return {
      worth: { total: worth, pct: Math.round((worth / total) * 100) },
      neutral: { total: neutral, pct: Math.round((neutral / total) * 100) },
      regret: { total: regret, pct: Math.round((regret / total) * 100) }
    };
  }, [expenses]);

  // Filtered Expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      const matchSearch = searchQuery ? (e.note || "").toLowerCase().includes(searchQuery.toLowerCase()) || (e.category || "").toLowerCase().includes(searchQuery.toLowerCase()) : true;
      const matchCat = filterCat === "all" ? true : e.category === filterCat;
      const matchMood = filterMood === "all" ? true : e.mood === filterMood;
      
      let matchDate = true;
      if (filterDate === "today") {
        matchDate = e.date === todayStr || e.date === "Today";
      } else if (filterDate === "week") {
        const d = new Date(e.date);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        matchDate = isNaN(d.getTime()) || d >= weekAgo;
      } else if (filterDate === "month") {
        const d = new Date(e.date);
        const monthAgo = new Date();
        monthAgo.setDate(monthAgo.getDate() - 30);
        matchDate = isNaN(d.getTime()) || d >= monthAgo;
      }

      return matchSearch && matchCat && matchMood && matchDate;
    });
  }, [expenses, searchQuery, filterCat, filterMood, filterDate, todayStr]);

  // Handlers
  const handleSaveExpense = async (e) => {
    e?.preventDefault();
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      showToast("Please enter a valid amount.");
      return;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    if (editingExpense) {
      const updated = {
        ...editingExpense,
        amount: amt,
        category: form.category,
        note: form.note.trim() || "Daily expense",
        mood: form.mood,
        date: form.date || todayStr
      };

      setExpenses(prev => prev.map(item => item.id === editingExpense.id ? updated : item));
      if (dbStatus.online && dbStatus.postgresConnected) {
        updateExpenseInBackend(editingExpense.id, updated).catch(err => console.warn(err));
      }
      setEditingExpense(null);
      showToast("Expense updated!");
    } else {
      const newExpense = {
        id: Date.now(),
        amount: amt,
        category: form.category,
        note: form.note.trim() || "Daily expense",
        mood: form.mood,
        date: form.date || todayStr,
        time: timeStr
      };

      setExpenses(prev => [newExpense, ...prev]);
      if (dbStatus.online && dbStatus.postgresConnected) {
        saveExpenseToBackend(newExpense).catch(err => console.warn(err));
      }
      showToast("Expense added! ✨");
    }

    setForm({ amount: "", category: "food", note: "", mood: "worth", date: todayStr });
    setShowAddExpense(false);
  };

  const handleEditExpense = (item) => {
    setEditingExpense(item);
    setForm({
      amount: String(item.amount),
      category: item.category,
      note: item.note,
      mood: item.mood,
      date: item.date || todayStr
    });
    setShowAddExpense(true);
  };

  const handleDeleteExpense = async (id) => {
    if (window.confirm("Delete this expense?")) {
      setExpenses(prev => prev.filter(e => e.id !== id));
      if (dbStatus.online && dbStatus.postgresConnected) {
        deleteExpenseFromBackend(id).catch(err => console.warn(err));
      }
      showToast("Expense deleted.");
    }
  };

  const handleSaveGoal = async (e) => {
    e?.preventDefault();
    const target = Number(goalForm.target_amount);
    const curr = Number(goalForm.current_amount) || 0;
    if (!goalForm.title.trim() || target <= 0) {
      showToast("Please enter title and target amount.");
      return;
    }

    const newGoal = {
      id: Date.now(),
      title: goalForm.title.trim(),
      target_amount: target,
      current_amount: curr,
      deadline: goalForm.deadline || "",
      color: goalForm.color || "#2563eb"
    };

    setGoals(prev => [newGoal, ...prev]);
    if (dbStatus.online && dbStatus.postgresConnected) {
      saveGoalToBackend(newGoal).catch(err => console.warn(err));
    }

    setGoalForm({ title: "", target_amount: "", current_amount: "0", deadline: "", color: "#2563eb" });
    setShowAddGoal(false);
    showToast("Savings Goal created! 🎯");
  };

  const handleGoalDeposit = async (e) => {
    e?.preventDefault();
    const amt = Number(depositAmount);
    if (!amt || amt <= 0 || !goalDepositModal) return;

    const { goal, type } = goalDepositModal;
    const newAmount = type === "deposit" ? goal.current_amount + amt : Math.max(0, goal.current_amount - amt);

    setGoals(prev => prev.map(g => g.id === goal.id ? { ...g, current_amount: newAmount } : g));
    if (dbStatus.online && dbStatus.postgresConnected) {
      goalActionInBackend(type, goal.id, amt).catch(err => console.warn(err));
    }

    setGoalDepositModal(null);
    setDepositAmount("");
    showToast(type === "deposit" ? `Added ${formatMoney(amt)} to ${goal.title}! 🎉` : `Withdrew ${formatMoney(amt)}`);
  };

  const handleDeleteGoal = async (id) => {
    if (window.confirm("Remove this savings goal?")) {
      setGoals(prev => prev.filter(g => g.id !== id));
      if (dbStatus.online && dbStatus.postgresConnected) {
        deleteGoalFromBackend(id).catch(err => console.warn(err));
      }
      showToast("Goal removed.");
    }
  };

  const handleSyncToPostgres = async () => {
    setIsSyncing(true);
    try {
      const result = await syncAllToPostgres({
        expenses,
        goals,
        settings: { daily_budget: budget, user_name: userName, currency }
      });
      await verifyDb();
      showToast(result.message || "Synced with PostgreSQL!");
    } catch (err) {
      showToast("Sync failed. Check Docker container.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ["ID", "Date", "Time", "Note", "Category", "Amount", "Mood"];
    const rows = expenses.map(e => [e.id, e.date, e.time || "", `"${(e.note || "").replace(/"/g, '""')}"`, e.category, e.amount, e.mood]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `pocketpulse_expenses_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Exported to CSV!");
  };

  const handleExportJSON = () => {
    const data = { expenses, goals, settings: { daily_budget: budget, user_name: userName, currency } };
    const jsonStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
    const link = document.createElement("a");
    link.setAttribute("href", jsonStr);
    link.setAttribute("download", `pocketpulse_backup_${todayStr}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Backup downloaded!");
  };

  const handleResetData = () => {
    if (window.confirm("Reset all data to default demo state?")) {
      setExpenses(seedExpenses);
      setGoals(seedGoals);
      setBudget(50);
      setCurrency("RM");
      showToast("Reset to demo data.");
    }
  };

  const moodLabel = mood => mood === "worth" ? "Worth it" : mood === "regret" ? "Regret" : "Neutral";
  const moodBadgeStyle = mood => {
    if (mood === "worth") return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
    if (mood === "regret") return "bg-rose-500/10 text-rose-600 border-rose-500/20";
    return "bg-slate-500/10 text-slate-600 border-slate-500/20";
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-900 font-sans selection:bg-blue-600 selection:text-white flex">
      {/* ================= DESKTOP SIDEBAR ================= */}
      <aside className="hidden lg:flex flex-col w-[250px] fixed inset-y-0 left-0 bg-white border-r border-slate-200/80 p-5 z-20 shadow-xs">
        {/* Brand */}
        <div className="flex items-center gap-3 px-1 pb-6 mb-2 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm border border-slate-200/60 bg-white shrink-0">
            <img src={logoImg} alt="PocketPulse Logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <strong className="block text-sm font-extrabold tracking-tight text-slate-900 leading-tight">PocketPulse</strong>
            <span className="block text-[11px] text-slate-400 font-medium">Smart Finance</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1.5 flex-1">
          <button
            onClick={() => setTab("overview")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              tab === "overview"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <LayoutDashboard size={17} />
            <span>Overview</span>
          </button>

          <button
            onClick={() => setTab("expenses")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              tab === "expenses"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <CreditCard size={17} />
            <span>Transactions</span>
            <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-extrabold ${tab === "expenses" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>
              {expenses.length}
            </span>
          </button>

          <button
            onClick={() => setTab("goals")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              tab === "goals"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Target size={17} />
            <span>Savings Goals</span>
            <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-extrabold ${tab === "goals" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>
              {goals.length}
            </span>
          </button>

          <button
            onClick={() => setTab("analytics")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              tab === "analytics"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <PieIcon size={17} />
            <span>Analytics</span>
          </button>

          <button
            onClick={() => setTab("settings")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              tab === "settings"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Settings size={17} />
            <span>Settings</span>
          </button>
        </nav>

        {/* Database Mini Pill */}
        <div
          onClick={() => setShowDbGuide(true)}
          className="p-3 bg-slate-50 hover:bg-blue-50/50 rounded-xl border border-slate-200/80 cursor-pointer transition-all mb-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <Database size={13} className="text-blue-600" /> PostgreSQL
            </span>
            <span className={`w-2 h-2 rounded-full ${dbStatus.online && dbStatus.postgresConnected ? "bg-emerald-500 ring-4 ring-emerald-100" : "bg-amber-500"}`} />
          </div>
          <span className="text-[10px] text-slate-400 block mt-1">
            {dbStatus.online && dbStatus.postgresConnected ? "Connected via Docker" : "Offline / Local Mode"}
          </span>
        </div>

        {/* User Card */}
        <div className="pt-3 border-t border-slate-100 flex items-center gap-2.5 px-1">
          <img src={logoImg} alt="User Avatar" className="w-8 h-8 rounded-xl object-cover border border-slate-200 shadow-xs" />
          <div className="min-w-0 flex-1">
            <b className="block text-xs font-bold text-slate-900 truncate">{userName}</b>
            <span className="block text-[10px] text-slate-400">Personal Account</span>
          </div>
        </div>
      </aside>

      {/* ================= MAIN FULL-WIDTH CONTAINER ================= */}
      <main className="flex-1 lg:ml-[250px] w-full min-w-0 p-3.5 sm:p-7 md:p-8 pb-24 lg:pb-8">
        {/* Full-width Topbar Header */}
        <header className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:px-6 mb-4 sm:mb-6 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              {new Date().toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 truncate mt-0.5">
              Welcome, {userName} 👋
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-600">
              <ShieldCheck size={14} className="text-emerald-500" />
              <span>Safe Cushion: <b className="text-slate-900">{formatMoney(todayRemaining)}</b></span>
            </div>

            <button
              onClick={() => setShowDbGuide(true)}
              className="p-2 sm:p-2.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 transition-colors relative"
              title="Database Status"
            >
              <Server size={16} />
              <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${dbStatus.online && dbStatus.postgresConnected ? "bg-emerald-500" : "bg-amber-500"}`} />
            </button>

            <button
              onClick={() => { setEditingExpense(null); setShowAddExpense(true); }}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span className="hidden sm:inline">Add Expense</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>

        {/* ---------------- TAB 1: OVERVIEW ---------------- */}
        {tab === "overview" && (
          <div className="space-y-4 sm:space-y-6">
            {/* Top 4 KPI Metrics Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-5">
              {/* Card 1: Safe Daily Allowance */}
              <div className="bg-linear-to-br from-blue-600 via-indigo-600 to-sky-500 rounded-2xl p-4 sm:p-5 text-white shadow-lg shadow-blue-600/15 flex flex-col justify-between relative overflow-hidden">
                <div>
                  <div className="flex justify-between items-center text-[10.5px] font-bold uppercase tracking-wider text-blue-100">
                    <span>Daily Allowance</span>
                    <Wallet size={16} className="text-blue-200" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight mt-1">{formatMoney(todayRemaining)}</div>
                  <p className="text-[11px] text-blue-100/90 mt-0.5">Remaining safe to spend today</p>
                </div>

                <div className="mt-3.5 pt-3 border-t border-white/15">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden">
                      <div className="h-full bg-white rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                    </div>
                    <span className="text-[11px] font-extrabold">{Math.round(progress)}%</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-blue-100/80 mt-1">
                    <span>{formatMoney(todaySpent)} spent</span>
                    <span>{formatMoney(budget)} limit</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Total Spent This Month */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center text-xs font-bold text-slate-400">
                    <span>Total Tracked</span>
                    <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><ArrowDownRight size={15} /></span>
                  </div>
                  <strong className="block text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">{formatMoney(totalSpent)}</strong>
                  <p className="text-[11px] text-slate-400 mt-0.5">Across {expenses.length} transaction records</p>
                </div>
                <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span>Today's spend</span>
                  <b className="text-slate-900">{formatMoney(todaySpent)}</b>
                </div>
              </div>

              {/* Card 3: Round-Up Savings */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center text-xs font-bold text-slate-400">
                    <span>Round-up Jar</span>
                    <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600"><Sparkles size={15} /></span>
                  </div>
                  <strong className="block text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">{formatMoney(savedMicro)}</strong>
                  <p className="text-[11px] text-slate-400 mt-0.5">Automatic spare coin roundups</p>
                </div>
                <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-emerald-600 font-bold">
                  <span className="flex items-center gap-1"><Sparkles size={12} /> Micro savings</span>
                  <span>Active</span>
                </div>
              </div>

              {/* Card 4: Savings Goals Progress */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center text-xs font-bold text-slate-400">
                    <span>Goals Target</span>
                    <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600"><Target size={15} /></span>
                  </div>
                  <strong className="block text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">{formatMoney(totalGoalsSaved)}</strong>
                  <p className="text-[11px] text-slate-400 mt-0.5">Of {formatMoney(totalGoalsTarget)} total targets</p>
                </div>
                <div className="mt-3.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full transition-all duration-300" style={{ width: `${totalGoalsPct}%` }} />
                    </div>
                    <span className="text-[11px] font-bold text-slate-700">{totalGoalsPct}%</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Main Content Layout: Left 8 Cols (Charts + Transactions) & Right 4 Cols (Categories & Goals) */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
              {/* Left Column (8 cols) */}
              <div className="lg:col-span-8 space-y-4 sm:space-y-5">
                {/* Spending Pulse Chart */}
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">Spending Pulse</h2>
                      <p className="text-xs text-slate-400">Last 7 days rhythm</p>
                    </div>
                    <button
                      onClick={() => setTab("expenses")}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <span>View all</span>
                      <ChevronRight size={13} />
                    </button>
                  </div>

                  <div className="h-48 sm:h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={weeklyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="mainPulseGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#2563eb" stopOpacity={0.22} />
                            <stop offset="100%" stopColor="#2563eb" stopOpacity={0.01} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                        <Tooltip
                          formatter={(v) => [formatMoney(v), "Spent"]}
                          contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)" }}
                        />
                        <Area
                          type="monotone"
                          dataKey="amount"
                          stroke="#2563eb"
                          strokeWidth={2.5}
                          fill="url(#mainPulseGradient)"
                          dot={{ r: 3.5, fill: "#2563eb", strokeWidth: 2, stroke: "#ffffff" }}
                          activeDot={{ r: 5.5, fill: "#2563eb" }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Recent Transactions List (Mobile Responsive Clean Card Layout) */}
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">Recent Transactions</h2>
                      <p className="text-xs text-slate-400">Latest wallet activity</p>
                    </div>
                    <button onClick={() => setTab("expenses")} className="text-xs font-bold text-blue-600 hover:underline">
                      See all ({expenses.length})
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {expenses.slice(0, 5).map(exp => {
                      const cat = CATEGORIES.find(c => c.id === exp.category) || CATEGORIES[0];
                      const Icon = cat.icon;
                      return (
                        <div key={exp.id} className="p-3 sm:p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2">
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${cat.bg}`}>
                                <Icon size={16} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <strong className="block text-xs sm:text-sm font-bold text-slate-900 leading-tight break-words">{exp.note}</strong>
                                <span className="block text-[11px] text-slate-400 font-medium mt-0.5">{cat.label} · {exp.date}</span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <strong className="block text-xs sm:text-sm font-black text-slate-900">− {formatMoney(exp.amount)}</strong>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 text-xs">
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${moodBadgeStyle(exp.mood)}`}>
                              {exp.mood === "worth" ? "♥ " : exp.mood === "regret" ? "! " : "• "}
                              {moodLabel(exp.mood)}
                            </span>
                            {exp.time && <span className="text-[10px] text-slate-400 font-medium">{exp.time}</span>}
                          </div>
                        </div>
                      );
                    })}

                    {expenses.length === 0 && (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No transactions logged yet. Tap "+ Add Expense" to start!
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column (4 cols) */}
              <div className="lg:col-span-4 space-y-4 sm:space-y-5">
                {/* Category Distribution Card */}
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">Spending by Category</h2>
                      <p className="text-xs text-slate-400">Where money goes</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {categoryStats.slice(0, 5).map(cat => {
                      const Icon = cat.icon;
                      const pct = totalSpent ? (cat.total / totalSpent) * 100 : 0;
                      return (
                        <div key={cat.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <div className="flex items-center gap-1.5 text-slate-700">
                              <span className={`w-5 h-5 rounded-md flex items-center justify-center border text-[10px] ${cat.bg}`}>
                                <Icon size={12} />
                              </span>
                              <span>{cat.label}</span>
                            </div>
                            <span className="text-slate-500 font-bold">{formatMoney(cat.total)}</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: cat.color }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Savings Goals Mini Card */}
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">Savings Goals</h2>
                      <p className="text-xs text-slate-400">{goals.length} active targets</p>
                    </div>
                    <button onClick={() => setTab("goals")} className="text-xs font-bold text-blue-600 hover:underline">
                      Manage
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {goals.slice(0, 3).map(goal => {
                      const target = Number(goal.target_amount) || 1;
                      const curr = Number(goal.current_amount) || 0;
                      const pct = Math.min(Math.round((curr / target) * 100), 100);
                      return (
                        <div key={goal.id} className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/60 space-y-1.5">
                          <div className="flex justify-between items-center text-xs font-bold text-slate-800">
                            <span className="truncate">{goal.title}</span>
                            <span className="text-blue-600 font-extrabold">{pct}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: goal.color }} />
                          </div>
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>{formatMoney(curr)} saved</span>
                            <span>Target: {formatMoney(target)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ---------------- TAB 2: TRANSACTIONS & EXPENSES ---------------- */}
        {tab === "expenses" && (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-4 sm:space-y-5">
            {/* Search & Filter Bar */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search note or category..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Filter Modal Trigger Button */}
              <button
                onClick={() => setShowFilterModal(true)}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl border text-xs font-bold transition-all shrink-0 ${
                  (filterCat !== "all" || filterMood !== "all" || filterDate !== "all")
                    ? "bg-blue-600 border-blue-600 text-white shadow-xs shadow-blue-600/20"
                    : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
                }`}
              >
                <Filter size={14} />
                <span>Filter</span>
                {(filterCat !== "all" || filterMood !== "all" || filterDate !== "all") && (
                  <span className="w-5 h-5 rounded-full bg-white text-blue-600 text-[10px] font-black flex items-center justify-center -mr-1">
                    {(filterCat !== "all" ? 1 : 0) + (filterMood !== "all" ? 1 : 0) + (filterDate !== "all" ? 1 : 0)}
                  </span>
                )}
              </button>

              <button
                onClick={handleExportCSV}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shrink-0 shadow-xs"
                title="Export CSV"
              >
                <Download size={14} />
                <span>Export</span>
              </button>
            </div>

            {/* Active Filters Row (Only shown when a filter is applied) */}
            {(filterCat !== "all" || filterMood !== "all" || filterDate !== "all" || searchQuery) && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1 pb-2 text-xs border-b border-slate-100">
                <span className="text-[11px] text-slate-400 font-medium mr-1">Active filters:</span>
                {filterCat !== "all" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">
                    {CATEGORIES.find(c => c.id === filterCat)?.label || filterCat}
                    <button onClick={() => setFilterCat("all")} className="hover:text-blue-900"><X size={12} /></button>
                  </span>
                )}
                {filterMood !== "all" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">
                    Mood: {moodLabel(filterMood)}
                    <button onClick={() => setFilterMood("all")} className="hover:text-blue-900"><X size={12} /></button>
                  </span>
                )}
                {filterDate !== "all" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">
                    {filterDate === "today" ? "Today" : filterDate === "week" ? "Last 7 Days" : "Last 30 Days"}
                    <button onClick={() => setFilterDate("all")} className="hover:text-blue-900"><X size={12} /></button>
                  </span>
                )}
                {searchQuery && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-bold text-[11px]">
                    "{searchQuery}"
                    <button onClick={() => setSearchQuery("")} className="hover:text-slate-900"><X size={12} /></button>
                  </span>
                )}
                <button
                  onClick={() => { setFilterCat("all"); setFilterMood("all"); setFilterDate("all"); setSearchQuery(""); }}
                  className="text-xs text-rose-600 hover:underline font-bold ml-1"
                >
                  Reset all
                </button>
              </div>
            )}

            {/* Transaction Cards List */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium pb-2.5">
                <span>Showing <b>{filteredExpenses.length}</b> transaction(s)</span>
                <span>Filtered Total: <b className="text-slate-900">{formatMoney(filteredExpenses.reduce((s, e) => s + Number(e.amount), 0))}</b></span>
              </div>

              <div className="space-y-2.5">
                {filteredExpenses.map(exp => {
                  const cat = CATEGORIES.find(c => c.id === exp.category) || CATEGORIES[0];
                  const Icon = cat.icon;
                  return (
                    <div
                      key={exp.id}
                      className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 hover:bg-slate-50 transition-all space-y-2"
                    >
                      {/* Top Row: Icon + Title + Amount */}
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border shrink-0 ${cat.bg}`}>
                            <Icon size={17} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <strong className="block text-xs sm:text-sm font-bold text-slate-900 leading-tight break-words">{exp.note}</strong>
                            <span className="block text-[11px] text-slate-400 font-medium mt-0.5">{cat.label} · {exp.date}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <strong className="block text-xs sm:text-sm font-black text-slate-900">− {formatMoney(exp.amount)}</strong>
                        </div>
                      </div>

                      {/* Bottom Row: Mood Tag + Action Buttons */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                        <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border shrink-0 ${moodBadgeStyle(exp.mood)}`}>
                          {exp.mood === "worth" ? "♥ " : exp.mood === "regret" ? "! " : "• "}
                          {moodLabel(exp.mood)}
                        </span>
                        <div className="flex items-center gap-2 text-slate-400">
                          {exp.time && <span className="text-[10px] font-medium mr-1">{exp.time}</span>}
                          <button
                            onClick={() => handleEditExpense(exp)}
                            className="p-1 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteExpense(exp.id)}
                            className="p-1 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {filteredExpenses.length === 0 && (
                  <div className="py-12 text-center text-slate-400">
                    <Search size={32} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No expenses match your search or filters.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 3: SAVINGS GOALS ---------------- */}
        {tab === "goals" && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Savings Targets & Wishlist</h2>
                <p className="text-xs text-slate-500">Track your dreams and save step-by-step.</p>
              </div>
              <button
                onClick={() => setShowAddGoal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
              >
                <Plus size={14} />
                <span>New Goal</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {goals.map(goal => {
                const target = Number(goal.target_amount) || 1;
                const curr = Number(goal.current_amount) || 0;
                const pct = Math.min(Math.round((curr / target) * 100), 100);
                const isComplete = curr >= target;

                return (
                  <div
                    key={goal.id}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 uppercase tracking-wider">
                          {goal.category || "Target"}
                        </span>
                        <button
                          onClick={() => handleDeleteGoal(goal.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">{goal.title}</h3>
                      {goal.deadline && (
                        <span className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                          <CalendarDays size={12} /> Due: {goal.deadline}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 sm:mt-5">
                      <div className="flex justify-between items-baseline text-xs mb-1.5">
                        <b className="text-sm font-black text-slate-900">{formatMoney(curr)}</b>
                        <span className="text-slate-400 font-medium">of {formatMoney(target)} ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: isComplete ? "#10b981" : goal.color }}
                        />
                      </div>

                      {isComplete ? (
                        <div className="mt-3.5 py-2 px-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-extrabold flex items-center justify-center gap-1.5 border border-emerald-200">
                          <CheckCircle2 size={15} /> Goal Achieved! 🎉
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 mt-3.5">
                          <button
                            onClick={() => { setGoalDepositModal({ goal, type: "deposit" }); setDepositAmount(""); }}
                            className="py-2 px-3 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                          >
                            <Plus size={13} /> Deposit
                          </button>
                          <button
                            onClick={() => { setGoalDepositModal({ goal, type: "withdraw" }); setDepositAmount(""); }}
                            className="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold transition-colors"
                          >
                            Withdraw
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              <div
                onClick={() => setShowAddGoal(true)}
                className="rounded-2xl border-2 border-dashed border-slate-300 p-4 sm:p-5 flex flex-col items-center justify-center text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/20 transition-all min-h-36 sm:min-h-44"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                  <Plus size={18} />
                </div>
                <strong className="text-xs font-extrabold text-slate-800">Create New Goal</strong>
                <p className="text-[11px] text-slate-400 mt-0.5">Vacation, dream gadget, or safety fund</p>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 4: ANALYTICS ---------------- */}
        {tab === "analytics" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            <div className="lg:col-span-6 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Emotional Spending Analysis</h2>
                  <p className="text-xs text-slate-400">How do purchases make you feel?</p>
                </div>
                <Heart size={18} className="text-pink-500" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 sm:p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-800">
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase">♥ Worth It</span>
                  <strong className="block text-sm sm:text-base font-black mt-1">{formatMoney(moodStats.worth.total)}</strong>
                  <span className="text-[9px] sm:text-[10px] opacity-80">{moodStats.worth.pct}% of spend</span>
                </div>
                <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase">• Neutral</span>
                  <strong className="block text-sm sm:text-base font-black mt-1">{formatMoney(moodStats.neutral.total)}</strong>
                  <span className="text-[9px] sm:text-[10px] opacity-80">{moodStats.neutral.pct}% of spend</span>
                </div>
                <div className="p-2.5 sm:p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-800">
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase">! Regret</span>
                  <strong className="block text-sm sm:text-base font-black mt-1">{formatMoney(moodStats.regret.total)}</strong>
                  <span className="text-[9px] sm:text-[10px] opacity-80">{moodStats.regret.pct}% of spend</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-900">
                <Sparkles size={16} className="text-blue-600 shrink-0 mt-0.5" />
                <p>
                  {moodStats.regret.pct > 25
                    ? `⚠️ ${moodStats.regret.pct}% of spending marked as regret. Try cooling off 24h before buying.`
                    : `🌟 ${moodStats.worth.pct}% of spending brought you genuine satisfaction! Keep up the mindful habits.`}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Category Distribution</h2>
                <p className="text-xs text-slate-400">Total spending breakdown</p>
              </div>

              <div className="h-48 sm:h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryStats} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                    <Tooltip formatter={(v) => [formatMoney(v), "Total"]} contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px" }} />
                    <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                      {categoryStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 5: SETTINGS ---------------- */}
        {tab === "settings" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            <div className="lg:col-span-6 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Personal Preferences</h2>
                  <p className="text-xs text-slate-400">Customize wallet details</p>
                </div>
                <Settings size={18} className="text-blue-600" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Name</label>
                <input
                  type="text"
                  value={userName}
                  onChange={e => setUserName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Daily Allowance Limit ({currency})</label>
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500">
                  <span className="text-xs font-extrabold text-slate-400 mr-2">{currency}</span>
                  <input
                    type="number"
                    value={budget}
                    onChange={e => setBudget(Number(e.target.value) || 0)}
                    className="w-full bg-transparent text-xs font-bold text-slate-900 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Currency Symbol</label>
                <div className="flex flex-wrap gap-1.5">
                  {["RM", "$", "SGD", "€", "£", "¥", "Rp"].map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCurrency(c)}
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${currency === c ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => showToast("Preferences saved!")}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all mt-2"
              >
                Save Preferences
              </button>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Database & Docker</h2>
                  <p className="text-xs text-slate-400">PostgreSQL container</p>
                </div>
                <Database size={18} className="text-sky-600" />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full shrink-0 ${dbStatus.online && dbStatus.postgresConnected ? "bg-emerald-500" : "bg-amber-500"}`} />
                <div className="min-w-0 flex-1">
                  <strong className="block text-xs font-bold text-slate-900">
                    {dbStatus.online && dbStatus.postgresConnected ? "PostgreSQL Active" : "Local Storage Mode"}
                  </strong>
                  <p className="text-[11px] text-slate-400 truncate">{dbStatus.message}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={verifyDb}
                  className="py-2 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Test Connection
                </button>
                <button
                  onClick={handleSyncToPostgres}
                  disabled={isSyncing}
                  className="py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {isSyncing ? "Syncing..." : "Sync to PostgreSQL"}
                </button>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                <button onClick={handleExportJSON} className="text-blue-600 hover:underline flex items-center gap-1">
                  <Download size={13} /> Export JSON
                </button>
                <button onClick={handleResetData} className="text-rose-600 hover:underline flex items-center gap-1 font-semibold">
                  <RotateCcw size={13} /> Reset Demo Data
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ================= MOBILE BOTTOM TABBAR ================= */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 h-16 glass-dock flex items-center justify-around px-2 z-40">
        <button
          onClick={() => setTab("overview")}
          className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 ${tab === "overview" ? "text-blue-600 font-bold" : "text-slate-400 font-medium"}`}
        >
          <LayoutDashboard size={19} />
          <span className="text-[10px]">Overview</span>
        </button>

        <button
          onClick={() => setTab("expenses")}
          className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 relative ${tab === "expenses" ? "text-blue-600 font-bold" : "text-slate-400 font-medium"}`}
        >
          <CreditCard size={19} />
          <span className="text-[10px]">Expenses</span>
          {expenses.length > 0 && (
            <span className="absolute top-0 right-3 bg-blue-600 text-white text-[9px] font-bold px-1.5 rounded-full">
              {expenses.length}
            </span>
          )}
        </button>

        <button
          onClick={() => { setEditingExpense(null); setShowAddExpense(true); }}
          className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 -mt-5 active:scale-95 transition-transform"
        >
          <Plus size={22} strokeWidth={2.5} />
        </button>

        <button
          onClick={() => setTab("goals")}
          className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 ${tab === "goals" ? "text-blue-600 font-bold" : "text-slate-400 font-medium"}`}
        >
          <Target size={19} />
          <span className="text-[10px]">Goals</span>
        </button>

        <button
          onClick={() => setTab("settings")}
          className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 ${tab === "settings" ? "text-blue-600 font-bold" : "text-slate-400 font-medium"}`}
        >
          <Settings size={19} />
          <span className="text-[10px]">Settings</span>
        </button>
      </nav>

      {/* ================= MODAL: ADD / EDIT EXPENSE ================= */}
      {showAddExpense && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          onMouseDown={e => e.target === e.currentTarget && setShowAddExpense(false)}
        >
          <form
            onSubmit={handleSaveExpense}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl animate-bottom-sheet sm:animate-modal max-h-[90vh] overflow-y-auto space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs font-bold text-blue-600 uppercase">
                <Plus size={13} /> <span>{editingExpense ? "Edit Expense" : "Add Expense"}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddExpense(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>

            <div>
              <h2 className="text-lg font-black text-slate-900">{editingExpense ? "Update Expense" : "What did you spend?"}</h2>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Amount ({currency})</label>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500">
                <span className="text-lg font-black text-slate-400 mr-2">{currency}</span>
                <input
                  autoFocus
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={e => setForm({ ...form, amount: e.target.value })}
                  className="w-full text-xl font-black text-slate-900 bg-transparent focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
              <div className="grid grid-cols-3 gap-1.5">
                {CATEGORIES.map(c => {
                  const I = c.icon;
                  const isSelected = form.category === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setForm({ ...form, category: c.id })}
                      className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-bold transition-all ${
                        isSelected
                          ? "bg-blue-50 border-blue-400 text-blue-700 shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <I size={14} style={{ color: c.color }} />
                      <span className="truncate">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Note / Description</label>
              <input
                type="text"
                placeholder="e.g. Nasi Lemak Ayam"
                value={form.note}
                onChange={e => setForm({ ...form, note: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mood</label>
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, mood: "worth" })}
                  className={`py-1.5 px-2 rounded-xl font-bold border ${form.mood === "worth" ? "bg-emerald-50 border-emerald-400 text-emerald-700" : "bg-slate-50 border-slate-200 text-slate-600"}`}
                >
                  ♥ Worth It
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, mood: "neutral" })}
                  className={`py-1.5 px-2 rounded-xl font-bold border ${form.mood === "neutral" ? "bg-slate-100 border-slate-400 text-slate-800" : "bg-slate-50 border-slate-200 text-slate-600"}`}
                >
                  • Neutral
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, mood: "regret" })}
                  className={`py-1.5 px-2 rounded-xl font-bold border ${form.mood === "regret" ? "bg-rose-50 border-rose-400 text-rose-700" : "bg-slate-50 border-slate-200 text-slate-600"}`}
                >
                  ! Regret
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all mt-2"
            >
              {editingExpense ? "Save Changes" : "Add Expense"}
            </button>
          </form>
        </div>
      )}

      {/* ================= MODAL: ADD GOAL ================= */}
      {showAddGoal && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          onMouseDown={e => e.target === e.currentTarget && setShowAddGoal(false)}
        >
          <form
            onSubmit={handleSaveGoal}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl animate-bottom-sheet sm:animate-modal max-h-[90vh] overflow-y-auto space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs font-bold text-blue-600 uppercase">
                <Target size={13} /> <span>New Goal</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddGoal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>

            <div>
              <h2 className="text-lg font-black text-slate-900">What are you saving for?</h2>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Goal Title</label>
              <input
                autoFocus
                type="text"
                placeholder="e.g. iPhone 16 Pro, Japan Trip"
                value={goalForm.title}
                onChange={e => setGoalForm({ ...goalForm, title: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={goalForm.target_amount}
                  onChange={e => setGoalForm({ ...goalForm, target_amount: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Initial Saved</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={goalForm.current_amount}
                  onChange={e => setGoalForm({ ...goalForm, current_amount: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Target Date</label>
              <input
                type="date"
                value={goalForm.deadline}
                onChange={e => setGoalForm({ ...goalForm, deadline: e.target.value })}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all mt-2"
            >
              Create Goal
            </button>
          </form>
        </div>
      )}

      {/* ================= MODAL: DEPOSIT / WITHDRAW ================= */}
      {goalDepositModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          onMouseDown={e => e.target === e.currentTarget && setGoalDepositModal(null)}
        >
          <form
            onSubmit={handleGoalDeposit}
            className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl animate-bottom-sheet sm:animate-modal space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs font-bold text-blue-600 uppercase">
                <Target size={13} /> <span>{goalDepositModal.type === "deposit" ? "Deposit" : "Withdraw"}</span>
              </div>
              <button
                type="button"
                onClick={() => setGoalDepositModal(null)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>

            <div>
              <h2 className="text-base font-extrabold text-slate-900">{goalDepositModal.goal.title}</h2>
              <p className="text-xs text-slate-400">Current: <b>{formatMoney(goalDepositModal.goal.current_amount)}</b> of {formatMoney(goalDepositModal.goal.target_amount)}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Amount ({currency})</label>
              <input
                autoFocus
                type="number"
                step="0.01"
                placeholder="0.00"
                value={depositAmount}
                onChange={e => setDepositAmount(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900 focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all"
            >
              {goalDepositModal.type === "deposit" ? "Confirm Deposit" : "Confirm Withdraw"}
            </button>
          </form>
        </div>
      )}

      {/* ================= MODAL: DOCKER GUIDE ================= */}
      {showDbGuide && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          onMouseDown={e => e.target === e.currentTarget && setShowDbGuide(false)}
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl animate-bottom-sheet sm:animate-modal space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs font-bold text-sky-600 uppercase">
                <Database size={13} /> <span>Docker + PostgreSQL</span>
              </div>
              <button
                onClick={() => setShowDbGuide(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>

            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">PostgreSQL Container</h2>
              <p className="text-xs text-slate-500">Containerized database with Adminer Web UI.</p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 sm:p-3 bg-slate-50 rounded-xl border border-slate-200 flex gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">1</span>
                <div>
                  <strong className="block font-bold text-slate-800">Docker Desktop</strong>
                  <p className="text-slate-500 text-[11px]">Run <code className="bg-slate-200 px-1 rounded text-blue-600 font-mono">docker compose up -d</code> in terminal.</p>
                </div>
              </div>

              <div className="p-2.5 sm:p-3 bg-slate-50 rounded-xl border border-slate-200 flex gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">2</span>
                <div>
                  <strong className="block font-bold text-slate-800">Adminer Web UI</strong>
                  <p className="text-slate-500 text-[11px]">Access <a href="http://localhost:8080" target="_blank" rel="noreferrer" className="text-blue-600 underline font-bold">http://localhost:8080</a> to view tables.</p>
                </div>
              </div>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
              <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${dbStatus.online && dbStatus.postgresConnected ? "bg-emerald-500" : "bg-amber-500"}`} />
              <span className="text-xs font-bold text-slate-700">
                {dbStatus.online && dbStatus.postgresConnected ? "Connected to PostgreSQL Container" : "Local Storage Mode"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={verifyDb}
                className="py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
              >
                Test Connection
              </button>
              <button
                onClick={handleSyncToPostgres}
                className="py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
              >
                Sync to PostgreSQL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: FILTERS BOTTOM SHEET ================= */}
      {showFilterModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          onMouseDown={e => e.target === e.currentTarget && setShowFilterModal(false)}
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl animate-bottom-sheet sm:animate-modal max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600 uppercase">
                <Filter size={14} /> <span>Filter Transactions</span>
              </div>
              <button
                onClick={() => setShowFilterModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>

            {/* Filter 1: Category */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Category</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterCat("all")}
                  className={`p-2 rounded-xl border text-left font-bold transition-all ${
                    filterCat === "all" ? "bg-blue-600 border-blue-600 text-white shadow-xs" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  All Categories
                </button>
                {CATEGORIES.map(c => {
                  const I = c.icon;
                  const isSelected = filterCat === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setFilterCat(c.id)}
                      className={`p-2 rounded-xl border text-left font-bold transition-all flex items-center gap-1.5 ${
                        isSelected ? "bg-blue-600 border-blue-600 text-white shadow-xs" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <I size={13} style={{ color: isSelected ? "#ffffff" : c.color }} />
                      <span className="truncate">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter 2: Mood */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Mood & Feeling</label>
              <div className="grid grid-cols-4 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterMood("all")}
                  className={`py-2 px-1 rounded-xl border text-center font-bold transition-all ${
                    filterMood === "all" ? "bg-blue-600 border-blue-600 text-white" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMood("worth")}
                  className={`py-2 px-1 rounded-xl border text-center font-bold transition-all ${
                    filterMood === "worth" ? "bg-emerald-600 border-emerald-600 text-white" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  ♥ Worth It
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMood("neutral")}
                  className={`py-2 px-1 rounded-xl border text-center font-bold transition-all ${
                    filterMood === "neutral" ? "bg-slate-700 border-slate-700 text-white" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  • Neutral
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMood("regret")}
                  className={`py-2 px-1 rounded-xl border text-center font-bold transition-all ${
                    filterMood === "regret" ? "bg-rose-600 border-rose-600 text-white" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  ! Regret
                </button>
              </div>
            </div>

            {/* Filter 3: Time Period */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Time Period</label>
              <div className="grid grid-cols-4 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterDate("all")}
                  className={`py-2 px-1 rounded-xl border text-center font-bold transition-all ${
                    filterDate === "all" ? "bg-blue-600 border-blue-600 text-white" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  All Time
                </button>
                <button
                  type="button"
                  onClick={() => setFilterDate("today")}
                  className={`py-2 px-1 rounded-xl border text-center font-bold transition-all ${
                    filterDate === "today" ? "bg-blue-600 border-blue-600 text-white" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setFilterDate("week")}
                  className={`py-2 px-1 rounded-xl border text-center font-bold transition-all ${
                    filterDate === "week" ? "bg-blue-600 border-blue-600 text-white" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setFilterDate("month")}
                  className={`py-2 px-1 rounded-xl border text-center font-bold transition-all ${
                    filterDate === "month" ? "bg-blue-600 border-blue-600 text-white" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  30 Days
                </button>
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-2 flex items-center gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setFilterCat("all"); setFilterMood("all"); setFilterDate("all"); }}
                className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition-colors"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all"
              >
                Show Results ({filteredExpenses.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TOAST ================= */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold z-50 animate-bounce">
          <Sparkles size={15} className="text-amber-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);

if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
