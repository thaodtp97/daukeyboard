// Tải ảnh từ Google Drive (file đã chia sẻ công khai), nén WebP 1200px, lưu vào public/img/p/
// Chạy trên GitHub Actions (cần: npm i sharp). Chỉ tải ảnh chưa có.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { imgPath } from "../lib/slug.mjs";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const map = JSON.parse(fs.readFileSync(path.join(ROOT, "data/anh.json"), "utf8"));
let ok = 0, skip = 0, fail = 0;
for (const [slug, colors] of Object.entries(map)) {
  if (slug.startsWith("_")) continue;
  for (const [color, ids] of Object.entries(colors)) {
    for (const [i, id] of ids.entries()) {
      const out = path.join(ROOT, "public", imgPath(slug, color, i));
      if (fs.existsSync(out)) { skip++; continue; }
      const res = await fetch(`https://drive.google.com/uc?export=download&id=${id}`);
      const type = res.headers.get("content-type") || "";
      if (!res.ok || !type.startsWith("image/")) { console.log(`LỖI ${slug} / ${color}: ${res.status} ${type} (file có đang chia sẻ công khai không?)`); fail++; continue; }
      const buf = Buffer.from(await res.arrayBuffer());
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await sharp(buf).rotate().resize({ width: 1200, height: 900, fit: "cover", position: "attention" }).webp({ quality: 80 }).toFile(out);
      console.log(`OK ${out.replace(ROOT, "")} (${Math.round(fs.statSync(out).size / 1024)} KB)`); ok++;
    }
  }
}
console.log(`Xong: ${ok} ảnh mới, ${skip} đã có, ${fail} lỗi`);
if (fail) process.exitCode = 1;
