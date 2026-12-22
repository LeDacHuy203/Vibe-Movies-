/**
 * Chuyển HTML mô tả phim thành văn bản sạch (an toàn tuyệt đối, không dùng innerHTML)
 */
export function extractPlainParagraphs(html: string | undefined | null): string[] {
  if (!html) return [];
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const paragraphs = Array.from(doc.querySelectorAll('p'))
      .map((p) => (p.textContent ?? '').trim())
      .filter(Boolean);
    if (paragraphs.length > 0) return paragraphs;
    const text = (doc.body.textContent ?? '').trim();
    return text ? [text] : [];
  } catch {
    return [html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()].filter(Boolean);
  }
}

/**
 * Trích xuất YouTube embed URL an toàn từ trailer_url
 */
export function getYouTubeEmbedUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    let videoId: string | null = null;
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] ?? null;
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] ?? null;
      }
    } else if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1);
    }
    if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
  } catch {
    return null;
  }
}

/**
 * Format số lượt xem / đánh giá
 */
export function formatNumber(n: number | undefined): string {
  if (!n || Number.isNaN(n)) return '0';
  return new Intl.NumberFormat('vi-VN').format(n);
}

export function formatRelativeDate(iso: string | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
