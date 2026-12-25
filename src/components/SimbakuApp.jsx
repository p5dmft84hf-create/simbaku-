'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  LayoutDashboard,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  AlertTriangle,
  FileText,
  Users,
  LogOut,
  Plus,
  Search,
  Printer,
  ShieldCheck,
  Clock,
  Menu,
  X,
  Boxes,
  CheckCircle2,
  AlertCircle,
  Ban,
  CalendarClock,
  Layers,
  KeyRound,
  RefreshCw,
  ArrowRight,
  Download,
  Smartphone
} from 'lucide-react';

function fmtDate(val) {
  if (!val) return '-';
  const str = String(val).slice(0, 10);
  const parts = str.split('-');
  if (parts.length !== 3) return str;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const m = parseInt(parts[1], 10) - 1;
  return `${parts[2]} ${months[m] || parts[1]} ${parts[0]}`;
}

function fmtQty(n) {
  const num = Number(n || 0);
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString('id-ID', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2
  });
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function LivingLiquidBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 no-print" aria-hidden="true">
      <div className="absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full bg-[#E8C966]/20 blur-[90px] simbaku-orb-a" />
      <div className="absolute -bottom-32 -right-20 w-[32rem] h-[32rem] rounded-full bg-[#D4AF37]/16 blur-[105px] simbaku-orb-b" />
      <div className="absolute top-1/3 right-1/4 w-[22rem] h-[22rem] rounded-full bg-[#FFF2C4]/10 blur-[85px] simbaku-orb-c" />
      <div className="absolute -top-1/4 left-1/4 w-[55%] h-40 rounded-full bg-gradient-to-r from-transparent via-[#F6E2A0]/15 to-transparent blur-3xl simbaku-caustic-a" />
      <div className="absolute bottom-1/4 -left-10 w-[50%] h-32 rounded-full bg-gradient-to-r from-transparent via-[#D4AF37]/12 to-transparent blur-3xl simbaku-caustic-b" />
      <span className="absolute top-[18%] left-[12%] w-1.5 h-1.5 rounded-full bg-[#F6E2A0]/60 simbaku-spark" />
      <span className="absolute top-[42%] right-[16%] w-2 h-2 rounded-full bg-[#E8C966]/50 simbaku-spark" style={{ animationDelay: '1.8s' }} />
      <span className="absolute bottom-[24%] left-[28%] w-1.5 h-1.5 rounded-full bg-[#FFF6D6]/55 simbaku-spark" style={{ animationDelay: '3.2s' }} />
      <span className="absolute bottom-[14%] right-[34%] w-1 h-1 rounded-full bg-[#E8C966]/60 simbaku-spark" style={{ animationDelay: '4.6s' }} />
    </div>
  );
}

export default function SimbakuApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [activityTick, setActivityTick] = useState(0);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  // Auth form
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Live database state
  const [bahanList, setBahanList] = useState([]);
  const [batchList, setBatchList] = useState([]);
  const [masukList, setMasukList] = useState([]);
  const [keluarList, setKeluarList] = useState([]);
  const [rusakList, setRusakList] = useState([]);
  const [notifData, setNotifData] = useState({ warningDays: 7, expired: [], nearExpiry: [], lowStock: [] });
  const [penggunaList, setPenggunaList] = useState([]);
  const [warningDays, setWarningDays] = useState(7);

  // Filters
  const [searchQ, setSearchQ] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');

  // Forms
  const [bahanForm, setBahanForm] = useState({
    kode_bahan: '',
    nama_bahan: '',
    kategori: 'Bar',
    satuan: 'liter',
    stok_minimum: '5'
  });
  const [showBahanModal, setShowBahanModal] = useState(false);

  const [masukForm, setMasukForm] = useState({
    id_bahan: '',
    no_batch: '',
    tanggal_masuk: todayISO(),
    tanggal_kedaluwarsa: todayISO(),
    jumlah: '',
    keterangan: ''
  });

  const [keluarForm, setKeluarForm] = useState({
    id_bahan: '',
    jumlah: '',
    tanggal_keluar: todayISO(),
    bagian: 'bar',
    keterangan: ''
  });
  const [lastAllocations, setLastAllocations] = useState(null);

  const [rusakForm, setRusakForm] = useState({
    id_batch: '',
    tanggal: todayISO(),
    jumlah: '',
    jenis: 'rusak',
    keterangan: ''
  });

  const [userForm, setUserForm] = useState({
    nama_pengguna: '',
    username: '',
    password: '',
    peran: 'Owner'
  });

  const triggerActivity = useCallback((el) => {
    setActivityTick((t) => t + 1);
    if (el && el.classList) {
      el.classList.remove('simbaku-input-flash');
      void el.offsetWidth;
      el.classList.add('simbaku-input-flash');
    }
  }, []);

  const flashNotice = useCallback((type, text) => {
    setNotice({ type, text });
    window.clearTimeout(window.__simbakuToastTimer);
    window.__simbakuToastTimer = window.setTimeout(() => setNotice(null), 4500);
  }, []);

  const apiFetch = useCallback(async (url, options = {}) => {
    const res = await fetch(url, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Terjadi kesalahan (${res.status}).`);
    }
    return data;
  }, []);

  const loadAllData = useCallback(
    async (currentUser = user, days = warningDays) => {
      if (!currentUser) return;
      setLoading(true);
      try {
        const reqs = [
          apiFetch('/api/bahan'),
          apiFetch('/api/batch'),
          apiFetch('/api/barang-masuk'),
          apiFetch('/api/barang-keluar'),
          apiFetch('/api/bahan-rusak'),
          apiFetch(`/api/notifikasi?days=${encodeURIComponent(days)}`)
        ];
        if (currentUser.peran === 'Admin') {
          reqs.push(apiFetch('/api/pengguna'));
        }
        const results = await Promise.all(reqs);
        setBahanList(results[0].data || []);
        setBatchList(results[1].data || []);
        setMasukList(results[2].data || []);
        setKeluarList(results[3].data || []);
        setRusakList(results[4].data || []);
        setNotifData(results[5] || { warningDays: days, expired: [], nearExpiry: [], lowStock: [] });
        if (currentUser.peran === 'Admin' && results[6]) {
          setPenggunaList(results[6].data || []);
        }
      } catch (err) {
        flashNotice('error', err.message);
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, flashNotice, user, warningDays]
  );

  // Register Service Worker & handle PWA Install prompt
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
    setIsStandalone(Boolean(standalone));

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  // Global liquid ripple feedback on every button click
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handlePointer = (e) => {
      const btn = e.target?.closest?.('button');
      if (!btn || btn.disabled) return;
      const dot = document.createElement('span');
      dot.className = 'liquid-ripple-dot';
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      document.body.appendChild(dot);
      window.setTimeout(() => dot.remove(), 650);
    };
    document.addEventListener('pointerdown', handlePointer, { passive: true });
    return () => document.removeEventListener('pointerdown', handlePointer);
  }, []);

  const handleInstallClick = async () => {
    triggerActivity();
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice.catch(() => {});
      setDeferredPrompt(null);
      return;
    }
    setShowInstallModal(true);
  };

  // Check existing session on load
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiFetch('/api/auth/me');
        if (active && data.user) {
          setUser(data.user);
          await loadAllData(data.user, warningDays);
        }
      } catch {
        // Not logged in
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-select first bahan/batch for forms
  useEffect(() => {
    if (bahanList.length > 0) {
      const firstId = String(bahanList[0].id_bahan);
      setMasukForm((f) => (f.id_bahan ? f : { ...f, id_bahan: firstId }));
      setKeluarForm((f) => (f.id_bahan ? f : { ...f, id_bahan: firstId }));
    }
  }, [bahanList]);

  useEffect(() => {
    const usable = batchList.filter((b) => Number(b.sisa_stok) > 0);
    if (usable.length > 0) {
      setRusakForm((f) => (f.id_batch ? f : { ...f, id_batch: String(usable[0].id_batch) }));
    }
  }, [batchList]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginErr('');
    setLoginBusy(true);
    triggerActivity(e.currentTarget);
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: loginUser.trim(), password: loginPass })
      });
      setUser(data.user);
      setLoginPass('');
      setActiveTab('dashboard');
      await loadAllData(data.user, warningDays);
      flashNotice('success', `Selamat datang, ${data.user.nama_pengguna}.`);
    } catch (err) {
      setLoginErr(err.message);
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUser(null);
    setBahanList([]);
    setBatchList([]);
    setMasukList([]);
    setKeluarList([]);
    setRusakList([]);
    setPenggunaList([]);
    setLastAllocations(null);
    setActiveTab('dashboard');
  };

  const handleAddBahan = async (e) => {
    e.preventDefault();
    triggerActivity(e.currentTarget);
    try {
      await apiFetch('/api/bahan', {
        method: 'POST',
        body: JSON.stringify({
          ...bahanForm,
          stok_minimum: Number(bahanForm.stok_minimum)
        })
      });
      setBahanForm({ kode_bahan: '', nama_bahan: '', kategori: 'Bar', satuan: 'liter', stok_minimum: '5' });
      setShowBahanModal(false);
      await loadAllData();
      flashNotice('success', 'Bahan baku baru berhasil disimpan ke database.');
    } catch (err) {
      flashNotice('error', err.message);
    }
  };

  const handleAddMasuk = async (e) => {
    e.preventDefault();
    triggerActivity(e.currentTarget);
    try {
      await apiFetch('/api/barang-masuk', {
        method: 'POST',
        body: JSON.stringify({
          ...masukForm,
          id_bahan: Number(masukForm.id_bahan),
          jumlah: Number(masukForm.jumlah)
        })
      });
      setMasukForm((f) => ({ ...f, no_batch: '', jumlah: '', keterangan: '' }));
      await loadAllData();
      flashNotice('success', 'Batch bahan masuk berhasil dicatat ke database.');
    } catch (err) {
      flashNotice('error', err.message);
    }
  };

  const handleAddKeluar = async (e) => {
    e.preventDefault();
    triggerActivity(e.currentTarget);
    setLastAllocations(null);
    try {
      const res = await apiFetch('/api/barang-keluar', {
        method: 'POST',
        body: JSON.stringify({
          ...keluarForm,
          id_bahan: Number(keluarForm.id_bahan),
          jumlah: Number(keluarForm.jumlah)
        })
      });
      setLastAllocations(res.allocations || []);
      setKeluarForm((f) => ({ ...f, jumlah: '', keterangan: '' }));
      await loadAllData();
      flashNotice('success', 'Pengeluaran FEFO berhasil disimpan ke database.');
    } catch (err) {
      flashNotice('error', err.message);
    }
  };

  const handleAddRusak = async (e) => {
    e.preventDefault();
    triggerActivity(e.currentTarget);
    try {
      await apiFetch('/api/bahan-rusak', {
        method: 'POST',
        body: JSON.stringify({
          ...rusakForm,
          id_batch: Number(rusakForm.id_batch),
          jumlah: Number(rusakForm.jumlah)
        })
      });
      setRusakForm((f) => ({ ...f, jumlah: '', keterangan: '' }));
      await loadAllData();
      flashNotice('success', 'Laporan bahan rusak berhasil dicatat dan stok batch diperbarui.');
    } catch (err) {
      flashNotice('error', err.message);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    triggerActivity(e.currentTarget);
    try {
      await apiFetch('/api/pengguna', {
        method: 'POST',
        body: JSON.stringify(userForm)
      });
      setUserForm({ nama_pengguna: '', username: '', password: '', peran: 'Owner' });
      await loadAllData();
      flashNotice('success', 'Pengguna baru berhasil ditambahkan.');
    } catch (err) {
      flashNotice('error', err.message);
    }
  };

  const totalNotif =
    (notifData.expired?.length || 0) +
    (notifData.nearExpiry?.length || 0) +
    (notifData.lowStock?.length || 0);

  const filteredBahan = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return bahanList.filter((b) => {
      const catOk = catFilter === 'ALL' || b.kategori === catFilter;
      const qOk =
        !q ||
        String(b.kode_bahan).toLowerCase().includes(q) ||
        String(b.nama_bahan).toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [bahanList, searchQ, catFilter]);

  const usableBatches = useMemo(
    () => batchList.filter((b) => Number(b.sisa_stok) > 0),
    [batchList]
  );

  const selectedKeluarBahan = useMemo(
    () => bahanList.find((b) => String(b.id_bahan) === String(keluarForm.id_bahan)),
    [bahanList, keluarForm.id_bahan]
  );

  const navItems = useMemo(() => {
    const base = [
      { id: 'dashboard', label: 'Dasbor', icon: LayoutDashboard },
      { id: 'bahan', label: 'Data Bahan & Batch', icon: Package },
      { id: 'masuk', label: 'Bahan Masuk', icon: ArrowDownToLine },
      { id: 'keluar', label: 'Bahan Keluar', icon: ArrowUpFromLine },
      { id: 'notifikasi', label: 'Notifikasi', icon: Bell, badge: totalNotif },
      { id: 'rusak', label: 'Bahan Rusak', icon: AlertTriangle },
      { id: 'laporan', label: 'Laporan', icon: FileText }
    ];
    if (user?.peran === 'Admin') {
      base.push({ id: 'pengguna', label: 'Pengguna', icon: Users });
    }
    return base;
  }, [totalNotif, user?.peran]);

  const switchTab = (id) => {
    setActiveTab(id);
    setSidebarOpen(false);
    triggerActivity();
  };

  const isAdmin = user?.peran === 'Admin';

  if (!authChecked) {
    return (
      <div className="min-h-screen simbaku-gold-bg flex items-center justify-center text-[#E8C966]">
        <div className="glass-panel rounded-2xl px-6 py-4 flex items-center gap-3 text-sm font-medium">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Memuat sesi SIMBAKU...
        </div>
      </div>
    );
  }

  // ============================================================
  // HALAMAN LOGIN (PUBLIC-READY, CRYSTAL CLEAR GLASSMORPHISM)
  // ============================================================
  if (!user) {
    return (
      <div className="min-h-screen simbaku-gold-bg relative overflow-hidden flex items-center justify-center p-4">
        <LivingLiquidBackdrop />

        {activityTick > 0 && (
          <div
            key={activityTick}
            className="pointer-events-none fixed top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8C966] to-transparent simbaku-activity-line z-50"
          />
        )}

        <div className="w-full max-w-md glass-panel-strong rounded-3xl p-7 sm:p-8 relative z-10 simbaku-page-enter">
          <div className="text-center mb-7">
            <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#E8C966] to-[#B0892A] flex items-center justify-center shadow-lg shadow-[#D4AF37]/20">
              <Layers className="w-6 h-6 text-[#0B0A08]" />
            </div>
            <h1 className="text-2xl font-bold tracking-wider text-[#FAF6EC]">SIMBAKU</h1>
            <p className="text-xs text-[#E8C966]/90 mt-1.5 leading-relaxed">
              Sistem Informasi Monitoring Persediaan Bahan Baku
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#FAF6EC]/80 mb-1.5">Username</label>
              <input
                type="text"
                value={loginUser}
                onChange={(e) => {
                  setLoginUser(e.target.value);
                  triggerActivity(e.target);
                }}
                placeholder="Masukkan username"
                required
                className="w-full rounded-xl px-3.5 py-2.5 text-sm"
                autoComplete="username"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#FAF6EC]/80 mb-1.5">Kata Sandi</label>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => {
                  setLoginPass(e.target.value);
                  triggerActivity(e.target);
                }}
                placeholder="Masukkan kata sandi"
                required
                className="w-full rounded-xl px-3.5 py-2.5 text-sm"
                autoComplete="current-password"
              />
            </div>

            {loginErr && (
              <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginErr}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full mt-2 rounded-xl bg-gradient-to-r from-[#E8C966] via-[#D4AF37] to-[#C29B2B] text-[#0B0A08] font-semibold text-sm py-2.5 shadow-lg shadow-[#D4AF37]/20 hover:brightness-105 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              {loginBusy ? 'Memeriksa...' : 'Masuk'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================
  // SHELL UTAMA APLIKASI (TERKONEKSI KE DATABASE TIDB CLOUD)
  // ============================================================
  return (
    <div className="min-h-screen simbaku-gold-bg relative flex overflow-x-hidden">
      <LivingLiquidBackdrop />

      {activityTick > 0 && (
        <div
          key={activityTick}
          className="pointer-events-none fixed top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8C966] to-transparent simbaku-activity-line z-50"
        />
      )}

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/38 backdrop-blur-[2px] z-30 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print glass-sidebar fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 border-r flex flex-col overflow-x-hidden transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="safe-top px-5 pb-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E8C966] to-[#B0892A] flex items-center justify-center shrink-0">
              <Layers className="w-4.5 h-4.5 text-[#0B0A08]" />
            </div>
            <div className="min-w-0">
              <div className="font-bold tracking-wider text-sm text-[#FAF6EC]">SIMBAKU</div>
              <div className="text-[11px] text-[#E8C966]/80 truncate">Cloud MySQL Active</div>
            </div>
          </div>
          <button
            className="lg:hidden p-1.5 rounded-lg text-[#FAF6EC]/70 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => switchTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm ${
                  active ? 'nav-item-active' : 'nav-item-idle'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-mono font-semibold tabular-nums rounded-full bg-[#E8C966]/25 text-[#FFF3C4] border border-[#F6E2A0]/45">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3 overflow-hidden">
          <div className="glass-panel rounded-xl p-3">
            <div className="text-xs font-semibold text-[#FAF6EC] truncate">{user.nama_pengguna}</div>
            <div className="text-[11px] text-[#E8C966]/85 flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user.peran}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-xs text-[#FAF6EC]/85 hover:bg-red-500/15 hover:border-red-400/35 hover:text-red-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Top bar */}
        <header className="no-print sticky top-0 z-20 glass-panel border-x-0 border-t-0 safe-top pb-3 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="lg:hidden p-2 rounded-xl border border-white/15 bg-white/5 text-[#FAF6EC]"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-[#FAF6EC] truncate">
                {navItems.find((n) => n.id === activeTab)?.label || 'Dasbor'}
              </h2>
              <p className="text-[11px] text-[#FAF6EC]/60 truncate">
                JJ Steak · Sinkronisasi langsung TiDB Cloud MySQL
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isStandalone && (
              <button
                onClick={handleInstallClick}
                className="px-3 py-2 rounded-xl border border-[#E8C966]/40 bg-[#D4AF37]/15 text-xs text-[#F6E2A0] hover:bg-[#D4AF37]/25 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}
            <button
              onClick={() => {
                triggerActivity();
                loadAllData();
              }}
              className="px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-xs text-[#FAF6EC]/90 hover:bg-white/10 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Muat Ulang</span>
            </button>
          </div>
        </header>

        {/* Toast notification */}
        {notice && (
          <div className="no-print px-4 sm:px-6 pt-3">
            <div
              className={`simbaku-toast-in rounded-xl px-4 py-2.5 text-xs sm:text-sm flex items-center gap-2 border ${
                notice.type === 'error'
                  ? 'bg-red-500/15 border-red-400/40 text-red-200'
                  : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              }`}
            >
              {notice.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          </div>
        )}

        <div key={activeTab} className="p-4 sm:p-6 pb-28 lg:pb-8 space-y-6 simbaku-page-enter">
          {/* ---------------- DASHBOARD ---------------- */}
          {activeTab === 'dashboard' && (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { label: 'Total Bahan Baku', value: bahanList.length, icon: Boxes, color: 'text-[#E8C966]' },
                  {
                    label: 'Batch Tersedia',
                    value: batchList.filter((b) => b.status === 'tersedia' && Number(b.sisa_stok) > 0).length,
                    icon: Package,
                    color: 'text-emerald-300'
                  },
                  {
                    label: `Hampir Kedaluwarsa (${warningDays}h)`,
                    value: notifData.nearExpiry?.length || 0,
                    icon: CalendarClock,
                    color: 'text-amber-300'
                  },
                  {
                    label: 'Kedaluwarsa',
                    value: notifData.expired?.length || 0,
                    icon: Ban,
                    color: 'text-red-300'
                  }
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className="glass-panel glass-card-hover rounded-2xl p-4 sm:p-5 simbaku-row-in">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[11px] sm:text-xs text-[#FAF6EC]/65">{kpi.label}</span>
                        <Icon className={`w-4 h-4 ${kpi.color}`} />
                      </div>
                      <div className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${kpi.color}`}>
                        {kpi.value}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-[#FAF6EC] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#E8C966]" />
                      Prioritas Pengeluaran FEFO
                    </h3>
                    <button
                      onClick={() => switchTab('keluar')}
                      className="text-xs text-[#E8C966] hover:underline flex items-center gap-1"
                    >
                      Keluar <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-left text-[#FAF6EC]/55 border-b border-white/10">
                          <th className="py-2 pr-3">Batch</th>
                          <th className="py-2 pr-3">Bahan</th>
                          <th className="py-2 pr-3">Kedaluwarsa</th>
                          <th className="py-2 text-right">Sisa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {batchList
                          .filter((b) => b.status === 'tersedia' && Number(b.sisa_stok) > 0)
                          .slice(0, 6)
                          .map((b) => (
                            <tr key={b.id_batch}>
                              <td className="py-2.5 pr-3 font-mono text-[#E8C966]">{b.no_batch}</td>
                              <td className="py-2.5 pr-3">{b.nama_bahan}</td>
                              <td className="py-2.5 pr-3 font-mono tabular-nums text-[#FAF6EC]/80">
                                {fmtDate(b.tanggal_kedaluwarsa)}
                              </td>
                              <td className="py-2.5 text-right font-mono tabular-nums">
                                {fmtQty(b.sisa_stok)} {b.satuan}
                              </td>
                            </tr>
                          ))}
                        {batchList.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-[#FAF6EC]/50">
                              Belum ada data batch di database.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-[#FAF6EC] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-300" />
                      Stok di Bawah Minimum
                    </h3>
                    <button
                      onClick={() => switchTab('notifikasi')}
                      className="text-xs text-[#E8C966] hover:underline flex items-center gap-1"
                    >
                      Detail <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {(notifData.lowStock || []).map((item) => (
                      <div
                        key={item.id_bahan}
                        className="rounded-xl border border-amber-300/20 bg-amber-400/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#FAF6EC]">{item.nama_bahan}</div>
                          <div className="text-[#FAF6EC]/60 font-mono">{item.kode_bahan}</div>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <div className="text-amber-200 font-semibold">
                            {fmtQty(item.total_layak)} {item.satuan}
                          </div>
                          <div className="text-[#FAF6EC]/55">Min {fmtQty(item.stok_minimum)}</div>
                        </div>
                      </div>
                    ))}
                    {(notifData.lowStock || []).length === 0 && (
                      <p className="text-xs text-[#FAF6EC]/55 py-6 text-center">
                        Semua stok bahan berada di atas batas minimum.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ---------------- DATA BAHAN & BATCH ---------------- */}
          {activeTab === 'bahan' && (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2 flex-1">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#FAF6EC]/45" />
                    <input
                      type="text"
                      value={searchQ}
                      onChange={(e) => {
                        setSearchQ(e.target.value);
                        triggerActivity(e.target);
                      }}
                      placeholder="Cari kode atau nama bahan..."
                      className="w-full rounded-xl pl-9 pr-3 py-2 text-sm"
                    />
                  </div>
                  <select
                    value={catFilter}
                    onChange={(e) => {
                      setCatFilter(e.target.value);
                      triggerActivity(e.target);
                    }}
                    className="rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="ALL">Semua Kategori</option>
                    <option value="Kitchen">Kitchen</option>
                    <option value="Bar">Bar</option>
                  </select>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => setShowBahanModal(true)}
                    className="rounded-xl bg-gradient-to-r from-[#E8C966] to-[#C29B2B] text-[#0B0A08] font-semibold text-xs sm:text-sm px-4 py-2 flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Bahan
                  </button>
                )}
              </div>

              <div className="glass-panel rounded-2xl p-4 sm:p-5">
                <h3 className="text-sm font-semibold mb-3 text-[#FAF6EC]">Daftar Master Bahan Baku</h3>
                {/* Mobile interactive cards */}
                <div className="sm:hidden space-y-2.5">
                  {filteredBahan.map((b) => (
                    <div
                      key={b.id_bahan}
                      className="glass-panel glass-card-hover rounded-xl p-3.5 space-y-2 simbaku-row-in"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-mono text-[#E8C966] truncate">{b.kode_bahan}</div>
                          <div className="text-sm font-semibold text-[#FAF6EC] leading-snug">{b.nama_bahan}</div>
                        </div>
                        <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] border border-white/15 bg-white/5 text-[#FAF6EC]/80">
                          {b.kategori}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-white/10 text-[11px] font-mono tabular-nums">
                        <div>
                          <div className="text-[#FAF6EC]/50 font-sans">Layak</div>
                          <div className="text-emerald-300 font-semibold">{fmtQty(b.total_layak)} {b.satuan}</div>
                        </div>
                        <div>
                          <div className="text-[#FAF6EC]/50 font-sans">Expired</div>
                          <div className="text-red-300 font-semibold">{fmtQty(b.total_expired)} {b.satuan}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[#FAF6EC]/50 font-sans">Min. Stok</div>
                          <div className="text-[#FAF6EC]/85">{fmtQty(b.stok_minimum)}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredBahan.length === 0 && (
                    <p className="text-xs text-[#FAF6EC]/50 py-6 text-center">Bahan baku tidak ditemukan.</p>
                  )}
                </div>
                {/* Tablet & desktop table */}
                <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="text-left text-[#FAF6EC]/55 border-b border-white/10">
                      <th className="py-2 pr-3">Kode</th>
                      <th className="py-2 pr-3">Nama Bahan</th>
                      <th className="py-2 pr-3">Kategori</th>
                      <th className="py-2 pr-3 text-right">Layak Pakai</th>
                      <th className="py-2 pr-3 text-right">Kedaluwarsa</th>
                      <th className="py-2 text-right">Min. Stok</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredBahan.map((b) => (
                      <tr key={b.id_bahan}>
                        <td className="py-2.5 pr-3 font-mono text-[#E8C966]">{b.kode_bahan}</td>
                        <td className="py-2.5 pr-3 font-medium">{b.nama_bahan}</td>
                        <td className="py-2.5 pr-3 text-[#FAF6EC]/75">{b.kategori}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-emerald-300">
                          {fmtQty(b.total_layak)} {b.satuan}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-red-300">
                          {fmtQty(b.total_expired)} {b.satuan}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-[#FAF6EC]/75">
                          {fmtQty(b.stok_minimum)} {b.satuan}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-4 sm:p-5 overflow-x-auto">
                <h3 className="text-sm font-semibold mb-3 text-[#FAF6EC]">Semua Batch (Urutan FEFO)</h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[#FAF6EC]/55 border-b border-white/10">
                      <th className="py-2 pr-3">No. Batch</th>
                      <th className="py-2 pr-3">Bahan</th>
                      <th className="py-2 pr-3">Tgl Masuk</th>
                      <th className="py-2 pr-3">Kedaluwarsa</th>
                      <th className="py-2 pr-3 text-right">Sisa / Awal</th>
                      <th className="py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {batchList.map((b) => (
                      <tr key={b.id_batch}>
                        <td className="py-2.5 pr-3 font-mono text-[#E8C966]">{b.no_batch}</td>
                        <td className="py-2.5 pr-3">{b.nama_bahan}</td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{fmtDate(b.tanggal_masuk)}</td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{fmtDate(b.tanggal_kedaluwarsa)}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                          {fmtQty(b.sisa_stok)} / {fmtQty(b.jumlah_awal)} {b.satuan}
                        </td>
                        <td className="py-2.5 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] border ${
                              b.status === 'tersedia'
                                ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30'
                                : b.status === 'kedaluwarsa'
                                  ? 'bg-red-500/15 text-red-200 border-red-400/30'
                                  : 'bg-white/10 text-white/60 border-white/15'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------------- BAHAN MASUK ---------------- */}
          {activeTab === 'masuk' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {isAdmin && (
                <form onSubmit={handleAddMasuk} className="glass-panel rounded-2xl p-5 space-y-3.5 h-fit">
                  <h3 className="text-sm font-semibold text-[#FAF6EC]">Catat Batch Bahan Masuk</h3>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Bahan Baku</label>
                    <select
                      value={masukForm.id_bahan}
                      onChange={(e) => {
                        setMasukForm({ ...masukForm, id_bahan: e.target.value });
                        triggerActivity(e.target);
                      }}
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      required
                    >
                      {bahanList.map((b) => (
                        <option key={b.id_bahan} value={b.id_bahan}>
                          {b.kode_bahan} — {b.nama_bahan} ({b.satuan})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">No. Batch</label>
                    <input
                      type="text"
                      value={masukForm.no_batch}
                      onChange={(e) => {
                        setMasukForm({ ...masukForm, no_batch: e.target.value });
                        triggerActivity(e.target);
                      }}
                      placeholder="Mis. BCH-105"
                      className="w-full rounded-xl px-3 py-2 text-sm font-mono"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label className="block text-xs text-[#FAF6EC]/70 mb-1">Tgl Masuk</label>
                      <input
                        type="date"
                        value={masukForm.tanggal_masuk}
                        onChange={(e) => {
                          setMasukForm({ ...masukForm, tanggal_masuk: e.target.value });
                          triggerActivity(e.target);
                        }}
                        className="w-full rounded-xl px-3 py-2 text-xs"
                        required
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs text-[#FAF6EC]/70 mb-1">Kedaluwarsa</label>
                      <input
                        type="date"
                        value={masukForm.tanggal_kedaluwarsa}
                        onChange={(e) => {
                          setMasukForm({ ...masukForm, tanggal_kedaluwarsa: e.target.value });
                          triggerActivity(e.target);
                        }}
                        className="w-full rounded-xl px-3 py-2 text-xs"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Jumlah</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={masukForm.jumlah}
                      onChange={(e) => {
                        setMasukForm({ ...masukForm, jumlah: e.target.value });
                        triggerActivity(e.target);
                      }}
                      placeholder="0"
                      className="w-full rounded-xl px-3 py-2 text-sm font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Keterangan</label>
                    <input
                      type="text"
                      value={masukForm.keterangan}
                      onChange={(e) => {
                        setMasukForm({ ...masukForm, keterangan: e.target.value });
                        triggerActivity(e.target);
                      }}
                      placeholder="Opsional"
                      className="w-full rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-[#E8C966] to-[#C29B2B] text-[#0B0A08] font-semibold text-sm py-2.5"
                  >
                    Simpan Bahan Masuk
                  </button>
                </form>
              )}

              <div className={`${isAdmin ? 'lg:col-span-2' : 'lg:col-span-3'} glass-panel rounded-2xl p-5 overflow-x-auto`}>
                <h3 className="text-sm font-semibold mb-3 text-[#FAF6EC]">Riwayat Bahan Masuk</h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[#FAF6EC]/55 border-b border-white/10">
                      <th className="py-2 pr-3">Tanggal</th>
                      <th className="py-2 pr-3">Batch</th>
                      <th className="py-2 pr-3">Bahan</th>
                      <th className="py-2 pr-3 text-right">Jumlah</th>
                      <th className="py-2">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {masukList.map((row) => (
                      <tr key={row.id_masuk}>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{fmtDate(row.tanggal_masuk)}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#E8C966]">{row.no_batch}</td>
                        <td className="py-2.5 pr-3">{row.nama_bahan}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                          {fmtQty(row.jumlah)} {row.satuan}
                        </td>
                        <td className="py-2.5 text-[#FAF6EC]/70">{row.keterangan || '-'}</td>
                      </tr>
                    ))}
                    {masukList.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[#FAF6EC]/50">
                          Belum ada transaksi bahan masuk tercatat.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------------- BAHAN KELUAR (FEFO) ---------------- */}
          {activeTab === 'keluar' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {isAdmin && (
                <form onSubmit={handleAddKeluar} className="glass-panel rounded-2xl p-5 space-y-3.5 h-fit">
                  <h3 className="text-sm font-semibold text-[#FAF6EC]">Pengeluaran Bahan (FEFO)</h3>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Bahan Baku</label>
                    <select
                      value={keluarForm.id_bahan}
                      onChange={(e) => {
                        setKeluarForm({ ...keluarForm, id_bahan: e.target.value });
                        triggerActivity(e.target);
                      }}
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      required
                    >
                      {bahanList.map((b) => (
                        <option key={b.id_bahan} value={b.id_bahan}>
                          {b.kode_bahan} — {b.nama_bahan} (Layak: {fmtQty(b.total_layak)} {b.satuan})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#FAF6EC]/70 mb-1">
                        Jumlah {selectedKeluarBahan ? `(${selectedKeluarBahan.satuan})` : ''}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={keluarForm.jumlah}
                        onChange={(e) => {
                          setKeluarForm({ ...keluarForm, jumlah: e.target.value });
                          triggerActivity(e.target);
                        }}
                        placeholder="0"
                        className="w-full rounded-xl px-3 py-2 text-sm font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#FAF6EC]/70 mb-1">Bagian</label>
                      <select
                        value={keluarForm.bagian}
                        onChange={(e) => {
                          setKeluarForm({ ...keluarForm, bagian: e.target.value });
                          triggerActivity(e.target);
                        }}
                        className="w-full rounded-xl px-3 py-2 text-sm"
                      >
                        <option value="bar">Bar</option>
                        <option value="kitchen">Kitchen</option>
                      </select>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Tanggal Transaksi</label>
                    <input
                      type="date"
                      value={keluarForm.tanggal_keluar}
                      onChange={(e) => {
                        setKeluarForm({ ...keluarForm, tanggal_keluar: e.target.value });
                        triggerActivity(e.target);
                      }}
                      className="w-full rounded-xl px-3 py-2 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Keterangan</label>
                    <input
                      type="text"
                      value={keluarForm.keterangan}
                      onChange={(e) => {
                        setKeluarForm({ ...keluarForm, keterangan: e.target.value });
                        triggerActivity(e.target);
                      }}
                      placeholder="Opsional"
                      className="w-full rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-[#E8C966] to-[#C29B2B] text-[#0B0A08] font-semibold text-sm py-2.5"
                  >
                    Proses Keluar FEFO
                  </button>

                  {lastAllocations && (
                    <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 space-y-1.5 text-xs">
                      <div className="font-semibold text-emerald-200">Rincian Pemotongan Batch FEFO:</div>
                      {lastAllocations.map((a) => (
                        <div key={a.id_batch} className="flex justify-between font-mono tabular-nums text-[#FAF6EC]/90">
                          <span>{a.no_batch}</span>
                          <span>
                            -{fmtQty(a.diambil)} (sisa {fmtQty(a.sisa_sesudah)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </form>
              )}

              <div className={`${isAdmin ? 'lg:col-span-2' : 'lg:col-span-3'} glass-panel rounded-2xl p-5 overflow-x-auto`}>
                <h3 className="text-sm font-semibold mb-3 text-[#FAF6EC]">Riwayat Bahan Keluar</h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[#FAF6EC]/55 border-b border-white/10">
                      <th className="py-2 pr-3">Tanggal</th>
                      <th className="py-2 pr-3">Batch</th>
                      <th className="py-2 pr-3">Bahan</th>
                      <th className="py-2 pr-3">Bagian</th>
                      <th className="py-2 pr-3 text-right">Jumlah</th>
                      <th className="py-2">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {keluarList.map((row) => (
                      <tr key={row.id_keluar}>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{fmtDate(row.tanggal_keluar)}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#E8C966]">{row.no_batch}</td>
                        <td className="py-2.5 pr-3">{row.nama_bahan}</td>
                        <td className="py-2.5 pr-3 uppercase text-[#FAF6EC]/70">{row.bagian}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                          {fmtQty(row.jumlah)} {row.satuan}
                        </td>
                        <td className="py-2.5 text-[#FAF6EC]/70">{row.keterangan || '-'}</td>
                      </tr>
                    ))}
                    {keluarList.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-[#FAF6EC]/50">
                          Belum ada transaksi bahan keluar tercatat.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------------- NOTIFIKASI ---------------- */}
          {activeTab === 'notifikasi' && (
            <div className="space-y-4">
              <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-[#FAF6EC]">
                  Ambang peringatan mendekati kedaluwarsa:{' '}
                  <span className="font-mono font-bold text-[#E8C966]">{warningDays} hari</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={warningDays}
                    onChange={(e) => {
                      const d = Math.max(1, Number(e.target.value || 7));
                      setWarningDays(d);
                      triggerActivity(e.target);
                    }}
                    className="w-20 rounded-xl px-3 py-1.5 text-sm font-mono text-center"
                  />
                  <button
                    onClick={() => loadAllData(user, warningDays)}
                    className="rounded-xl bg-[#D4AF37]/25 border border-[#E8C966]/45 text-[#F6E2A0] text-xs px-3.5 py-2"
                  >
                    Terapkan
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="glass-panel rounded-2xl p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-red-300 flex items-center gap-2">
                    <Ban className="w-4 h-4" />
                    Kedaluwarsa ({notifData.expired?.length || 0})
                  </h3>
                  {(notifData.expired || []).map((b) => (
                    <div key={b.id_batch} className="rounded-xl border border-red-400/25 bg-red-500/10 p-3 text-xs">
                      <div className="font-semibold text-[#FAF6EC]">{b.nama_bahan}</div>
                      <div className="font-mono text-red-200 mt-0.5">
                        {b.no_batch} · Exp {fmtDate(b.tanggal_kedaluwarsa)}
                      </div>
                      <div className="text-[#FAF6EC]/70 mt-0.5 font-mono">
                        Sisa {fmtQty(b.sisa_stok)} {b.satuan}
                      </div>
                    </div>
                  ))}
                  {(notifData.expired || []).length === 0 && (
                    <p className="text-xs text-[#FAF6EC]/50 py-3">Tidak ada batch kedaluwarsa.</p>
                  )}
                </div>

                <div className="glass-panel rounded-2xl p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-2">
                    <CalendarClock className="w-4 h-4" />
                    Mendekati Kedaluwarsa ({notifData.nearExpiry?.length || 0})
                  </h3>
                  {(notifData.nearExpiry || []).map((b) => (
                    <div key={b.id_batch} className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs">
                      <div className="font-semibold text-[#FAF6EC]">{b.nama_bahan}</div>
                      <div className="font-mono text-amber-200 mt-0.5">
                        {b.no_batch} · Sisa {b.sisa_hari} hari ({fmtDate(b.tanggal_kedaluwarsa)})
                      </div>
                      <div className="text-[#FAF6EC]/70 mt-0.5 font-mono">
                        Stok {fmtQty(b.sisa_stok)} {b.satuan}
                      </div>
                    </div>
                  ))}
                  {(notifData.nearExpiry || []).length === 0 && (
                    <p className="text-xs text-[#FAF6EC]/50 py-3">Tidak ada batch mendekati kedaluwarsa.</p>
                  )}
                </div>

                <div className="glass-panel rounded-2xl p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-[#E8C966] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    Stok Minimum ({notifData.lowStock?.length || 0})
                  </h3>
                  {(notifData.lowStock || []).map((m) => (
                    <div key={m.id_bahan} className="rounded-xl border border-[#E8C966]/25 bg-[#D4AF37]/10 p-3 text-xs">
                      <div className="font-semibold text-[#FAF6EC]">{m.nama_bahan}</div>
                      <div className="font-mono text-[#E8C966] mt-0.5">
                        Layak {fmtQty(m.total_layak)} / Min {fmtQty(m.stok_minimum)} {m.satuan}
                      </div>
                    </div>
                  ))}
                  {(notifData.lowStock || []).length === 0 && (
                    <p className="text-xs text-[#FAF6EC]/50 py-3">Semua stok di atas batas minimum.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- BAHAN RUSAK ---------------- */}
          {activeTab === 'rusak' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {isAdmin && (
                <form onSubmit={handleAddRusak} className="glass-panel rounded-2xl p-5 space-y-3.5 h-fit">
                  <h3 className="text-sm font-semibold text-[#FAF6EC]">Catat Bahan Rusak / Terbuang</h3>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Pilih Batch</label>
                    <select
                      value={rusakForm.id_batch}
                      onChange={(e) => {
                        setRusakForm({ ...rusakForm, id_batch: e.target.value });
                        triggerActivity(e.target);
                      }}
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      required
                    >
                      {usableBatches.map((b) => (
                        <option key={b.id_batch} value={b.id_batch}>
                          {b.no_batch} — {b.nama_bahan} (Sisa {fmtQty(b.sisa_stok)} {b.satuan})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label className="block text-xs text-[#FAF6EC]/70 mb-1">Tanggal</label>
                      <input
                        type="date"
                        value={rusakForm.tanggal}
                        onChange={(e) => {
                          setRusakForm({ ...rusakForm, tanggal: e.target.value });
                          triggerActivity(e.target);
                        }}
                        className="w-full rounded-xl px-3 py-2 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#FAF6EC]/70 mb-1">Jenis</label>
                      <select
                        value={rusakForm.jenis}
                        onChange={(e) => {
                          setRusakForm({ ...rusakForm, jenis: e.target.value });
                          triggerActivity(e.target);
                        }}
                        className="w-full rounded-xl px-3 py-2 text-sm"
                      >
                        <option value="rusak">Rusak</option>
                        <option value="kedaluwarsa">Kedaluwarsa</option>
                        <option value="terbuang">Terbuang</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Jumlah</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={rusakForm.jumlah}
                      onChange={(e) => {
                        setRusakForm({ ...rusakForm, jumlah: e.target.value });
                        triggerActivity(e.target);
                      }}
                      placeholder="0"
                      className="w-full rounded-xl px-3 py-2 text-sm font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#FAF6EC]/70 mb-1">Keterangan</label>
                    <input
                      type="text"
                      value={rusakForm.keterangan}
                      onChange={(e) => {
                        setRusakForm({ ...rusakForm, keterangan: e.target.value });
                        triggerActivity(e.target);
                      }}
                      placeholder="Alasan kerusakan / pembuangan"
                      className="w-full rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-[#E8C966] to-[#C29B2B] text-[#0B0A08] font-semibold text-sm py-2.5"
                  >
                    Simpan Laporan
                  </button>
                </form>
              )}

              <div className={`${isAdmin ? 'lg:col-span-2' : 'lg:col-span-3'} glass-panel rounded-2xl p-5 overflow-x-auto`}>
                <h3 className="text-sm font-semibold mb-3 text-[#FAF6EC]">Riwayat Bahan Rusak / Terbuang</h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[#FAF6EC]/55 border-b border-white/10">
                      <th className="py-2 pr-3">Tanggal</th>
                      <th className="py-2 pr-3">Batch</th>
                      <th className="py-2 pr-3">Bahan</th>
                      <th className="py-2 pr-3">Jenis</th>
                      <th className="py-2 pr-3 text-right">Jumlah</th>
                      <th className="py-2">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {rusakList.map((row) => (
                      <tr key={row.id_rusak}>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{fmtDate(row.tanggal)}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#E8C966]">{row.no_batch}</td>
                        <td className="py-2.5 pr-3">{row.nama_bahan}</td>
                        <td className="py-2.5 pr-3 capitalize text-red-200">{row.jenis}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                          {fmtQty(row.jumlah)} {row.satuan}
                        </td>
                        <td className="py-2.5 text-[#FAF6EC]/70">{row.keterangan || '-'}</td>
                      </tr>
                    ))}
                    {rusakList.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-[#FAF6EC]/50">
                          Belum ada laporan bahan rusak tercatat.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------------- LAPORAN ---------------- */}
          {activeTab === 'laporan' && (
            <div className="space-y-4">
              <div className="no-print glass-panel rounded-2xl p-4 flex items-center justify-between">
                <span className="text-sm text-[#FAF6EC]/85">
                  Ringkasan data langsung dari database TiDB Cloud MySQL
                </span>
                <button
                  onClick={() => window.print()}
                  className="rounded-xl bg-gradient-to-r from-[#E8C966] to-[#C29B2B] text-[#0B0A08] font-semibold text-xs sm:text-sm px-4 py-2 flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  Cetak Laporan
                </button>
              </div>

              <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
                <h3 className="text-base font-bold text-[#FAF6EC] mb-1">
                  Laporan Persediaan Bahan Baku — JJ Steak
                </h3>
                <p className="text-xs text-[#FAF6EC]/60 mb-4">
                  Total {bahanList.length} bahan · {batchList.length} batch · {masukList.length} masuk ·{' '}
                  {keluarList.length} keluar · {rusakList.length} rusak
                </p>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[#FAF6EC]/55 border-b border-white/15">
                      <th className="py-2 pr-3">Kode</th>
                      <th className="py-2 pr-3">Nama Bahan</th>
                      <th className="py-2 pr-3">Kategori</th>
                      <th className="py-2 pr-3 text-right">Stok Layak</th>
                      <th className="py-2 pr-3 text-right">Kedaluwarsa</th>
                      <th className="py-2 text-right">Stok Minimum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {bahanList.map((b) => (
                      <tr key={b.id_bahan}>
                        <td className="py-2 pr-3 font-mono">{b.kode_bahan}</td>
                        <td className="py-2 pr-3">{b.nama_bahan}</td>
                        <td className="py-2 pr-3">{b.kategori}</td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums">
                          {fmtQty(b.total_layak)} {b.satuan}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums">
                          {fmtQty(b.total_expired)} {b.satuan}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {fmtQty(b.stok_minimum)} {b.satuan}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------------- PENGGUNA (ADMIN ONLY) ---------------- */}
          {activeTab === 'pengguna' && isAdmin && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <form onSubmit={handleAddUser} className="glass-panel rounded-2xl p-5 space-y-3.5 h-fit">
                <h3 className="text-sm font-semibold text-[#FAF6EC]">Tambah Akun Pengguna</h3>
                <div>
                  <label className="block text-xs text-[#FAF6EC]/70 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    value={userForm.nama_pengguna}
                    onChange={(e) => {
                      setUserForm({ ...userForm, nama_pengguna: e.target.value });
                      triggerActivity(e.target);
                    }}
                    required
                    className="w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#FAF6EC]/70 mb-1">Username</label>
                  <input
                    type="text"
                    value={userForm.username}
                    onChange={(e) => {
                      setUserForm({ ...userForm, username: e.target.value });
                      triggerActivity(e.target);
                    }}
                    minLength={3}
                    required
                    className="w-full rounded-xl px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#FAF6EC]/70 mb-1">Kata Sandi (min. 6)</label>
                  <input
                    type="password"
                    value={userForm.password}
                    onChange={(e) => {
                      setUserForm({ ...userForm, password: e.target.value });
                      triggerActivity(e.target);
                    }}
                    minLength={6}
                    required
                    className="w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#FAF6EC]/70 mb-1">Peran</label>
                  <select
                    value={userForm.peran}
                    onChange={(e) => {
                      setUserForm({ ...userForm, peran: e.target.value });
                      triggerActivity(e.target);
                    }}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="Owner">Owner</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-[#E8C966] to-[#C29B2B] text-[#0B0A08] font-semibold text-sm py-2.5"
                >
                  Simpan Pengguna
                </button>
              </form>

              <div className="lg:col-span-2 glass-panel rounded-2xl p-5 overflow-x-auto">
                <h3 className="text-sm font-semibold mb-3 text-[#FAF6EC]">Daftar Akun Aktif</h3>
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="text-left text-[#FAF6EC]/55 border-b border-white/10">
                      <th className="py-2 pr-3">Nama</th>
                      <th className="py-2 pr-3">Username</th>
                      <th className="py-2">Peran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {penggunaList.map((u) => (
                      <tr key={u.id_pengguna}>
                        <td className="py-2.5 pr-3">{u.nama_pengguna}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#E8C966]">{u.username}</td>
                        <td className="py-2.5">{u.peran}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Floating Liquid Glass Bottom Navigation (Mobile: Android & iOS) */}
      <nav className="no-print lg:hidden fixed bottom-3 left-3 right-3 z-30 bottom-nav-glass rounded-2xl px-2 py-1.5 flex items-center justify-around gap-1">
        {[
          { id: 'dashboard', label: 'Dasbor', icon: LayoutDashboard },
          { id: 'bahan', label: 'Bahan', icon: Package },
          { id: 'masuk', label: 'Masuk', icon: ArrowDownToLine },
          { id: 'keluar', label: 'Keluar', icon: ArrowUpFromLine },
          { id: 'notifikasi', label: 'Notif', icon: Bell, badge: totalNotif }
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => switchTab(item.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[10px] gap-0.5 ${
                active ? 'nav-item-active' : 'text-[#FAF6EC]/70'
              }`}
            >
              <span className="relative">
                <Icon className="w-4 h-4" />
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[16px] h-4 rounded-full bg-[#E8C966] text-[#0B0A08] font-bold text-[9px] leading-4 text-center font-mono">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modal Tambah Bahan Baku */}
      {showBahanModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleAddBahan} className="simbaku-modal-in glass-panel-strong rounded-3xl p-6 w-full max-w-md space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#FAF6EC]">Tambah Bahan Baku</h3>
              <button
                type="button"
                onClick={() => setShowBahanModal(false)}
                className="p-1 text-[#FAF6EC]/60 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Kode bahan (mis. BAR-005)"
              value={bahanForm.kode_bahan}
              onChange={(e) => {
                setBahanForm({ ...bahanForm, kode_bahan: e.target.value });
                triggerActivity(e.target);
              }}
              className="w-full rounded-xl px-3 py-2 text-sm font-mono"
              required
            />
            <input
              type="text"
              placeholder="Nama bahan baku"
              value={bahanForm.nama_bahan}
              onChange={(e) => {
                setBahanForm({ ...bahanForm, nama_bahan: e.target.value });
                triggerActivity(e.target);
              }}
              className="w-full rounded-xl px-3 py-2 text-sm"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={bahanForm.kategori}
                onChange={(e) => {
                  setBahanForm({ ...bahanForm, kategori: e.target.value });
                  triggerActivity(e.target);
                }}
                className="rounded-xl px-3 py-2 text-sm"
              >
                <option value="Bar">Bar</option>
                <option value="Kitchen">Kitchen</option>
              </select>
              <input
                type="text"
                placeholder="Satuan (gram/liter/ml)"
                value={bahanForm.satuan}
                onChange={(e) => {
                  setBahanForm({ ...bahanForm, satuan: e.target.value });
                  triggerActivity(e.target);
                }}
                className="rounded-xl px-3 py-2 text-sm"
                required
              />
            </div>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Stok minimum"
              value={bahanForm.stok_minimum}
              onChange={(e) => {
                setBahanForm({ ...bahanForm, stok_minimum: e.target.value });
                triggerActivity(e.target);
              }}
              className="w-full rounded-xl px-3 py-2 text-sm font-mono"
              required
            />
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBahanModal(false)}
                className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm text-[#FAF6EC]/85"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-gradient-to-r from-[#E8C966] to-[#C29B2B] text-[#0B0A08] font-semibold py-2.5 text-sm"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Modal Panduan Install PWA (iPad/iPhone Safari) */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="simbaku-modal-in glass-panel-strong rounded-3xl p-6 w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#FAF6EC] flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#E8C966]" />
                Install SIMBAKU ke Layar Utama
              </h3>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="p-1 text-[#FAF6EC]/60 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs text-[#FAF6EC]/85 space-y-3 leading-relaxed">
              <div className="rounded-xl border border-white/15 bg-white/5 p-3 space-y-1.5">
                <div className="font-semibold text-[#F6E2A0]">Android (Google Chrome)</div>
                <ol className="list-decimal list-inside space-y-1 text-[#FAF6EC]/80">
                  <li>Buka <strong>simbaku.vercel.app</strong> di Chrome.</li>
                  <li>Ketuk tombol <strong>⋮ (titik tiga)</strong> di kanan atas.</li>
                  <li>Pilih <strong>Install app / Tambahkan ke layar utama</strong>.</li>
                </ol>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-3 space-y-1.5">
                <div className="font-semibold text-[#F6E2A0]">iPhone / iPad (Safari)</div>
                <ol className="list-decimal list-inside space-y-1 text-[#FAF6EC]/80">
                  <li>Ketuk ikon <strong>Bagikan (Share)</strong> di Safari.</li>
                  <li>Pilih <strong>Add to Home Screen</strong>.</li>
                  <li>Ketuk <strong>Add</strong> — ikon emas SIMBAKU langsung tampil!</li>
                </ol>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInstallModal(false)}
              className="w-full rounded-xl bg-gradient-to-r from-[#E8C966] to-[#C29B2B] text-[#0B0A08] font-semibold py-2.5 text-sm"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}