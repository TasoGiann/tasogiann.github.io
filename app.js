(() => {
  document.getElementById("year").textContent = new Date().getFullYear();

  const list = document.getElementById("news-list");
  const filters = document.getElementById("news-filters");
  const updatedEl = document.getElementById("news-updated");
  const PAGE = 15;
  let items = [];
  let active = "All";
  let shown = PAGE;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ago = (iso) => {
    if (!iso) return "";
    const mins = Math.round((Date.now() - new Date(iso)) / 60000);
    if (mins < 60) return `${Math.max(mins, 1)}m ago`;
    const h = Math.round(mins / 60);
    if (h < 48) return `${h}h ago`;
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };

  const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : "#");

  function renderFilters() {
    const sources = ["All", ...new Set(items.map((i) => i.source))];
    filters.innerHTML = sources
      .map((s) => `<button class="${s === active ? "active" : ""}" data-s="${esc(s)}">${esc(s)}</button>`)
      .join("");
    filters.querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => { active = b.dataset.s; shown = PAGE; render(); }));
  }

  function render() {
    renderFilters();
    const view = active === "All" ? items : items.filter((i) => i.source === active);
    if (!view.length) {
      list.innerHTML = `<li class="muted">No headlines yet. The first update runs within a few hours.</li>`;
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
      li.querySelector("button").onclick = () => { shown += PAGE; render(); };
      list.appendChild(li);
    }
  }

  fetch("data/news.json", { cache: "no-store" })
    .then((r) => r.json())
    .then((data) => {
      items = data.items || [];
      if (data.updated) updatedEl.textContent = `Last update: ${ago(data.updated)}.`;
      render();
    })
    .catch(() => { list.innerHTML = `<li class="muted">News feed unavailable right now.</li>`; });
})();
