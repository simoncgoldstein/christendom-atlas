// Paginate long sections in place while keeping citation and credit links addressable.
const batch = 8;
for (const fold of document.querySelectorAll<HTMLDetailsElement>(
  "details.fold",
)) {
  const rows = Array.from(
    fold.querySelectorAll<HTMLElement>(":scope > .row, :scope > ol > li"),
  );
  if (rows.length <= batch) continue;
  const more = document.createElement("button");
  more.className = "plain";
  let limit = batch;
  const sync = () => {
    rows.forEach((row, i) => (row.hidden = i >= limit));
    more.hidden = limit >= rows.length;
    more.textContent =
      "Show " +
      Math.min(batch, rows.length - limit) +
      " more (" +
      (rows.length - limit) +
      " remaining)";
  };
  more.onclick = () => {
    const first = rows[limit];
    limit = Math.min(rows.length, limit + batch);
    sync();
    first.tabIndex = -1;
    first.focus({ preventScroll: true });
  };
  fold.append(more);
  fold.addEventListener("toggle", () => {
    if (!fold.open) {
      limit = batch;
      sync();
    }
  });
  fold.addEventListener("reveal", (e) => {
    const i = rows.indexOf(e.target as HTMLElement);
    if (i >= limit) {
      limit = i + batch;
      sync();
    }
  });
  sync();
}
function reveal() {
  const target = document.getElementById(location.hash.slice(1));
  const fold = target?.closest("details");
  if (target && fold) {
    fold.open = true;
    target.dispatchEvent(new Event("reveal", { bubbles: true }));
    target.scrollIntoView({ block: "start" });
  }
}
window.addEventListener("hashchange", reveal);
document.addEventListener("click", (e) => {
  const link = (e.target as Element).closest("a");
  if (link?.hash && link.hash === location.hash) requestAnimationFrame(reveal);
});
reveal();
