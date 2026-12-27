(() => {
  document.getElementById("year").textContent = new Date().getFullYear();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // typed command in the hero terminal
  const cmd = "cat /etc/profile";
  const typed = document.getElementById("typed");
  const out = document.getElementById("hero-out");
  if (reduce) { typed.textContent = cmd; out.classList.add("show"); }
  else {
    let i = 0;
    const tick = () => {
      typed.textContent = cmd.slice(0, ++i);
      if (i < cmd.length) setTimeout(tick, 55 + Math.random() * 60);
      else setTimeout(() => out.classList.add("show"), 250);
    };
    setTimeout(tick, 400);
  }

  // count-up stats when visible
  const fmt = (n) => n.toLocaleString("en-US");
  const countUp = (el) => {
    const end = +el.dataset.count, suf = el.dataset.suffix || "";
    if (reduce || end < 10) { el.textContent = fmt(end) + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(end * e)) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // reveal sections on scroll
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-count]").forEach(countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".section, .stats").forEach((s) => io.observe(s));

  // latest 4 headlines from the news feed
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (u) => (/^https?:\/\//i.test(u) ? u : "#");
  const hhmm = (iso) => iso ? new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  fetch("data/news.json", { cache: "no-store" }).then((r) => r.json()).then((d) => {
    const now = Date.now() + 2 * 3600e3;
    const items = (d.items || []).filter((i) => (i.lang || "en") === "en" && (!i.published || new Date(i.published) <= now)).slice(0, 4);
    const list = document.getElementById("intel-list");
    if (!items.length) { list.innerHTML = `<li class="dim mono">no headlines yet</li>`; return; }
    list.innerHTML = items.map((i) => `
      <li><span class="ts mono">[${esc(hhmm(i.published))}]</span>
      <span class="src mono">${esc(i.source)}</span>
      <a href="${esc(safe(i.link))}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></li>`).join("");
  }).catch(() => {});
})();
