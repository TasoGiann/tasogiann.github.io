(() => {
  document.getElementById("year").textContent = new Date().getFullYear();

  const list = document.getElementById("news-list");
  const filters = document.getElementById("news-filters");
  const updatedEl = document.getElementById("news-updated");
  const ticker = document.getElementById("ticker-items");
  const PAGE = 20;
  const REFRESH_MS = 5 * 60 * 1000; // re-check for new headlines every 5 minutes
  let items = [];
  let active = "All";
  let lang = location.hash === "#gr" ? "el" : "en";
  const langOf = (i) => i.lang || "en";
  const inLang = () => items.filter((i) => langOf(i) === lang);
  const tabs = document.querySelectorAll(".lang-tabs button");
  function setLang(l) {
    lang = l; active = "All"; shown = PAGE;
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.lang === l));
    history.replaceState(null, "", l === "el" ? "#gr" : location.pathname);
    renderTicker(); renderList();
  }
  tabs.forEach((t) => t.addEventListener("click", () => setLang(t.dataset.lang)));
  let shown = PAGE;
  let lastUpdated = null;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : "#");

  const ago = (iso) => {
    if (!iso) return "";
    const mins = Math.round((Date.now() - new Date(iso)) / 60000);
    if (mins < 60) return `${Math.max(mins, 1)}m ago`;
    const h = Math.round(mins / 60);
    if (h < 48) return `${h}h ago`;
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };

  function renderTicker() {
    const top = inLang().slice(0, 15);
    if (!top.length) { ticker.innerHTML = `<span class="muted">Waiting for the first update…</span>`; return; }
    const html = top.map((i) =>
      `<a href="${esc(safeUrl(i.link))}" target="_blank" rel="noopener noreferrer"><span class="src">${esc(i.source)}</span> ${esc(i.title)}</a>`
    ).join('<span class="sep">◆</span>');
    // the list is duplicated so the scroll loops without a gap
    ticker.innerHTML = html + '<span class="sep">◆</span>' + html;
    ticker.style.animationDuration = `${Math.max(top.length * 7, 40)}s`;
  }

  function renderFilters() {
    const sources = ["All", ...new Set(inLang().map((i) => i.source))];
    filters.innerHTML = sources
      .map((s) => `<button class="${s === active ? "active" : ""}" data-s="${esc(s)}">${esc(s)}</button>`)
      .join("");
    filters.querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => { active = b.dataset.s; shown = PAGE; renderList(); }));
  }

  function renderList() {
    renderFilters();
    const pool = inLang();
    const view = active === "All" ? pool : pool.filter((i) => i.source === active);
    if (!view.length) {
      list.innerHTML = `<li class="muted">No headlines yet. The feed updates every hour.</li>`;
      return;
    }
    list.innerHTML = view.slice(0, shown).map((i) => `
      <li class="item">
        <a class="title" href="${esc(safeUrl(i.link))}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a>
        <div class="meta"><span class="src">${esc(i.source)}</span><span>#${esc(i.tag)}</span><span>${ago(i.published)}</span></div>
      </li>`).join("");
    if (view.length > shown) {
      const li = document.createElement("li");
      li.className = "more";
      li.innerHTML = `<button class="btn">Show more</button>`;
      li.querySelector("button").onclick = () => { shown += PAGE; renderList(); };
      list.appendChild(li);
    }
  }

  function load() {
    fetch(`data/news.json?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.updated) updatedEl.textContent = `Last update: ${ago(data.updated)}.`;
        if (data.updated === lastUpdated && items.length) return; // nothing new
        lastUpdated = data.updated;
        const cutoff = Date.now() + 2 * 3600e3;
        items = (data.items || []).filter((i) => !i.published || new Date(i.published) <= cutoff);
        setLang(lang);
      })
      .catch(() => { if (!items.length) list.innerHTML = `<li class="muted">News feed unavailable right now.</li>`; });
  }

  load();
  setInterval(load, REFRESH_MS);
})();
