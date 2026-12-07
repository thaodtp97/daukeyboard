# Web Đậu keyboard

Web tĩnh, không cần cài gì. Cloudflare Pages tự build mỗi khi có thay đổi trên GitHub.

- Sản phẩm: `data/products.json` (giá, màu, switch, ảnh, video, nhận xét của chị Đậu)
- Danh mục + thông tin shop: `data/site.json`
- Trang giới thiệu / đặt hàng / bảo hành: `content/pages/`
- Ảnh, CSS: `public/`
- Build: `node build.mjs` → thư mục `dist/`
- Việc còn thiếu: `VIEC-CAN-LAM.md` (tự tạo mỗi lần build)

Cloudflare (Workers): Build command `npm run build`, Deploy command `npx wrangler deploy` (đọc wrangler.jsonc, phục vụ thư mục `dist`).
