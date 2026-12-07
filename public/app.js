document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  const text = b.getAttribute("data-copy");
  try { await navigator.clipboard.writeText(text); }
  catch { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
  const n = document.createElement("div");
  n.className = "toast"; n.textContent = "Đã copy, dán vào Messenger/Threads nhé!";
  document.body.appendChild(n); setTimeout(() => n.remove(), 2200);
});
