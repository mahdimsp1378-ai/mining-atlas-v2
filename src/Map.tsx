import { cities } from "./cities";
import { useEffect, useRef } from "react";
import { fa } from "./provinces";
import { LocateFixed, Plus, Minus, Maximize2 } from "lucide-react";
export type Place = {
  type: string;
  city: string;
  province: string;
  address: string;
  precision: string;
  precision_code: string;
  source_url: string;
  lat: number | null;
  lon: number | null;
};
export type Company = {
  id: number;
  name: string;
  cats: string[];
  industry: string;
  field: string;
  desc: string;
  status: string;
  relation: string;
  website: string;
  locations: Place[];
};
export const fmt = (n: number) => n.toLocaleString("fa-IR");
export const mapped = (p: Place) =>
  Number.isFinite(p.lat) && Number.isFinite(p.lon);
export const local = (p: Place) =>
  mapped(p) &&
  ["street_approximate", "exact", "map_approximate"].includes(p.precision_code);
const { L, WORLD, PROVINCES, installCityLayers } = window as any;
const country = [
  [24.6, 43.7],
  [40.7, 64.2],
];
const fit = (m: any) =>
  m.fitBounds(country, { padding: [18, 18], animate: false });
type Props = {
  rows: Company[];
  mode: number;
  province: string;
  choose: (p: string) => void;
  open: (c: Company) => void;
  focus: Company | null;
  roads: boolean;
};
export function AtlasMap({
  rows,
  mode,
  province,
  choose,
  open,
  focus,
  roads,
}: Props) {
  const el = useRef<HTMLDivElement>(null),
    map = useRef<any>(null),
    layer = useRef<any>(null),
    streets = useRef<any>(null);
  useEffect(() => {
    const m = (map.current = L.map(el.current, {
      zoomControl: false,
      zoomSnap: 0.25,
      minZoom: 3,
      maxZoom: 17,
      maxBounds: [
        [4, 15],
        [62, 96],
      ],
      preferCanvas: true,
    }));
    m.attributionControl.setPrefix(false);
    m.attributionControl.addAttribution(
      '<a href="https://www.openstreetmap.org/copyright">© OSM</a> · Geofabrik · geoBoundaries · Natural Earth · GeoNames',
    );
    L.geoJSON(WORLD, {
      interactive: false,
      style: {
        weight: 1,
        color: "#c7d4d5",
        fillColor: "#e1e8e5",
        fillOpacity: 1,
      },
    }).addTo(m);
    layer.current = L.geoJSON(PROVINCES, {
      onEachFeature: (f: any, l: any) => {
        const p = fa[f.properties.shapeName] || f.properties.shapeName;
        l.titleFa = p;
        l.on("click", () => choose(p));
        l.on("mouseover", () => l.setStyle({ weight: 2, color: "#14776d" }));
        l.on("mouseout", () => l.setStyle({ weight: 1, color: "#95b1ae" }));
      },
    }).addTo(m);
    fit(m);
    streets.current = installCityLayers?.(m);
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el.current!);
    return () => {
      observer.disconnect();
      streets.current?.destroy();
      m.remove();
    };
  }, []);
  useEffect(() => {
    streets.current?.setEnabled(roads);
  }, [roads]);
  useEffect(() => {
    const m = map.current;
    if (!province) fit(m);
    else
      layer.current.eachLayer((l: any) => {
        if (l.titleFa === province)
          m.fitBounds(l.getBounds(), { padding: [28, 28], maxZoom: 9 });
      });
  }, [province]);
  useEffect(() => {
    const pts = focus?.locations.filter(mapped);
    if (pts?.length) {
      const p = pts.find(local) || pts[0];
      map.current.flyTo([p.lat, p.lon], local(p) ? 14 : 10, { duration: 0.7 });
    }
  }, [focus]);
  useEffect(() => {
    const m = map.current,
      group = L.layerGroup().addTo(m);
    const locations = rows.flatMap((c) =>
      c.locations
        .filter(
          (p) =>
            mapped(p) &&
            (!province || province === p.province) &&
            (local(p) ||
              !c.locations.some((q) => local(q) && p.city === q.city)),
        )
        .map((p) => ({ c, p })),
    );
    layer.current.eachLayer((l: any) => {
      const n = rows.filter((c) =>
        c.locations.some((p) => p.province === l.titleFa),
      ).length;
      l.setStyle({
        weight: 1,
        color: "#95b1ae",
        fillColor:
          mode === 3 && n
            ? ["#b3e1d4", "#7ac3b3", "#43a99e", "#177c78", "#10505b"][
                Math.min(4, Math.floor(Math.log2(n)))
              ]
            : l.titleFa === province
              ? "#d2ebe1"
              : "#fbfaf3",
        fillOpacity: 1,
      });
      l.unbindTooltip();
      const tip = document.createElement("span");
      tip.textContent = l.titleFa + " · " + fmt(n) + " شرکت";
      l.bindTooltip(tip, { sticky: true });
    });
    function draw() {
      group.clearLayers();
      if (mode === 3) return;
      if (mode === 2) {
        L.heatLayer(
          locations.map(({ p }) => [p.lat, p.lon, 1]),
          { maxZoom: 7, radius: 32, blur: 25, max: 5, minOpacity: 0.26 },
        ).addTo(group);
        return;
      }
      const zoom = m.getZoom();
      const reserved: number[][] = [];
      for (const [city, [, lat, lon]] of Object.entries(cities)) {
        if (
          zoom < 6.5 &&
          ![
            "تهران",
            "تبریز",
            "مشهد",
            "یزد",
            "اهواز",
            "زاهدان",
            "بندرعباس",
            "شیراز",
            "کرمان",
            "رشت",
            "قم",
            "اصفهان",
          ].includes(city)
        )
          continue;
        const pt = m.latLngToLayerPoint([lat, lon]);
        if (
          reserved.some(
            ([x, y]) => Math.abs(pt.x - x) < 68 && Math.abs(pt.y - y) < 24,
          )
        )
          continue;
        reserved.push([pt.x, pt.y]);
        const title = document.createElement("span");
        title.textContent = city;
        L.marker([lat, lon], {
          interactive: false,
          keyboard: false,
          zIndexOffset: -500,
          icon: L.divIcon({
            className: "city",
            html: title,
            iconSize: [80, 20],
            iconAnchor: [40, -22],
          }),
        }).addTo(group);
      }
      const bins = new Map<string, typeof locations>();
      for (const item of locations) {
        const { lat, lon } = item.p,
          pt = m.project([lat, lon]),
          key =
            mode === 0 && m.getZoom() < 15
              ? [Math.round(pt.x / 54), Math.round(pt.y / 54)].join(":")
              : [lat, lon].join(":");
        const arr = bins.get(key) || [];
        arr.push(item);
        bins.set(key, arr);
      }
      for (const a of bins.values()) {
        const center = L.latLngBounds(
          a.map(({ p }) => [p.lat, p.lon]),
        ).getCenter();
        const unique = [...new Map(a.map((i) => [i.c.id, i])).values()],
          n = unique.length,
          { p, c } = unique[0];
        const size = n > 1 ? Math.min(60, 32 + Math.sqrt(n) * 3) : 24;
        const cls =
          n > 1
            ? "multi"
            : p.precision_code === "exact"
              ? "exact"
              : local(p)
                ? "near"
                : "coarse";
        const marker = L.marker(center, {
          title: n > 1 ? fmt(n) + " شرکت" : c.name,
          icon: L.divIcon({
            className: "spot " + cls,
            iconSize: [size, size],
            html: n > 1 ? fmt(n) : "<i></i>",
          }),
        }).addTo(group);
        const label = document.createElement("span");
        label.textContent =
          n > 1
            ? fmt(n) + " شرکت"
            : c.name + " · " + (p.address || p.city) + " · " + p.precision;
        marker.bindTooltip(label, { direction: "top", offset: [0, -size / 2] });
        marker.on("click", () => {
          if (n === 1) {
            open(c);
            return;
          }
          const b = L.latLngBounds(a.map((i) => [i.p.lat, i.p.lon]));
          if (!b.getNorthEast().equals(b.getSouthWest()) && m.getZoom() < 15) {
            m.fitBounds(b, { maxZoom: 15, padding: [45, 45] });
            return;
          }
          const list = document.createElement("div");
          list.className = "pick";
          for (const { c } of unique) {
            const btn = document.createElement("button");
            btn.textContent = c.name;
            btn.onclick = () => {
              m.closePopup();
              open(c);
            };
            list.append(btn);
          }
          L.popup().setLatLng(center).setContent(list).openOn(m);
        });
      }
    }
    m.closePopup();
    draw();
    if (mode !== 2) m.on("zoomend", draw);
    return () => {
      m.off("zoomend", draw);
      group.remove();
    };
  }, [rows, mode, province]);
  return (
    <>
      <div className="geo" ref={el} />
      <div className="zoom">
        {[Plus, Minus, LocateFixed, Maximize2].map((Icon, i) => (
          <button
            key={i}
            title={["بزرگ‌نمایی", "کوچک‌نمایی", "کل ایران", "تمام صفحه"][i]}
            onClick={() => {
              const m = map.current;
              if (i === 0) m.zoomIn();
              if (i === 1) m.zoomOut();
              if (i === 2) fit(m);
              if (i === 3)
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : el.current?.parentElement?.requestFullscreen?.();
            }}
          >
            <Icon size={18} />
          </button>
        ))}
      </div>
    </>
  );
}
