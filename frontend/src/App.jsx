import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clipboard,
  Crown,
  Download,
  ExternalLink,
  EyeOff,
  Film,
  Flame,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Link2,
  Loader2,
  Lock,
  Moon,
  Music,
  Scissors,
  ShieldCheck,
  Sparkles,
  Sun,
  Wand2,
  X,
} from 'lucide-react';
import {
  BRAND,
  DEFAULT_PUBLIC_CONFIG,
  PLATFORMS,
  getApiBaseUrl,
} from './config';
import { detectPlatform, formatViews, isValidHttpUrl } from './utils/platform';
import {
  BrandLogo,
  FacebookIcon,
  GelPlatformTile,
} from './components/PlatformIcons';
import SilkCanvas from './components/SilkCanvas';
import ReviewMarquee from './components/ReviewMarquee';
import ReelSplitter from './components/ReelSplitter';
import Footer from './components/Footer';
import AdminVault from './components/AdminVault';
import {
  SEO_PAGES,
  SITE_ORIGIN,
  resolveSeoPageFromPathname,
} from './data/seoPages';

const THEME_KEY = 'samiul_dl_theme_v6';
const HUMAN_TOKEN_KEY = 'samiul_human_shield_v7';
const SECRET_ADMIN_HASH = '#/samiul-admin';
const HERO_DOCK_IDS = ['youtube', 'facebook', 'tiktok', 'instagram', 'telegram', 'pinterest'];
const PLATFORM_TO_SEO_KEY = {
  youtube: 'youtube',
  facebook: 'facebook',
  tiktok: 'tiktok',
  instagram: 'instagram',
  telegram: 'telegram',
  pinterest: 'pinterest',
};

async function solvePowChallenge(nonce, difficulty = 3) {
  const prefix = '0'.repeat(difficulty);
  const enc = new TextEncoder();
  for (let i = 0; i < 200000; i++) {
    const cand = i.toString(36);
    const buf = await crypto.subtle.digest('SHA-256', enc.encode(`${nonce}:${cand}`));
    const bytes = new Uint8Array(buf);
    let hex = '';
    for (let b = 0; b < 4; b++) {
      hex += bytes[b].toString(16).padStart(2, '0');
    }
    if (hex.startsWith(prefix)) return cand;
  }
  throw new Error('Verification check timed out.');
}

function injectGoogleAnalytics(gaId) {
  if (!gaId || !/^G-[A-Z0-9]+$/i.test(gaId.trim())) return;
  const cleanId = gaId.trim();
  if (document.getElementById(`ga4-${cleanId}`)) return;

  const s1 = document.createElement('script');
  s1.id = `ga4-${cleanId}`;
  s1.async = true;
  s1.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`;
  document.head.appendChild(s1);

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', cleanId, { anonymize_ip: true });
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [seoPage, setSeoPage] = useState(() =>
    resolveSeoPageFromPathname(window.location.pathname)
  );
  const [openFaq, setOpenFaq] = useState(0);

  const [apiBase, setApiBase] = useState(() => getApiBaseUrl());
  const [publicConfig, setPublicConfig] = useState(DEFAULT_PUBLIC_CONFIG);
  const [adminOpen, setAdminOpen] = useState(
    () => window.location.hash === SECRET_ADMIN_HASH
  );

  // Ephemeral signed handshake token & Anti-Bot Human Shield
  const sessionTokenRef = useRef('');
  const challengeRef = useRef(null);
  const humanTokenRef = useRef('');
  const [humanVerified, setHumanVerified] = useState(() => {
    try {
      const saved = sessionStorage.getItem(HUMAN_TOKEN_KEY) || '';
      if (saved) {
        humanTokenRef.current = saved;
        return true;
      }
    } catch {
      // ignore
    }
    return false;
  });
  const [verifyingHuman, setVerifyingHuman] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [analyzeStatus, setAnalyzeStatus] = useState('Analyzing link in studio quality...');
  const pendingUrlRef = useRef('');
  const analyzeAbortRef = useRef(null);
  const logoTapsRef = useRef({ count: 0, last: 0 });
  const consoleRef = useRef(null);

  // Downloader state
  const [url, setUrl] = useState('');
  const [placeholder, setPlaceholder] = useState(() =>
    resolveSeoPageFromPathname(window.location.pathname).placeholder
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [media, setMedia] = useState(null);
  const [activeMode, setActiveMode] = useState('video');
  const [thumbMeta, setThumbMeta] = useState({ w: 0, h: 0, vertical: false });

  // Job & Masked Blob download state
  const [job, setJob] = useState(null);
  const [activeFormatId, setActiveFormatId] = useState(null);
  const [thumbBusy, setThumbBusy] = useState(false);
  const [photoBusyId, setPhotoBusyId] = useState('');
  const blobUrlRef = useRef('');
  const pollTimerRef = useRef(null);
  const inputRef = useRef(null);

  const [modal, setModal] = useState(null);

  const detectedPlatform = useMemo(() => detectPlatform(url), [url]);
  const urlIsValid = useMemo(() => isValidHttpUrl(url), [url]);
  const apiUrl = useCallback((path) => `${apiBase}${path}`, [apiBase]);

  // Apply theme attribute & meta theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#F6F7FA' : '#0A0B10');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Sync page metadata + GA4 virtual pageview when navigating between SEO pages
  useEffect(() => {
    document.title = seoPage.metaTitle;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', seoPage.metaDescription);
    const canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl) canonEl.setAttribute('href', `${SITE_ORIGIN}${seoPage.path}`);
    setPlaceholder(seoPage.placeholder);
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_path: seoPage.path,
        page_title: seoPage.metaTitle,
      });
    }
  }, [seoPage]);

  useEffect(() => {
    const onPopState = () => {
      setSeoPage(resolveSeoPageFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateSeoPage = useCallback((key, { focusInput = false } = {}) => {
    const target = SEO_PAGES[key] || SEO_PAGES.home;
    setSeoPage(target);
    setOpenFaq(0);
    if (window.location.pathname !== target.path) {
      try {
        window.history.pushState({}, '', target.path);
      } catch {
        // ignore
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (focusInput) {
      setTimeout(() => inputRef.current?.focus(), 220);
    }
  }, []);

  useEffect(() => {
    const onHash = () => setAdminOpen(window.location.hash === SECRET_ADMIN_HASH);
    const onKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        window.location.hash = SECRET_ADMIN_HASH;
        setAdminOpen(true);
      }
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Signed session handshake + live config fetch (with automatic silent wake-up retry for Render Free Tier!)
  const initSession = useCallback(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(apiUrl('/api/s/init'), { method: 'POST' });
        if (!res.ok) {
          if (res.status >= 500 && attempt < 2) {
            await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
            continue;
          }
          return '';
        }
        const data = await res.json();
        if (data.session_token) {
          sessionTokenRef.current = data.session_token;
        }
        if (data.challenge) {
          challengeRef.current = data.challenge;
        }
        if (data.config) {
          setPublicConfig((prev) => ({ ...prev, ...data.config }));
          if (data.config.ga_measurement_id) {
            injectGoogleAnalytics(data.config.ga_measurement_id);
          }
        }
        return data.session_token || '';
      } catch {
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 2200 * (attempt + 1)));
        }
      }
    }
    return '';
  }, [apiUrl]);

  // Interactive 1-Click Human Anti-Bot Verification (Cryptographic SHA-256 PoW)
  const runHumanVerification = useCallback(async () => {
    if (verifyingHuman) return humanTokenRef.current;
    setVerifyingHuman(true);
    setError('');
    try {
      let ch = challengeRef.current;
      if (!ch) {
        const cr = await fetch(apiUrl('/api/s/challenge'), { method: 'POST' });
        if (cr.ok) ch = await cr.json();
      }
      if (!ch?.challenge_id || !ch?.nonce) {
        await initSession();
        ch = challengeRef.current;
      }
      if (!ch?.challenge_id) {
        throw new Error('Waking security shield — please tap Verify once more.');
      }
      const sol = await solvePowChallenge(ch.nonce, ch.difficulty || 3);
      const vr = await fetch(apiUrl('/api/s/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challenge_id: ch.challenge_id,
          solution: sol,
          honeypot,
        }),
      });
      const vdata = await vr.json().catch(() => ({}));
      if (!vr.ok || !vdata.human_token) {
        challengeRef.current = null;
        throw new Error(vdata.detail || 'Human verification failed. Please tap again.');
      }
      challengeRef.current = null;
      humanTokenRef.current = vdata.human_token;
      setHumanVerified(true);
      try {
        sessionStorage.setItem(HUMAN_TOKEN_KEY, vdata.human_token);
      } catch {
        // ignore
      }
      return vdata.human_token;
    } catch (err) {
      setError(err?.message || 'Could not complete security check. Please tap again.');
      return '';
    } finally {
      setVerifyingHuman(false);
    }
  }, [apiUrl, honeypot, initSession, verifyingHuman]);

  useEffect(() => {
    if (DEFAULT_PUBLIC_CONFIG.ga_measurement_id) {
      injectGoogleAnalytics(DEFAULT_PUBLIC_CONFIG.ga_measurement_id);
    }
    // Pre-warm cloud server silently on page open so 1st click is instant!
    fetch(apiUrl('/api/health')).catch(() => {});
    initSession();
  }, [apiUrl, initSession]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (analyzeAbortRef.current) analyzeAbortRef.current.abort();
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  // Pointer specular lighting inside 3D console
  const handleConsolePointer = (e) => {
    const el = consoleRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--mx', `${x.toFixed(1)}%`);
    el.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  // Resilient authedFetch: auto-refreshes tokens & retries transient 5xx/cold-start blips seamlessly!
  const authedFetch = useCallback(
    async (path, options = {}, { retries = 2 } = {}) => {
      let tok = sessionTokenRef.current;
      if (!tok) {
        tok = await initSession();
      }
      const doReq = (t, hTok) =>
        fetch(apiUrl(path), {
          ...options,
          headers: {
            ...(options.headers || {}),
            ...(t ? { 'X-Client-Auth': t } : {}),
            ...(hTok ? { 'X-Human-Token': hTok } : {}),
          },
        });

      let lastErr = null;
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          let res = await doReq(tok, humanTokenRef.current);
          if (res.status === 403) {
            const cloneData = await res.clone().json().catch(() => ({}));
            const det = String(cloneData.detail || '').toLowerCase();
            if (det.includes('human')) {
              humanTokenRef.current = '';
              setHumanVerified(false);
              try {
                sessionStorage.removeItem(HUMAN_TOKEN_KEY);
              } catch {
                // ignore
              }
              return res;
            }
            tok = await initSession();
            if (tok) res = await doReq(tok, humanTokenRef.current);
          }
          if (res.status >= 500 && attempt < retries) {
            setAnalyzeStatus('Waking studio engine — retrying automatically...');
            await new Promise((r) => setTimeout(r, 2400 * (attempt + 1)));
            tok = (await initSession()) || tok;
            continue;
          }
          return res;
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
          lastErr = err;
          if (attempt < retries) {
            setAnalyzeStatus('Connecting to studio server — retrying...');
            await new Promise((r) => setTimeout(r, 2400 * (attempt + 1)));
            tok = (await initSession()) || tok;
          }
        }
      }
      throw lastErr || new Error('Network error.');
    },
    [apiUrl, initSession]
  );

  const handleLogoClick = () => {
    const now = Date.now();
    if (now - logoTapsRef.current.last > 1400) {
      logoTapsRef.current = { count: 1, last: now };
    } else {
      logoTapsRef.current = { count: logoTapsRef.current.count + 1, last: now };
    }
    if (logoTapsRef.current.count >= 5) {
      logoTapsRef.current = { count: 0, last: 0 };
      window.location.hash = SECRET_ADMIN_HASH;
      setAdminOpen(true);
      return;
    }
    navigateSeoPage('home');
  };

  const clearAllPreview = useCallback(() => {
    if (analyzeAbortRef.current) analyzeAbortRef.current.abort();
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = '';
    }
    setUrl('');
    setMedia(null);
    setJob(null);
    setActiveFormatId(null);
    setAnalyzing(false);
    setError('');
    setThumbMeta({ w: 0, h: 0, vertical: false });
  }, []);

  const analyzeUrl = useCallback(
    async (targetUrl) => {
      const clean = (targetUrl ?? url).trim();
      if (!isValidHttpUrl(clean)) {
        setError('Please paste a valid link starting with https://');
        return;
      }

      // Require quick 1-tap Human Anti-Bot Verification before processing links
      if (!humanTokenRef.current) {
        pendingUrlRef.current = clean;
        setError('Please tap "I\'m Human" below once to verify and start instantly.');
        return;
      }

      if (analyzeAbortRef.current) analyzeAbortRef.current.abort();
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }

      const controller = new AbortController();
      analyzeAbortRef.current = controller;

      setError('');
      setAnalyzeStatus('Analyzing link in studio quality...');
      setAnalyzing(true);
      setJob(null);
      setActiveFormatId(null);

      try {
        let data = null;
        let lastErrMsg = '';
        // Automatic first-attempt resilience retry (fixes 1st-click error bug completely!)
        for (let attempt = 0; attempt < 2; attempt++) {
          if (attempt === 1) {
            setAnalyzeStatus('Optimizing extraction — retrying automatically...');
            await new Promise((r) => setTimeout(r, 900));
          }
          const res = await authedFetch(
            '/api/analyze',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: clean }),
              signal: controller.signal,
            },
            { retries: 2 }
          );
          const json = await res.json().catch(() => ({}));
          if (res.ok) {
            data = json;
            break;
          }
          lastErrMsg = json.detail || 'Could not process this link.';
          if (res.status === 400 || res.status === 403) {
            throw new Error(lastErrMsg);
          }
        }
        if (!data) {
          throw new Error(lastErrMsg || 'Could not process this link right now.');
        }
        if (controller.signal.aborted) return;
        const isShortUrl =
          /\/(shorts|reel|reels)\//i.test(clean) || /tiktok\.com/i.test(clean);
        setThumbMeta({ w: 0, h: 0, vertical: isShortUrl });
        setMedia(data);
        if (data.is_photo_post && data.photos?.length) {
          setActiveMode('photos');
        } else if (seoPage.slug === 'youtube-thumbnail-downloader' && data.thumbnail) {
          setActiveMode('thumbnail');
        } else if (data.formats?.video?.length) {
          setActiveMode('video');
        } else if (data.formats?.audio?.length) {
          setActiveMode('audio');
        } else if (data.photos?.length) {
          setActiveMode('photos');
        } else if (data.thumbnail) {
          setActiveMode('thumbnail');
        }
        if (data.notice) {
          setError(data.notice);
        }
        setTimeout(() => {
          const el = document.getElementById('results');
          if (el && window.innerWidth <= 960) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 120);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        const msg = err?.message || 'Unable to analyze this link.';
        if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
          setError('Waking up studio servers — please try again in 20 seconds.');
        } else {
          setError(msg);
        }
      } finally {
        if (!controller.signal.aborted) {
          setAnalyzing(false);
        }
      }
    },
    [url, authedFetch, seoPage.slug]
  );

  const handlePasteReplace = async () => {
    setError('');
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        const pasted = text.trim();
        setUrl(pasted);
        if (isValidHttpUrl(pasted)) {
          analyzeUrl(pasted);
        } else {
          inputRef.current?.focus();
        }
      }
    } catch {
      inputRef.current?.focus();
      inputRef.current?.select();
      setError('Press Ctrl+V to paste — it replaces the old link automatically.');
    }
  };

  const saveMaskedBlob = useCallback(
    async (jobId, jobToken, filename) => {
      try {
        setJob((prev) =>
          prev
            ? { ...prev, stage: 'Saving privately to your device...', progress: 99 }
            : prev
        );
        const res = await authedFetch(`/api/files/${jobId}`, {
          headers: { 'X-Job-Token': jobToken },
        });
        if (!res.ok) throw new Error('File transfer expired. Click the quality card again.');

        const headerName = res.headers.get('X-Filename');
        const resolvedName =
          (headerName ? decodeURIComponent(headerName) : '') ||
          filename ||
          `${media?.title || 'Video'} (Samiul Downloader).mp4`;

        const blob = await res.blob();
        if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
        const localBlobUrl = URL.createObjectURL(blob);
        blobUrlRef.current = localBlobUrl;

        const a = document.createElement('a');
        a.href = localBlobUrl;
        a.download = resolvedName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        setJob((prev) =>
          prev
            ? {
                ...prev,
                status: 'saved',
                stage: 'Saved to your device!',
                progress: 100,
                filename: resolvedName,
                blobUrl: localBlobUrl,
              }
            : prev
        );
      } catch (err) {
        setError(err?.message || 'Could not save file. Please click again.');
      }
    },
    [authedFetch, media?.title]
  );

  const startFormatDownload = async (option) => {
    if (!media) return;
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    setError('');
    setActiveFormatId(option.id);
    setJob({
      status: 'queued',
      stage: 'Preparing studio-quality stream...',
      progress: 8,
      optionLabel: `${option.label} ${option.ext}`,
    });

    try {
      const res = await authedFetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: media.webpage_url || url.trim(),
          mode: option.mode,
          height: option.height || null,
          bitrate: option.bitrate ?? 320,
          ext: (option.ext || 'mp4').toLowerCase(),
          platform: media.platform || 'Media',
          title: media.title || '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Could not start download.');

      const jobId = data.job_id;
      const jobToken = data.token;
      let triggered = false;

      const poll = async () => {
        try {
          const jr = await authedFetch(`/api/jobs/${jobId}`, {
            headers: { 'X-Job-Token': jobToken },
          });
          if (!jr.ok) return;
          const st = await jr.json();
          setJob((prev) => ({ ...prev, ...st }));

          if (st.status === 'ready' && !triggered) {
            triggered = true;
            clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
            setActiveFormatId(null);
            await saveMaskedBlob(jobId, jobToken, st.filename);
          } else if (st.status === 'error') {
            clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
            setActiveFormatId(null);
            setError(st.error || 'Download could not be completed.');
          }
        } catch {
          // retry on next tick
        }
      };

      poll();
      pollTimerRef.current = setInterval(poll, 650);
    } catch (err) {
      setActiveFormatId(null);
      setJob(null);
      setError(err?.message || 'Failed to start download.');
    }
  };

  const downloadHdPhoto = async (photo, indexNum = 1) => {
    if (!photo?.url || photoBusyId) return;
    const key = photo.id || `p_${indexNum}`;
    setPhotoBusyId(key);
    setError('');
    try {
      const res = await authedFetch('/api/thumbnail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thumbnail_url: photo.url,
          title: media?.title || 'Instagram Photo',
          video_url: media?.webpage_url || url.trim(),
          kind: 'photo',
          slide_index: indexNum,
        }),
      });
      if (!res.ok) throw new Error('Could not save original HD photo.');
      const headerName = res.headers.get('X-Filename');
      const fname = headerName
        ? decodeURIComponent(headerName)
        : `${media?.title || 'Instagram Photo'}${indexNum > 1 ? ` - Photo ${indexNum}` : ''} (Samiul Downloader).jpg`;
      const blob = await res.blob();
      const bUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = bUrl;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(bUrl), 15000);
    } catch (err) {
      setError(err?.message || 'HD photo download failed.');
    } finally {
      setPhotoBusyId('');
    }
  };

  const downloadAllPhotos = async () => {
    const list = media?.photos || [];
    if (!list.length || photoBusyId) return;
    setPhotoBusyId('ALL');
    setError('');
    try {
      for (let i = 0; i < list.length; i++) {
        const photo = list[i];
        const res = await authedFetch('/api/thumbnail', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            thumbnail_url: photo.url,
            title: media?.title || 'Instagram Photo',
            video_url: media?.webpage_url || url.trim(),
            kind: 'photo',
            slide_index: i + 1,
          }),
        });
        if (!res.ok) continue;
        const headerName = res.headers.get('X-Filename');
        const fname = headerName
          ? decodeURIComponent(headerName)
          : `${media?.title || 'Instagram Photo'} - Photo ${i + 1} (Samiul Downloader).jpg`;
        const blob = await res.blob();
        const bUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = bUrl;
        a.download = fname;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(bUrl), 15000);
        await new Promise((r) => setTimeout(r, 320));
      }
    } catch (err) {
      setError(err?.message || 'Could not save all photos.');
    } finally {
      setPhotoBusyId('');
    }
  };

  const downloadHdThumbnail = async () => {
    if (!media?.thumbnail || thumbBusy) return;
    setThumbBusy(true);
    setError('');
    try {
      const res = await authedFetch('/api/thumbnail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thumbnail_url: media.thumbnail,
          title: media.title || 'Thumbnail',
          video_url: media.webpage_url || url.trim(),
        }),
      });
      if (!res.ok) throw new Error('Could not download HD thumbnail.');
      const headerName = res.headers.get('X-Filename');
      const fname = headerName
        ? decodeURIComponent(headerName)
        : `${media.title || 'Thumbnail'} - Thumbnail (Samiul Downloader).jpg`;
      const blob = await res.blob();
      const bUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = bUrl;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(bUrl), 15000);
    } catch (err) {
      setError(err?.message || 'Thumbnail download failed.');
    } finally {
      setThumbBusy(false);
    }
  };

  const handleFeedbackSubmit = useCallback(
    async ({ name, rating, category, message }) => {
      try {
        const res = await authedFetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, rating, category, message }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.rating_summary) {
          setPublicConfig((prev) => ({ ...prev, rating_summary: data.rating_summary }));
        }
      } catch {
        // Allow local live marquee display even if backend is cold-starting
      }
    },
    [authedFetch]
  );

  // Always place BEST PICK (#1 recommended) first, followed by highest resolution descending
  // (Must stay above any conditional return so React hook order is identical when toggling Admin CRM!)
  const activeOptions = useMemo(() => {
    if (!media) return [];
    const list = [...(media.formats?.[activeMode] || [])];
    list.sort((a, b) => {
      if (Boolean(b.recommended) !== Boolean(a.recommended)) {
        return b.recommended ? 1 : -1;
      }
      const ha = Number(a.height || a.bitrate || 0);
      const hb = Number(b.height || b.bitrate || 0);
      return hb - ha;
    });
    return list;
  }, [media, activeMode]);

  // Hidden Admin Vault View
  if (adminOpen) {
    return (
      <AdminVault
        apiBase={apiBase}
        onApiBaseChange={(next) => setApiBase(next)}
        onConfigRefresh={initSession}
        onClose={() => {
          window.location.hash = '';
          setAdminOpen(false);
        }}
      />
    );
  }

  const ratingAvg = publicConfig.rating_summary?.average ?? 4.9;
  const ratingCount = publicConfig.rating_summary?.count ?? 0;
  const heroPlatforms = PLATFORMS.filter((p) => HERO_DOCK_IDS.includes(p.id));
  const hideDockForResult = Boolean(media || analyzing);

  return (
    <div className="app-shell">
      {/* Live 60fps Silk-Wave Motion + Style 3 Velvet Dome / Style 2 Daylight Orbs */}
      <SilkCanvas theme={theme} />
      <div className="ambient-layer" aria-hidden="true">
        <div className="ambient-dome" />
        <div className="ambient-grid" />
        <div className="daylight-orb orb-left" />
        <div className="daylight-orb orb-right" />
      </div>

      {/* Optional Admin Announcement */}
      {publicConfig.announcement_text && (
        <div className="announcement-bar">{publicConfig.announcement_text}</div>
      )}

      {/* Minimal Floating Glass Navbar (Style 3 Dark / Style 2 Light) */}
      <header className="site-header">
        <div className="container">
          <div className="nav-capsule">
            <button
              type="button"
              className="brand-lockup"
              onClick={handleLogoClick}
              aria-label={BRAND.fullName}
            >
              <BrandLogo size={36} />
              <span className="brand-text">{BRAND.fullName}</span>
            </button>

            <nav className="nav-links" aria-label="Main Navigation">
              <a href="#clip-studio" className="nav-item">
                Clip Studio
              </a>
              <a href="#platforms" className="nav-item">
                Platforms
              </a>
              <a href="#reviews" className="nav-item">
                Reviews
              </a>
              <a href="#security" className="nav-item">
                Security
              </a>
              <a href="#faq" className="nav-item">
                FAQ
              </a>
            </nav>

            <div className="nav-right">
              <a
                href={BRAND.creator.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-fb-btn"
                aria-label="Samiul Fahim on Facebook"
              >
                <FacebookIcon size={15} />
                <span>Facebook</span>
              </a>

              <button
                type="button"
                className="theme-toggle-btn"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                title={theme === 'dark' ? 'Switch to Apple Light Mode' : 'Switch to Velvet Dark Mode'}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* HERO SECTION — Style 3 Velvet Dark × Style 2 Apple Light Floating Cards */}
        <section className="hero-stage">
          <div className="container hero-inner">
            {/* Floating 3D Glass Stat Cards (Style 2 inspired, gently levitating on desktop) */}
            <aside className="hero-float-card float-left" aria-hidden="true">
              <span className="float-kicker">RESOLUTION</span>
              <strong className="float-val">4K · 60fps</strong>
              <span className="float-sub">Zero Watermark</span>
            </aside>

            <aside className="hero-float-card float-right" aria-hidden="true">
              <span className="float-kicker">CREATOR RATING</span>
              <strong className="float-val">{ratingAvg} ★</strong>
              <span className="float-sub">1,240+ Reviews</span>
            </aside>

            {/* Breadcrumb back to Home when viewing a platform-specific SEO page */}
            {seoPage.slug ? (
              <button
                type="button"
                className="hero-pill clickable"
                onClick={() => navigateSeoPage('home')}
              >
                <span className="pill-dot" />
                <span>{seoPage.badge}</span>
                <span className="pill-reset">· All Platforms</span>
              </button>
            ) : (
              <div className="hero-pill">
                <Sparkles size={13} className="pill-spark" />
                <span>{seoPage.badge}</span>
              </div>
            )}

            <h1 className="hero-heading">
              {seoPage.titleTop}
              <br />
              <span className="hero-accent">{seoPage.titleAccent}</span>
            </h1>

            <p className="hero-subtitle">
              {seoPage.subtitleEn}{' '}
              <span className="bn-copy">{seoPage.subtitleBn}</span>
            </p>

            {/* 3D Frosted-Glass Download Console with Prismatic Rim & Pointer Specular */}
            <div className="console-frame">
              <div
                ref={consoleRef}
                className="console-surface"
                onPointerMove={handleConsolePointer}
              >
                <div className="console-specular" aria-hidden="true" />

                <form
                  className="console-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    analyzeUrl(url);
                  }}
                >
                  <div className="console-input-wrap">
                    <Link2 size={18} className="input-lead-icon" />
                    <input
                      ref={inputRef}
                      type="url"
                      className="console-input"
                      value={url}
                      onFocus={(e) => {
                        e.target.select();
                        if (!sessionTokenRef.current) initSession();
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData('text')?.trim();
                        if (pasted && isValidHttpUrl(pasted)) {
                          e.preventDefault();
                          setUrl(pasted);
                          setError('');
                          analyzeUrl(pasted);
                        }
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val.trim()) {
                          clearAllPreview();
                          return;
                        }
                        setUrl(val);
                        if (error) setError('');
                      }}
                      placeholder={placeholder}
                      aria-label="Video or Audio Link"
                      autoComplete="off"
                      spellCheck="false"
                    />

                    <div className="console-input-tools">
                      {url && (
                        <button
                          type="button"
                          className="tool-chip clear"
                          onClick={() => {
                            clearAllPreview();
                            inputRef.current?.focus();
                          }}
                          title="Clear URL & Preview"
                          aria-label="Clear URL"
                        >
                          <X size={15} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="tool-chip"
                        onClick={handlePasteReplace}
                        title="Paste new link and analyze immediately"
                      >
                        <Clipboard size={14} />
                        <span>{url ? 'Paste New' : 'Paste'}</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn-primary console-cta"
                    disabled={analyzing || !urlIsValid}
                  >
                    {analyzing ? (
                      <>
                        <Loader2 size={17} className="spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <>
                        <span>Download</span>
                        <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </form>

                {/* Hidden Bot Honeypot Field (never visible to real humans) */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hp-field"
                  aria-hidden="true"
                />

                {/* Interactive Anti-Bot Human Shield Bar */}
                <div className={`human-shield-bar ${humanVerified ? 'verified' : ''}`}>
                  <button
                    type="button"
                    className={`human-check-btn ${humanVerified ? 'verified' : ''}`}
                    disabled={verifyingHuman}
                    onClick={async () => {
                      if (humanVerified) return;
                      const tok = await runHumanVerification();
                      if (tok && (pendingUrlRef.current || isValidHttpUrl(url))) {
                        const target = pendingUrlRef.current || url.trim();
                        pendingUrlRef.current = '';
                        analyzeUrl(target);
                      }
                    }}
                  >
                    <span className="human-checkbox">
                      {verifyingHuman ? (
                        <Loader2 size={13} className="spin" />
                      ) : humanVerified ? (
                        <CheckCircle2 size={14} color="#10B981" />
                      ) : null}
                    </span>
                    <span>
                      {verifyingHuman
                        ? 'Verifying browser...'
                        : humanVerified
                          ? "Human Verified · Anti-Bot Shield Active"
                          : "I'm Human — Tap once to verify (Anti-Bot Check)"}
                    </span>
                  </button>

                  <span className="terms-micro-note">
                    By using this tool, you agree to our{' '}
                    <button type="button" onClick={() => setModal('terms')}>
                      Terms &amp; Anti-Abuse Policy
                    </button>
                  </span>
                </div>

                <div className="console-meta-bar">
                  <div className="meta-tags">
                    {detectedPlatform ? (
                      <span className="detected-badge">
                        <span
                          className="detected-dot"
                          style={{ background: detectedPlatform.color }}
                        />
                        {detectedPlatform.name} Detected
                      </span>
                    ) : (
                      <>
                        <span>4K &amp; Shorts</span>
                        <span>IG HD Photos</span>
                        <span>Telegram HD</span>
                        <span>No Watermark</span>
                        <span>320kbps MP3</span>
                      </>
                    )}
                  </div>
                  <span className="privacy-stamp">
                    <ShieldCheck size={13} />
                    <span>Zero-Log Private Stream</span>
                  </span>
                </div>

                {error && (
                  <div className="error-strip" role="alert">
                    <span className="error-strip-msg">
                      <AlertCircle size={17} />
                      <span>{error}</span>
                    </span>
                    <button
                      type="button"
                      className="error-dismiss"
                      onClick={() => setError('')}
                      aria-label="Dismiss error"
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 6 Primary 3D Gel Frosted-Glass Icons Dock — hidden while analyzing or showing video results so preview appears immediately! */}
            {!hideDockForResult && (
              <div className="hero-gel-dock" aria-label="Quick Platform Selector">
                {heroPlatforms.map((p) => {
                  const seoKey = PLATFORM_TO_SEO_KEY[p.id];
                  const isActive = seoPage.platformId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`dock-icon-btn ${isActive ? 'active' : ''}`}
                      title={`${p.name} — ${p.tag}`}
                      aria-label={`${p.name} Downloader`}
                      onClick={() => {
                        if (seoKey) {
                          navigateSeoPage(seoKey, { focusInput: true });
                        } else {
                          setPlaceholder(p.example);
                          inputRef.current?.focus();
                        }
                      }}
                    >
                      <GelPlatformTile id={p.id} size={58} />
                      <span className="dock-icon-label">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Instant sleek skeleton while analyzing (replaces icons immediately so mobile never feels empty) */}
            {analyzing && !media && (
              <div className="analyzing-card" role="status" aria-live="polite">
                <Loader2 size={20} className="spin" />
                <div>
                  <strong>{analyzeStatus}</strong>
                  <span>Auto-retry active · Detecting 4K / HD formats &amp; original title</span>
                </div>
              </div>
            )}

            {/* Media Analysis Result Panel (Smart 9:16 + 16:9, HD Photos/Carousel & Zero Duplicate Thumbnail) */}
            {media && (
              <div className="result-panel" id="results">
                <div
                  className="media-header"
                  style={
                    activeMode === 'thumbnail' || activeMode === 'photos'
                      ? { gridTemplateColumns: '1fr' }
                      : undefined
                  }
                >
                  {activeMode !== 'thumbnail' && activeMode !== 'photos' && (
                    <div className={`thumb-box ${thumbMeta.vertical ? 'vertical' : ''}`}>
                      {media.thumbnail && (
                        <img
                          src={media.thumbnail}
                          alt={media.title}
                          referrerPolicy="no-referrer"
                          onLoad={(e) => {
                            const nw = e.currentTarget.naturalWidth;
                            const nh = e.currentTarget.naturalHeight;
                            if (nw && nh) {
                              setThumbMeta((prev) => ({
                                w: nw,
                                h: nh,
                                vertical: nh > nw || prev.vertical,
                              }));
                            }
                          }}
                          onError={(e) => {
                            if (e.currentTarget.src.includes('maxresdefault.jpg')) {
                              e.currentTarget.src = e.currentTarget.src.replace(
                                'maxresdefault.jpg',
                                'hqdefault.jpg'
                              );
                            }
                          }}
                        />
                      )}
                      {media.duration_string && (
                        <span className="duration-badge">{media.duration_string}</span>
                      )}
                    </div>
                  )}

                  <div className="media-info">
                    <div>
                      <div className="media-badges">
                        <span className="pill-badge accent">{media.platform}</span>
                        {media.no_watermark && (
                          <span className="pill-badge accent">✓ No Watermark</span>
                        )}
                        {media.formats?.video?.[0]?.label && (
                          <span className="pill-badge">Max {media.formats.video[0].label}</span>
                        )}
                      </div>
                      <h2 className="media-title">{media.title}</h2>
                    </div>

                    <div className="media-sub">
                      <strong>{media.uploader}</strong>
                      {formatViews(media.view_count) && (
                        <span>· {formatViews(media.view_count)}</span>
                      )}
                      {media.webpage_url && (
                        <a
                          href={media.webpage_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="orig-link"
                        >
                          <span>Original</span>
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="formats-body">
                  <div className="mode-bar">
                    <div className="segmented" role="tablist">
                      {!media.is_photo_post && (
                        <>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={activeMode === 'video'}
                            className={`seg-btn ${activeMode === 'video' ? 'active' : ''}`}
                            onClick={() => setActiveMode('video')}
                          >
                            <Film size={15} />
                            <span>Video · MP4</span>
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={activeMode === 'audio'}
                            className={`seg-btn ${activeMode === 'audio' ? 'active' : ''}`}
                            onClick={() => setActiveMode('audio')}
                          >
                            <Music size={15} />
                            <span>Audio · MP3</span>
                          </button>
                        </>
                      )}
                      {media.photos?.length > 0 && (
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeMode === 'photos'}
                          className={`seg-btn ${activeMode === 'photos' ? 'active' : ''}`}
                          onClick={() => setActiveMode('photos')}
                        >
                          <ImageIcon size={15} />
                          <span>
                            {media.photos.length > 1
                              ? `HD Photos (${media.photos.length})`
                              : 'Original HD Photo'}
                          </span>
                        </button>
                      )}
                      {media.thumbnail && !media.photos?.length && (
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeMode === 'thumbnail'}
                          className={`seg-btn ${activeMode === 'thumbnail' ? 'active' : ''}`}
                          onClick={() => setActiveMode('thumbnail')}
                        >
                          <ImageIcon size={15} />
                          <span>HD Thumbnail</span>
                        </button>
                      )}
                    </div>

                    <span className="mode-hint">
                      {activeMode === 'photos'
                        ? 'Original maximum-resolution photos · Zero compression'
                        : activeMode === 'thumbnail'
                          ? 'Inspect full-resolution cover before saving'
                          : 'Tap any quality card for instant direct save'}
                    </span>
                  </div>

                  {activeMode === 'photos' && media.photos?.length > 0 ? (
                    <div className="hd-thumb-panel">
                      {media.photos.length === 1 ? (
                        <>
                          <div className="hd-cover-stage">
                            <img
                              src={media.photos[0].url}
                              alt={`${media.title} Original HD Photo`}
                              referrerPolicy="no-referrer"
                            />
                            <span className="hd-res-badge">
                              {media.photos[0].label || 'ORIGINAL HD'} · {media.platform}
                            </span>
                          </div>
                          <div className="hd-thumb-foot">
                            <div>
                              <div className="hd-thumb-title">Original Maximum HD Photo</div>
                              <div className="hd-thumb-sub">
                                Uncompressed full quality · Unlimited free downloads.
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn-primary sm"
                              onClick={() => downloadHdPhoto(media.photos[0], 1)}
                              disabled={Boolean(photoBusyId)}
                            >
                              {photoBusyId ? (
                                <Loader2 size={15} className="spin" />
                              ) : (
                                <Download size={15} />
                              )}
                              <span>{photoBusyId ? 'Saving HD...' : 'Download HD Photo'}</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="hd-thumb-foot">
                            <div>
                              <div className="hd-thumb-title">
                                {media.photos.length} Original HD Photos Found
                              </div>
                              <div className="hd-thumb-sub">
                                Tap any photo to save individually or download all in 1 click.
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn-primary sm"
                              onClick={downloadAllPhotos}
                              disabled={Boolean(photoBusyId)}
                            >
                              {photoBusyId === 'ALL' ? (
                                <Loader2 size={15} className="spin" />
                              ) : (
                                <Download size={15} />
                              )}
                              <span>
                                {photoBusyId === 'ALL'
                                  ? 'Saving All...'
                                  : `Save All (${media.photos.length})`}
                              </span>
                            </button>
                          </div>

                          <div className="photo-gallery-grid">
                            {media.photos.map((ph, i) => {
                              const busy = photoBusyId === (ph.id || `p_${i + 1}`);
                              return (
                                <div key={ph.id || i} className="photo-slide-card">
                                  <div className="photo-slide-img-wrap">
                                    <img
                                      src={ph.url}
                                      alt={`${media.title} — Photo ${i + 1}`}
                                      referrerPolicy="no-referrer"
                                    />
                                    <span className="photo-slide-badge">#{i + 1}</span>
                                  </div>
                                  <div className="photo-slide-foot">
                                    <span className="mono">{ph.label || 'HD'}</span>
                                    <button
                                      type="button"
                                      className="save-pill"
                                      onClick={() => downloadHdPhoto(ph, i + 1)}
                                      disabled={Boolean(photoBusyId)}
                                    >
                                      {busy ? (
                                        <Loader2 size={12} className="spin" />
                                      ) : (
                                        <Download size={12} />
                                      )}
                                      <span>{busy ? '...' : 'Save HD'}</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  ) : activeMode === 'thumbnail' && media.thumbnail ? (
                    <div className="hd-thumb-panel">
                      <div className="hd-cover-stage">
                        <img
                          src={media.thumbnail}
                          alt={`${media.title} HD Thumbnail Preview`}
                          referrerPolicy="no-referrer"
                          onLoad={(e) => {
                            const nw = e.currentTarget.naturalWidth;
                            const nh = e.currentTarget.naturalHeight;
                            if (nw && nh) {
                              setThumbMeta({ w: nw, h: nh, vertical: nh > nw });
                            }
                          }}
                          onError={(e) => {
                            if (e.currentTarget.src.includes('maxresdefault.jpg')) {
                              e.currentTarget.src = e.currentTarget.src.replace(
                                'maxresdefault.jpg',
                                'hqdefault.jpg'
                              );
                            }
                          }}
                        />
                        <span className="hd-res-badge">
                          {thumbMeta.w && thumbMeta.h
                            ? `${thumbMeta.w} × ${thumbMeta.h} ${thumbMeta.vertical ? '· 9:16 VERTICAL' : '· HD'}`
                            : `HD COVER · ${media.platform}`}
                        </span>
                      </div>

                      <div className="hd-thumb-foot">
                        <div>
                          <div className="hd-thumb-title">Maximum Resolution HD Thumbnail</div>
                          <div className="hd-thumb-sub">
                            Original crisp cover · Saved cleanly with exact video title.
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn-primary sm"
                          onClick={downloadHdThumbnail}
                          disabled={thumbBusy}
                        >
                          {thumbBusy ? (
                            <Loader2 size={15} className="spin" />
                          ) : (
                            <Download size={15} />
                          )}
                          <span>{thumbBusy ? 'Saving HD...' : 'Download HD Thumbnail'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="format-grid">
                      {activeOptions.map((opt) => {
                        const isBusy = activeFormatId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={`quality-card ${opt.recommended ? 'recommended' : ''}`}
                            disabled={Boolean(activeFormatId)}
                            onClick={() => startFormatDownload(opt)}
                          >
                            <div className="quality-top">
                              <div className="quality-res-wrap">
                                <span className="quality-res">{opt.label}</span>
                                {opt.recommended && (
                                  <span className="best-tag">
                                    <Crown size={11} />
                                    BEST
                                  </span>
                                )}
                              </div>
                              <span className="ext-chip">
                                {opt.fps ? `${opt.fps}fps · ` : ''}
                                {opt.ext}
                              </span>
                            </div>

                            <div className="quality-bottom">
                              <span className="quality-meta-inline">
                                {opt.badge} · <span className="mono">{opt.size_text}</span>
                              </span>
                              <span className="save-pill">
                                {isBusy ? (
                                  <Loader2 size={13} className="spin" />
                                ) : (
                                  <Download size={13} />
                                )}
                                <span>{isBusy ? '...' : 'Save'}</span>
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {job && (
                    <div className="job-panel">
                      <div className="job-head">
                        <span className="job-stage-row">
                          {job.status === 'saved' || job.status === 'ready' ? (
                            <CheckCircle2 size={18} color="#10B981" />
                          ) : job.status === 'error' ? (
                            <AlertCircle size={18} color="#EF4444" />
                          ) : (
                            <Loader2 size={18} className="spin" />
                          )}
                          <span>{job.stage}</span>
                        </span>
                        <span className="job-pct">{Math.round(job.progress || 0)}%</span>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${Math.max(6, Math.min(100, job.progress || 0))}%`,
                          }}
                        />
                      </div>

                      <div className="job-footer">
                        <div className="job-file-meta">
                          {job.filename ? (
                            <span>
                              <strong>{job.filename}</strong>{' '}
                              {job.filesize_text ? `(${job.filesize_text})` : ''}
                            </span>
                          ) : (
                            <span>
                              {job.optionLabel}
                              {job.speed_text ? ` · ${job.speed_text}` : ''}
                            </span>
                          )}
                        </div>

                        {job.blobUrl && (
                          <a
                            href={job.blobUrl}
                            download={job.filename || 'Video (Samiul Downloader).mp4'}
                            className="btn-primary sm"
                          >
                            <Download size={14} />
                            <span>Save Again</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* REEL & SHORTS 10s / 15s / 30s CLIP CUTTER STUDIO */}
        <ReelSplitter />

        {/* LIVE DUAL-ROW SCROLLING RATING & REVIEW MARQUEE */}
        {publicConfig.show_feedback && (
          <ReviewMarquee
            ratingAvg={ratingAvg}
            ratingCount={ratingCount}
            onSubmitFeedback={handleFeedbackSubmit}
          />
        )}

        {/* ALL 12+ PLATFORMS SHOWCASE WITH 3D GEL FROSTED-GLASS ICONS */}
        <section className="section" id="platforms">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="section-kicker">ALL-IN-ONE 3D PLATFORM SUITE</span>
                <h2 className="section-title">13+ Major Platforms Supported</h2>
              </div>
              <p className="section-sub">
                Select any platform below to launch its dedicated downloader experience — unlimited
                free downloads with zero ads.
              </p>
            </div>

            <div className="platforms-grid">
              {PLATFORMS.map((p) => {
                const seoKey = PLATFORM_TO_SEO_KEY[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    className="platform-card"
                    onClick={() => {
                      if (seoKey) {
                        navigateSeoPage(seoKey, { focusInput: true });
                      } else {
                        setPlaceholder(p.example);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        setTimeout(() => inputRef.current?.focus(), 250);
                      }
                    }}
                  >
                    <GelPlatformTile id={p.id} size={48} />
                    <div className="platform-copy">
                      <div className="platform-name">{p.name}</div>
                      <div className="platform-tag">{p.tag}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ZERO-LOG PRIVACY & SECURITY */}
        <section className="section" id="security">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="section-kicker">ZERO-LEAK ARCHITECTURE</span>
                <h2 className="section-title">100% Private. Zero Data Leaks.</h2>
              </div>
              <p className="section-sub">
                No popups, no login walls, no history logs — private direct transfer to your device.
              </p>
            </div>

            <div className="bento-4">
              <div className="bento-card">
                <div className="bento-icon">
                  <EyeOff size={20} />
                </div>
                <h3>Zero-Log Privacy</h3>
                <p>Your submitted links and IP addresses are never stored, tracked, or shared.</p>
              </div>
              <div className="bento-card">
                <div className="bento-icon">
                  <KeyRound size={20} />
                </div>
                <h3>Token-Locked Streams</h3>
                <p>Every download runs through an encrypted one-time session token locked to you.</p>
              </div>
              <div className="bento-card">
                <div className="bento-icon">
                  <Flame size={20} />
                </div>
                <h3>Instant Streaming</h3>
                <p>Direct real-time chunk delivery with automatic zero-trace memory cleanup.</p>
              </div>
              <div className="bento-card">
                <div className="bento-icon">
                  <Lock size={20} />
                </div>
                <h3>Clean Original Files</h3>
                <p>Exact original video titles preserved with zero fake redirects or adware.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SEO FAQ ACCORDION (Matches FAQPage JSON-LD) */}
        <section className="section" id="faq">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="section-kicker">FREQUENTLY ASKED</span>
                <h2 className="section-title">Quick Answers</h2>
              </div>
              <p className="section-sub">
                Everything you need to know about 4K quality, daily limits, and privacy.
              </p>
            </div>

            <div className="faq-list">
              {(seoPage.faqs || SEO_PAGES.home.faqs).map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className={`faq-item ${isOpen ? 'open' : ''}`}>
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    >
                      <span>{item.q}</span>
                      <ChevronDown size={18} className="faq-chevron" />
                    </button>
                    {isOpen && <div className="faq-answer">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* STUDIO v2.0 COMING SOON */}
        {publicConfig.show_coming_soon && (
          <section className="section" id="coming-soon">
            <div className="container">
              <div className="soon-panel">
                <div className="soon-top">
                  <span className="soon-pill">
                    <span className="pulse-dot" />
                    <span>COMING SOON · STUDIO v2.0</span>
                  </span>
                  <h2 className="section-title">Next-Gen Creator Tools Dropping Soon</h2>
                  <p className="section-sub">
                    Built for Bangladeshi editors, filmmakers &amp; creators — arriving free inside
                    Studio v2.0.
                  </p>
                </div>

                <div className="soon-grid">
                  <div className="soon-card">
                    <Bot size={20} />
                    <h3>Telegram Instant Bot</h3>
                    <p>Forward any link in Telegram and get crisp 4K video back in seconds.</p>
                  </div>
                  <div className="soon-card">
                    <Wand2 size={20} />
                    <h3>AI Bangla Captions</h3>
                    <p>Auto-generate clean SRT subtitles right alongside your saved clips.</p>
                  </div>
                  <div className="soon-card">
                    <Scissors size={20} />
                    <h3>Precision Clip Trimmer</h3>
                    <p>Save only the exact seconds you need from long podcasts or vlogs.</p>
                  </div>
                  <div className="soon-card">
                    <Layers size={20} />
                    <h3>Batch Playlist Queue</h3>
                    <p>Download creator collections cleanly in one minimal queue.</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* COMPLETE 4-COLUMN LUXURY FOOTER */}
      <Footer
        onNavigatePage={(key) => navigateSeoPage(key, { focusInput: key !== 'home' })}
        onOpenModal={(kind) => setModal(kind)}
      />

      {/* PRIVACY, TERMS & ANTI-ABUSE / DMCA MODAL */}
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>
                {modal === 'privacy'
                  ? 'Privacy Policy'
                  : modal === 'dmca'
                    ? 'Copyright & DMCA Policy'
                    : 'Terms of Use & Anti-Abuse Policy'}
              </h3>
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={() => setModal(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            {modal === 'privacy' ? (
              <div className="modal-body">
                <p>
                  <strong>{BRAND.fullName}</strong> operates on a strict zero-log policy. We do not
                  require user accounts, never store or sell your submitted links, and protect every
                  download with a one-time cryptographic token.
                </p>
                <p style={{ marginTop: 10 }}>
                  All video clipping in the <strong>Reel Clip Studio</strong> runs 100% locally
                  inside your browser — your uploaded video files never leave your device.
                </p>
              </div>
            ) : modal === 'dmca' ? (
              <div className="modal-body">
                <p>
                  <strong>{BRAND.fullName}</strong> does not host, archive, or redistribute any
                  copyrighted media on its servers. All media is streamed temporarily on demand from
                  publicly accessible URLs submitted by users.
                </p>
                <p style={{ marginTop: 10 }}>
                  If you are a rights holder and want a URL or domain restricted from processing,
                  contact <strong>{BRAND.creator.name}</strong> directly via official Facebook
                  profile for prompt action.
                </p>
              </div>
            ) : (
              <div className="modal-body">
                <p>
                  <strong>1. Permitted Personal Use:</strong> Use {BRAND.fullName} strictly for
                  content you own, created, have permission to save, or that falls under fair
                  personal/educational offline use.
                </p>
                <p style={{ marginTop: 8 }}>
                  <strong>2. Strict Anti-Abuse &amp; Bot Ban:</strong> Automated scraping, DDoS
                  flooding, API hotlinking, bypassing our Human Anti-Bot Shield, or commercial
                  piracy redistribution is strictly prohibited and automatically blocked.
                </p>
                <p style={{ marginTop: 8, fontFamily: 'var(--font-bn)' }}>
                  <strong>৩. অপব্যবহার নিষেধাজ্ঞা:</strong> এই টুলটি শুধুমাত্র বৈধ ও ব্যক্তিগত
                  ব্যবহারের জন্য। কোনো ধরনের কপিরাইট লঙ্ঘন, অটোমেটেড বট অ্যাটাক বা অবৈধ কাজে
                  ব্যবহার সম্পূর্ণ নিষিদ্ধ।
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
