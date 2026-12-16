import L from "leaflet";
import "leaflet.markercluster";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import type { Card } from "./catalog";
type Pin = NonNullable<Card["point"]>;
function setup(node: HTMLElement) {
  const map = L.map(node, {
    scrollWheelZoom: false,
    maxZoom: 19,
    zoomAnimation: false,
    fadeAnimation: false,
  });
  const layer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  });
  layer.once("tileerror", async () => {
    const notice =
      document.getElementById("notice") || document.createElement("small");
    if (!notice.isConnected) node.after(notice);
    notice.textContent =
      "Street tiles unavailable. Only regional boundaries and pins are shown.";
    const { boundaries } = await import("./boundaries");
    boundaries(map);
  });
  layer.addTo(map);
  return map;
}
function marker(p: Pin, name: string) {
  const title = name + (p.exact ? " · Street level" : " · Approximate area");
  const m = L.marker([p.lat, p.lng], {
    title,
    alt: title,
    icon: L.divIcon({
      className: "pin " + (p.exact ? "exact" : "area"),
      iconSize: [26, 26],
    }),
  });
  return m.on("add", () => m.getElement()?.setAttribute("aria-label", title));
}
export function mini(node: HTMLElement, p: Pin & { name: string }) {
  const map = setup(node).setView([p.lat, p.lng], p.exact ? 15 : 10);
  const box = document.createElement("div");
  box.textContent = p.exact ? p.name : "Approximate area";
  marker(p, p.name).addTo(map).bindPopup(box);
}
export function createMap(node: HTMLElement, base: string) {
  const map = setup(node).setView([38, -96], 4);
  const clusters = L.markerClusterGroup({
    animate: false,
    showCoverageOnHover: false,
    maxClusterRadius: 42,
    iconCreateFunction: (group) =>
      L.divIcon({
        className: "cluster",
        html: "<span>" + group.getChildCount() + "</span>",
        iconSize: [38, 38],
      }),
  });
  map.addLayer(clusters);
  function label() {
    const frame = node.getBoundingClientRect();
    for (const item of node.querySelectorAll<HTMLElement>(".cluster,.pin")) {
      const box = item.getBoundingClientRect();
      item.tabIndex =
        box.left >= frame.left &&
        box.right <= frame.right &&
        box.top >= frame.top &&
        box.bottom <= frame.bottom
          ? 0
          : -1;
    }
    node
      .querySelectorAll(".cluster")
      .forEach((n) =>
        n.setAttribute("aria-label", "Explore " + n.textContent + " churches"),
      );
  }
  map.on("moveend zoomend resize", label);
  document.getElementById("locate")!.onclick = () => {
    const note = document.getElementById("notice")!;
    note.textContent = "Requesting your location…";
    const fail = () => {
      note.textContent =
        "Location unavailable. Choose a city or state instead.";
    };
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        map.setView([pos.coords.latitude, pos.coords.longitude], 10);
        note.textContent = "Centered near your location.";
      },
      fail,
      { timeout: 10000 },
    );
  };
  return {
    update(cards: Card[]) {
      map.invalidateSize();
      clusters.clearLayers();
      for (const c of cards) {
        if (!c.point) continue;
        const box = document.createElement("div"),
          a = document.createElement("a"),
          p = document.createElement("p");
        a.textContent = c.name;
        a.href = base + c.path;
        p.textContent = c.summary;
        box.append(
          a,
          p,
          document.createTextNode(
            c.point.exact ? "Street level" : "Approximate area only",
          ),
        );
        clusters.addLayer(marker(c.point, c.name).bindPopup(box));
      }
      const fit = () => {
        if (clusters.getLayers().length)
          map.fitBounds(clusters.getBounds(), {
            padding: [30, 30],
            maxZoom: cards.some((c) => c.point && !c.point.exact) ? 10 : 15,
          });
      };
      document.getElementById("extent")!.onclick = fit;
      if (
        cards.length > 200 &&
        cards.some((c) => c.filters.country.includes("US"))
      )
        map.fitBounds([
          [25, -125],
          [49, -67],
        ]);
      else fit();
      label();
    },
  };
}
