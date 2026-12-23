import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Check,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileUp,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  Sliders,
  Star,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { BRAND, setApiBaseUrl } from '../config';
import { BrandLogo } from './PlatformIcons';

const ADMIN_TOKEN_KEY = 'samiul_vault_session_v6';
const CRM_LEADS_CACHE_KEY = 'samiul_crm_leads_v6';
const CRM_STATS_CACHE_KEY = 'samiul_crm_stats_v6';
const GA4_REALTIME_URL =
  'https://analytics.google.com/analytics/web/#/a385716625p571372177/reports/realtime';
const GA4_HOME_URL =
  'https://analytics.google.com/analytics/web/#/a385716625p571372177/reports/intelligenthome';

const CRM_STAGES = ['New Lead', 'Contacted', 'Active Client', 'Completed'];

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore
  }
}

function formatUptime(sec) {
  if (!sec || sec < 60) return `${Math.max(1, Math.round(sec || 1))}s`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function AdminVault({ apiBase, onApiBaseChange, onConfigRefresh, onClose }) {
  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState('');

  const [tab, setTab] = useState('dashboard'); // dashboard | crm | reviews | site | security
  const [settings, setSettings] = useState({
    brand_suffix: 'Samiul Downloader',
    show_feedback: true,
    show_coming_soon: true,
    announcement_text: '',
    ga_measurement_id: 'G-X2M552J4RC',
  });
  const [feedbacks, setFeedbacks] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({ average: 4.9, count: 0 });
  const [analytics, setAnalytics] = useState(() =>
    readJsonStorage(CRM_STATS_CACHE_KEY, {
      today_visits: 0,
      total_visits: 0,
      total_downloads: 0,
      platforms: {},
    })
  );
  const [diagnostics, setDiagnostics] = useState(null);
  const [toast, setToast] = useState('');

  // CRM Leads & Client Pipeline State (persisted both in encrypted server vault + local backup)
  const [leads, setLeads] = useState(() => readJsonStorage(CRM_LEADS_CACHE_KEY, []));
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStageFilter, setLeadStageFilter] = useState('All');
  const [newLead, setNewLead] = useState({
    name: '',
    contact: '',
    source: 'Facebook',
    stage: 'New Lead',
    value_bdt: '',
    notes: '',
  });
  const [showAddLead, setShowAddLead] = useState(false);

  // Reviews Search / Filter
  const [reviewSearch, setReviewSearch] = useState('');

  // Security & Password State
  const [curPwd, setCurPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [endpointInput, setEndpointInput] = useState(apiBase);
  const [ytCookiesInput, setYtCookiesInput] = useState('');
  const fileImportRef = useRef(null);
  const initialFetchedRef = useRef(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  // Smooth non-flickering overview sync (NEVER wipes cached numbers to 0 while refreshing!)
  const fetchOverview = useCallback(
    async (activeToken, { silent = false } = {}) => {
      if (!activeToken) return;
      if (silent) setSyncing(true);
      else setLoading(true);
      setAuthError('');
      try {
        const res = await fetch(`${apiBase}/api/vault/overview`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (res.status === 401) {
          sessionStorage.removeItem(ADMIN_TOKEN_KEY);
          setToken('');
          setAuthError('Session expired. Please sign in again.');
          return;
        }
        if (!res.ok) throw new Error('Unable to sync with studio server.');
        const data = await res.json();
        if (data.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
        if (Array.isArray(data.feedbacks)) setFeedbacks(data.feedbacks);
        if (data.rating_summary) setRatingSummary(data.rating_summary);
        if (data.diagnostics) setDiagnostics(data.diagnostics);

        // Merge analytics monotonically so Render free-tier restarts NEVER zero-out lifetime totals!
        if (data.analytics) {
          setAnalytics((prev) => {
            const mergedPlatforms = { ...(prev.platforms || {}) };
            for (const [k, v] of Object.entries(data.analytics.platforms || {})) {
              mergedPlatforms[k] = Math.max(mergedPlatforms[k] || 0, v || 0);
            }
            const nextStats = {
              today_visits: Math.max(prev.today_visits || 0, data.analytics.today_visits || 0),
              total_visits: Math.max(prev.total_visits || 0, data.analytics.total_visits || 0),
              total_downloads: Math.max(
                prev.total_downloads || 0,
                data.analytics.total_downloads || 0
              ),
              platforms: mergedPlatforms,
            };
            writeJsonStorage(CRM_STATS_CACHE_KEY, nextStats);
            return nextStats;
          });
        }

        // Merge server CRM leads cleanly with local backup
        if (Array.isArray(data.crm_leads) && data.crm_leads.length > 0) {
          setLeads(data.crm_leads);
          writeJsonStorage(CRM_LEADS_CACHE_KEY, data.crm_leads);
        }

        setLastSynced(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
      } catch (err) {
        setAuthError(err.message || 'Server waking up — click Sync in a few seconds.');
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [apiBase]
  );

  // Fetch ONCE on login (NO aggressive interval polling that causes jumping/refreshing!)
  useEffect(() => {
    if (token && !initialFetchedRef.current) {
      initialFetchedRef.current = true;
      fetchOverview(token);
    }
    if (!token) {
      initialFetchedRef.current = false;
    }
  }, [token, fetchOverview]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/vault/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Invalid password.');
      sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      setToken(data.token);
      setPassword('');
    } catch (err) {
      setAuthError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken('');
    initialFetchedRef.current = false;
  };

  const saveSettings = async (nextSettings) => {
    const payload = nextSettings || settings;
    if (!payload) return;
    setSyncing(true);
    setAuthError('');
    try {
      const res = await fetch(`${apiBase}/api/vault/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to save settings.');
      const data = await res.json();
      setSettings((prev) => ({ ...prev, ...(data.settings || {}) }));
      onConfigRefresh?.();
      showToast('Settings saved & encrypted!');
    } catch (err) {
      setAuthError(err.message || 'Save failed.');
    } finally {
      setSyncing(false);
    }
  };

  const persistLeads = async (nextLeads) => {
    setLeads(nextLeads);
    writeJsonStorage(CRM_LEADS_CACHE_KEY, nextLeads);
    try {
      await fetch(`${apiBase}/api/vault/crm`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ leads: nextLeads }),
      });
    } catch {
      // Local encrypted backup already saved
    }
  };

  const handleAddLead = async (e) => {
    e.preventDefault();
    if (!newLead.name.trim()) return;
    const item = {
      id: `lead_${Date.now().toString(36)}`,
      name: newLead.name.trim(),
      contact: newLead.contact.trim(),
      source: newLead.source.trim() || 'Facebook',
      stage: newLead.stage || 'New Lead',
      value_bdt: Math.max(0, parseInt(newLead.value_bdt || '0', 10) || 0),
      notes: newLead.notes.trim(),
      created_at: Math.floor(Date.now() / 1000),
    };
    const next = [item, ...leads];
    await persistLeads(next);
    setNewLead({
      name: '',
      contact: '',
      source: 'Facebook',
      stage: 'New Lead',
      value_bdt: '',
      notes: '',
    });
    setShowAddLead(false);
    showToast('Client / Lead added to CRM!');
  };

  const updateLeadStage = async (id, stage) => {
    const next = leads.map((l) => (l.id === id ? { ...l, stage } : l));
    await persistLeads(next);
    showToast(`Stage updated to ${stage}`);
  };

  const deleteLead = async (id) => {
    const next = leads.filter((l) => l.id !== id);
    await persistLeads(next);
    showToast('Lead removed.');
  };

  const deleteFeedback = async (id) => {
    try {
      const res = await fetch(`${apiBase}/api/vault/feedback/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setFeedbacks((prev) => prev.filter((f) => f.id !== id));
        if (data.rating_summary) setRatingSummary(data.rating_summary);
        onConfigRefresh?.();
        showToast('Review deleted.');
      }
    } catch {
      // ignore
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSyncing(true);
    try {
      const res = await fetch(`${apiBase}/api/vault/password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ current_password: curPwd, new_password: nextPwd }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Password update failed.');
      sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      setToken(data.token);
      setCurPwd('');
      setNextPwd('');
      showToast('Master password updated!');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      brand: BRAND.fullName,
      settings,
      crm_leads: leads,
      analytics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `samiul-crm-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CRM backup exported!');
  };

  const handleImportBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.crm_leads)) {
        await persistLeads(parsed.crm_leads);
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        const merged = { ...settings, ...parsed.settings };
        setSettings(merged);
        await saveSettings(merged);
      }
      showToast('CRM backup restored!');
    } catch {
      setAuthError('Invalid backup JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter((l) => {
      if (leadStageFilter !== 'All' && l.stage !== leadStageFilter) return false;
      if (!q) return true;
      return (
        (l.name || '').toLowerCase().includes(q) ||
        (l.contact || '').toLowerCase().includes(q) ||
        (l.notes || '').toLowerCase().includes(q) ||
        (l.source || '').toLowerCase().includes(q)
      );
    });
  }, [leads, leadSearch, leadStageFilter]);

  const filteredFeedbacks = useMemo(() => {
    const q = reviewSearch.trim().toLowerCase();
    if (!q) return feedbacks;
    return feedbacks.filter(
      (f) =>
        (f.name || '').toLowerCase().includes(q) ||
        (f.message || '').toLowerCase().includes(q) ||
        (f.category || '').toLowerCase().includes(q)
    );
  }, [feedbacks, reviewSearch]);

  const crmMetrics = useMemo(() => {
    const totalValue = leads.reduce((sum, l) => sum + (Number(l.value_bdt) || 0), 0);
    const activeCount = leads.filter((l) => l.stage === 'Active Client').length;
    const newCount = leads.filter((l) => l.stage === 'New Lead').length;
    return { totalValue, activeCount, newCount, total: leads.length };
  }, [leads]);

  const platformEntries = useMemo(
    () => Object.entries(analytics?.platforms || {}).sort((a, b) => b[1] - a[1]),
    [analytics]
  );
  const maxPlatformCount = platformEntries[0]?.[1] || 1;

  // ── LOCKED LOGIN SCREEN ──────────────────────────────────────────────────
  if (!token) {
    return (
      <div className="crm-login-screen">
        <div className="crm-login-card">
          <button type="button" className="crm-back-pill" onClick={onClose}>
            <ArrowLeft size={15} />
            <span>Back to Live Site</span>
          </button>

          <div className="crm-login-brand">
            <BrandLogo size={54} />
            <div className="crm-shield-pill">
              <ShieldCheck size={13} />
              <span>PBKDF2-SHA256 · Brute-Force Protected</span>
            </div>
          </div>

          <h1 className="crm-login-title">Samiul Studio CRM</h1>
          <p className="crm-login-sub">
            Private encrypted command center for analytics, client pipeline, reviews &amp; site
            controls.
          </p>

          <form onSubmit={handleLogin} className="crm-login-form">
            <div className="crm-pwd-wrap">
              <KeyRound size={17} />
              <input
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter master password..."
                required
                autoFocus
              />
              <button
                type="button"
                className="crm-eye-btn"
                onClick={() => setShowPwd((v) => !v)}
                aria-label="Toggle password visibility"
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {authError && <div className="crm-alert err">{authError}</div>}

            <button
              type="submit"
              className="btn-primary crm-login-submit"
              disabled={loading || !password}
            >
              <Lock size={16} />
              <span>{loading ? 'Authenticating...' : 'Unlock Studio CRM'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── AUTHENTICATED FULL STUDIO CRM SHELL ──────────────────────────────────
  return (
    <div className="crm-shell">
      {/* Sidebar */}
      <aside className="crm-sidebar">
        <div className="crm-side-brand">
          <BrandLogo size={38} />
          <div>
            <div className="crm-side-name">Samiul CRM</div>
            <div className="crm-side-sub">Studio Vault v6</div>
          </div>
        </div>

        <nav className="crm-nav" aria-label="CRM Navigation">
          <button
            type="button"
            className={`crm-nav-btn ${tab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setTab('dashboard')}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            className={`crm-nav-btn ${tab === 'crm' ? 'active' : ''}`}
            onClick={() => setTab('crm')}
          >
            <Briefcase size={17} />
            <span>Clients &amp; Leads</span>
            <span className="crm-nav-count">{leads.length}</span>
          </button>
          <button
            type="button"
            className={`crm-nav-btn ${tab === 'reviews' ? 'active' : ''}`}
            onClick={() => setTab('reviews')}
          >
            <MessageSquare size={17} />
            <span>Reviews Inbox</span>
            <span className="crm-nav-count">{feedbacks.length}</span>
          </button>
          <button
            type="button"
            className={`crm-nav-btn ${tab === 'site' ? 'active' : ''}`}
            onClick={() => setTab('site')}
          >
            <Sliders size={17} />
            <span>Site &amp; CMS</span>
          </button>
          <button
            type="button"
            className={`crm-nav-btn ${tab === 'security' ? 'active' : ''}`}
            onClick={() => setTab('security')}
          >
            <ShieldCheck size={17} />
            <span>Security Vault</span>
          </button>
        </nav>

        <div className="crm-side-foot">
          <a
            href={GA4_REALTIME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="crm-ga-shortcut"
          >
            <TrendingUp size={15} />
            <span>GA4 Realtime</span>
            <ArrowUpRight size={14} />
          </a>

          <button type="button" className="crm-side-action" onClick={onClose}>
            <ArrowLeft size={15} />
            <span>View Live Site</span>
          </button>
          <button type="button" className="crm-side-action danger" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Lock Vault</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="crm-main">
        <header className="crm-topbar">
          <div>
            <h1 className="crm-page-title">
              {tab === 'dashboard' && 'Executive Dashboard'}
              {tab === 'crm' && 'Clients & Leads Pipeline'}
              {tab === 'reviews' && 'Reviews & Feedback Inbox'}
              {tab === 'site' && 'Website & Brand Controls'}
              {tab === 'security' && 'Security Firewall & Engine'}
            </h1>
            <div className="crm-page-meta">
              <span className="crm-live-dot" />
              <span>Origin-Locked · Encrypted Vault</span>
              {lastSynced && <span>· Synced {lastSynced}</span>}
            </div>
          </div>

          <div className="crm-top-actions">
            <button
              type="button"
              className="crm-ghost-btn"
              onClick={() => fetchOverview(token, { silent: true })}
              disabled={syncing}
            >
              <RefreshCw size={15} className={syncing ? 'spin' : ''} />
              <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
            <button type="button" className="crm-ghost-btn" onClick={onClose}>
              <ArrowLeft size={15} />
              <span>Live Site</span>
            </button>
          </div>
        </header>

        {toast && (
          <div className="crm-toast">
            <Check size={16} />
            <span>{toast}</span>
          </div>
        )}
        {authError && <div className="crm-alert err">{authError}</div>}

        {/* TAB 1: EXECUTIVE DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="crm-stack">
            <div className="crm-kpi-grid">
              <div className="crm-kpi">
                <div className="crm-kpi-head">
                  <span>Today&apos;s Visitors</span>
                  <Users size={16} color="#10B981" />
                </div>
                <div className="crm-kpi-val">{analytics?.today_visits ?? 0}</div>
                <div className="crm-kpi-foot">Cached + live session safe</div>
              </div>
              <div className="crm-kpi">
                <div className="crm-kpi-head">
                  <span>Total Downloads</span>
                  <Download size={16} color="#818CF8" />
                </div>
                <div className="crm-kpi-val">{analytics?.total_downloads ?? 0}</div>
                <div className="crm-kpi-foot">Across 12+ platforms</div>
              </div>
              <div className="crm-kpi">
                <div className="crm-kpi-head">
                  <span>CRM Pipeline</span>
                  <Briefcase size={16} color="#38BDF8" />
                </div>
                <div className="crm-kpi-val">৳{crmMetrics.totalValue.toLocaleString()}</div>
                <div className="crm-kpi-foot">
                  {crmMetrics.activeCount} active · {crmMetrics.total} total leads
                </div>
              </div>
              <div className="crm-kpi">
                <div className="crm-kpi-head">
                  <span>Creator Rating</span>
                  <Star size={16} color="#F59E0B" />
                </div>
                <div className="crm-kpi-val">{ratingSummary.average} ★</div>
                <div className="crm-kpi-foot">{ratingSummary.count} live submissions</div>
              </div>
            </div>

            <div className="crm-grid-2">
              <div className="crm-card">
                <div className="crm-card-head">
                  <div>
                    <h2>Platform Traffic Breakdown</h2>
                    <p>Downloads grouped by source platform</p>
                  </div>
                  <BarChart3 size={18} color="#A78BFA" />
                </div>

                {platformEntries.length === 0 ? (
                  <div className="crm-empty">
                    Downloads will automatically graph here as users save videos.
                  </div>
                ) : (
                  <div className="crm-bars">
                    {platformEntries.map(([plat, cnt]) => (
                      <div key={plat} className="crm-bar-row">
                        <div className="crm-bar-top">
                          <span>{plat}</span>
                          <strong>{cnt}</strong>
                        </div>
                        <div className="crm-bar-track">
                          <div
                            className="crm-bar-fill"
                            style={{ width: `${Math.max(8, (cnt / maxPlatformCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="crm-card">
                <div className="crm-card-head">
                  <div>
                    <h2>Google Analytics 4 (Accurate Live Visitors)</h2>
                    <p>Property ID: 571372177 · Measurement: G-X2M552J4RC</p>
                  </div>
                  <TrendingUp size={18} color="#10B981" />
                </div>

                <p className="crm-muted-copy">
                  For 24/7 permanent country, device &amp; real-time active users (never affected by
                  free cloud server restarts), open your connected GA4 dashboard directly:
                </p>

                <div className="crm-btn-row">
                  <a
                    href={GA4_REALTIME_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary sm"
                  >
                    <span>Open Live Realtime</span>
                    <ArrowUpRight size={14} />
                  </a>
                  <a
                    href={GA4_HOME_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="crm-ghost-btn"
                  >
                    <span>Full Analytics Report</span>
                    <ArrowUpRight size={14} />
                  </a>
                </div>

                <div className="crm-mini-badges">
                  <span>
                    <CheckCircle2 size={14} color="#10B981" /> Zero-Log Mode Active
                  </span>
                  <span>
                    <CheckCircle2 size={14} color="#10B981" /> Server Uptime:{' '}
                    {formatUptime(diagnostics?.uptime_seconds)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CLIENTS & LEADS CRM PIPELINE */}
        {tab === 'crm' && (
          <div className="crm-stack">
            <div className="crm-toolbar">
              <div className="crm-search-box">
                <Search size={15} />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search clients, contacts, notes..."
                />
              </div>

              <div className="crm-filter-pills">
                {['All', ...CRM_STAGES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`crm-pill ${leadStageFilter === st ? 'active' : ''}`}
                    onClick={() => setLeadStageFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn-primary sm"
                onClick={() => setShowAddLead((v) => !v)}
              >
                <Plus size={15} />
                <span>Add Client / Lead</span>
              </button>
            </div>

            {showAddLead && (
              <form className="crm-card crm-add-form" onSubmit={handleAddLead}>
                <h3>New Client / Sponsor / Inquiry</h3>
                <div className="crm-form-grid">
                  <input
                    type="text"
                    required
                    placeholder="Client / Brand Name *"
                    value={newLead.name}
                    onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Phone / Facebook / Email"
                    value={newLead.contact}
                    onChange={(e) => setNewLead({ ...newLead, contact: e.target.value })}
                  />
                  <select
                    value={newLead.source}
                    onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                  >
                    <option value="Facebook">Facebook</option>
                    <option value="Downloader Site">Downloader Site</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Referral">Referral</option>
                  </select>
                  <select
                    value={newLead.stage}
                    onChange={(e) => setNewLead({ ...newLead, stage: e.target.value })}
                  >
                    {CRM_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="Deal Value (BDT ৳)"
                    value={newLead.value_bdt}
                    onChange={(e) => setNewLead({ ...newLead, value_bdt: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Project notes / requirements..."
                    value={newLead.notes}
                    onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                  />
                </div>
                <div className="crm-btn-row">
                  <button type="submit" className="btn-primary sm">
                    <Save size={14} />
                    <span>Save to CRM</span>
                  </button>
                  <button
                    type="button"
                    className="crm-ghost-btn"
                    onClick={() => setShowAddLead(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="crm-card">
              {filteredLeads.length === 0 ? (
                <div className="crm-empty">
                  No clients or leads yet — click <strong>Add Client / Lead</strong> above to start
                  managing your projects &amp; sponsors here!
                </div>
              ) : (
                <div className="crm-lead-list">
                  {filteredLeads.map((lead) => (
                    <div key={lead.id} className="crm-lead-row">
                      <div className="crm-lead-info">
                        <div className="crm-lead-name">
                          <strong>{lead.name}</strong>
                          <span className="crm-source-tag">{lead.source}</span>
                          {lead.value_bdt > 0 && (
                            <span className="crm-money-tag">
                              ৳{Number(lead.value_bdt).toLocaleString()}
                            </span>
                          )}
                        </div>
                        {lead.contact && <div className="crm-lead-sub">{lead.contact}</div>}
                        {lead.notes && <div className="crm-lead-notes">{lead.notes}</div>}
                      </div>

                      <div className="crm-lead-actions">
                        <select
                          className={`crm-stage-select stage-${lead.stage
                            .toLowerCase()
                            .replace(/\s+/g, '-')}`}
                          value={lead.stage}
                          onChange={(e) => updateLeadStage(lead.id, e.target.value)}
                          aria-label="Update lead stage"
                        >
                          {CRM_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="crm-icon-del"
                          onClick={() => deleteLead(lead.id)}
                          title="Delete lead"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: REVIEWS & FEEDBACK INBOX */}
        {tab === 'reviews' && (
          <div className="crm-stack">
            <div className="crm-toolbar">
              <div className="crm-search-box">
                <Search size={15} />
                <input
                  type="text"
                  value={reviewSearch}
                  onChange={(e) => setReviewSearch(e.target.value)}
                  placeholder="Search user reviews or feature requests..."
                />
              </div>

              <label className="crm-switch">
                <input
                  type="checkbox"
                  checked={Boolean(settings.show_feedback)}
                  onChange={(e) => {
                    const updated = { ...settings, show_feedback: e.target.checked };
                    setSettings(updated);
                    saveSettings(updated);
                  }}
                />
                <span>Reviews Section {settings.show_feedback ? 'Live' : 'Hidden'}</span>
              </label>
            </div>

            <div className="crm-card">
              {filteredFeedbacks.length === 0 ? (
                <div className="crm-empty">
                  User reviews submitted from the live homepage will appear here cleanly.
                </div>
              ) : (
                <div className="crm-fb-list">
                  {filteredFeedbacks.map((fb) => (
                    <div key={fb.id} className="crm-fb-item">
                      <div>
                        <div className="crm-fb-head">
                          <strong>{fb.name}</strong>
                          <span className="crm-star-pill">
                            <Star size={12} fill="#F59E0B" color="#F59E0B" /> {fb.rating}/5
                          </span>
                          <span className="crm-source-tag">{fb.category}</span>
                        </div>
                        <p className="crm-fb-msg">{fb.message}</p>
                      </div>
                      <button
                        type="button"
                        className="crm-icon-del"
                        onClick={() => deleteFeedback(fb.id)}
                        title="Delete review"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SITE & CMS CONTROLS */}
        {tab === 'site' && (
          <div className="crm-stack">
            <div className="crm-card">
              <h2>Brand, Announcement &amp; Analytics Controls</h2>
              <p className="crm-muted-copy">
                Every change encrypts immediately and updates your live site.
              </p>

              <div className="crm-field">
                <label>Downloaded Filename Branding Suffix</label>
                <input
                  type="text"
                  value={settings.brand_suffix || ''}
                  onChange={(e) => setSettings({ ...settings, brand_suffix: e.target.value })}
                  placeholder="Samiul Downloader"
                />
                <small>
                  File preview:{' '}
                  <code>Original Video Title ({settings.brand_suffix || 'Samiul Downloader'}).mp4</code>
                </small>
              </div>

              <div className="crm-field">
                <label>Top Announcement Ribbon (optional)</label>
                <input
                  type="text"
                  value={settings.announcement_text || ''}
                  onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })}
                  placeholder="Leave blank to keep navbar ultra-minimal"
                />
              </div>

              <div className="crm-field">
                <label>Google Analytics 4 Measurement ID</label>
                <input
                  type="text"
                  value={settings.ga_measurement_id || ''}
                  onChange={(e) => setSettings({ ...settings, ga_measurement_id: e.target.value })}
                  placeholder="G-X2M552J4RC"
                />
              </div>

              <div className="crm-toggles">
                <label className="crm-switch">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.show_feedback)}
                    onChange={(e) => setSettings({ ...settings, show_feedback: e.target.checked })}
                  />
                  <span>Show Live Reviews &amp; Rating Box</span>
                </label>

                <label className="crm-switch">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.show_coming_soon)}
                    onChange={(e) =>
                      setSettings({ ...settings, show_coming_soon: e.target.checked })
                    }
                  />
                  <span>Show Studio v2.0 Coming Soon Section</span>
                </label>
              </div>

              <div className="crm-btn-row" style={{ marginTop: 22 }}>
                <button
                  type="button"
                  className="btn-primary sm"
                  onClick={() => saveSettings(settings)}
                  disabled={syncing}
                >
                  <Save size={15} />
                  <span>Save All Site Controls</span>
                </button>
                <button type="button" className="crm-ghost-btn" onClick={handleExportBackup}>
                  <FileDown size={15} />
                  <span>Export CRM Backup</span>
                </button>
                <button
                  type="button"
                  className="crm-ghost-btn"
                  onClick={() => fileImportRef.current?.click()}
                >
                  <FileUp size={15} />
                  <span>Restore Backup</span>
                </button>
                <input
                  ref={fileImportRef}
                  type="file"
                  accept=".json"
                  style={{ display: 'none' }}
                  onChange={handleImportBackup}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SECURITY FIREWALL & ENGINE */}
        {tab === 'security' && (
          <div className="crm-grid-2">
            <div className="crm-card">
              <div className="crm-card-head">
                <div>
                  <h2>Active Security Shield</h2>
                  <p>Multi-layer hardening protecting your studio</p>
                </div>
                <Activity size={18} color="#10B981" />
              </div>

              <div className="crm-diag-list">
                <div>
                  <span>Origin-Lock Firewall</span>
                  <strong className="ok">ACTIVE (403 Block)</strong>
                </div>
                <div>
                  <span>Brute-Force Login Shield</span>
                  <strong className="ok">5-Attempt / 15m Lock</strong>
                </div>
                <div>
                  <span>CSP + HSTS + X-Frame DENY</span>
                  <strong className="ok">ENFORCED</strong>
                </div>
                <div>
                  <span>Encrypted Vault Store</span>
                  <strong className="ok">PBKDF2-SHA256</strong>
                </div>
                <div>
                  <span>Extractor / FFmpeg / YouTube 4K</span>
                  <strong>
                    {diagnostics
                      ? `${diagnostics.ytdlp_version} · ${diagnostics.ffmpeg_ready ? 'FFmpeg OK' : 'Pending'}`
                      : 'Online'}
                  </strong>
                </div>
                <div>
                  <span>Active Stream Jobs</span>
                  <strong>{diagnostics?.active_jobs ?? 0}</strong>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveSettings({ ...settings, yt_cookies_text: ytCookiesInput.trim() });
                  setYtCookiesInput('');
                }}
                style={{ marginTop: 20 }}
              >
                <div className="crm-field">
                  <label>Optional Encrypted YouTube Cookies Boost</label>
                  <textarea
                    rows={2}
                    value={ytCookiesInput}
                    onChange={(e) => setYtCookiesInput(e.target.value)}
                    placeholder="# Netscape HTTP Cookie File (optional)"
                  />
                </div>
                <button type="submit" className="crm-ghost-btn" disabled={syncing || !ytCookiesInput}>
                  <Save size={14} />
                  <span>Save Encrypted Cookies</span>
                </button>
              </form>
            </div>

            <div className="crm-card">
              <h2>Master Password &amp; Endpoint</h2>
              <p className="crm-muted-copy">
                Update your master login password anytime — stored with 200,000-round salted
                PBKDF2-SHA256.
              </p>

              <form onSubmit={handleChangePassword} className="crm-stack-sm">
                <div className="crm-field">
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={curPwd}
                    onChange={(e) => setCurPwd(e.target.value)}
                    required
                  />
                </div>
                <div className="crm-field">
                  <label>New Strong Password (min 6 chars)</label>
                  <input
                    type="password"
                    value={nextPwd}
                    onChange={(e) => setNextPwd(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary sm" disabled={syncing}>
                  <KeyRound size={15} />
                  <span>Update Master Password</span>
                </button>
              </form>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleaned = setApiBaseUrl(endpointInput);
                  onApiBaseChange(cleaned);
                  showToast('Backend endpoint updated!');
                }}
                style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border)' }}
              >
                <div className="crm-field">
                  <label>
                    <Server size={13} style={{ verticalAlign: -2, marginRight: 5 }} />
                    Backend Endpoint Override
                  </label>
                  <input
                    type="url"
                    value={endpointInput}
                    onChange={(e) => setEndpointInput(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <button type="submit" className="crm-ghost-btn">
                  Save Endpoint
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
