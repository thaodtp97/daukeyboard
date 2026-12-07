// Ảnh minh hoạ bàn phím (SVG) theo màu, dùng tạm khi chưa có ảnh thật. Và bộ icon nét.

// Bảng màu theo tên màu chị Đậu đặt. Thêm màu mới: thêm 1 dòng ở đây.
export const PALETTES = {
  "xanh băng":        { bg: "#e6f4fb", case: "#cfe8f6", key: "#ffffff", acc: "#7cc4ea", leg: "#6b8ea3" },
  "đen đỏ":           { bg: "#f6e9ea", case: "#232227", key: "#34333a", acc: "#d8343f", leg: "#9a9aa3" },
  "trắng tím pastel": { bg: "#f1edfb", case: "#ece6fa", key: "#ffffff", acc: "#b9a5e8", leg: "#8f83b3" },
  "xanh thanh sơn":   { bg: "#e5efec", case: "#2f5d5a", key: "#eaf1ec", acc: "#86b8a6", leg: "#5f7f76" },
  "đen hồng":         { bg: "#fbe8ef", case: "#25222a", key: "#f7d3df", acc: "#f07fa6", leg: "#8a5b6c" },
  "hồng đào":         { bg: "#fff0ec", case: "#ffd6cc", key: "#fff6f2", acc: "#f4978a", leg: "#b77b72" },
  "xanh dương":       { bg: "#e8effd", case: "#d6e3fc", key: "#ffffff", acc: "#5b8def", leg: "#6b7fa8" },
  "xanh lá":          { bg: "#eaf5e6", case: "#d9eed2", key: "#ffffff", acc: "#79b86a", leg: "#6b8f62" },
  "retro":            { bg: "#f5efe2", case: "#e6dcc6", key: "#f7f2e6", acc: "#c8553d", leg: "#8b7e66" },
};
const FALLBACK = { bg: "#f6eefa", case: "#e7dcf2", key: "#ffffff", acc: "#c39be0", leg: "#8b7a9c" };

export function palette(color = "") {
  const k = color.toLowerCase().split("(")[0].trim();
  return PALETTES[k] || FALLBACK;
}

// Số cột phím chính theo layout
const LAYOUTS = {
  "75":      { cols: 15, nav: 1, num: 0 },
  compact:   { cols: 14, nav: 1, num: 0 },
  tkl:       { cols: 15, nav: 3, num: 0 },
  "98":      { cols: 15, nav: 1, num: 4 },
  "99":      { cols: 15, nav: 1, num: 4 },
};

export function keyboardSVG(layout, color, label) {
  const L = LAYOUTS[layout] || LAYOUTS["75"];
  const c = palette(color);
  const k = 30, g = 5, pad = 18;
  const gapNav = L.nav > 1 ? 12 : 4, gapNum = L.num ? 12 : 0;
  const wMain = L.cols * (k + g) - g;
  const wNav = L.nav * (k + g) - g;
  const wNum = L.num ? L.num * (k + g) - g : 0;
  const W = pad * 2 + wMain + gapNav + wNav + (L.num ? gapNum + wNum : 0);
  const rows = 6, H = pad * 2 + rows * (k + g) - g + 6;
  const keys = [];
  const key = (x, y, w, fill, r = 6) =>
    keys.push(`<rect x="${x}" y="${y}" width="${w}" height="${k}" rx="${r}" fill="${fill}"/><rect x="${x + 3}" y="${y + 2}" width="${w - 6}" height="${k - 9}" rx="${r - 2}" fill="#fff" opacity=".18"/>`);
  for (let r = 0; r < rows; r++) {
    const y = pad + r * (k + g) + (r > 0 ? 6 : 0);
    let x = pad;
    if (r === 5) {
      // hàng dưới: 3 phím, space bar, 3 phím
      const space = wMain - 6 * (k + g) - g;
      for (let i = 0; i < 3; i++) { key(x, y, k, c.key); x += k + g; }
      key(x, y, space, c.acc); x += space + g;
      for (let i = 0; i < 3; i++) { key(x, y, k, c.key); x += k + g; }
    } else {
      for (let i = 0; i < L.cols; i++) {
        const acc = (r === 0 && i === 0) || (r === 3 && i === L.cols - 1);
        key(x, y, k, acc ? c.acc : c.key); x += k + g;
      }
    }
    x = pad + wMain + gapNav;
    for (let i = 0; i < L.nav; i++) {
      if (!(r === 4 && L.nav === 3 && i !== 1) && !(r === 3 && L.nav === 3)) key(x, y, k, r === 5 && L.nav === 1 ? c.acc : c.key);
      x += k + g;
    }
    if (L.num && r > 0) {
      x = pad + wMain + gapNav + wNav + gapNum;
      for (let i = 0; i < L.num; i++) key(x, y, k, i === 3 && r === 4 ? c.acc : c.key), (x += k + g);
    }
  }
  return `<svg class="kb" viewBox="0 0 ${W + 40} ${H + 60}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">
<rect x="20" y="38" width="${W}" height="${H}" rx="22" fill="#000" opacity=".08"/>
<rect x="20" y="28" width="${W}" height="${H}" rx="22" fill="${c.case}"/>
<g transform="translate(20 28)">${keys.join("")}</g>
</svg>`;
}

export function artBox(layout, color, label, extraClass = "") {
  const c = palette(color);
  return `<div class="art ${extraClass}" style="--art-bg:${c.bg}">${keyboardSVG(layout, color, label)}</div>`;
}

export function swatch(color) {
  const c = palette(color);
  return `<span class="sw" style="--sw-a:${c.case};--sw-b:${c.acc}" title="${color}"></span>`;
}

// Icon nét đơn giản, phong cách Lucide (stroke 2, bo tròn)
const P = {
  truck: '<path d="M3 6h11v9H3z"/><path d="M14 9h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
export function icon(name, cls = "ic") {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ""}</svg>`;
}
