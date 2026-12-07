export function slugify(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
// Đường dẫn ảnh đã nén cho mẫu + màu + số thứ tự
export const imgPath = (slug, color, i) => `/img/p/${slug}/${slugify(color)}-${i + 1}.webp`;
