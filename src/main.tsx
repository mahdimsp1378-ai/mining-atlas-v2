import React, { useState, useMemo, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Mountain,
  Map as MapIcon,
  ChartColumn,
  Building2,
  Download,
  Search,
  SlidersHorizontal,
  Moon,
  Sun,
  Bookmark,
  MapPin,
  X,
  ChevronLeft,
  LocateFixed,
  ExternalLink,
  Layers,
  ArrowRight,
  Info,
  Copy,
  Check,
} from "lucide-react";
import { AtlasMap, fmt, local, mapped, type Company, type Place } from "./Map";
import "@fontsource/vazirmatn/arabic-400.css";
import "@fontsource/vazirmatn/arabic-700.css";
import "../assets/leaflet.css";
import "./style.css";
const distinct = (a: string[]) =>
  Array.from(new Set(a.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "fa"),
  );
const norm = (v: string) =>
  v.toLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\s‌]/g, "");
const safe = (url: string) => /^https?:\/\//i.test(url);
function exportRows(data: Company[]) {
  const rows = [
    ["شرکت", "استان", "شهر", "نشانی", "دقت", "گرایش", "وب‌سایت"],
    ...data.flatMap((c) =>
      (c.locations.length ? c.locations : [null]).map((p) => [
        c.name,
        p?.province,
        p?.city,
        p?.address,
        p?.precision,
        c.cats.join("، "),
        c.website,
      ]),
    ),
  ];
  const csv = rows
    .map((r) =>
      r
        .map(
          (x) =>
            '"' +
            (x || "").replace(/^[=+@-]/, "'$&").replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv" }),
  );
  a.download = "atlas.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
function Address({ p }: { p: Place }) {
  const [done, set] = useState(false);
  return (
    <article>
      <b>
        {p.type} · {p.city || p.province}
      </b>
      <p>{p.address || "نشانی ثبت نشده"}</p>
      <small>{p.precision}</small>
      {p.address && (
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(p.address);
              set(true);
            } catch {
              prompt("کپی نشانی", p.address);
            }
          }}
        >
          {done ? <Check /> : <Copy />} کپی
        </button>
      )}
      {safe(p.source_url) && (
        <a href={p.source_url} target="_blank" rel="noreferrer">
          منبع نشانی
        </a>
      )}
    </article>
  );
}
function App({ data }: { data: Company[] }) {
  const [view, V] = useState(0),
    [q, Q] = useState(""),
    [province, P] = useState(""),
    [cat, C] = useState(""),
    [city, Y] = useState(""),
    [status, S] = useState(""),
    [type, T] = useState(""),
    [precision, A] = useState(""),
    [relation, R] = useState(""),
    [mode, M] = useState(0),
    [roads, D] = useState(true),
    [filters, F] = useState(false),
    [only, O] = useState(false),
    [panel, H] = useState(false),
    [focus, G] = useState<Company | null>(null),
    [detail, B] = useState<Company | null>(null);
  const [saved, U] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.atlasSaved || "[]");
    } catch {
      return [];
    }
  });
  const [dark, night] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  function open(c: Company | null) {
    B(c);
    modal.current?.showModal();
    modal.current!.scrollTop = 0;
  }
  function choose(p: string) {
    P(p);
    Y("");
  }
  const all = data.flatMap((c) => c.locations);
  const fields: [string, string, string[], (x: string) => void][] = [
    ["استان", province, distinct(all.map((p) => p.province)), choose],
    ["گرایش", cat, distinct(data.flatMap((c) => c.cats)), C],
    [
      "شهر",
      city,
      distinct(
        all
          .filter((p) => !province || p.province === province)
          .map((p) => p.city),
      ),
      Y,
    ],
    ["نوع محل", type, distinct(all.map((p) => p.type)), T],
    ["دانش‌بنیان", status, distinct(data.map((c) => c.status)), S],
    ["ارتباط با معدن", relation, distinct(data.map((c) => c.relation)), R],
    [
      "دقت موقعیت",
      precision,
      ["دارای مختصات", "محلی", "مرکز شهر", "با نشانی مستند", "بدون مختصات"],
      A,
    ],
  ];
  const rows = useMemo(
    () =>
      data
        .filter(
          (c) =>
            (!only || saved.includes(c.id)) &&
            (!cat || c.cats.includes(cat)) &&
            (!status || status === c.status) &&
            (!relation || relation === c.relation) &&
            norm(
              [
                c.name,
                c.industry,
                c.field,
                c.desc,
                ...c.cats,
                ...c.locations.flatMap((p) => [p.city, p.province, p.address]),
              ].join(" "),
            ).includes(norm(q)),
        )
        .map((c) => ({
          ...c,
          locations: c.locations.filter(
            (p) =>
              (!province || province === p.province) &&
              (!city || city === p.city) &&
              (!type || type === p.type) &&
              (!precision ||
                (
                  {
                    "دارای مختصات": mapped(p),
                    محلی: local(p),
                    "مرکز شهر": mapped(p) && !local(p),
                    "با نشانی مستند": !!p.address && safe(p.source_url),
                    "بدون مختصات": !mapped(p),
                  } as Record<string, boolean>
                )[precision]),
          ),
        }))
        .filter(
          (c) => c.locations.length || !(province || city || type || precision),
        ),
    [q, province, cat, city, type, status, relation, precision, only, saved],
  );
  const mappedCount = rows.filter((c) => c.locations.some(mapped)).length;
  const reset = () => {
    fields.forEach((f) => f[3](""));
    O(false);
    Q("");
    G(null);
  };
  function save(id: number) {
    const arr = saved.includes(id)
      ? saved.filter((i) => i !== id)
      : [...saved, id];
    U(arr);
    try {
      localStorage.atlasSaved = JSON.stringify(arr);
    } catch {}
  }
  function locate(c: Company) {
    G({ ...c });
    V(0);
    H(false);
    modal.current?.close();
  }
  const results = (
    <div className="cards">
      {!rows.length && (
        <center>
          شرکتی پیدا نشد<button onClick={reset}>پاک کردن فیلترها</button>
        </center>
      )}
      {rows.map((c, i) => (
        <div className="card" key={c.id}>
          <button
            className="name"
            onClick={() => open(data.find((a) => a.id === c.id)!)}
          >
            <span className="badge">{fmt(i + 1)}</span>
            <div>
              <b>{c.name}</b>
              <small>
                <MapPin />
                {distinct(c.locations.map((p) => p.city)).join("، ") ||
                  "شهر نامشخص"}{" "}
                · {c.status}
              </small>
              <em>{c.cats[0] || c.field}</em>
            </div>
          </button>
          <div>
            <button title="ذخیره" onClick={() => save(c.id)}>
              <Bookmark fill={saved.includes(c.id) ? "#ed9851" : "none"} />
            </button>
            {c.locations.some(mapped) && (
              <button title="روی نقشه" onClick={() => locate(c)}>
                <LocateFixed />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
  const tabs = ["نقشه", "شرکت‌ها", "تحلیل"];
  const charts = (field: number, label: string) => (
    <section>
      <h3>{label}</h3>
      {fields[field][2]
        .map((k) => ({
          k,
          n: rows.filter((c) =>
            field === 0
              ? c.locations.some((p) => p.province === k)
              : field === 1
                ? c.cats.includes(k)
                : c.status === k,
          ).length,
        }))
        .filter((r) => r.n)
        .sort((a, b) => b.n - a.n)
        .map(({ k, n }) => (
          <button
            className="bar"
            key={k}
            onClick={() => {
              fields[field][3](k);
              V(0);
            }}
          >
            {k}
            <b>{fmt(n)}</b>
            <i style={{ width: (n / rows.length) * 100 + "%" }} />
          </button>
        ))}
    </section>
  );
  return (
    <>
      <header>
        <div className="brand">
          <Mountain />
          <div>
            اطلس شرکت‌های معدنی<small>مرکز نوآوری معدن و صنایع معدنی</small>
          </div>
        </div>
        <nav>
          {[MapIcon, Building2, ChartColumn].map((Icon, i) => (
            <button
              key={i}
              className={view === i ? "on" : ""}
              onClick={() => {
                V(i);
                H(false);
              }}
            >
              <Icon />
              {tabs[i]}
            </button>
          ))}
        </nav>
        <div className="actions">
          <button
            title="حالت شب"
            onClick={() => {
              document.documentElement.classList.toggle("dark");
              night(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button title="درباره داده‌ها" onClick={() => open(null)}>
            <Info />
          </button>
          <button
            className="gold"
            title="دریافت CSV"
            onClick={() => exportRows(rows)}
          >
            <Download />
            <span>خروجی داده‌ها</span>
          </button>
        </div>
      </header>
      <main className={panel ? "expanded" : ""}>
        <aside>
          <div className="tools">
            <div className="line">
              <h2>کاوش شرکت‌ها</h2>
              <button onClick={reset}>پاک کردن</button>
            </div>
            <label>
              <Search />
              <input
                type="search"
                value={q}
                placeholder="جست‌وجوی شرکت، شهر یا فناوری"
                onChange={(e) => Q(e.target.value)}
              />
            </label>
            <div className="line">
              {fields.slice(0, 2).map(([k, v, opts, set]) => (
                <select
                  key={k}
                  value={v}
                  aria-label={k}
                  onChange={(e) => set(e.target.value)}
                >
                  <option value="">همه {k}‌ها</option>
                  {opts.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ))}
              <button
                className={filters ? "active" : ""}
                title="فیلتر بیشتر"
                onClick={() => F(!filters)}
              >
                <SlidersHorizontal />
                {fmt(fields.filter((f) => f[1]).length)}
              </button>
            </div>
            {filters && (
              <div className="advanced">
                <button onClick={reset}>پاک کردن همه</button>
                {fields.slice(2).map(([k, v, opts, set]) => (
                  <select
                    key={k}
                    value={v}
                    aria-label={k}
                    onChange={(e) => set(e.target.value)}
                  >
                    <option value="">{k}</option>
                    {opts.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ))}
              </div>
            )}
            <div className="line">
              <b>{fmt(rows.length)} شرکت</b>
              <button className={only ? "active" : ""} onClick={() => O(!only)}>
                <Bookmark />
                منتخب‌ها ({fmt(saved.length)})
              </button>
            </div>
          </div>
          {view === 0 && results}
        </aside>
        <div className="stage" hidden={view !== 0}>
          <AtlasMap {...{ rows, mode, province, choose, open, focus, roads }} />
          <div className="modes">
            {["خوشه‌ای", "نقاط", "حرارتی", "استانی"].map((v, i) => (
              <button
                key={i}
                className={mode === i ? "active" : ""}
                onClick={() => M(i)}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            className={"roads " + (roads ? "active" : "")}
            onClick={() => D(!roads)}
          >
            <Layers />
            معابر
          </button>
          <div className="key">
            <b>{fmt(mappedCount)} شرکت روی نقشه</b>
            {mode === 2 ? (
              "تراکم نسبی نقاط"
            ) : mode === 3 ? (
              "تیره‌تر یعنی شرکت‌های بیشتر"
            ) : (
              <span>
                ● دقیق　<span style={{ color: "#a35a16" }}>● تقریبی</span>　
                <span style={{ color: "#52657a" }}>● مرکز شهر</span>
              </span>
            )}
          </div>
          <button className="show" onClick={() => H(true)}>
            نتایج ({fmt(rows.length)})<ChevronLeft />
          </button>
        </div>
        {view === 1 && <div className="directory">{results}</div>}
        {view === 2 && (
          <div className="analysis">
            <button onClick={() => window.print()}>چاپ و ذخیره PDF</button>
            <h2>تحلیل {fmt(rows.length)} شرکت</h2>
            <p>
              {fmt(mappedCount)} شرکت دارای مختصات ·{" "}
              {fmt(rows.filter((c) => c.locations.some(local)).length)} شرکت با
              موقعیت محلی
            </p>
            <div>
              {charts(0, "پراکندگی استانی")}
              {charts(1, "گرایش معدنی")}
              {charts(4, "وضعیت دانش‌بنیان")}
            </div>
          </div>
        )}
      </main>
      {panel && (
        <div className="sheet">
          <button onClick={() => H(false)}>
            <ArrowRight />
            بازگشت به نقشه
          </button>
          {results}
        </div>
      )}
      <dialog ref={modal}>
        <button title="بستن" onClick={() => modal.current?.close()}>
          <X />
        </button>
        {detail ? (
          <>
            <h2>{detail.name}</h2>
            <em>{detail.cats.join(" · ")}</em>
            <p>{detail.desc || detail.industry}</p>
            <p>
              {detail.status} · ارتباط {detail.relation} با معدن
            </p>
            {safe(detail.website) && (
              <a href={detail.website} target="_blank" rel="noreferrer">
                <ExternalLink /> وب‌سایت شرکت
              </a>
            )}
            {detail.locations.map((p, i) => (
              <Address key={i} p={p} />
            ))}
            {detail.locations.some(mapped) && (
              <button className="active" onClick={() => locate(detail)}>
                <MapPin />
                نمایش روی نقشه
              </button>
            )}
          </>
        ) : (
          <>
            <h2>درباره اطلس</h2>
            <p>فهرست شرکت‌های معدنی ایران · نسخه ۲</p>
            <p>
              وضعیت شرکت‌ها بر اساس فهرست اولیه است و به معنی تأیید رسمی نیست.
              نقطهٔ تقریبی یا مرکز شهر محل دقیق ساختمان را نشان نمی‌دهد. معابر از
              بزرگ‌نمایی ۱۱ در مناطق تحت پوشش در دسترس‌اند.
            </p>
            <a href="assets/citymaps/ODbL-NOTICE.txt">مجوز داده‌های معابر</a>
          </>
        )}
      </dialog>
    </>
  );
}
async function boot() {
  const intro = document.getElementById("intro")!;
  try {
    const res = await fetch(import.meta.env.VITE_API_URL || "./companies.json");
    if (!res.ok) throw Error();
    const data = await res.json();
    createRoot(document.getElementById("root")!).render(<App data={data} />);
    setTimeout(
      () => {
        intro.style.opacity = "0";
        setTimeout(() => intro.remove(), 420);
      },
      Math.max(0, 1400 - performance.now()),
    );
  } catch {
    intro.textContent = "داده‌ها دریافت نشدند. صفحه را دوباره بارگذاری کنید.";
  }
}
boot();
