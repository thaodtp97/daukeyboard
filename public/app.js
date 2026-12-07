// Chọn màu: đổi giá, ảnh minh hoạ và nội dung tin nhắn copy
document.addEventListener("change", (e) => {
  const r = e.target.closest('.picker input[type="radio"]');
  if (!r) return;
  const price = document.querySelector("[data-price]");
  if (price) price.textContent = r.dataset.price;
  const copy = document.querySelector(".order [data-copy]");
  if (copy) copy.dataset.copy = r.dataset.msg;
  document.querySelectorAll(".art-slot").forEach((s) => { s.hidden = s.dataset.color !== r.dataset.color; });
});
// Copy tin nhắn
const toast = (t) => {
  const n = document.querySelector(".toast"); if (!n) return;
  n.textContent = t; n.classList.add("show"); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove("show"), 2600);
};
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  const text = b.dataset.copy;
  try { await navigator.clipboard.writeText(text); }
  catch { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
  toast("Đã copy, dán vào Messenger hoặc Threads nhé!");
});
