import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Baby,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  KeyRound,
  Leaf,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  Utensils,
  XCircle,
} from 'lucide-react';
import {
  changeAdminPassword,
  deleteRsvp,
  getDashboard,
  getExportCsvUrl,
  openDashboardStream,
} from '../lib/api';

function formatDateTimeRo(iso) {
  try {
    return new Intl.DateTimeFormat('ro-RO', {
      timeZone: 'Europe/Bucharest',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function StatCard({ icon: Icon, label, value, sub, accent = 'gold' }) {
  const accentStyles = {
    gold: 'text-[#8f6b20] bg-[#faf2e1] border-[#c9a84c]/40',
    green: 'text-[#2c6b45] bg-[#eef7f1] border-[#8cc5a2]/50',
    rose: 'text-[#8c3d37] bg-[#fdf1f0] border-[#dfa7a2]/50',
    slate: 'text-[#4a3b2c] bg-[#f5efe6] border-[#d6c6ac]/60',
  };

  return (
    <div className="rounded-xl border border-[#c9a84c]/30 bg-[#fffdf9] p-4 shadow-sm flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7c6b5a]">
          {label}
        </span>
        <span
          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border ${accentStyles[accent]}`}
        >
          <Icon className="w-4 h-4" strokeWidth={1.7} />
        </span>
      </div>
      <div className="mt-2">
        <p className="font-display text-2xl sm:text-3xl text-[#2c241e] font-semibold tabular-nums">
          {value}
        </p>
        {sub && <p className="font-sans text-[11px] text-[#7c6b5a] mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function MenuBadge({ isVegan }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
        isVegan
          ? 'bg-[#e6f5eb] border border-[#96cfb0] text-[#1f5c39]'
          : 'bg-[#f6efe3] text-[#6e5a47]'
      }`}
    >
      {isVegan && <Leaf className="w-3 h-3" />}
      <span>{isVegan ? 'Vegan' : 'Normal'}</span>
    </span>
  );
}

export default function AdminDashboard({ user, onBackToInvite, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // all | accepted | declined | children | childMenu | vegan | allergies
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [showPassPanel, setShowPassPanel] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passMsg, setPassMsg] = useState({ type: '', text: '' });
  const [savingPass, setSavingPass] = useState(false);

  const loadSnapshot = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const snapshot = await getDashboard();
      setData(snapshot);
      setError('');
    } catch (err) {
      setError(err.message || 'Nu s-au putut încărca datele.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let es = null;
    let disposed = false;

    async function initDashboard() {
      const initial = await getDashboard().catch((err) => {
        if (!disposed) setError(err.message || 'Nu s-au putut încărca datele.');
        return null;
      });
      if (disposed) return;

      if (initial) {
        setData(initial);
        setError('');
      }
      setLoading(false);
      setRefreshing(false);

      if (initial?.supportsSse) {
        try {
          es = openDashboardStream((payload) => {
            if (payload?.snapshot) {
              setData(payload.snapshot);
            }
          });
        } catch {
          /* polling fallback continues seamlessly */
        }
      }
    }

    initDashboard();

    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadSnapshot(true);
      }
    }, 4000);

    return () => {
      disposed = true;
      if (es) es.close();
      clearInterval(poll);
    };
  }, [loadSnapshot]);

  const acceptedFiltered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.acceptedList.filter((item) => {
      if (filterTab === 'declined') return false;
      if (filterTab === 'children' && item.childrenCount === 0) return false;
      if (filterTab === 'childMenu' && !item.wantsChildMenu) return false;
      if (
        filterTab === 'vegan' &&
        !item.wantsVeganMenu &&
        !item.companionWantsVeganMenu &&
        !item.childWantsVeganMenu
      ) {
        return false;
      }
      if (filterTab === 'allergies' && !item.hasAllergies) return false;
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        (item.companionName || '').toLowerCase().includes(q) ||
        (item.allergiesText || '').toLowerCase().includes(q) ||
        (item.additionalNotes || '').toLowerCase().includes(q)
      );
    });
  }, [data, search, filterTab]);

  const declinedFiltered = useMemo(() => {
    if (!data) return [];
    if (filterTab !== 'all' && filterTab !== 'declined') {
      return [];
    }
    const q = search.trim().toLowerCase();
    return data.declinedList.filter((item) =>
      !q
        ? true
        : item.fullName.toLowerCase().includes(q) ||
          (item.additionalNotes || '').toLowerCase().includes(q)
    );
  }, [data, search, filterTab]);

  async function handleExportExcel() {
    if (!data) return;
    setExportingXlsx(true);
    try {
      const XLSX = await import('xlsx');

      const acceptedRows = data.acceptedList.map((item, idx) => ({
        'Nr.': idx + 1,
        'Nume și prenume': item.fullName,
        'Meniu titular': item.wantsVeganMenu ? 'Meniu vegan' : 'Meniu normal',
        'Vine însoțit(ă)': item.hasCompanion ? 'Da' : 'Nu',
        'Nume persoană însoțitoare': item.companionName || '-',
        'Meniu însoțitor': item.hasCompanion
          ? item.companionWantsVeganMenu
            ? 'Meniu vegan'
            : 'Meniu normal'
          : '-',
        'Număr copii': item.childrenCount,
        'Vârsta fiecărui copil': item.childrenAges.length ? item.childrenAges.join(', ') : '-',
        'Meniu pentru copil': !item.wantsChildMenu
          ? 'Nu'
          : item.childWantsVeganMenu
            ? 'Meniu vegan copil'
            : 'Meniu normal copil',
        'Alergii / restricții': item.hasAllergies ? item.allergiesText || 'Da' : 'Nu',
        'Urări / Detalii suplimentare': item.additionalNotes || '-',
        'Data și ora confirmării': formatDateTimeRo(item.createdAt),
      }));

      const declinedRows = data.declinedList.map((item, idx) => ({
        'Nr.': idx + 1,
        'Nume și prenume': item.fullName,
        'Mesaj / Urări': item.additionalNotes || '-',
        'Data și ora răspunsului': formatDateTimeRo(item.createdAt),
      }));

      const summaryRows = [
        { Indicator: 'Vizitatori unici', Valoare: data.stats.uniqueVisitors },
        { Indicator: 'Total accesări site', Valoare: data.stats.totalVisits },
        { Indicator: 'Confirmări acceptate (răspunsuri)', Valoare: data.stats.acceptedResponses },
        { Indicator: 'Total adulți confirmați (titulari + însoțitori)', Valoare: data.stats.acceptedAdults },
        { Indicator: 'Total persoane însoțitoare', Valoare: data.stats.companionsCount },
        { Indicator: 'Meniuri normale adulți', Valoare: data.stats.normalAdultMenusCount },
        { Indicator: 'Meniuri vegane total (adulți + copii)', Valoare: data.stats.veganMenusCount },
        { Indicator: 'Total copii', Valoare: data.stats.totalChildren },
        { Indicator: 'Solicitări meniu copil (total)', Valoare: data.stats.childMenuRequests },
        { Indicator: 'Meniuri normale copii', Valoare: data.stats.normalChildMenusCount },
        { Indicator: 'Persoane cu alergii raportate', Valoare: data.stats.allergiesCount },
        { Indicator: 'Total invitați prezenți (adulți + copii)', Valoare: data.stats.totalAttendingPeople },
        { Indicator: 'Invitații refuzate', Valoare: data.stats.declinedResponses },
      ];

      const wb = XLSX.utils.book_new();
      const wsAccepted = XLSX.utils.json_to_sheet(
        acceptedRows.length ? acceptedRows : [{ Info: 'Nicio confirmare încă' }]
      );
      const wsDeclined = XLSX.utils.json_to_sheet(
        declinedRows.length ? declinedRows : [{ Info: 'Niciun refuz încă' }]
      );
      const wsSummary = XLSX.utils.json_to_sheet(summaryRows);

      wsAccepted['!cols'] = [
        { wch: 6 },
        { wch: 24 },
        { wch: 16 },
        { wch: 14 },
        { wch: 24 },
        { wch: 16 },
        { wch: 12 },
        { wch: 20 },
        { wch: 20 },
        { wch: 28 },
        { wch: 36 },
        { wch: 22 },
      ];
      wsDeclined['!cols'] = [{ wch: 6 }, { wch: 26 }, { wch: 36 }, { wch: 22 }];
      wsSummary['!cols'] = [{ wch: 44 }, { wch: 14 }];

      XLSX.utils.book_append_sheet(wb, wsAccepted, 'Invitați Acceptați');
      XLSX.utils.book_append_sheet(wb, wsDeclined, 'Invitați Refuzați');
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Sumar Eveniment');

      XLSX.writeFile(wb, 'Confirmari_Andreea_si_Andrei.xlsx');
    } finally {
      setExportingXlsx(false);
    }
  }

  async function handleDelete(id, fullName) {
    if (!window.confirm(`Sigur dorești să ștergi răspunsul pentru „${fullName}”?`)) return;
    setDeletingId(id);
    try {
      await deleteRsvp(id);
      await loadSnapshot(true);
    } catch (err) {
      alert(err.message || 'Nu s-a putut șterge.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handlePasswordUpdate(e) {
    e.preventDefault();
    setPassMsg({ type: '', text: '' });
    setSavingPass(true);
    try {
      await changeAdminPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPassMsg({ type: 'ok', text: 'Parola a fost actualizată cu succes!' });
    } catch (err) {
      setPassMsg({ type: 'err', text: err.message });
    } finally {
      setSavingPass(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-[80dvh] flex flex-col items-center justify-center gap-3 pt-20">
        <Loader2 className="w-8 h-8 animate-spin text-[#97752a]" />
        <p className="font-sans text-xs uppercase tracking-[0.2em] text-[#7c6b5a]">
          Se încarcă panoul mirilor...
        </p>
      </div>
    );
  }

  const stats = data?.stats || {};

  return (
    <div className="min-h-[100dvh] pt-20 pb-16 px-3 sm:px-6 bg-[#f7f2e8]">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Header Card */}
        <div className="luxury-paper rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef7f1] border border-[#8cc5a2]/60 px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#2c6b45]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2c6b45] animate-pulse" />
                Live • Timp Real
              </span>
              <span className="font-sans text-[11px] text-[#7c6b5a]">
                Conectat ca <strong>{user?.displayName || user?.username}</strong>
              </span>
            </div>
            <h1 className="font-script text-4xl text-[#2c241e] mt-1">
              Panou Privat — Andreea &amp; Andrei
            </h1>
            {data?.serverTime && (
              <p className="font-sans text-[11px] text-[#7c6b5a]">
                Ultima actualizare: {formatDateTimeRo(data.serverTime)}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToInvite}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#c9a84c]/45 bg-white text-[#5a4a38] hover:text-[#2c241e] font-sans text-xs font-medium cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Înapoi la Invitație</span>
            </button>

            <button
              type="button"
              onClick={() => loadSnapshot(false)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#c9a84c]/45 bg-white text-[#8f6b20] hover:bg-[#faf3e5] font-sans text-xs font-medium cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Actualizează</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPassPanel((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#c9a84c]/45 bg-white text-[#5a4a38] hover:bg-[#faf3e5] font-sans text-xs font-medium cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Parolă</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#4a3b2c] text-white hover:bg-[#2c241e] font-sans text-xs font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Ieșire</span>
            </button>
          </div>
        </div>

        {/* Optional Change Password Drawer */}
        {showPassPanel && (
          <form
            onSubmit={handlePasswordUpdate}
            className="rounded-xl border border-[#c9a84c]/40 bg-[#fffdf9] p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block font-sans text-[11px] uppercase tracking-wider text-[#5a4a38] mb-1">
                Parola actuală
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="rsvp-input"
              />
            </div>
            <div>
              <label className="block font-sans text-[11px] uppercase tracking-wider text-[#5a4a38] mb-1">
                Parolă nouă (minim 8 caractere)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="rsvp-input"
              />
            </div>
            <button type="submit" disabled={savingPass} className="btn-gold py-3">
              {savingPass ? 'Se salvează...' : 'Salvează parola nouă'}
            </button>
            {passMsg.text && (
              <p
                className={`sm:col-span-3 font-sans text-xs ${
                  passMsg.type === 'ok' ? 'text-[#2c6b45]' : 'text-[#9e3326]'
                }`}
              >
                {passMsg.text}
              </p>
            )}
          </form>
        )}

        {error && (
          <div className="rounded-xl bg-[#fdf0ee] border border-[#e3b5ae] p-4 font-sans text-sm text-[#9e3326]">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard
            icon={Users}
            label="Vizitatori unici"
            value={stats.uniqueVisitors ?? 0}
            sub="Dispozitive"
            accent="gold"
          />
          <StatCard
            icon={Eye}
            label="Total accesări"
            value={stats.totalVisits ?? 0}
            sub="Deschideri site"
            accent="slate"
          />
          <StatCard
            icon={UserCheck}
            label="Au acceptat"
            value={stats.acceptedResponses ?? 0}
            sub={`${stats.acceptedAdults ?? 0} adulți (${stats.companionsCount ?? 0} însoțitori)`}
            accent="green"
          />
          <StatCard
            icon={XCircle}
            label="Au refuzat"
            value={stats.declinedResponses ?? 0}
            sub="Răspunsuri"
            accent="rose"
          />
          <StatCard
            icon={Baby}
            label="Număr copii"
            value={stats.totalChildren ?? 0}
            sub="Anunțați"
            accent="gold"
          />
          <StatCard
            icon={Utensils}
            label="Meniuri copii"
            value={stats.childMenuRequests ?? 0}
            sub={`Total persoane: ${stats.totalAttendingPeople ?? 0}`}
            accent="slate"
          />
          <StatCard
            icon={Leaf}
            label="Meniuri vegane"
            value={stats.veganMenusCount ?? 0}
            sub={`${stats.normalAdultMenusCount ?? 0} normale adulți`}
            accent="green"
          />
          <StatCard
            icon={AlertTriangle}
            label="Alergii"
            value={stats.allergiesCount ?? 0}
            sub="Atenționări"
            accent="rose"
          />
        </div>

        {/* Search + Filter + Export Bar */}
        <div className="rounded-xl border border-[#c9a84c]/30 bg-[#fffdf9] p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#8a7560] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Caută nume, alergii, urări..."
                className="rsvp-input pl-10"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'all', label: 'Toate' },
                { key: 'accepted', label: `Acceptați (${stats.acceptedResponses ?? 0})` },
                { key: 'declined', label: `Refuzați (${stats.declinedResponses ?? 0})` },
                { key: 'children', label: 'Cu copii' },
                { key: 'childMenu', label: 'Meniu copil' },
                { key: 'vegan', label: `Vegan (${stats.veganMenusCount ?? 0})` },
                { key: 'allergies', label: `Alergii (${stats.allergiesCount ?? 0})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterTab(tab.key)}
                  className={`px-3 py-2 rounded-lg font-sans text-xs font-medium transition-colors cursor-pointer ${
                    filterTab === tab.key
                      ? 'bg-[#97752a] text-white'
                      : 'bg-[#f6efe3] text-[#5a4a38] hover:bg-[#ede2cf]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exportingXlsx}
              className="btn-gold px-4 py-2.5 text-xs"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{exportingXlsx ? 'Se generează...' : 'Exportă Excel (.xlsx)'}</span>
            </button>
            <a href={getExportCsvUrl()} className="btn-outline-gold px-4 py-2.5 text-xs">
              <Download className="w-4 h-4" />
              <span>Exportă CSV</span>
            </a>
          </div>
        </div>

        {/* Accepted Guests List */}
        {filterTab !== 'declined' && (
          <section className="rounded-2xl border border-[#c9a84c]/30 bg-[#fffdf9] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#efe6d6] flex flex-wrap items-center justify-between gap-2 bg-[#fbf6ec]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#2c6b45]" />
                <h2 className="font-display text-sm sm:text-base uppercase tracking-wider text-[#2c241e]">
                  Persoane care au acceptat ({acceptedFiltered.length})
                </h2>
              </div>
              <span className="font-sans text-xs text-[#6e5a47]">
                Adulți: {stats.acceptedAdults ?? 0} • Normale: {stats.normalAdultMenusCount ?? 0} • Vegane:{' '}
                {stats.veganMenusCount ?? 0} • Copii: {stats.totalChildren ?? 0}
              </span>
            </div>

            {acceptedFiltered.length === 0 ? (
              <p className="p-8 text-center font-serif italic text-lg text-[#7c6b5a]">
                Nu există confirmări care să corespundă căutării.
              </p>
            ) : (
              <>
                {/* Mobile cards */}
                <div className="md:hidden divide-y divide-[#efe6d6]">
                  {acceptedFiltered.map((item) => (
                    <div key={item.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-sans text-sm font-semibold text-[#2c241e]">
                              {item.fullName}
                            </p>
                            <MenuBadge isVegan={item.wantsVeganMenu} />
                          </div>
                          <p className="font-sans text-[11px] text-[#7c6b5a]">
                            {formatDateTimeRo(item.createdAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id, item.fullName)}
                          disabled={deletingId === item.id}
                          aria-label={`Șterge ${item.fullName}`}
                          className="p-1.5 rounded-md text-[#8a7560] hover:text-[#9e3326] hover:bg-[#fdf0ee] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-xs font-sans">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f6efe3] text-[#4a3b2c]">
                          Însoțitor:{' '}
                          <strong>{item.hasCompanion ? item.companionName : 'Nu'}</strong>
                          {item.hasCompanion && <MenuBadge isVegan={item.companionWantsVeganMenu} />}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#faf2e1] text-[#8f6b20]">
                          Copii:{' '}
                          <strong>
                            {item.childrenCount > 0
                              ? `${item.childrenCount} (${item.childrenAges.join(', ')})`
                              : 'Nu'}
                          </strong>
                        </span>
                        {item.childrenCount > 0 && (
                          <span
                            className={`px-2.5 py-1 rounded-full font-medium ${
                              item.wantsChildMenu
                                ? 'bg-[#eef7f1] text-[#2c6b45]'
                                : 'bg-[#f4f1eb] text-[#7c6b5a]'
                            }`}
                          >
                            Meniu copil:{' '}
                            {!item.wantsChildMenu
                              ? 'Nu'
                              : item.childWantsVeganMenu
                                ? 'Vegan'
                                : 'Normal'}
                          </span>
                        )}
                      </div>

                      {item.hasAllergies && (
                        <p className="rounded-lg bg-[#fdf0ee] border border-[#e3b5ae] px-3 py-1.5 font-sans text-xs text-[#9e3326]">
                          <strong>Alergii:</strong> {item.allergiesText}
                        </p>
                      )}
                      {item.additionalNotes && (
                        <p className="rounded-lg bg-[#faf6ee] border border-[#e8dcc4] px-3 py-1.5 font-sans text-xs text-[#4a3b2c]">
                          <strong>Urări / Detalii:</strong> {item.additionalNotes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#efe6d6] bg-[#faf6ee] font-sans text-[11px] uppercase tracking-wider text-[#6e5a47]">
                        <th className="py-3 px-4">Titular &amp; Meniu</th>
                        <th className="py-3 px-4">Însoțitor &amp; Meniu</th>
                        <th className="py-3 px-4">Copii &amp; Meniu</th>
                        <th className="py-3 px-4">Detalii Suplimentare</th>
                        <th className="py-3 px-4">Data și ora</th>
                        <th className="py-3 px-4 text-right">Acțiuni</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f2eadc] font-sans text-sm">
                      {acceptedFiltered.map((item) => (
                        <tr key={item.id} className="hover:bg-[#fcfaf5] align-top">
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-[#2c241e]">{item.fullName}</div>
                            <div className="mt-1">
                              <MenuBadge isVegan={item.wantsVeganMenu} />
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#5a4a38]">
                            {item.hasCompanion ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#f6efe3] text-xs font-medium text-[#4a3b2c]">
                                  {item.companionName}
                                </span>
                                <div>
                                  <MenuBadge isVegan={item.companionWantsVeganMenu} />
                                </div>
                              </div>
                            ) : (
                              <span className="text-[#9e8f7e]">Singur(ă)</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-[#5a4a38]">
                            {item.childrenCount > 0 ? (
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="font-semibold text-[#8f6b20]">
                                    {item.childrenCount}:
                                  </span>
                                  {item.childrenAges.map((age, idx) => (
                                    <span
                                      key={idx}
                                      className="px-2 py-0.5 rounded-md bg-[#faf2e1] border border-[#e6d5b2] text-xs text-[#6e5114]"
                                    >
                                      {age}
                                    </span>
                                  ))}
                                </div>
                                <div className="text-xs">
                                  {item.wantsChildMenu ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#eef7f1] text-[#2c6b45] font-medium">
                                      Meniu copil:{' '}
                                      {item.childWantsVeganMenu ? 'Vegan' : 'Normal'}
                                    </span>
                                  ) : (
                                    <span className="text-[#9e8f7e]">Fără meniu copil</span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <span className="text-[#9e8f7e]">Fără copii</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-xs space-y-1.5 text-xs">
                            {item.hasAllergies && (
                              <div className="rounded-md bg-[#fdf0ee] border border-[#e3b5ae] px-2.5 py-1 text-[#9e3326]">
                                <strong>Alergii:</strong> {item.allergiesText}
                              </div>
                            )}
                            {item.additionalNotes && (
                              <div className="rounded-md bg-[#faf6ee] border border-[#e8dcc4] px-2.5 py-1 text-[#4a3b2c]">
                                <strong>Urări:</strong> {item.additionalNotes}
                              </div>
                            )}
                            {!item.hasAllergies && !item.additionalNotes && (
                              <span className="text-[#9e8f7e]">-</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#6e5a47] whitespace-nowrap">
                            {formatDateTimeRo(item.createdAt)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id, item.fullName)}
                              disabled={deletingId === item.id}
                              aria-label={`Șterge ${item.fullName}`}
                              className="inline-flex items-center justify-center p-1.5 rounded-md text-[#8a7560] hover:text-[#9e3326] hover:bg-[#fdf0ee] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* Declined Guests List */}
        {(filterTab === 'all' || filterTab === 'declined') && (
          <section className="rounded-2xl border border-[#d6c6ac]/60 bg-[#fffdf9] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#efe6d6] flex items-center justify-between bg-[#fbf6ec]">
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-[#8c3d37]" />
                <h2 className="font-display text-sm sm:text-base uppercase tracking-wider text-[#2c241e]">
                  Persoane care au refuzat ({declinedFiltered.length})
                </h2>
              </div>
            </div>

            {declinedFiltered.length === 0 ? (
              <p className="p-8 text-center font-serif italic text-lg text-[#7c6b5a]">
                Niciun refuz înregistrat.
              </p>
            ) : (
              <div className="divide-y divide-[#f2eadc]">
                {declinedFiltered.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-[#fcfaf5]"
                  >
                    <div className="space-y-1">
                      <p className="font-sans text-sm font-medium text-[#2c241e]">
                        {item.fullName}
                      </p>
                      <p className="font-sans text-xs text-[#7c6b5a]">
                        {formatDateTimeRo(item.createdAt)}
                      </p>
                      {item.additionalNotes && (
                        <p className="rounded-md bg-[#faf6ee] border border-[#e8dcc4] px-2.5 py-1 font-sans text-xs text-[#4a3b2c]">
                          <strong>Mesaj:</strong> {item.additionalNotes}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.fullName)}
                      disabled={deletingId === item.id}
                      aria-label={`Șterge ${item.fullName}`}
                      className="p-1.5 rounded-md text-[#8a7560] hover:text-[#9e3326] hover:bg-[#fdf0ee] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
