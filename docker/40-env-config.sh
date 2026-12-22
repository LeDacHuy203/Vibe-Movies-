#!/bin/sh
set -eu

# Escape an toàn giá trị trước khi ghi vào file JS runtime config
escape_js() {
  printf '%s' "$1" | tr -d '\r\n' | sed \
    -e 's/\\/\\\\/g' \
    -e 's/"/\\"/g' \
    -e 's/</\\u003c/g' \
    -e 's/>/\\u003e/g'
}

API_URL="$(escape_js "${VITE_MOVIE_API_BASE_URL:-}")"
IMG_CDN="$(escape_js "${VITE_MOVIE_IMG_CDN:-}")"

cat > /tmp/env-config.js <<EOF
window.__APP_CONFIG__ = {
  VITE_MOVIE_API_BASE_URL: "${API_URL}",
  VITE_MOVIE_IMG_CDN: "${IMG_CDN}"
};
EOF
