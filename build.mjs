// Đậu keyboard: trình dựng web tĩnh, không cần cài thêm gì.
// Chạy: node build.mjs  ->  kết quả nằm trong thư mục dist/
import fs from "node:fs";
import path from "node:path";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, "dist");
const site = readJSON("data/site.json");
const products = readJSON("data/products.json");
const BUILD_DATE = new Date().toISOString().slice(0, 10);
fs.rmSync(OUT, { recursive: true, force: true });

function readJSON(p) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
}
function esc(s = "") {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function vnd(n) {
  return n.toLocaleString("vi-VN").replace(/,/g, ".") + "đ";
}
function priceRange(p) {
  const prices = p.variants.map((v) => v.price);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  return lo === hi ? vnd(lo) : `${vnd(lo)} – ${vnd(hi)}`;
}
function minPrice(p) {
  return Math.min(...p.variants.map((v) => v.price));
}
function typeName(p) {
  return p.type === "co" ? "Bàn phím cơ" : "Bàn phím giả cơ";
}
function fill(str) {
  return str.replace(/\{\{(\w+)\}\}/g, (_, k) => esc(site[k] ?? ""));
}
function write(urlPath, html) {
  const file = urlPath.endsWith("/")
    ? path.join(OUT, urlPath, "index.html")
    : path.join(OUT, urlPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
function jsonld(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
}
function breadcrumb(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem", position: i + 1, name: it.name, item: site.url + it.path,
    })),
  };
}
function crumbsHtml(items) {
  return `<nav class="crumbs" aria-label="Breadcrumb">${items
    .map((it, i) => i === items.length - 1
      ? `<span>${esc(it.name)}</span>`
      : `<a href="${it.path}">${esc(it.name)}</a>`)
    .join(" / ")}</nav>`;
}

const sitemap = []; // các trang được đưa vào sitemap.xml
const todos = [];   // việc chị Đậu cần bổ sung

const nav = [
  ...site.categories.filter((c) => !c.parent).map((c) => ({ path: c.path, name: c.name })),
  { path: "/dat-hang/", name: "Cách đặt hàng" },
  { path: "/gioi-thieu/", name: "Giới thiệu" },
];

function layout({ path: urlPath, title, description, body, schema = [], noindex = false, review = false }) {
  if (!noindex && !review) sitemap.push(urlPath);
  const canonical = site.url + urlPath;
  return `<!doctype html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${noindex || review ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="vi_VN">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
${schema.map(jsonld).join("\n")}
</head>
<body${review ? ' class="review"' : ""}>
<header class="top">
  <div class="wrap top-in">
    <a class="logo" href="/"><span class="bean" aria-hidden="true"></span>Đậu keyboard</a>
    <nav class="menu">${nav.map((n) => `<a href="${n.path}">${esc(n.name)}</a>`).join("")}</nav>
  </div>
</header>
<main class="wrap">
${body}
</main>
<footer class="foot">
  <div class="wrap">
    <p><strong>${esc(site.name)}</strong>: ${esc(site.tagline)}</p>
    <p>Nhắn đặt hàng: <a href="${site.messenger}" rel="noopener">Messenger</a> · <a href="${site.threads}" rel="noopener">Threads ${esc(site.threadsHandle)}</a></p>
    <p><a href="/dat-hang/">Cách đặt hàng</a> · <a href="/bao-hanh-doi-tra/">Bảo hành, đổi trả</a> · <a href="/gioi-thieu/">Giới thiệu</a></p>
  </div>
</footer>
<script src="/app.js" defer></script>
</body>
</html>
`;
}

function card(p) {
  const img = p.images[0]
    ? `<img src="${p.images[0]}" alt="${esc(p.name)}" loading="lazy" width="600" height="400">`
    : `<div class="ph" aria-hidden="true"><span>${esc(p.name)}</span></div>`;
  return `<a class="card" href="/p/${p.slug}/">
  ${img}
  <div class="card-b">
    <span class="tag">${typeName(p)} · ${esc(p.layoutText.split(" (")[0])}</span>
    <h3>${esc(p.name)}</h3>
    <p class="price">từ ${vnd(minPrice(p))}</p>
    <p class="muted">${esc(p.variants.map((v) => v.color).filter((c, i, a) => a.indexOf(c) === i).join(", "))}</p>
  </div>
</a>`;
}

function matches(p, filter) {
  return Object.entries(filter).every(([k, v]) => p[k] === v);
}

function orderBox(p, variant) {
  const msg = `Đậu ơi, mình muốn hỏi ${typeName(p).toLowerCase()} ${p.name}${variant ? ` màu ${variant.color}${variant.switch !== "Giả cơ" ? `, switch ${variant.switch}` : ""}` : ""}. Còn hàng không ạ?`;
  return `<div class="order">
  <p class="order-t">Chốt đơn qua tin nhắn, Đậu trả lời nhanh nhất có thể</p>
  <div class="btns">
    <a class="btn btn-m" href="${site.messenger}" rel="noopener" target="_blank">Nhắn Messenger</a>
    <a class="btn btn-t" href="${site.threads}" rel="noopener" target="_blank">Nhắn Threads ${esc(site.threadsHandle)}</a>
    <button class="btn btn-c" type="button" data-copy="${esc(msg)}">Copy tin nhắn</button>
  </div>
  <p class="muted small">Freeship mọi đơn · COD cọc 30k · Chốt trước 17h gửi trong ngày. Bấm “Copy tin nhắn” rồi dán vào Messenger/Threads cho nhanh.</p>
</div>`;
}

// ---------- Trang sản phẩm ----------
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
for (const p of products) {
  const cat = site.categories.find((c) => !c.parent && matches(p, c.filter));
  const sub = site.categories.find((c) => c.parent && matches(p, c.filter));
  const trail = [{ name: "Trang chủ", path: "/" }];
  if (cat) trail.push({ name: cat.name, path: cat.path });
  if (sub) trail.push({ name: sub.name, path: sub.path });
  trail.push({ name: p.name, path: `/p/${p.slug}/` });

  const missing = [];
  if (!p.images.length) missing.push("ảnh thật");
  if (!p.youtube) missing.push("video gõ thử");
  if (!p.ownerNote) missing.push("nhận xét của chị (2-3 câu)");
  if (missing.length) todos.push(`- **${p.name}** (/p/${p.slug}/): thiếu ${missing.join(", ")}`);

  const gallery = p.images.length
    ? `<div class="gallery">${p.images.map((src, i) => `<img src="${src}" alt="${esc(p.name)} ảnh ${i + 1}" ${i ? 'loading="lazy"' : ""} width="900" height="600">`).join("")}</div>`
    : `<div class="ph ph-big" aria-hidden="true"><span>${esc(p.name)}</span><small>Ảnh thật đang cập nhật</small></div>`;

  const video = p.youtube
    ? `<section><h2>Nghe tiếng gõ ${esc(p.name)}</h2><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(p.youtube)}" title="Tiếng gõ ${esc(p.name)}" loading="lazy" allowfullscreen></iframe></div></section>`
    : "";

  const note = p.ownerNote
    ? `<section class="note"><h2>Đậu gõ thử thấy gì</h2><p>${esc(p.ownerNote)}</p></section>`
    : "";

  const related = (p.related || []).map((s) => bySlug[s]).filter(Boolean);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: `${typeName(p)} ${p.name}`,
      brand: { "@type": "Brand", name: p.brand },
      description: p.summary,
      ...(p.images.length ? { image: p.images.map((i) => site.url + i) } : {}),
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "VND",
        lowPrice: Math.min(...p.variants.map((v) => v.price)),
        highPrice: Math.max(...p.variants.map((v) => v.price)),
        offerCount: p.variants.length,
        availability: "https://schema.org/InStock",
        seller: { "@type": "Organization", name: site.name },
      },
    },
    breadcrumb(trail),
  ];

  const body = `${crumbsHtml(trail)}
<article class="product">
  <div class="p-top">
    ${gallery}
    <div class="p-info">
      <h1>${typeName(p)} ${esc(p.name)}</h1>
      <p class="price big">${priceRange(p)}</p>
      <p>${esc(p.summary)}</p>
      <table class="variants">
        <thead><tr><th>Màu</th><th>Switch</th><th>Giá</th></tr></thead>
        <tbody>${p.variants.map((v) => `<tr><td>${esc(v.color)}</td><td>${esc(v.switch)}</td><td>${vnd(v.price)}</td></tr>`).join("")}</tbody>
      </table>
      ${orderBox(p, p.variants.length === 1 ? p.variants[0] : null)}
    </div>
  </div>
  ${video}
  ${note}
  <section>
    <h2>Thông số chính</h2>
    <table class="specs">
      <tr><th>Loại</th><td>${typeName(p)}</td></tr>
      <tr><th>Hãng</th><td>${esc(p.brand)}</td></tr>
      <tr><th>Layout</th><td>${esc(p.layoutText)}</td></tr>
      <tr><th>Kết nối</th><td>${esc(p.connection)}</td></tr>
      <tr><th>Switch</th><td>${esc([...new Set(p.variants.map((v) => v.switch))].join(", "))}</td></tr>
    </table>
  </section>
  <div class="warn small"><strong>Lưu ý sạc:</strong> không cắm sạc trực tiếp vào ổ điện, chỉ sạc qua máy tính, laptop hoặc sạc dự phòng. <a href="/bao-hanh-doi-tra/">Xem bảo hành</a></div>
  <section class="fit">
    <div><h2>Hợp với ai</h2><ul>${p.fitFor.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
    <div><h2>Chưa hợp nếu</h2><ul>${p.notFor.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
  </section>
  ${related.length ? `<section><h2>Mẫu nên xem thêm</h2><div class="grid">${related.map(card).join("")}</div></section>` : ""}
</article>`;

  write(`/p/${p.slug}/`, layout({
    path: `/p/${p.slug}/`, title: `${p.title} | ${site.name}`, description: p.description, body, schema,
  }));
}

// ---------- Trang danh mục (chỉ tạo khi có từ 2 sản phẩm, tránh trang mỏng) ----------
for (const c of site.categories) {
  const items = products.filter((p) => matches(p, c.filter)).sort((a, b) => a.bestSeller - b.bestSeller);
  if (items.length < 2) { console.log(`Bỏ qua danh mục ${c.path}: chỉ có ${items.length} sản phẩm`); continue; }
  const parent = c.parent && site.categories.find((x) => x.slug === c.parent);
  const trail = [{ name: "Trang chủ", path: "/" }];
  if (parent) trail.push({ name: parent.name, path: parent.path });
  trail.push({ name: c.name, path: c.path });
  const children = site.categories.filter((x) => x.parent === c.slug);
  const body = `${crumbsHtml(trail)}
<h1>${esc(c.name)}</h1>
<p class="lead">${esc(c.intro)}</p>
${children.length ? `<p class="chips">${children.map((x) => `<a class="chip" href="${x.path}">${esc(x.name)}</a>`).join("")}</p>` : ""}
<div class="grid">${items.map(card).join("")}</div>`;
  write(c.path, layout({
    path: c.path, title: `${c.title} | ${site.name}`, description: c.description, body,
    schema: [breadcrumb(trail), {
      "@context": "https://schema.org", "@type": "ItemList",
      itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${site.url}/p/${p.slug}/` })),
    }],
  }));
}

// ---------- Trang tĩnh ----------
const pagesDir = path.join(ROOT, "content/pages");
for (const f of fs.readdirSync(pagesDir).filter((f) => f.endsWith(".html"))) {
  const raw = fs.readFileSync(path.join(pagesDir, f), "utf8");
  const m = raw.match(/^<!--([\s\S]*?)-->/);
  const meta = {};
  (m ? m[1] : "").split("\n").forEach((l) => {
    const i = l.indexOf(":");
    if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim();
  });
  const slug = f.replace(/\.html$/, "");
  const review = meta.review === "true";
  if (review) todos.push(`- Trang **/${slug}/** đang ở chế độ nháp (review: true): chị đọc, sửa, điền khung vàng rồi báo Claude bỏ nháp`);
  const trail = [{ name: "Trang chủ", path: "/" }, { name: meta.h1, path: `/${slug}/` }];
  const body = `${crumbsHtml(trail)}<article class="prose"><h1>${esc(meta.h1)}</h1>${fill(raw.replace(/^<!--[\s\S]*?-->/, ""))}</article>`;
  write(`/${slug}/`, layout({
    path: `/${slug}/`, title: `${meta.title} | ${site.name}`, description: meta.description, body,
    review, schema: [breadcrumb(trail)],
  }));
}

// ---------- Trang chủ ----------
{
  const best = [...products].sort((a, b) => a.bestSeller - b.bestSeller);
  const cats = site.categories.filter((c) => products.filter((p) => matches(p, c.filter)).length >= 2);
  const body = `<section class="hero">
  <h1>Bàn phím cơ, giả cơ không dây dưới 800k: chọn đúng phím, nhắn là chốt</h1>
  <p class="lead">Đậu keyboard bán bàn phím cơ, bàn phím giả cơ 3 mode của Aula, Lingbao, Xinmeng. Mỗi mẫu ghi rõ layout, switch, giá từng màu. Phân vân thì nhắn Đậu tư vấn.</p>
  <div class="btns">
    <a class="btn btn-m" href="${site.messenger}" rel="noopener" target="_blank">Nhắn Messenger</a>
    <a class="btn btn-t" href="${site.threads}" rel="noopener" target="_blank">Threads ${esc(site.threadsHandle)}</a>
  </div>
</section>
<section>
  <h2>Chọn theo nhu cầu</h2>
  <div class="chips">${cats.map((c) => `<a class="chip" href="${c.path}">${esc(c.name)}</a>`).join("")}</div>
</section>
<section>
  <h2>Mẫu bán chạy nhất ở Đậu</h2>
  <div class="grid">${best.map(card).join("")}</div>
</section>
<section class="how">
  <h2>Mua ở Đậu thế nào?</h2>
  <ol class="steps">
    <li><strong>Chọn mẫu</strong> trên web, xem màu, switch, giá.</li>
    <li><strong>Nhắn Đậu</strong> qua Messenger hoặc Threads, Đậu kiểm hàng và tư vấn thêm.</li>
    <li><strong>Gửi địa chỉ</strong>, Đậu đóng gói và gửi mã vận đơn.</li>
  </ol>
  <p><a href="/dat-hang/">Xem chi tiết cách đặt hàng →</a></p>
</section>`;
  write("/", layout({
    path: "/", title: `${site.name}: bàn phím cơ, giả cơ không dây 3 mode giá tốt`,
    description: "Đậu keyboard bán bàn phím cơ và giả cơ 3 mode Aula F75, S75 Pro, Lingbao K98, K87, Xinmeng M87 Lite, Aula S99. Giá từng màu rõ ràng, nhắn Messenger hoặc Threads để chốt.",
    body,
    schema: [
      { "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, sameAs: [site.messenger, site.threads] },
      { "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, inLanguage: "vi" },
    ],
  }));
}

// ---------- 404 ----------
write("/404.html", layout({
  path: "/404.html", noindex: true, title: `Không tìm thấy trang | ${site.name}`, description: "Trang không tồn tại.",
  body: `<section class="hero"><h1>Trang này gõ trượt phím rồi 😅</h1><p class="lead">Không tìm thấy trang chị/anh cần. Về <a href="/">trang chủ</a> hoặc nhắn Đậu qua <a href="${site.messenger}">Messenger</a>.</p></section>`,
}));

// ---------- Tệp tĩnh, sitemap, robots ----------
fs.cpSync(path.join(ROOT, "public"), OUT, { recursive: true });
write("/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${site.url}${u}</loc><lastmod>${BUILD_DATE}</lastmod></url>`).join("\n")}
</urlset>
`);
write("/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);

fs.writeFileSync(path.join(ROOT, "VIEC-CAN-LAM.md"),
  `# Việc chị Đậu cần bổ sung (tự tạo khi build ${BUILD_DATE})\n\n${todos.join("\n")}\n`);

console.log(`Xong: ${sitemap.length} trang trong sitemap, ${todos.length} việc cần bổ sung (xem VIEC-CAN-LAM.md)`);
