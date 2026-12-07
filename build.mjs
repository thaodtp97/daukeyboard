// Đậu keyboard: trình dựng web tĩnh, không cần cài thêm gì.
// Chạy: node build.mjs  ->  kết quả nằm trong thư mục dist/
import fs from "node:fs";
import path from "node:path";
import { artBox, swatch, icon, palette } from "./lib/art.mjs";
import { imgPath } from "./lib/slug.mjs";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, "dist");
const site = readJSON("data/site.json");
const products = readJSON("data/products.json");
const anh = readJSON("data/anh.json");
const BUILD_DATE = new Date().toISOString().slice(0, 10);
fs.rmSync(OUT, { recursive: true, force: true });

function readJSON(p) { return JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")); }
function esc(s = "") {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function vnd(n) { return n.toLocaleString("vi-VN").replace(/,/g, ".") + "đ"; }
function minPrice(p) { return Math.min(...p.variants.map((v) => v.price)); }
function maxPrice(p) { return Math.max(...p.variants.map((v) => v.price)); }
function priceRange(p) { const lo = minPrice(p), hi = maxPrice(p); return lo === hi ? vnd(lo) : `${vnd(lo)} – ${vnd(hi)}`; }
function typeName(p) { return p.type === "co" ? "Bàn phím cơ" : "Bàn phím giả cơ"; }
function fill(str) { return str.replace(/\{\{(\w+)\}\}/g, (_, k) => esc(site[k] ?? "")); }
function uniq(a) { return [...new Set(a)]; }
function write(urlPath, html) {
  const file = urlPath.endsWith("/") ? path.join(OUT, urlPath, "index.html") : path.join(OUT, urlPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
function jsonld(obj) { return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`; }
function breadcrumb(items) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: site.url + it.path })) };
}
function crumbsHtml(items) {
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map((it, i) => i === items.length - 1
    ? `<li aria-current="page">${esc(it.name)}</li>` : `<li><a href="${it.path}">${esc(it.name)}</a></li>`).join("")}</ol></nav>`;
}
// Đọc file có phần đầu <!-- key: value -->
function readMeta(file) {
  const raw = fs.readFileSync(file, "utf8");
  const m = raw.match(/^<!--([\s\S]*?)-->/);
  const meta = {};
  (m ? m[1] : "").split("\n").forEach((l) => { const i = l.indexOf(":"); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
  return { meta, body: fill(raw.replace(/^<!--[\s\S]*?-->/, "")) };
}

// Ảnh thật đã tải về (public/img/p/...) theo mẫu + màu
function photos(p, color) {
  const ids = (anh[p.slug] || {})[color] || [];
  return ids.map((_, i) => imgPath(p.slug, color, i)).filter((u) => fs.existsSync(path.join(ROOT, "public", u)));
}
function firstPhoto(p) { for (const c of uniq(p.variants.map((v) => v.color))) { const ph = photos(p, c); if (ph.length) return { src: ph[0], color: c }; } return null; }
const sitemap = [];
const todos = [];

// ---------- Bài tư vấn (đọc trước để menu biết có hay không) ----------
const postsDir = path.join(ROOT, "content/tu-van");
const posts = fs.existsSync(postsDir) ? fs.readdirSync(postsDir).filter((f) => f.endsWith(".html")).map((f) => {
  const { meta, body } = readMeta(path.join(postsDir, f));
  return { slug: f.replace(/\.html$/, ""), ...meta, review: meta.review === "true", body };
}).sort((a, b) => (b.date || "").localeCompare(a.date || "")) : [];

const nav = [
  ...site.categories.filter((c) => !c.parent).map((c) => ({ path: c.path, name: c.name })),
  { path: "/tu-van/", name: "Tư vấn chọn phím" },
  { path: "/dat-hang/", name: "Cách đặt hàng" },
  { path: "/bao-hanh-doi-tra/", name: "Bảo hành" },
];

const logo = `<svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="21" rx="15" ry="11.5" fill="#7aa54a" transform="rotate(-18 20 21)"/><ellipse cx="15.5" cy="17" rx="4.5" ry="2.6" fill="#b4d98a" transform="rotate(-18 15.5 17)"/><circle cx="16" cy="23" r="1.4" fill="#2a2233"/><circle cx="23" cy="20.6" r="1.4" fill="#2a2233"/><path d="M17.6 26.2q2.4 1.4 4.6-.8" stroke="#2a2233" stroke-width="1.4" fill="none" stroke-linecap="round"/><ellipse cx="13" cy="25.6" rx="2" ry="1.1" fill="#f7a1b7" opacity=".8"/><ellipse cx="27" cy="22.4" rx="2" ry="1.1" fill="#f7a1b7" opacity=".8"/></svg>`;

function layout({ path: urlPath, title, description, body, schema = [], noindex = false, review = false, ogType = "website" }) {
  if (!noindex && !review) sitemap.push(urlPath);
  const canonical = site.url + urlPath;
  const active = (p) => (urlPath === p || (p !== "/" && urlPath.startsWith(p)) ? ' aria-current="page"' : "");
  return `<!doctype html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${noindex || review ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="vi_VN">
<meta name="theme-color" content="#fff8f4">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="/style.css">
${schema.map(jsonld).join("\n")}
</head>
<body${review ? ' class="review"' : ""}>
<a class="skip" href="#main">Bỏ qua, tới nội dung chính</a>
<div class="topbar"><div class="wrap">${icon("truck")} Freeship mọi đơn <span class="dot">•</span> COD cọc 30k <span class="dot d2">•</span> <span class="t3">Chốt trước 17h gửi trong ngày</span></div></div>
<header class="header">
  <div class="wrap header-in">
    <a class="logo" href="/" aria-label="${esc(site.name)}, về trang chủ">${logo}<span>Đậu <b>keyboard</b></span></a>
    <nav class="menu" aria-label="Menu chính">${nav.map((n) => `<a href="${n.path}"${active(n.path)}>${esc(n.name)}</a>`).join("")}</nav>
    <a class="btn btn-primary btn-sm header-cta" href="${site.messenger}" rel="noopener" target="_blank">${icon("chat")}Nhắn Đậu</a>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="footer">
  <div class="wrap footer-grid">
    <div>
      <a class="logo logo-light" href="/">${logo}<span>Đậu <b>keyboard</b></span></a>
      <p>${esc(site.tagline)}</p>
    </div>
    <div>
      <h2>Sản phẩm</h2>
      <ul>${site.categories.map((c) => `<li><a href="${c.path}">${esc(c.name)}</a></li>`).join("")}</ul>
    </div>
    <div>
      <h2>Hỗ trợ</h2>
      <ul><li><a href="/tu-van/">Tư vấn chọn phím</a></li><li><a href="/dat-hang/">Cách đặt hàng</a></li><li><a href="/bao-hanh-doi-tra/">Bảo hành, đổi trả</a></li><li><a href="/gioi-thieu/">Về Đậu keyboard</a></li></ul>
    </div>
    <div>
      <h2>Nhắn đặt hàng</h2>
      <ul><li><a href="${site.messenger}" rel="noopener" target="_blank">Messenger</a></li><li><a href="${site.threads}" rel="noopener" target="_blank">Threads ${esc(site.threadsHandle)}</a></li></ul>
    </div>
  </div>
  <div class="wrap footer-bottom">© ${new Date().getFullYear()} ${esc(site.name)}</div>
</footer>
<div class="toast" role="status" aria-live="polite"></div>
<script src="/app.js" defer></script>
</body>
</html>
`;
}

const colorsOf = (p) => uniq(p.variants.map((v) => v.color));

function card(p, rank) {
  const first = p.variants[0].color;
  const ph = firstPhoto(p);
  const media = ph
    ? `<img src="${ph.src}" alt="${esc(typeName(p))} ${esc(p.name)} màu ${esc(ph.color)}" loading="lazy" width="1200" height="900">`
    : artBox(p.layout, first, `Ảnh minh hoạ ${p.name} màu ${first}`);
  return `<a class="card" href="/p/${p.slug}/">
  <div class="card-media">${media}${rank ? `<span class="badge">Bán chạy #${rank}</span>` : ""}</div>
  <div class="card-body">
    <p class="card-tag">${typeName(p)} · ${esc(p.layoutText.split(" (")[0])}</p>
    <h3>${esc(p.name)}</h3>
    <div class="swatches" aria-label="Màu: ${esc(colorsOf(p).join(", "))}">${colorsOf(p).map(swatch).join("")}<span class="sw-n">${colorsOf(p).length} màu</span></div>
    <p class="card-price"><span>từ</span> ${vnd(minPrice(p))}</p>
  </div>
</a>`;
}

function matches(p, filter) { return Object.entries(filter).every(([k, v]) => p[k] === v); }

function orderMsg(p, v) {
  return `Đậu ơi, mình muốn hỏi ${typeName(p).toLowerCase()} ${p.name}${v ? ` màu ${v.color}${v.switch !== "Giả cơ" ? `, switch ${v.switch}` : ""}` : ""}. Còn hàng không ạ?`;
}
function ctaButtons(copyMsg) {
  return `<div class="btns">
    <a class="btn btn-primary" href="${site.messenger}" rel="noopener" target="_blank">${icon("chat")}Nhắn Messenger</a>
    <a class="btn btn-dark" href="${site.threads}" rel="noopener" target="_blank">Threads ${esc(site.threadsHandle)}</a>
    ${copyMsg ? `<button class="btn btn-ghost" type="button" data-copy="${esc(copyMsg)}">${icon("copy")}Copy tin nhắn</button>` : ""}
  </div>`;
}
const perks = `<ul class="perks">
  <li>${icon("truck")}<span><b>Freeship</b> mọi đơn</span></li>
  <li>${icon("clock")}<span><b>Trước 17h</b> gửi trong ngày</span></li>
  <li>${icon("shield")}<span><b>Đổi trả 1 tháng</b> lỗi NSX</span></li>
  <li>${icon("wrench")}<span><b>Hỗ trợ kỹ thuật</b> trọn đời</span></li>
</ul>`;

// ---------- Trang sản phẩm ----------
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
const ranked = [...products].sort((a, b) => a.bestSeller - b.bestSeller);
const rankOf = (p) => ranked.indexOf(p) + 1;

for (const p of products) {
  const cat = site.categories.find((c) => !c.parent && matches(p, c.filter));
  const sub = site.categories.find((c) => c.parent && matches(p, c.filter));
  const trail = [{ name: "Trang chủ", path: "/" }];
  if (cat) trail.push({ name: cat.name, path: cat.path });
  if (sub) trail.push({ name: sub.name, path: sub.path });
  trail.push({ name: p.name, path: `/p/${p.slug}/` });

  const missing = [];
  { const noPh = uniq(p.variants.map((v) => v.color)).filter((c) => !photos(p, c).length); if (noPh.length) missing.push(`ảnh thật màu ${noPh.join(", ")}`); }
  if (!p.youtube) missing.push("video gõ thử");
  if (!p.ownerNote) missing.push("nhận xét của chị (2-3 câu)");
  if (missing.length) todos.push(`- **${p.name}** (/p/${p.slug}/): thiếu ${missing.join(", ")}`);

  const colors = colorsOf(p);
  const anyPhoto = colors.some((c) => photos(p, c).length);
  const gallery = `<div class="gallery">${colors.map((c, i) => {
    const ph = photos(p, c);
    const inner = ph.length
      ? ph.map((src, j) => `<img src="${src}" alt="${esc(typeName(p))} ${esc(p.name)} màu ${esc(c)}${ph.length > 1 ? ` ảnh ${j + 1}` : ""}" width="1200" height="900"${i || j ? ' loading="lazy"' : ""}>`).join("")
      : artBox(p.layout, c, `Ảnh minh hoạ ${p.name} màu ${c}`, "art-big");
    return `<div class="art-slot" data-color="${esc(c)}"${i ? " hidden" : ""}>${inner}</div>`;
  }).join("")}<p class="art-note">${anyPhoto ? "Ảnh thật do Đậu chụp. Màu chưa có ảnh đang dùng hình minh hoạ." : "Ảnh minh hoạ màu sắc. Ảnh thật đang cập nhật."}</p></div>`;

  const video = p.youtube
    ? `<section class="block"><h2>Nghe tiếng gõ ${esc(p.name)}</h2><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(p.youtube)}" title="Tiếng gõ ${esc(p.name)}" loading="lazy" allowfullscreen></iframe></div></section>`
    : "";
  const note = p.ownerNote
    ? `<section class="block owner-note"><h2>${icon("sparkle")}Đậu gõ thử thấy gì</h2><p>${esc(p.ownerNote)}</p></section>` : "";
  const related = (p.related || []).map((s) => bySlug[s]).filter(Boolean);
  const v0 = p.variants[0];

  const schema = [{
    "@context": "https://schema.org", "@type": "Product",
    name: `${typeName(p)} ${p.name}`, brand: { "@type": "Brand", name: p.brand }, description: p.summary,
    ...(firstPhoto(p) ? { image: uniq(p.variants.map((v) => v.color)).flatMap((c) => photos(p, c)).map((i) => site.url + i) } : {}),
    offers: { "@type": "AggregateOffer", priceCurrency: "VND", lowPrice: minPrice(p), highPrice: maxPrice(p),
      offerCount: p.variants.length, availability: "https://schema.org/InStock", seller: { "@type": "Organization", name: site.name } },
  }, breadcrumb(trail)];

  const body = `<div class="wrap">${crumbsHtml(trail)}</div>
<article class="wrap product">
  <div class="p-top">
    ${gallery}
    <div class="p-info">
      <p class="eyebrow">${typeName(p)} · ${esc(p.brand)}${rankOf(p) <= 9 ? ` · <span class="hot">Bán chạy #${rankOf(p)}</span>` : ""}</p>
      <h1>${typeName(p)} ${esc(p.name)}</h1>
      <p class="p-price" data-price>${p.variants.length > 1 ? priceRange(p) : vnd(v0.price)}</p>
      <p class="p-sum">${esc(p.summary)}</p>
      <fieldset class="picker">
        <legend>Chọn màu${uniq(p.variants.map((v) => v.switch)).length > 1 ? " và switch" : ""}</legend>
        <div class="opts">${p.variants.map((v, i) => `<label class="opt"><input type="radio" name="v" value="${i}" data-color="${esc(v.color)}" data-price="${vnd(v.price)}" data-msg="${esc(orderMsg(p, v))}"${i === 0 ? " checked" : ""}>${swatch(v.color)}<span><b>${esc(v.color)}</b>${v.switch !== "Giả cơ" ? `<small>Switch ${esc(v.switch)}</small>` : ""}</span><em>${vnd(v.price)}</em></label>`).join("")}</div>
      </fieldset>
      <div class="order">
        ${ctaButtons(orderMsg(p, v0))}
        <p class="hint">Chọn màu rồi bấm <b>Copy tin nhắn</b>, dán vào Messenger hoặc Threads là Đậu biết chị/anh cần mẫu nào.</p>
      </div>
      ${perks}
      <p class="charge">${icon("bolt")}<span><b>Lưu ý sạc:</b> không cắm sạc trực tiếp vào ổ điện, chỉ sạc qua máy tính, laptop hoặc sạc dự phòng.</span></p>
    </div>
  </div>
  ${video}
  ${note}
  ${p.highlights?.length ? `<section class="block"><h2>Điểm nổi bật</h2><ul class="hl-list">${p.highlights.map((h) => `<li>${icon("check")}<span>${esc(h)}</span></li>`).join("")}</ul></section>` : ""}
  <div class="p-grid">
    <section class="block">
      <h2>Thông số chính</h2>
      <table class="specs">
        <tr><th scope="row">Loại</th><td>${typeName(p)}</td></tr>
        <tr><th scope="row">Hãng</th><td>${esc(p.brand)}</td></tr>
        <tr><th scope="row">Layout</th><td>${esc(p.layoutText)}</td></tr>
        <tr><th scope="row">Kết nối</th><td>${esc(p.connection)}</td></tr>
        <tr><th scope="row">Switch</th><td>${esc(uniq(p.variants.map((v) => v.switch)).join(", "))}</td></tr>
        <tr><th scope="row">Màu</th><td>${esc(colors.join(", "))}</td></tr>
      </table>
    </section>
    <section class="block fit">
      <div class="fit-yes"><h2>${icon("check")}Hợp với ai</h2><ul>${p.fitFor.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
      <div class="fit-no"><h2>${icon("x")}Chưa hợp nếu</h2><ul>${p.notFor.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
    </section>
  </div>
  ${related.length ? `<section class="block"><h2>Mẫu nên xem thêm</h2><div class="grid grid-3">${related.map((r) => card(r)).join("")}</div></section>` : ""}
</article>`;

  write(`/p/${p.slug}/`, layout({ path: `/p/${p.slug}/`, title: `${p.title} | ${site.name}`, description: p.description, body, schema }));
}

// ---------- Trang danh mục ----------
const liveCats = [];
for (const c of site.categories) {
  const items = products.filter((p) => matches(p, c.filter)).sort((a, b) => a.bestSeller - b.bestSeller);
  if (items.length < 2) { console.log(`Bỏ qua danh mục ${c.path}: chỉ có ${items.length} sản phẩm`); continue; }
  liveCats.push({ ...c, items });
  const parent = c.parent && site.categories.find((x) => x.slug === c.parent);
  const trail = [{ name: "Trang chủ", path: "/" }];
  if (parent) trail.push({ name: parent.name, path: parent.path });
  trail.push({ name: c.name, path: c.path });
  const siblings = site.categories.filter((x) => x.parent === (c.parent || c.slug) || x.slug === (c.parent || c.slug));
  const body = `<div class="wrap">${crumbsHtml(trail)}</div>
<section class="wrap cat-head">
  <h1>${esc(c.name)}</h1>
  <p class="lead">${esc(c.intro)}</p>
  ${siblings.length > 1 ? `<div class="chips">${siblings.map((x) => `<a class="chip"${x.slug === c.slug ? ' aria-current="page"' : ""} href="${x.path}">${esc(x.name)}</a>`).join("")}</div>` : ""}
  <p class="count">${items.length} mẫu · giá từ ${vnd(Math.min(...items.map(minPrice)))}</p>
</section>
<section class="wrap"><div class="grid">${items.map((p) => card(p)).join("")}</div></section>
${ctaBand()}`;
  write(c.path, layout({ path: c.path, title: `${c.title} | ${site.name}`, description: c.description, body,
    schema: [breadcrumb(trail), { "@context": "https://schema.org", "@type": "ItemList",
      itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${site.url}/p/${p.slug}/` })) }] }));
}

function ctaBand() {
  return `<section class="wrap"><div class="cta-band">
  <div><h2>Phân vân chưa biết chọn mẫu nào?</h2><p>Nhắn Đậu bàn của chị/anh rộng bao nhiêu, gõ văn phòng hay chơi game, thích êm hay thích kêu. Đậu chọn giúp đúng mẫu.</p></div>
  ${ctaButtons()}
</div></section>`;
}

// ---------- Trang tĩnh ----------
const pagesDir = path.join(ROOT, "content/pages");
for (const f of fs.readdirSync(pagesDir).filter((f) => f.endsWith(".html"))) {
  const { meta, body: html } = readMeta(path.join(pagesDir, f));
  const slug = f.replace(/\.html$/, "");
  const review = meta.review === "true";
  if (review) todos.push(`- Trang **/${slug}/** đang ở chế độ nháp (review: true): chị đọc, sửa, điền khung vàng rồi báo Claude bỏ nháp`);
  const trail = [{ name: "Trang chủ", path: "/" }, { name: meta.h1, path: `/${slug}/` }];
  const body = `<div class="wrap">${crumbsHtml(trail)}</div><article class="wrap prose"><h1>${esc(meta.h1)}</h1>${html}</article>${ctaBand()}`;
  write(`/${slug}/`, layout({ path: `/${slug}/`, title: `${meta.title} | ${site.name}`, description: meta.description, body, review, schema: [breadcrumb(trail)] }));
}

// ---------- Bài tư vấn ----------
function postCard(a) {
  return `<a class="post-card" href="/tu-van/${a.slug}/">
  <span class="post-ic">${icon("book")}</span>
  <div><h3>${esc(a.h1)}${a.review ? ' <span class="draft">Nháp</span>' : ""}</h3><p>${esc(a.excerpt || a.description)}</p><span class="more">Đọc bài ${icon("arrow")}</span></div>
</a>`;
}
for (const a of posts) {
  if (a.review) todos.push(`- Bài tư vấn **/tu-van/${a.slug}/** đang nháp: chị thêm ảnh/video, đọc duyệt rồi báo Claude đăng`);
  const trail = [{ name: "Trang chủ", path: "/" }, { name: "Tư vấn chọn phím", path: "/tu-van/" }, { name: a.h1, path: `/tu-van/${a.slug}/` }];
  // Mục lục tự động từ các thẻ h2
  let n = 0; const toc = [];
  const html = a.body.replace(/<h2>(.*?)<\/h2>/g, (_, t) => { const id = `muc-${++n}`; toc.push({ id, t }); return `<h2 id="${id}">${t}</h2>`; });
  const prods = (a.products || "").split(",").map((s) => bySlug[s.trim()]).filter(Boolean);
  const body = `<div class="wrap">${crumbsHtml(trail)}</div>
<article class="wrap article">
  <header class="art-head">
    <p class="eyebrow">Tư vấn chọn phím</p>
    <h1>${esc(a.h1)}</h1>
    <p class="meta">Đậu keyboard · Cập nhật ${esc((a.updated || a.date || BUILD_DATE).split("-").reverse().join("/"))}</p>
  </header>
  ${toc.length > 2 ? `<nav class="toc" aria-label="Mục lục"><p>Trong bài này</p><ol>${toc.map((x) => `<li><a href="#${x.id}">${x.t.replace(/<[^>]+>/g, "")}</a></li>`).join("")}</ol></nav>` : ""}
  <div class="prose">${html}</div>
  ${prods.length ? `<section class="block"><h2>Mẫu nhắc tới trong bài</h2><div class="grid grid-3">${prods.map((p) => card(p)).join("")}</div></section>` : ""}
</article>
${ctaBand()}`;
  write(`/tu-van/${a.slug}/`, layout({ path: `/tu-van/${a.slug}/`, title: `${a.title} | ${site.name}`, description: a.description, body, review: a.review, ogType: "article",
    schema: [breadcrumb(trail), { "@context": "https://schema.org", "@type": "Article", headline: a.h1, description: a.description,
      datePublished: a.date, dateModified: a.updated || a.date, inLanguage: "vi",
      author: { "@type": "Organization", name: site.name, url: site.url }, publisher: { "@type": "Organization", name: site.name } }] }));
}
{
  const published = posts.filter((a) => !a.review);
  const trail = [{ name: "Trang chủ", path: "/" }, { name: "Tư vấn chọn phím", path: "/tu-van/" }];
  const body = `<div class="wrap">${crumbsHtml(trail)}</div>
<section class="wrap cat-head"><h1>Tư vấn chọn bàn phím</h1>
<p class="lead">Chọn layout, chọn switch, so sánh từng cặp mẫu, cách dùng và xử lý lỗi. Viết từ chính những câu khách hỏi Đậu mỗi ngày.</p></section>
<section class="wrap"><div class="posts">${published.map(postCard).join("") || "<p>Các bài tư vấn đầu tiên đang được Đậu hoàn thiện, quay lại sau ít hôm nhé.</p>"}</div></section>
${ctaBand()}`;
  write("/tu-van/", layout({ path: "/tu-van/", title: `Tư vấn chọn bàn phím cơ, giả cơ | ${site.name}`,
    description: "Hướng dẫn chọn bàn phím cơ, bàn phím giả cơ, layout, switch, so sánh mẫu và cách sử dụng từ Đậu keyboard.",
    body, review: published.length === 0, schema: [breadcrumb(trail)] }));
}

// ---------- Trang chủ ----------
{
  const hero = bySlug["aula-s75-pro"] || ranked[0];
  const heroColor = hero.variants.find((v) => /hồng đào/i.test(v.color))?.color || hero.variants[0].color;
  const catTiles = liveCats.map((c) => {
    const p = c.items[0];
    return `<a class="cat-tile" href="${c.path}" style="--tile:${palette(p.variants[0].color).bg}">
  <div><h3>${esc(c.name)}</h3><p>${c.items.length} mẫu · từ ${vnd(Math.min(...c.items.map(minPrice)))}</p><span class="more">Xem ngay ${icon("arrow")}</span></div>
  ${artBox(p.layout, p.variants[0].color, `Minh hoạ ${c.name}`, "art-tile")}
</a>`;
  }).join("");
  const body = `<section class="hero">
  <div class="wrap hero-in">
    <div class="hero-text">
      <p class="eyebrow">${icon("sparkle")}Shop bàn phím nhỏ, tư vấn kỹ</p>
      <h1>Bàn phím cơ xinh, gõ sướng, <span class="hl">giá dưới 800k</span></h1>
      <p class="lead">Aula, Lingbao, Xinmeng đủ màu pastel, kết nối 3 mode dây, 2.4G, Bluetooth. Giá từng màu ghi rõ, phân vân thì nhắn Đậu chọn giúp.</p>
      ${ctaButtons()}
      <p class="hero-note">Freeship mọi đơn · COD cọc 30k · Đổi trả 1 tháng</p>
    </div>
    <div class="hero-art">
      <div class="blob" aria-hidden="true"></div>
      ${artBox(hero.layout, heroColor, `Minh hoạ ${hero.name} màu ${heroColor}`, "art-hero")}
      <a class="hero-tag" href="/p/${hero.slug}/"><span>${esc(hero.name)}</span><b>từ ${vnd(minPrice(hero))}</b></a>
    </div>
  </div>
</section>
<section class="wrap perks-wrap">${perks}</section>
<section class="wrap block">
  <div class="sec-head"><h2>Chọn theo nhu cầu</h2></div>
  <div class="cat-tiles">${catTiles}</div>
</section>
<section class="wrap block">
  <div class="sec-head"><h2>Mẫu bán chạy nhất ở Đậu</h2><a href="/ban-phim-co/">Xem tất cả ${icon("arrow")}</a></div>
  <div class="grid">${ranked.map((p, i) => card(p, i + 1)).join("")}</div>
</section>
${posts.filter((a) => !a.review).length ? `<section class="wrap block"><div class="sec-head"><h2>Tư vấn chọn phím</h2><a href="/tu-van/">Tất cả bài ${icon("arrow")}</a></div><div class="posts">${posts.filter((a) => !a.review).slice(0, 3).map(postCard).join("")}</div></section>` : ""}
<section class="wrap block how">
  <div class="sec-head"><h2>Mua ở Đậu chỉ 3 bước</h2></div>
  <ol class="steps-3">
    <li><span>1</span><h3>Chọn mẫu</h3><p>Xem màu, switch và giá trên web, bấm Copy tin nhắn.</p></li>
    <li><span>2</span><h3>Nhắn Đậu</h3><p>Dán vào Messenger hoặc Threads, Đậu báo còn hàng và tư vấn thêm.</p></li>
    <li><span>3</span><h3>Cọc 30k, nhận hàng</h3><p>Gửi địa chỉ, chốt trước 17h là hàng đi ngay trong ngày.</p></li>
  </ol>
</section>
${ctaBand()}`;
  write("/", layout({ path: "/", title: `${site.name}: bàn phím cơ, giả cơ không dây 3 mode giá tốt`,
    description: "Đậu keyboard bán bàn phím cơ và giả cơ 3 mode Aula F75, S75 Pro, Lingbao K98, K87, Xinmeng M87 Lite, Aula S99. Freeship mọi đơn, nhắn Messenger hoặc Threads để chốt.",
    body, schema: [
      { "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, sameAs: [site.messenger, site.threads] },
      { "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, inLanguage: "vi" }] }));
}

// ---------- 404 ----------
write("/404.html", layout({ path: "/404.html", noindex: true, title: `Không tìm thấy trang | ${site.name}`, description: "Trang không tồn tại.",
  body: `<section class="wrap cat-head center"><h1>Ui, trang này gõ trượt phím rồi</h1><p class="lead">Không tìm thấy trang chị/anh cần. Về <a href="/">trang chủ</a> hoặc xem <a href="/ban-phim-co/">bàn phím cơ</a> nhé.</p></section>` }));

// ---------- Tệp tĩnh, sitemap, robots ----------
fs.cpSync(path.join(ROOT, "public"), OUT, { recursive: true });
write("/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${site.url}${u}</loc><lastmod>${BUILD_DATE}</lastmod></url>`).join("\n")}
</urlset>
`);
write("/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
fs.writeFileSync(path.join(ROOT, "VIEC-CAN-LAM.md"), `# Việc chị Đậu cần bổ sung (tự tạo khi build ${BUILD_DATE})\n\n${todos.join("\n")}\n`);
console.log(`Xong: ${sitemap.length} trang trong sitemap, ${todos.length} việc cần bổ sung (xem VIEC-CAN-LAM.md)`);
