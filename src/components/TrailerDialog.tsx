import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { getYouTubeEmbedUrl } from '../utils/format';

interface TrailerDialogProps {
  open: boolean;
  title: string;
  trailerUrl: string;
  onClose: () => void;
}

export function TrailerDialog({ open, title, trailerUrl, onClose }: TrailerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const embedUrl = getYouTubeEmbedUrl(trailerUrl);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss cho trình duyệt chưa hỗ trợ native closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="trailer-dialog-title"
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-head">
        <h1 id="trailer-dialog-title" className="dialog-title">
          Trailer: {title}
        </h1>
        <form method="dialog">
          <button type="submit" className="btn btn-ghost btn-sm" aria-label="Đóng trailer" autoFocus>
            <X size={16} aria-hidden="true" />
            Đóng
          </button>
        </form>
      </div>

      <div className="dialog-body">
        {open && embedUrl ? (
          <div className="player-stage">
            <iframe
              src={embedUrl}
              title={`Trailer ${title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="state-box">
            Không thể nhúng trực tiếp trailer này.{' '}
            {trailerUrl ? (
              <a
                href={trailerUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent-hover)', textDecoration: 'underline' }}
              >
                Mở trên YouTube
              </a>
            ) : null}
          </div>
        )}
      </div>
    </dialog>
  );
}
