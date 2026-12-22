import { useMemo, useState } from 'react';
import { Check, Code2, Copy, Play } from 'lucide-react';
import { MOVIE_API_BASE_URL, MOVIE_IMG_CDN } from '../api/httpClient';
import { getWebpProxyUrl } from '../api/movieApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

interface ParamField {
  name: string;
  label: string;
  defaultValue: string;
  placeholder?: string;
  in: 'path' | 'query';
}

interface EndpointSpec {
  id: string;
  group: string;
  title: string;
  pathTemplate: string;
  description: string;
  params: ParamField[];
  isImageHelper?: boolean;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    id: 'new-v3',
    group: 'Phim mới cập nhật',
    title: 'Phim mới cập nhật V3 (Đầy đủ nhất)',
    pathTemplate: '/danh-sach/phim-moi-cap-nhat-v3',
    description: 'Trả về danh sách phim mới cập nhật kèm đủ metadata (thể loại, quốc gia, chất lượng, ngôn ngữ, số tập).',
    params: [{ name: 'page', label: 'page', defaultValue: '1', in: 'query' }],
  },
  {
    id: 'new-v2',
    group: 'Phim mới cập nhật',
    title: 'Phim mới cập nhật V2',
    pathTemplate: '/danh-sach/phim-moi-cap-nhat-v2',
    description: 'Phiên bản V2 của endpoint phim mới cập nhật.',
    params: [{ name: 'page', label: 'page', defaultValue: '1', in: 'query' }],
  },
  {
    id: 'new-v1',
    group: 'Phim mới cập nhật',
    title: 'Phim mới cập nhật V1',
    pathTemplate: '/danh-sach/phim-moi-cap-nhat',
    description: 'Phiên bản V1 gọn nhẹ của endpoint phim mới cập nhật.',
    params: [{ name: 'page', label: 'page', defaultValue: '1', in: 'query' }],
  },
  {
    id: 'detail-slug',
    group: 'Chi tiết & Nguồn phát',
    title: 'Chi tiết phim & Danh sách tập theo Slug',
    pathTemplate: '/phim/{slug}',
    description: 'Lấy toàn bộ metadata phim, trailer, diễn viên và mảng episodes (link_m3u8 + link_embed).',
    params: [{ name: 'slug', label: 'slug', defaultValue: 'tro-choi-bat-coc', in: 'path' }],
  },
  {
    id: 'detail-tmdb',
    group: 'Chi tiết & Nguồn phát',
    title: 'Chi tiết phim theo TMDB ID',
    pathTemplate: '/tmdb/{type}/{id}',
    description: 'Tra cứu chi tiết phim và nguồn phát theo TMDB type (movie | tv) và TMDB ID.',
    params: [
      { name: 'type', label: 'type (movie | tv)', defaultValue: 'movie', in: 'path' },
      { name: 'id', label: 'TMDB id', defaultValue: '299534', in: 'path' },
    ],
  },
  {
    id: 'v1-list',
    group: 'Danh sách & Bộ lọc V1',
    title: 'Danh sách phim tổng hợp (lọc đa tiêu chí)',
    pathTemplate: '/v1/api/danh-sach/{type_list}',
    description: 'Hỗ trợ: phim-bo, phim-le, tv-shows, hoat-hinh, phim-vietsub, phim-thuyet-minh, phim-long-tieng, phim-chieu-rap, phim-sap-chieu, subteam.',
    params: [
      { name: 'type_list', label: 'type_list', defaultValue: 'phim-bo', in: 'path' },
      { name: 'page', label: 'page', defaultValue: '1', in: 'query' },
      { name: 'sort_field', label: 'sort_field', defaultValue: 'modified.time', in: 'query' },
      { name: 'sort_type', label: 'sort_type', defaultValue: 'desc', in: 'query' },
      { name: 'sort_lang', label: 'sort_lang', defaultValue: '', placeholder: 'vietsub | thuyet-minh | long-tieng', in: 'query' },
      { name: 'category', label: 'category', defaultValue: '', placeholder: 'hanh-dong', in: 'query' },
      { name: 'country', label: 'country', defaultValue: '', placeholder: 'han-quoc', in: 'query' },
      { name: 'year', label: 'year', defaultValue: '', placeholder: '2025', in: 'query' },
      { name: 'limit', label: 'limit (<=64)', defaultValue: '10', in: 'query' },
    ],
  },
  {
    id: 'v1-search',
    group: 'Danh sách & Bộ lọc V1',
    title: 'Tìm kiếm phim',
    pathTemplate: '/v1/api/tim-kiem',
    description: 'Tìm kiếm phim theo tên tiếng Việt / tiếng Anh kết hợp bộ lọc ngôn ngữ, thể loại, quốc gia, năm.',
    params: [
      { name: 'keyword', label: 'keyword', defaultValue: 'avengers', in: 'query' },
      { name: 'page', label: 'page', defaultValue: '1', in: 'query' },
      { name: 'sort_field', label: 'sort_field', defaultValue: 'modified.time', in: 'query' },
      { name: 'sort_type', label: 'sort_type', defaultValue: 'desc', in: 'query' },
      { name: 'sort_lang', label: 'sort_lang', defaultValue: '', in: 'query' },
      { name: 'category', label: 'category', defaultValue: '', in: 'query' },
      { name: 'country', label: 'country', defaultValue: '', in: 'query' },
      { name: 'year', label: 'year', defaultValue: '', in: 'query' },
      { name: 'limit', label: 'limit', defaultValue: '10', in: 'query' },
    ],
  },
  {
    id: 'genres',
    group: 'Thể loại',
    title: 'Danh sách tất cả Thể loại',
    pathTemplate: '/the-loai',
    description: 'Trả về danh sách master-data tất cả thể loại phim.',
    params: [],
  },
  {
    id: 'v1-genre',
    group: 'Thể loại',
    title: 'Danh sách phim theo Thể loại',
    pathTemplate: '/v1/api/the-loai/{type_list}',
    description: 'Lấy danh sách phim thuộc một thể loại cụ thể kèm lọc quốc gia, năm, ngôn ngữ.',
    params: [
      { name: 'type_list', label: 'slug thể loại', defaultValue: 'hanh-dong', in: 'path' },
      { name: 'page', label: 'page', defaultValue: '1', in: 'query' },
      { name: 'sort_field', label: 'sort_field', defaultValue: 'modified.time', in: 'query' },
      { name: 'sort_type', label: 'sort_type', defaultValue: 'desc', in: 'query' },
      { name: 'sort_lang', label: 'sort_lang', defaultValue: '', in: 'query' },
      { name: 'country', label: 'country', defaultValue: '', in: 'query' },
      { name: 'year', label: 'year', defaultValue: '', in: 'query' },
      { name: 'limit', label: 'limit', defaultValue: '10', in: 'query' },
    ],
  },
  {
    id: 'countries',
    group: 'Quốc gia',
    title: 'Danh sách tất cả Quốc gia',
    pathTemplate: '/quoc-gia',
    description: 'Trả về danh sách master-data tất cả quốc gia sản xuất phim.',
    params: [],
  },
  {
    id: 'v1-country',
    group: 'Quốc gia',
    title: 'Danh sách phim theo Quốc gia',
    pathTemplate: '/v1/api/quoc-gia/{type_list}',
    description: 'Lấy danh sách phim theo quốc gia cụ thể kèm lọc thể loại, năm, ngôn ngữ.',
    params: [
      { name: 'type_list', label: 'slug quốc gia', defaultValue: 'han-quoc', in: 'path' },
      { name: 'page', label: 'page', defaultValue: '1', in: 'query' },
      { name: 'sort_field', label: 'sort_field', defaultValue: 'modified.time', in: 'query' },
      { name: 'sort_type', label: 'sort_type', defaultValue: 'desc', in: 'query' },
      { name: 'sort_lang', label: 'sort_lang', defaultValue: '', in: 'query' },
      { name: 'category', label: 'category', defaultValue: '', in: 'query' },
      { name: 'year', label: 'year', defaultValue: '', in: 'query' },
      { name: 'limit', label: 'limit', defaultValue: '10', in: 'query' },
    ],
  },
  {
    id: 'v1-year',
    group: 'Năm phát hành',
    title: 'Danh sách phim theo Năm',
    pathTemplate: '/v1/api/nam/{year}',
    description: 'Lấy danh sách phim theo năm phát hành (1970 đến nay) kèm lọc thể loại, quốc gia, ngôn ngữ.',
    params: [
      { name: 'year', label: 'year', defaultValue: '2025', in: 'path' },
      { name: 'page', label: 'page', defaultValue: '1', in: 'query' },
      { name: 'sort_field', label: 'sort_field', defaultValue: 'modified.time', in: 'query' },
      { name: 'sort_type', label: 'sort_type', defaultValue: 'desc', in: 'query' },
      { name: 'sort_lang', label: 'sort_lang', defaultValue: '', in: 'query' },
      { name: 'category', label: 'category', defaultValue: '', in: 'query' },
      { name: 'country', label: 'country', defaultValue: '', in: 'query' },
      { name: 'limit', label: 'limit', defaultValue: '10', in: 'query' },
    ],
  },
  {
    id: 'image-webp',
    group: 'Tiện ích ảnh',
    title: 'Chuyển đổi ảnh sang WebP (image.php)',
    pathTemplate: '/image.php?url={image_url}',
    description: 'Helper chuyển đổi đường dẫn ảnh sang WebP từ CDN cấu hình trong biến môi trường.',
    params: [
      {
        name: 'url',
        label: 'image_url',
        defaultValue: MOVIE_IMG_CDN ? `${MOVIE_IMG_CDN}/uploads/movies/sample.webp` : '',
        placeholder: 'https://cdn.example.com/uploads/movies/...',
        in: 'query',
      },
    ],
    isImageHelper: true,
  },
];

export function ApiExplorerPage() {
  useDocumentTitle('API Explorer');
  const [selectedId, setSelectedId] = useState<string>(ENDPOINTS[0].id);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(ENDPOINTS[0].params.map((p) => [p.name, p.defaultValue])),
  );
  const [loading, setLoading] = useState(false);
  const [statusInfo, setStatusInfo] = useState<{ code: number; ms: number } | null>(null);
  const [responseText, setResponseText] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const selected = useMemo(
    () => ENDPOINTS.find((e) => e.id === selectedId) ?? ENDPOINTS[0],
    [selectedId],
  );

  const selectEndpoint = (spec: EndpointSpec) => {
    setSelectedId(spec.id);
    setValues(Object.fromEntries(spec.params.map((p) => [p.name, p.defaultValue])));
    setStatusInfo(null);
    setResponseText('');
  };

  const builtPath = useMemo(() => {
    if (selected.isImageHelper) {
      return `/image.php?url=${encodeURIComponent(values.url || '')}`;
    }
    let path = selected.pathTemplate;
    const qs = new URLSearchParams();
    for (const p of selected.params) {
      const val = (values[p.name] ?? '').trim();
      if (p.in === 'path') {
        path = path.replace(`{${p.name}}`, encodeURIComponent(val));
      } else if (val) {
        qs.set(p.name, val);
      }
    }
    const queryStr = qs.toString();
    return `${path}${queryStr ? `?${queryStr}` : ''}`;
  }, [selected, values]);

  const builtUrl = useMemo(() => {
    if (selected.isImageHelper) {
      return getWebpProxyUrl(values.url || '');
    }
    return MOVIE_API_BASE_URL ? `${MOVIE_API_BASE_URL}${builtPath}` : builtPath;
  }, [selected, values, builtPath]);

  const executeCall = async () => {
    if (!MOVIE_API_BASE_URL) {
      setResponseText('Chưa cấu hình VITE_MOVIE_API_BASE_URL trong .env');
      return;
    }
    setLoading(true);
    setStatusInfo(null);
    const start = performance.now();
    try {
      const res = await fetch(builtUrl);
      const ms = Math.round(performance.now() - start);
      setStatusInfo({ code: res.status, ms });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        setResponseText(JSON.stringify(json, null, 2));
      } else {
        const text = await res.text();
        setResponseText(text.slice(0, 4000) || `[Binary / Content-Type: ${contentType}]`);
      }
    } catch (err) {
      const ms = Math.round(performance.now() - start);
      setStatusInfo({ code: 0, ms });
      setResponseText(`Lỗi mạng: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const copyCurl = async () => {
    await navigator.clipboard.writeText(`curl -s "$VITE_MOVIE_API_BASE_URL${builtPath}"`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="container">
      <div className="page-banner">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Code2 size={24} color="var(--teal)" aria-hidden="true" />
          Movie API Explorer ({ENDPOINTS.length} Endpoints)
        </h1>
        <p className="page-desc">
          Kiểm thử trực tiếp toàn bộ endpoints đã cấu hình qua biến môi trường <code>VITE_MOVIE_API_BASE_URL</code>, xem JSON trả về thực tế và copy lệnh cURL.
        </p>
      </div>

      <div className="explorer-grid">
        <aside className="endpoint-list" aria-label="Danh sách endpoints">
          {ENDPOINTS.map((ep) => (
            <button
              key={ep.id}
              type="button"
              className={`endpoint-item${ep.id === selected.id ? ' active' : ''}`}
              onClick={() => selectEndpoint(ep)}
            >
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {ep.group}
              </span>
              <strong style={{ fontSize: '0.88rem' }}>{ep.title}</strong>
              <span className="endpoint-path">GET {ep.pathTemplate}</span>
            </button>
          ))}
        </aside>

        <section className="detail-card" aria-label="Chi tiết kiểm thử endpoint">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'center' }}>
            <div>
              <span className="badge badge-teal" style={{ marginBlockEnd: '0.4rem' }}>
                GET
              </span>
              <h2 style={{ margin: '0.2rem 0 0.35rem', fontSize: '1.25rem' }}>{selected.title}</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {selected.description}
              </p>
            </div>
          </div>

          <div
            style={{
              marginBlock: '1rem',
              padding: '0.75rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              background: '#070a0f',
              border: '1px solid var(--border-subtle)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
              wordBreak: 'break-all',
              color: '#93c5fd',
            }}
          >
            $VITE_MOVIE_API_BASE_URL{builtPath}
          </div>

          {selected.params.length > 0 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(11rem, 1fr))',
                gap: '0.75rem',
                marginBlockEnd: '1rem',
              }}
            >
              {selected.params.map((p) => (
                <div key={p.name} className="field-group">
                  <label htmlFor={`param-${p.name}`} className="field-label">
                    {p.label} ({p.in})
                  </label>
                  <input
                    id={`param-${p.name}`}
                    type="text"
                    className="field-control"
                    placeholder={p.placeholder}
                    value={values[p.name] ?? ''}
                    onChange={(e) => setValues((prev) => ({ ...prev, [p.name]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
          ) : null}

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBlockEnd: '1.15rem' }}>
            <button type="button" className="btn btn-primary" onClick={executeCall} disabled={loading}>
              <Play size={15} fill="currentColor" aria-hidden="true" />
              {loading ? 'Đang gọi API...' : 'Gọi API ngay'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={copyCurl}>
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? 'Đã copy cURL' : 'Copy cURL'}
            </button>
          </div>

          {statusInfo ? (
            <div style={{ display: 'flex', gap: '0.5rem', marginBlockEnd: '0.75rem' }}>
              <span className={`badge ${statusInfo.code >= 200 && statusInfo.code < 300 ? 'badge-teal' : 'badge-accent'}`}>
                HTTP {statusInfo.code || 'ERR'}
              </span>
              <span className="badge">{statusInfo.ms} ms</span>
            </div>
          ) : null}

          {responseText ? (
            <pre className="code-block">{responseText}</pre>
          ) : (
            <div className="state-box" style={{ padding: '1.5rem' }}>
              Nhấn <strong>Gọi API ngay</strong> để gửi request kiểm thử và xem JSON trả về.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
