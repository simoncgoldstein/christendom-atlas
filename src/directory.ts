import Fuse from "fuse.js";
import type { Card } from "./catalog";
const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const el = (tag: string, text = "", cls = "") => {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
};
const link = (text: string, href: string) => {
  const a = document.createElement("a");
  a.href = href;
  a.textContent = text;
  return a;
};
const base = document.documentElement.dataset.base!;
const titles: Record<string, string> = {
  churches: "Churches",
  people: "People",
  institutions: "Institutions",
  denominations: "Denominations",
  publications: "Publications",
  network: "Network",
  pillar: "Institutional pillar",
  region: "Regional directory",
  metro: "Metropolitan area",
  state: "State / province",
  denomination: "Denomination / tradition",
  ministry: "Ministry documented",
  status: "Church status",
  research: "Research status",
  communion: "Communion admission",
};
function result(c: Card, network?: string) {
  const item = el("article", "", "card " + c.kind);
  const href = base + c.path;
  if (c.thumb) {
    const figure = el("figure"),
      img = new Image();
    img.alt = c.alt || "";
    img.loading = "lazy";
    img.src = base + c.thumb;
    figure.append(img, link("Credit", href + "#credit"));
    item.append(figure);
  }
  const body = el("div"),
    title = el("h3");
  title.append(link(c.name, href));
  if (c.meta) body.append(el("small", c.meta));
  body.append(title);
  if (c.kind !== "denominations")
    body.append(
      el(
        "small",
        [
          c.classification,
          network ||
            (c.kind === "churches" && c.basis.length
              ? c.basis[0].text.split(" · ").slice(0, 2).join(" · ")
              : ""),
        ]
          .filter(Boolean)
          .join(" · "),
        "reason",
      ),
    );
  if (c.summary && c.summary !== c.name) {
    const summary = el("p", c.summary);
    summary.hidden = true;
    const toggle = document.createElement("button");
    toggle.className = "disclose";
    toggle.textContent = "Details";
    toggle.setAttribute("aria-expanded", "false");
    toggle.onclick = () => {
      summary.hidden = !summary.hidden;
      toggle.textContent = summary.hidden ? "Details" : "Show less";
      toggle.setAttribute("aria-expanded", String(!summary.hidden));
    };
    body.append(toggle, summary);
  }
  if (c.leadership.length)
    body.append(
      el(
        "small",
        "Current leadership · " +
          c.leadership.slice(0, 2).join(", ") +
          (c.leadership.length > 2 ? " +" + (c.leadership.length - 2) : ""),
      ),
    );
  if (c.kind === "churches" && !c.point?.exact)
    body.append(el("small", c.point ? "Approximate area" : "List only"));
  item.append(body);
  return item;
}
export async function directory() {
  const section =
    document.querySelector<HTMLElement>("[data-section]")!.dataset.section!;
  const map = section === "map",
    global = section === "search";
  const form = get<HTMLFormElement>("filters"),
    input = form.querySelector("input")!;
  const response = await fetch(base + (map ? "churches" : section) + ".json");
  if (!response.ok) throw Error(response.statusText);
  const data: Card[] = await response.json();
  const fuse = new Fuse(data, {
    keys: [{ name: "name", weight: 4 }, "meta", "terms", "summary"],
    threshold: 0.29,
    ignoreLocation: true,
    ignoreFieldNorm: true,
  });
  const scoped = !!get("focus");
  let full = !scoped,
    related = false;
  const selects: HTMLSelectElement[] = [];
  const pickers = new Map<HTMLSelectElement, HTMLButtonElement>();
  const dialog = get<HTMLDialogElement>("picker");
  const search = dialog.querySelector("input")!;
  const choices = get("choices");
  const titleFor = (key: string) =>
    titles[key] || key[0].toUpperCase() + key.slice(1);
  get("dismiss").onclick = () => dialog.close();
  function pick(select: HTMLSelectElement) {
    get("pickerTitle").textContent = titleFor(select.name);
    search.value = "";
    function render() {
      choices.replaceChildren();
      const words = search.value
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean);
      for (const option of select.options) {
        if (
          option.disabled ||
          (select.name === "church" &&
            option.value &&
            !option.value.includes(" · ")) ||
          !words.every((word) => option.text.toLowerCase().includes(word))
        )
          continue;
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = option.text;
        b.setAttribute("aria-pressed", String(option.selected));
        b.onclick = () => {
          select.value = option.value;
          dialog.close();
          page = 1;
          draw("push");
        };
        choices.append(b);
      }
      if (!choices.children.length)
        choices.append(el("p", "No matching options"));
      choices.scrollTop = 0;
    }
    search.oninput = render;
    search.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        choices.querySelector("button")?.click();
      }
    };
    render();
    dialog.showModal();
    search.focus();
  }
  const keys = [...new Set(data.flatMap((c) => Object.keys(c.filters)))];
  const first =
    map || section === "churches"
      ? ["network", "state", "region", "denomination"]
      : section === "people"
        ? ["network", "role", "church", "pillar"]
        : section === "institutions"
          ? ["network", "pillar", "region", "type"]
          : keys.slice(0, 3);
  for (const key of [...first, ...keys.filter((k) => !first.includes(k))]) {
    const choices = [
      ...new Set(data.flatMap((c) => c.filters[key] || [])),
    ].sort((a, b) => a.localeCompare(b));
    if (!choices.length) continue;
    const label = document.createElement("label"),
      select = document.createElement("select");
    label.textContent = titles[key] || key[0].toUpperCase() + key.slice(1);
    select.name = key;
    select.add(new Option("All", ""));
    for (const value of choices) select.add(new Option(value, value));
    selects.push(select);
    if (choices.length > 12 || choices.some((v) => v.length > 55)) {
      const opener = document.createElement("button");
      opener.type = "button";
      opener.className = "pick";
      opener.id = "pick-" + key;
      opener.setAttribute("aria-haspopup", "dialog");
      opener.onclick = () => pick(select);
      select.hidden = true;
      pickers.set(select, opener);
      label.htmlFor = opener.id;
      label.append(opener, select);
    } else label.append(select);
    get(first.includes(key) ? "primaryFilters" : "extra").append(label);
  }
  const more = get<HTMLDetailsElement>("more");
  more.hidden = !selects.length;
  get("extraPanel").hidden = !get("extra").children.length;
  const results = get("results"),
    pager = get("pager"),
    view = get("view"),
    toggle = get("toggle");
  let page = 1,
    compact = false,
    hits: Card[] = [],
    timer = 0;
  let controller: ReturnType<typeof import("./maps").createMap> | undefined;
  let loading = false;
  async function refreshMap() {
    if (!map || !get("panel").offsetWidth || loading) return;
    if (!controller) {
      loading = true;
      try {
        controller = (await import("./maps")).createMap(get("atlasMap"), base);
      } catch (error) {
        console.error(error);
        get("notice").textContent = "Map unavailable. Use the church list.";
        return;
      } finally {
        loading = false;
      }
    }
    controller.update(hits);
  }
  function draw(mode: "push" | "replace" | "load", scroll = false) {
    clearTimeout(timer);
    const q = input.value.trim(),
      params = new URLSearchParams();
    if (q) params.set("q", q);
    if (scoped) {
      if (full) params.set("scope", "all");
      if (related) params.set("scope", "related");
      get("focus").setAttribute("aria-pressed", String(!full && !related));
      get("related")?.setAttribute("aria-pressed", String(related));
      if (get("peopleNote"))
        get("peopleNote").textContent = related
          ? "Direct collaborators of featured people. Shared work does not imply agreement."
          : "Locations follow current church roles. Full profiles include earlier roles.";
      get("all").setAttribute("aria-pressed", String(full));
    }
    let matches = data;
    if (q) {
      const needle = q.toLocaleLowerCase();
      const exact = data.filter((c) =>
        [c.name, c.meta, c.terms, c.summary].some((t) =>
          t?.toLocaleLowerCase().includes(needle),
        ),
      );
      const names = exact.filter((c) =>
        c.name.toLocaleLowerCase().includes(needle),
      );
      matches = [...new Set([...names, ...exact])];
      if (!matches.length) matches = fuse.search(q).map((r) => r.item);
    }
    const within = (c: Card) =>
      full || (related ? c.contacts.length > 0 : c.basis.length > 0);
    const scopeMatches = matches.filter(within);
    const allCount = matches.filter((c) =>
      selects.every((s) => !s.value || c.filters[s.name]?.includes(s.value)),
    ).length;
    matches = scopeMatches;
    const active = get("active");
    active.replaceChildren();
    for (const s of selects) {
      if (s.name === "network" && s.parentElement)
        s.parentElement.hidden = related;
      const available = new Set(
        data
          .filter(within)
          .filter((c) =>
            selects.every(
              (other) =>
                other === s ||
                !other.value ||
                c.filters[other.name]?.includes(other.value),
            ),
          )
          .flatMap((c) => c.filters[s.name] || []),
      );
      for (const o of s.options)
        o.disabled = !!o.value && !o.selected && !available.has(o.value);
      const opener = pickers.get(s);
      if (opener) {
        opener.textContent = s.value || "All";
        opener.setAttribute(
          "aria-label",
          titleFor(s.name) + ": " + opener.textContent,
        );
      }
      if (s.value) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip";
        chip.textContent = titleFor(s.name) + " · " + s.value;
        chip.setAttribute("aria-label", "Remove " + chip.textContent);
        chip.onclick = () => {
          s.value = "";
          page = 1;
          draw("push");
          more.querySelector("summary")?.focus();
        };
        active.append(chip);
      }
    }
    more.querySelector("summary")!.textContent = active.children.length
      ? "Filters (" + active.children.length + ")"
      : "Filters";
    for (const s of selects)
      if (s.value) {
        params.set(s.name, s.value);
        matches = matches.filter((c) => c.filters[s.name]?.includes(s.value));
      }
    if (!q && !full && !related) {
      const order = ["Core", "Associated", "Supporting", "Extended"];
      matches.sort(
        (a, b) =>
          order.indexOf(a.classification) - order.indexOf(b.classification) ||
          a.name.localeCompare(b.name),
      );
    }
    hits = matches;
    const size = global ? 5 : 12;
    const grouped = global
      ? Object.keys(titles)
          .slice(0, 5)
          .map((k) => hits.filter((c) => c.kind === k))
      : [hits];
    const pages = Math.max(
      1,
      ...grouped.map((g) => Math.ceil(g.length / size)),
    );
    page = Math.max(1, Math.min(page, pages));
    if (page > 1) params.set("page", String(page));
    if (compact) params.set("view", "list");
    const query = params.size ? "?" + params.toString() : "";
    if (mode !== "load" && location.search !== query)
      history[mode === "push" ? "pushState" : "replaceState"](
        {},
        "",
        location.pathname + query,
      );
    if (get("switch"))
      get<HTMLAnchorElement>("switch").href =
        base + (map ? "churches/" : "map/") + query;
    get("count").textContent =
      hits.length +
      " result" +
      (hits.length === 1 ? "" : "s") +
      (map ? " · " + hits.filter((c) => c.point).length + " mapped" : "");
    results.replaceChildren();
    pager.replaceChildren();
    results.classList.toggle("compact", compact || map);
    view?.setAttribute("aria-pressed", String(compact));
    if (!hits.length) {
      results.append(
        el("h2", "No matches"),
        el("p", "Try fewer filters or a different spelling."),
      );
    }
    if (!full && allCount > hits.length && (global || !hits.length)) {
      const reveal = document.createElement("button");
      reveal.className = "plain";
      reveal.textContent = "Show all " + allCount + " in the full directory";
      reveal.onclick = () => get("all").click();
      results.append(reveal);
    }
    for (const group of grouped) {
      const rows = group.slice((page - 1) * size, page * size);
      if (!rows.length) continue;
      const heading = el(
        "h2",
        titles[rows[0].kind] + (global ? " (" + group.length + ")" : ""),
        global ? "" : "sr",
      );
      const grid = el("div", "", "cards");
      grid.append(
        ...rows.map((c) => result(c, params.get("network") || undefined)),
      );
      results.append(heading, grid);
    }
    if (pages > 1) {
      const button = (text: string, to: number) => {
        const b = document.createElement("button");
        b.textContent = text;
        b.disabled = to < 1 || to > pages;
        b.onclick = () => {
          page = to;
          draw("push", true);
        };
        return b;
      };
      pager.append(
        button("Previous", page - 1),
        el("span", page + " of " + pages),
        button("Next", page + 1),
      );
    }
    if (scroll) get("matches").focus();
    void refreshMap();
  }
  function restore() {
    const params = new URLSearchParams(location.search);
    full = !scoped || params.get("scope") === "all";
    related = !!get("related") && params.get("scope") === "related";
    input.value = params.get("q") || "";
    for (const s of selects) {
      s.value = related && s.name === "network" ? "" : params.get(s.name) || "";
      if (s.selectedIndex < 0) s.selectedIndex = 0;
    }
    page = parseInt(params.get("page") || "1") || 1;
    compact = params.get("view") === "list";
    draw("load");
  }
  input.oninput = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      page = 1;
      draw("replace");
    }, 200);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    page = 1;
    draw("push");
  };
  for (const select of selects)
    select.onchange = () => {
      page = 1;
      draw("push");
    };
  form.onreset = (e) => {
    e.preventDefault();
    input.value = "";
    selects.forEach((s) => (s.selectedIndex = 0));
    page = 1;
    compact = false;
    draw("push");
    input.focus();
  };
  if (scoped)
    for (const id of ["focus", "related", "all"]) {
      if (!get(id)) continue;
      get(id).onclick = () => {
        full = id === "all";
        related = id === "related";
        if (related)
          for (const s of selects) if (s.name === "network") s.value = "";
        page = 1;
        draw("push");
      };
    }
  if (view)
    view.onclick = () => {
      compact = !compact;
      draw("push");
    };
  if (toggle)
    toggle.onclick = () => {
      const open = get("panel").classList.toggle("shown");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Show list" : "Show map";
      void refreshMap();
    };
  if (map)
    matchMedia("(min-width: 901px)").addEventListener(
      "change",
      () => void refreshMap(),
    );
  window.addEventListener("popstate", restore);
  restore();
}
