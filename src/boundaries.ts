import L from "leaflet";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";
import states from "us-atlas/states-10m.json";
// Keep simplified geography below the tile pane when network requests fail.
export function boundaries(map: L.Map) {
  const pane = map.createPane("boundaries");
  pane.style.zIndex = "150";
  pane.style.pointerEvents = "none";
  for (const [data, key] of [
    [world, "countries"],
    [states, "states"],
  ] as const) {
    const topology = data as unknown as Topology;
    L.geoJSON(feature(topology, topology.objects[key]), {
      pane: "boundaries",
      interactive: false,
      style: {
        fillColor: "#f5f1e3",
        fillOpacity: 1,
        color: "#838c78",
        weight: 1,
      },
    }).addTo(map);
  }
  map.attributionControl.addAttribution("Natural Earth · U.S. Census Bureau");
}
