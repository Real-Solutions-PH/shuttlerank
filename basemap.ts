import L from "leaflet";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";

const source = "https://tiles.openfreemap.org/planet";
const credit =
  '<a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://openmaptiles.org">© OpenMapTiles</a> · <a href="https://osm.org/copyright">© OpenStreetMap</a>';
const major = ["motorway", "trunk", "primary", "secondary"];
const park = [
  "park",
  "grass",
  "wood",
  "forest",
  "recreation_ground",
  "village_green",
  "golf_course",
  "cemetery",
  "meadow",
];
const size = 512;

// Render a deliberately small subset of OpenMapTiles. No POIs or building footprints.
export class CourtMap extends L.GridLayer {
  private template?: Promise<string>;
  private tiles = new Map<string, Promise<VectorTile>>();
  constructor() {
    super({
      attribution: credit,
      tileSize: size,
      minZoom: 1,
      maxZoom: 19,
      keepBuffer: 1,
    });
  }
  private async read(z: number, x: number, y: number) {
    if (!this.template)
      this.template = fetch(source)
        .then((r) => r.json())
        .then((j) => j.tiles[0] as string)
        .catch((err) => {
          this.template = undefined;
          throw err;
        });
    const url = L.Util.template(await this.template, { z, x, y });
    let request = this.tiles.get(url);
    if (!request) {
      request = fetch(url)
        .then(async (r) => {
          if (!r.ok) throw Error("Map tile unavailable");
          return new VectorTile(
            new PbfReader(new Uint8Array(await r.arrayBuffer())),
          );
        })
        .catch((err) => {
          this.tiles.delete(url);
          throw err;
        });
      if (this.tiles.size >= 32)
        this.tiles.delete(this.tiles.keys().next().value!);
      this.tiles.set(url, request);
    }
    return request;
  }
  protected createTile(coords: L.Coords, done: L.DoneCallback) {
    const el = document.createElement("div"),
      canvas = document.createElement("canvas");
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.height = size * ratio;
    canvas.style.width = canvas.style.height = size + "px";
    el.append(canvas);
    const z = Math.min(14, coords.z - 1),
      scale = 2 ** (coords.z - z - 1);
    const x = Math.floor(coords.x / scale),
      y = Math.floor(coords.y / scale);
    const dx = (coords.x % scale) * size,
      dy = (coords.y % scale) * size;
    this.read(z, x, y)
      .then((tile) => {
        const ctx = canvas.getContext("2d")!;
        ctx.scale(ratio, ratio);
        ctx.translate(-dx, -dy);
        ctx.lineJoin = ctx.lineCap = "round";
        const roads: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
        const seen = new Set<string>();
        for (const name of [
          "landcover",
          "landuse",
          "park",
          "water",
          "waterway",
          "transportation",
          "place",
          "transportation_name",
        ]) {
          const layer = tile.layers[name];
          if (!layer) continue;
          for (let i = 0; i < layer.length; i++) {
            const f = layer.feature(i),
              type = String(f.properties.class),
              unit = (size * scale) / f.extent;
            const road = name === "transportation";
            const tier = major.includes(type) ? 2 : type === "tertiary" ? 1 : 0;
            if (
              road &&
              !tier &&
              (coords.z < 14 ||
                !["minor", "service", "residential"].includes(type))
            )
              continue;
            if (name === "waterway" && !["river", "canal"].includes(type))
              continue;
            if (name.startsWith("land") && !park.includes(type)) continue;
            if (name === "place" || name === "transportation_name") {
              const street = name !== "place";
              if (
                street
                  ? coords.z < 15 || tier !== 2
                  : ![
                      "city",
                      "town",
                      ...(coords.z >= 14 ? ["suburb", "quarter"] : []),
                    ].includes(type)
              )
                continue;
              const label = String(
                f.properties["name:en"] || f.properties.name || "",
              );
              if (!label || seen.has(label)) continue;
              const line = f.loadGeometry()[0],
                p = line[Math.floor(line.length / 2)];
              const left = p.x * unit - dx,
                top = p.y * unit - dy;
              if (left < 0 || left >= size || top < 0 || top >= size) continue;
              const text = document.createElement("span");
              text.className = "geoLabel " + (street ? "street" : type);
              text.textContent = label;
              text.style.left = left + "px";
              text.style.top = top + "px";
              el.append(text);
              seen.add(label);
              continue;
            }
            const path = road ? roads[tier] : new Path2D();
            for (const line of f.loadGeometry()) {
              path.moveTo(line[0].x * unit, line[0].y * unit);
              for (const p of line) path.lineTo(p.x * unit, p.y * unit);
            }
            if (road) continue;
            if (name === "waterway") {
              ctx.strokeStyle = "#9dcff8";
              ctx.lineWidth = 2;
              ctx.stroke(path);
            } else {
              ctx.fillStyle = name === "water" ? "#9dcff8" : "#c7e8cf";
              ctx.fill(path, "evenodd");
            }
          }
        }
        const widths = [1.5, 2.6, 4.5].map(
          (w) => w * Math.min(3, Math.max(0.65, 2 ** ((coords.z - 13) / 4))),
        );
        roads.forEach((path, i) => {
          ctx.strokeStyle = i === 2 ? "#cbd2dc" : "#e0e4ea";
          ctx.lineWidth = widths[i] + 1.5;
          ctx.stroke(path);
        });
        roads.forEach((path, i) => {
          ctx.strokeStyle = "white";
          ctx.lineWidth = widths[i];
          ctx.stroke(path);
        });
        done(undefined, el);
      })
      .catch((err) => done(err, el));
    return el;
  }
}

// Keep place names clear of court prices and of one another.
export function arrangeLabels(map: L.Map) {
  const root = map.getContainer();
  const occupied = Array.from(
    root.querySelectorAll(".pin,.leaflet-control"),
    (el) => el.getBoundingClientRect(),
  );
  const labels = Array.from(root.querySelectorAll<HTMLElement>(".geoLabel"));
  labels.sort(
    (a, b) =>
      Number(a.classList.contains("street")) -
      Number(b.classList.contains("street")),
  );
  const names = new Set<string>();
  const measured = labels.map((el) => ({
    el,
    rect: el.getBoundingClientRect(),
  }));
  for (const { el, rect } of measured) {
    const name = el.textContent || "";
    const base = rect.y - Number(el.dataset.shift || 0);
    const y = names.has(name)
      ? undefined
      : [0, 20, -20, 38, -38, 56, -56].find((offset) =>
          occupied.every(
            (o) =>
              rect.right + 9 < o.left ||
              rect.left - 9 > o.right ||
              base + offset + rect.height + 6 < o.top ||
              base + offset - 6 > o.bottom,
          ),
        );
    el.style.visibility = y === undefined ? "hidden" : "visible";
    if (y === undefined) continue;
    el.style.marginTop = y + "px";
    el.dataset.shift = String(y);
    names.add(name);
    occupied.push(new DOMRect(rect.x, base + y, rect.width, rect.height));
  }
}
