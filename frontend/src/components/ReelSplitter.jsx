import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Play,
  Scissors,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';

const PRESET_SECONDS = [10, 15, 30, 60];

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function cleanBaseName(name) {
  return (name || 'Reel')
    .replace(/\.[^.]+$/, '')
    .replace(/[\\/*?:"<>|]+/g, ' ')
    .trim()
    .slice(0, 64);
}

/**
 * 100% Client-Side Reel & Shorts Clip Cutter (10s / 15s / 30s / 60s / Custom Range)
 * Zero server uploads — runs privately in the user's browser with 9:16 Vertical Reel Crop option!
 */
export default function ReelSplitter() {
  const [file, setFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [duration, setDuration] = useState(0);
  const [videoSize, setVideoSize] = useState({ w: 0, h: 0 });
  const [mode, setMode] = useState('auto'); // auto | custom
  const [clipLen, setClipLen] = useState(15);
  const [aspectMode, setAspectMode] = useState('vertical'); // vertical (9:16) | original
  const [customStart, setCustomStart] = useState(0);
  const [customEnd, setCustomEnd] = useState(15);

  const [exportingId, setExportingId] = useState('');
  const [exportPct, setExportPct] = useState(0);
  const [exportNote, setExportNote] = useState('');
  const [error, setError] = useState('');
  const [doneIds, setDoneIds] = useState({});

  const videoRef = useRef(null);
  const inputRef = useRef(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const handleSelectFile = (f) => {
    if (!f) return;
    if (!f.type.startsWith('video/')) {
      setError('Please choose a valid video file (MP4, MOV, WebM).');
      return;
    }
    setError('');
    setDoneIds({});
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const nextUrl = URL.createObjectURL(f);
    setFile(f);
    setVideoUrl(nextUrl);
    setDuration(0);
  };

  const resetVideo = () => {
    cancelRef.current = true;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setFile(null);
    setVideoUrl('');
    setDuration(0);
    setExportingId('');
    setExportPct(0);
    setExportNote('');
    setError('');
    setDoneIds({});
  };

  const autoClips = useMemo(() => {
    if (!duration || duration <= 0.5) return [];
    const step = Math.max(5, Number(clipLen) || 15);
    const list = [];
    let idx = 1;
    for (let s = 0; s < duration - 0.5 && idx <= 40; s += step) {
      const e = Math.min(duration, s + step);
      if (e - s < 1.5 && list.length > 0) break;
      list.push({
        id: `clip_${idx}`,
        index: idx,
        start: Number(s.toFixed(1)),
        end: Number(e.toFixed(1)),
        len: Math.round(e - s),
      });
      idx += 1;
    }
    return list;
  }, [duration, clipLen]);

  const previewSegment = (startSec) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(startSec, duration || 0));
    v.play().catch(() => {});
  };

  /**
   * Captures the exact [startSec, endSec] clip with optional crisp 9:16 Vertical Reel center-crop
   * and original audio track using Canvas + MediaRecorder (zero cloud upload!).
   */
  const exportClip = async (clip) => {
    if (!file || !videoUrl || exportingId) return;
    if (typeof MediaRecorder === 'undefined') {
      setError('Your browser does not support in-browser video clipping. Try Chrome or Edge.');
      return;
    }

    cancelRef.current = false;
    setError('');
    setExportingId(clip.id);
    setExportPct(4);
    setExportNote(`Recording Reel #${clip.index} (${fmtTime(clip.start)} – ${fmtTime(clip.end)})...`);

    const hiddenVid = document.createElement('video');
    hiddenVid.src = videoUrl;
    hiddenVid.crossOrigin = 'anonymous';
    hiddenVid.playsInline = true;
    hiddenVid.muted = false;
    hiddenVid.volume = 1;

    try {
      await new Promise((resolve, reject) => {
        hiddenVid.onloadedmetadata = resolve;
        hiddenVid.onerror = () => reject(new Error('Could not decode video track.'));
      });

      const srcW = hiddenVid.videoWidth || 1280;
      const srcH = hiddenVid.videoHeight || 720;
      let outW = srcW;
      let outH = srcH;
      let sx = 0;
      let sy = 0;
      let sw = srcW;
      let sh = srcH;

      if (aspectMode === 'vertical') {
        // Crisp 720x1280 (9:16 Vertical Reel) center crop
        outW = 720;
        outH = 1280;
        const targetRatio = 9 / 16;
        const srcRatio = srcW / srcH;
        if (srcRatio > targetRatio) {
          sh = srcH;
          sw = Math.round(srcH * targetRatio);
          sx = Math.round((srcW - sw) / 2);
          sy = 0;
        } else {
          sw = srcW;
          sh = Math.round(srcW / targetRatio);
          sx = 0;
          sy = Math.round((srcH - sh) / 2);
        }
      } else {
        // Cap max width at 1280 for fast crisp encoding
        if (outW > 1280) {
          const scale = 1280 / outW;
          outW = 1280;
          outH = Math.round(outH * scale);
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');

      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];

      // Attach audio cleanly via WebAudio MediaStreamDestination (avoids blasting sound out loud while exporting!)
      let audioCtx = null;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          audioCtx = new AudioCtx();
          const sourceNode = audioCtx.createMediaElementSource(hiddenVid);
          const destNode = audioCtx.createMediaStreamDestination();
          sourceNode.connect(destNode);
          destNode.stream.getAudioTracks().forEach((t) => tracks.push(t));
        }
      } catch {
        // Proceed cleanly with video track if audio capture is unavailable
      }

      const combined = new MediaStream(tracks);
      const mimeOptions = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      const mimeType = mimeOptions.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

      const recorder = new MediaRecorder(
        combined,
        mimeType ? { mimeType, videoBitsPerSecond: 4_500_000 } : { videoBitsPerSecond: 4_500_000 }
      );
      const chunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const stoppedPromise = new Promise((resolve) => {
        recorder.onstop = resolve;
      });

      hiddenVid.currentTime = clip.start;
      await new Promise((resolve) => {
        hiddenVid.onseeked = resolve;
      });

      const segLen = Math.max(0.5, clip.end - clip.start);
      let rafId = 0;

      const drawLoop = () => {
        if (cancelRef.current) {
          if (recorder.state === 'recording') recorder.stop();
          hiddenVid.pause();
          return;
        }
        ctx.drawImage(hiddenVid, sx, sy, sw, sh, 0, 0, outW, outH);
        const elapsed = Math.max(0, hiddenVid.currentTime - clip.start);
        setExportPct(Math.min(98, Math.round((elapsed / segLen) * 100)));
        if (hiddenVid.currentTime >= clip.end - 0.04 || hiddenVid.ended) {
          hiddenVid.pause();
          if (recorder.state === 'recording') recorder.stop();
          return;
        }
        rafId = requestAnimationFrame(drawLoop);
      };

      recorder.start(250);
      await hiddenVid.play();
      rafId = requestAnimationFrame(drawLoop);

      await stoppedPromise;
      cancelAnimationFrame(rafId);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }

      if (cancelRef.current) {
        setExportingId('');
        setExportPct(0);
        setExportNote('');
        return;
      }

      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const dlUrl = URL.createObjectURL(blob);
      const fname = `${cleanBaseName(file.name)} - Reel ${clip.index} (${fmtTime(clip.start).replace(':', 'm')}s-${fmtTime(clip.end).replace(':', 'm')}s) (Samiul Downloader).${ext}`;
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 15000);

      setDoneIds((prev) => ({ ...prev, [clip.id]: true }));
      setExportPct(100);
      setExportNote(`Saved Reel #${clip.index} cleanly!`);
      setTimeout(() => {
        setExportingId('');
        setExportPct(0);
      }, 900);
    } catch (err) {
      setError(err?.message || 'Could not export this clip.');
      setExportingId('');
      setExportPct(0);
    } finally {
      hiddenVid.pause();
      hiddenVid.removeAttribute('src');
      hiddenVid.load();
    }
  };

  return (
    <section className="section" id="clip-studio">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-kicker">
              <Sparkles size={12} style={{ verticalAlign: -2, marginRight: 5 }} />
              REEL &amp; SHORTS CLIP STUDIO · 100% PRIVATE
            </span>
            <h2 className="section-title">Split Any Video into 10s / 15s Reels</h2>
          </div>
          <p className="section-sub">
            যেকোনো লং ভিডিও আপলোড করে ১০, ১৫ বা ৩০ সেকেন্ডের রিলস/শর্টস ক্লিপ কেটে সরাসরি ডাউনলোড
            করুন — সম্পূর্ণ আপনার ডিভাইসেই প্রসেস হয়।
          </p>
        </div>

        <div className="clip-studio-card">
          {!file ? (
            <div
              className="clip-dropzone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleSelectFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
              }}
            >
              <div className="clip-drop-icon">
                <Scissors size={26} />
              </div>
              <h3>Upload Any Video to Auto-Cut Reels</h3>
              <p>
                Drag &amp; drop MP4 / MOV / WebM here or tap to browse · Auto-splits into 10s, 15s,
                30s vertical 9:16 clips
              </p>
              <button type="button" className="btn-primary sm">
                <Upload size={15} />
                <span>Choose Video File</span>
              </button>
              <input
                ref={inputRef}
                type="file"
                accept="video/*"
                style={{ display: 'none' }}
                onChange={(e) => handleSelectFile(e.target.files?.[0])}
              />
            </div>
          ) : (
            <div className="clip-workspace">
              <div className="clip-left">
                <div className={`clip-player-frame ${aspectMode === 'vertical' ? 'vertical-guide' : ''}`}>
                  <video
                    ref={videoRef}
                    src={videoUrl}
                    controls
                    playsInline
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration || 0;
                      setDuration(d);
                      setVideoSize({
                        w: e.currentTarget.videoWidth || 0,
                        h: e.currentTarget.videoHeight || 0,
                      });
                      setCustomStart(0);
                      setCustomEnd(Math.min(15, Math.max(5, Math.floor(d))));
                    }}
                  />
                </div>

                <div className="clip-file-bar">
                  <div className="clip-file-info">
                    <Film size={15} />
                    <strong>{file.name}</strong>
                    <span className="mono">
                      {fmtTime(duration)}
                      {videoSize.w ? ` · ${videoSize.w}×${videoSize.h}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="tool-chip"
                    onClick={resetVideo}
                    disabled={Boolean(exportingId)}
                  >
                    <Trash2 size={14} />
                    <span>Change Video</span>
                  </button>
                </div>
              </div>

              <div className="clip-right">
                <div className="clip-controls-top">
                  <div className="segmented" role="tablist">
                    <button
                      type="button"
                      className={`seg-btn ${mode === 'auto' ? 'active' : ''}`}
                      onClick={() => setMode('auto')}
                    >
                      Auto-Split Reels
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${mode === 'custom' ? 'active' : ''}`}
                      onClick={() => setMode('custom')}
                    >
                      Custom Trim
                    </button>
                  </div>

                  <div className="segmented">
                    <button
                      type="button"
                      className={`seg-btn ${aspectMode === 'vertical' ? 'active' : ''}`}
                      onClick={() => setAspectMode('vertical')}
                      title="Auto center-crop to 9:16 Vertical Reels"
                    >
                      <Smartphone size={14} />
                      <span>9:16 Reel</span>
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${aspectMode === 'original' ? 'active' : ''}`}
                      onClick={() => setAspectMode('original')}
                    >
                      Original
                    </button>
                  </div>
                </div>

                {mode === 'auto' ? (
                  <>
                    <div className="clip-preset-row">
                      <span>Clip Length:</span>
                      <div className="cat-chips">
                        {PRESET_SECONDS.map((s) => (
                          <button
                            key={s}
                            type="button"
                            className={`cat-chip ${clipLen === s ? 'active' : ''}`}
                            onClick={() => setClipLen(s)}
                          >
                            {s}s Reel
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="clip-grid">
                      {autoClips.map((c) => {
                        const busy = exportingId === c.id;
                        const isDone = doneIds[c.id];
                        return (
                          <div key={c.id} className={`clip-item ${isDone ? 'done' : ''}`}>
                            <div>
                              <div className="clip-item-title">
                                <strong>Reel #{c.index}</strong>
                                <span className="mono">{c.len}s</span>
                              </div>
                              <div className="clip-item-time mono">
                                {fmtTime(c.start)} → {fmtTime(c.end)}
                              </div>
                            </div>

                            <div className="clip-item-btns">
                              <button
                                type="button"
                                className="tool-chip"
                                onClick={() => previewSegment(c.start)}
                                title="Preview from start"
                              >
                                <Play size={12} />
                              </button>
                              <button
                                type="button"
                                className="save-pill"
                                onClick={() => exportClip(c)}
                                disabled={Boolean(exportingId)}
                              >
                                {busy ? (
                                  <Loader2 size={12} className="spin" />
                                ) : isDone ? (
                                  <CheckCircle2 size={12} />
                                ) : (
                                  <Download size={12} />
                                )}
                                <span>{busy ? `${exportPct}%` : isDone ? 'Saved' : 'Cut'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="custom-trim-box">
                    <div className="trim-slider-row">
                      <label>
                        Start Time: <strong className="mono">{fmtTime(customStart)}</strong>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(1, Math.floor(duration - 1))}
                        step={0.5}
                        value={customStart}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setCustomStart(v);
                          if (customEnd <= v + 1) setCustomEnd(Math.min(duration, v + 10));
                          previewSegment(v);
                        }}
                      />
                    </div>
                    <div className="trim-slider-row">
                      <label>
                        End Time: <strong className="mono">{fmtTime(customEnd)}</strong> (
                        {Math.max(1, Math.round(customEnd - customStart))}s clip)
                      </label>
                      <input
                        type="range"
                        min={Math.min(duration, customStart + 1)}
                        max={Math.max(2, Math.floor(duration))}
                        step={0.5}
                        value={customEnd}
                        onChange={(e) => setCustomEnd(Number(e.target.value))}
                      />
                    </div>

                    <button
                      type="button"
                      className="btn-primary sm"
                      disabled={Boolean(exportingId) || customEnd <= customStart + 0.5}
                      onClick={() =>
                        exportClip({
                          id: 'custom_1',
                          index: 1,
                          start: customStart,
                          end: customEnd,
                          len: Math.round(customEnd - customStart),
                        })
                      }
                    >
                      {exportingId ? <Loader2 size={15} className="spin" /> : <Scissors size={15} />}
                      <span>
                        {exportingId
                          ? `Exporting ${exportPct}%...`
                          : `Export ${Math.max(1, Math.round(customEnd - customStart))}s Reel Clip`}
                      </span>
                    </button>
                  </div>
                )}

                {exportingId && (
                  <div className="job-panel" style={{ marginTop: 14 }}>
                    <div className="job-head">
                      <span className="job-stage-row">
                        <Loader2 size={16} className="spin" />
                        <span>{exportNote}</span>
                      </span>
                      <button
                        type="button"
                        className="tool-chip"
                        onClick={() => {
                          cancelRef.current = true;
                        }}
                      >
                        <Square size={11} />
                        <span>Stop</span>
                      </button>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${Math.max(5, exportPct)}%` }} />
                    </div>
                  </div>
                )}

                {error && (
                  <div className="error-strip" style={{ marginTop: 12 }}>
                    <span>{error}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
