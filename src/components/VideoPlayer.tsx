import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { AlertTriangle, Gauge, Keyboard, MonitorPlay, Play, SkipBack, SkipForward } from 'lucide-react';
import type { EpisodeServerItem } from '../types/movie';

interface VideoPlayerProps {
  episode: EpisodeServerItem | null;
  poster?: string;
  initialTime?: number;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onProgress?: (currentTime: number, duration: number) => void;
}

type PlayerMode = 'hls' | 'embed';
const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const;

export function VideoPlayer({
  episode,
  poster,
  initialTime = 0,
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  onProgress,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<PlayerMode>(episode?.link_m3u8 ? 'hls' : 'embed');
  const [hlsError, setHlsError] = useState<string | null>(null);
  const [levels, setLevels] = useState<Array<{ index: number; label: string }>>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(-1);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const hlsInstanceRef = useRef<Hls | null>(null);

  useEffect(() => {
    setHlsError(null);
    setLevels([]);
    setCurrentLevel(-1);
    if (!episode) return;
    if (!episode.link_m3u8 && episode.link_embed) {
      setMode('embed');
    } else if (episode.link_m3u8 && !episode.link_embed) {
      setMode('hls');
    }
  }, [episode]);

  // Dynamic import hls.js chỉ khi trình duyệt cần MSE (Safari phát native không tải hls.js)
  useEffect(() => {
    if (mode !== 'hls' || !episode?.link_m3u8) return;
    const video = videoRef.current;
    if (!video) return;

    let destroyed = false;
    setHlsError(null);

    const applyInitialSettings = () => {
      video.playbackRate = playbackRate;
      if (initialTime > 5 && Number.isFinite(video.duration) && initialTime < video.duration - 10) {
        video.currentTime = initialTime;
      }
    };

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = episode.link_m3u8;
      video.addEventListener('loadedmetadata', applyInitialSettings, { once: true });
      return () => {
        destroyed = true;
        video.removeEventListener('loadedmetadata', applyInitialSettings);
        video.removeAttribute('src');
        video.load();
      };
    }

    let localHls: Hls | null = null;

    import('hls.js')
      .then(({ default: HlsModule }) => {
        if (destroyed || !videoRef.current) return;

        if (!HlsModule.isSupported()) {
          setHlsError('Trình duyệt không hỗ trợ phát HLS trực tiếp. Vui lòng chuyển sang Embed Player.');
          return;
        }

        const hls = new HlsModule({
          enableWorker: true,
          lowLatencyMode: false,
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
        });
        localHls = hls;
        hlsInstanceRef.current = hls;

        hls.loadSource(episode.link_m3u8);
        hls.attachMedia(videoRef.current);

        hls.on(HlsModule.Events.MANIFEST_PARSED, (_evt, data) => {
          if (destroyed) return;
          setLevels(
            data.levels.map((lvl, idx) => ({
              index: idx,
              label: lvl.height ? `${lvl.height}p` : `Mức ${idx + 1}`,
            })),
          );
          applyInitialSettings();
        });

        hls.on(HlsModule.Events.ERROR, (_evt, data) => {
          if (!data.fatal || destroyed) return;
          if (data.type === HlsModule.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
          } else if (data.type === HlsModule.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setHlsError('Không phát được luồng HLS trực tiếp. Bạn có thể chuyển sang Embed Player.');
            hls.destroy();
          }
        });
      })
      .catch(() => {
        if (!destroyed) {
          setHlsError('Không thể nạp trình phát HLS. Hãy thử Embed Player.');
        }
      });

    return () => {
      destroyed = true;
      if (localHls) {
        localHls.destroy();
      }
      hlsInstanceRef.current = null;
    };
  }, [episode?.link_m3u8, mode, initialTime]);

  // Đồng bộ tốc độ phát khi người dùng thay đổi
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Phím tắt xem phim chuyên nghiệp khi ở chế độ HLS
  useEffect(() => {
    if (mode !== 'hls') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const video = videoRef.current;
      if (!video) return;

      const key = e.key.toLowerCase();
      if (key === ' ' || key === 'k') {
        e.preventDefault();
        if (video.paused) {
          void video.play().catch(() => {});
        } else {
          video.pause();
        }
      } else if (key === 'arrowright') {
        e.preventDefault();
        video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10);
      } else if (key === 'arrowleft') {
        e.preventDefault();
        video.currentTime = Math.max(0, video.currentTime - 10);
      } else if (key === 'm') {
        video.muted = !video.muted;
      } else if (key === 'f') {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          void video.requestFullscreen?.().catch(() => {});
        }
      } else if (key === 'n' && hasNext && onNext) {
        onNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, hasNext, onNext]);

  const handleQualityChange = (levelIndex: number) => {
    setCurrentLevel(levelIndex);
    if (hlsInstanceRef.current) {
      hlsInstanceRef.current.currentLevel = levelIndex;
    }
  };

  if (!episode) {
    return (
      <div className="player-shell">
        <div className="player-stage" style={{ display: 'grid', placeItems: 'center' }}>
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '1rem' }}>
            Phim chưa có nguồn phát khả dụng.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="player-shell">
      <div className="player-stage">
        {mode === 'hls' && episode.link_m3u8 ? (
          <>
            <video
              ref={videoRef}
              controls
              playsInline
              poster={poster}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (onProgress && v.duration > 0) {
                  onProgress(v.currentTime, v.duration);
                }
              }}
              onEnded={() => {
                if (hasNext && onNext) onNext();
              }}
            />
            {hlsError ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(9, 11, 16, 0.9)',
                  display: 'grid',
                  placeItems: 'center',
                  padding: '1.5rem',
                  textAlign: 'center',
                }}
              >
                <div style={{ maxInlineSize: '28rem' }}>
                  <AlertTriangle size={32} color="var(--gold)" style={{ marginInline: 'auto', marginBlockEnd: 12 }} />
                  <p style={{ margin: '0 0 1rem', color: 'var(--text-primary)' }}>{hlsError}</p>
                  {episode.link_embed ? (
                    <button type="button" className="btn btn-primary" onClick={() => setMode('embed')}>
                      Chuyển sang Embed Player
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </>
        ) : episode.link_embed ? (
          <iframe
            key={episode.link_embed}
            src={episode.link_embed}
            title={`Phát ${episode.name}`}
            allow="fullscreen; autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div style={{ display: 'grid', placeItems: 'center', blockSize: '100%', color: 'var(--text-secondary)' }}>
            Không có link phát hợp lệ cho tập này.
          </div>
        )}
      </div>

      <div className="player-toolbar">
        <div className="player-mode-group">
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Đang phát: <strong style={{ color: 'var(--text-primary)' }}>{episode.name}</strong>
          </span>

          {episode.link_m3u8 ? (
            <button
              type="button"
              className={`chip${mode === 'hls' ? ' active' : ''}`}
              onClick={() => setMode('hls')}
            >
              <Play size={13} aria-hidden="true" />
              HLS (.m3u8)
            </button>
          ) : null}

          {episode.link_embed ? (
            <button
              type="button"
              className={`chip${mode === 'embed' ? ' active' : ''}`}
              onClick={() => setMode('embed')}
            >
              <MonitorPlay size={13} aria-hidden="true" />
              Embed Player
            </button>
          ) : null}

          {mode === 'hls' && levels.length > 1 ? (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
              <span className="sr-only">Chất lượng video</span>
              <select
                className="field-control"
                style={{ padding: '0.28rem 0.55rem', inlineSize: 'auto', fontSize: '0.8rem' }}
                value={currentLevel}
                onChange={(e) => handleQualityChange(Number(e.target.value))}
              >
                <option value={-1}>Chất lượng: Tự động</option>
                {levels.map((lvl) => (
                  <option key={lvl.index} value={lvl.index}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {mode === 'hls' ? (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem' }}>
              <Gauge size={14} color="var(--text-muted)" aria-hidden="true" />
              <span className="sr-only">Tốc độ phát</span>
              <select
                className="field-control"
                style={{ padding: '0.28rem 0.5rem', inlineSize: 'auto', fontSize: '0.8rem' }}
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
              >
                {PLAYBACK_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}x
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        <div className="player-mode-group">
          {mode === 'hls' ? (
            <button
              type="button"
              className={`btn btn-ghost btn-sm${showShortcuts ? ' active' : ''}`}
              onClick={() => setShowShortcuts((prev) => !prev)}
              aria-expanded={showShortcuts}
            >
              <Keyboard size={14} aria-hidden="true" />
              Phím tắt
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={!hasPrev}
            onClick={onPrev}
          >
            <SkipBack size={14} aria-hidden="true" />
            Tập trước
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={!hasNext}
            onClick={onNext}
          >
            Tập sau
            <SkipForward size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {showShortcuts && mode === 'hls' ? (
        <div className="shortcut-bar">
          <span><kbd>Space</kbd>/<kbd>K</kbd> Phát/Tạm dừng</span>
          <span><kbd>←</kbd>/<kbd>→</kbd> Tua ±10s</span>
          <span><kbd>M</kbd> Tắt tiếng</span>
          <span><kbd>F</kbd> Toàn màn hình</span>
          <span><kbd>N</kbd> Tập tiếp theo</span>
        </div>
      ) : null}
    </div>
  );
}
