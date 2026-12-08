// "Lính" Gemini: viết bài nháp theo brief trong writer/briefs.json
// Chạy: GEMINI_API_KEY=... node writer/viet-bai.mjs [slug1,slug2]   (không có slug = mọi brief "cho-gemini")
// Kết quả: content/tu-van/<slug>.html ở chế độ nháp (review: true). Claude sẽ biên tập trước khi đăng.
import fs from "node:fs";
import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error("Thiếu GEMINI_API_KEY (đặt trong GitHub Secrets)."); process.exit(1); }
let MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const rules = fs.readFileSync(path.join(ROOT, "writer/LUAT-VIET.md"), "utf8");
const briefsFile = path.join(ROOT, "writer/briefs.json");
const briefs = JSON.parse(fs.readFileSync(briefsFile, "utf8"));
const products = JSON.parse(fs.readFileSync(path.join(ROOT, "data/products.json"), "utf8"));
const want = (process.argv[2] || "").split(",").map((s) => s.trim()).filter(Boolean);
const todo = briefs.filter((b) => (want.length ? want.includes(b.slug) : b.status === "cho-gemini"));
if (!todo.length) { console.log("Không có brief nào cần viết."); process.exit(0); }

let FALLBACKS = [];
async function pickModel() {
  // Nếu model mặc định không còn, tự chọn model "flash" mới nhất có hỗ trợ generateContent
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${KEY}`);
  const j = await r.json();
  const names = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => m.name.replace("models/", ""));
  const flash = names.filter((n) => /flash/.test(n) && !/image|tts|live|exp|audio/.test(n)).sort().reverse();
  FALLBACKS = flash.filter((n) => n !== MODEL);
  if (names.includes(MODEL)) return MODEL;
  return flash[0] || names[0];
}

function productFacts(slugs) {
  return slugs.map((s) => products.find((p) => p.slug === s)).filter(Boolean).map((p) =>
    `- ${p.name} (${p.type === "co" ? "bàn phím cơ" : "bàn phím giả cơ"}), link /p/${p.slug}/
  Layout: ${p.layoutText}. Kết nối: ${p.connection}.
  Màu/switch/giá: ${p.variants.map((v) => `${v.color} / ${v.switch} / ${v.price.toLocaleString("vi-VN")}đ`).join("; ")}
  Điểm nổi bật (shop xác nhận): ${(p.highlights || []).join("; ")}
  Hợp với: ${p.fitFor.join("; ")}`).join("\n");
}

function clean(html) {
  return html.replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "")
    .replace(/<\/?(html|head|body|h1|script|style|iframe)[^>]*>/gi, "").replace(/—/g, ",").trim();
}

let failed = 0;
MODEL = await pickModel();
console.log(`Dùng model: ${MODEL}`);
for (const b of todo) {
  console.log(`Đang viết: ${b.slug} ...`);
  const prompt = `${rules}

# BRIEF BÀI VIẾT
- Từ khóa chính: ${b.keyword}
- Từ khóa phụ: ${b.secondary.join(", ")}
- Người đọc và ý định: ${b.intent}
- Tiêu đề bài (h1, KHÔNG lặp lại trong thân bài): ${b.h1}
- Dàn ý bắt buộc (mỗi ý là 1 mục h2, có thể đổi chữ cho tự nhiên): ${b.outline.map((o, i) => `\n  ${i + 1}. ${o}`).join("")}
- Độ dài: khoảng ${b.words} chữ
- Link nội bộ được phép dùng: ${b.links.join(", ")}

# DỮ LIỆU SẢN PHẨM (chỉ dùng thông tin trong đây)
${productFacts(b.products) || "(bài này không nói về mẫu cụ thể)"}

Viết bài ngay. Chỉ trả về HTML thân bài.`;
  // Gemini miễn phí hay báo quá tải (503/429): thử lại có giãn cách, rồi đổi sang model flash khác
  let text = "", used = MODEL, last = "";
  outer: for (const m of [MODEL, ...FALLBACKS.slice(0, 3)]) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      let res;
      try { res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${KEY}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(180000),
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.6 } }),
      }); } catch (e) { console.log(`  ${m}: hết giờ chờ (${e.name})`); last = `${m}: timeout`; continue; }
      const j = await res.json().catch(() => ({}));
      text = j?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
      if (res.ok && text) { used = m; break outer; }
      last = `${m}: ${res.status} ${(j?.error?.message || "").slice(0, 400)} ${JSON.stringify(j?.error?.details || []).match(/quota(Id|Metric)\":\"[^\"]+/g)?.join(" ") || ""}`;
      if (res.status === 429 && /PerDay|per day|limit: 0/i.test(JSON.stringify(j))) { console.log(`  ${m}: hết lượt miễn phí trong ngày`); break; }
      console.log(`  thử lại (${last})`);
      if (![429, 500, 503].includes(res.status) || attempt === 2) break;
      await new Promise((r) => setTimeout(r, 20000 * attempt));
    }
  }
  if (!text) { console.log(`LỖI ${b.slug}: ${last}`); failed++; continue; }
  const header = `<!--
title: ${b.title}
description: ${b.description}
h1: ${b.h1}
excerpt: ${b.excerpt}
date: ${new Date().toISOString().slice(0, 10)}
products: ${b.products.join(", ")}
review: true
writer: gemini (${used}), chưa biên tập
-->
`;
  fs.mkdirSync(path.join(ROOT, "content/tu-van"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "content/tu-van", `${b.slug}.html`), header + clean(text) + "\n");
  b.status = "gemini-da-viet";
  console.log(`OK ${b.slug} (${text.split(/\s+/).length} chữ)`);
}
fs.writeFileSync(briefsFile, JSON.stringify(briefs, null, 2) + "\n");
if (failed === todo.length) { console.error("Không viết được bài nào."); process.exitCode = 1; }
