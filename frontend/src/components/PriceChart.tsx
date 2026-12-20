import { tr, language } from "../i18n";
import { useState } from "react";
import type { Offer } from "./Market";

import { series, type PricePoint } from "./prices";
const key = (o: Offer) =>
  o.listing_id ? "l" + o.listing_id : "e" + o.external_id;
const money = (v: number) => v.toLocaleString("ru-RU") + " ₸";
const date = (ms: number) =>
  new Date(ms).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Almaty",
  });
const day = 86400000;
const colors = ["#1463ec", "#ba5808"];

function difference(value: number) {
  return (value > 0 ? "+" : "") + money(value);
}
export default function PriceChart({
  offers,
  prices,
  preferred,
  cities,
}: {
  offers: Offer[];
  prices: PricePoint[];
  preferred: string;
  cities: Record<string, string>;
}) {
  const [days, period] = useState(30);
  const [area, chooseArea] = useState("");
  const [first, pick] = useState("");
  const [second, compare] = useState("");
  const [at, focus] = useState<number>();
  const [end] = useState(() => Date.now());
  const start = end - days * day;
  const sorted = [...offers].sort((a, b) => a.price - b.price);
  const visible = sorted.filter((o) => !area || o.location === area);
  const local = sorted.find((o) => o.location === preferred);
  const primary =
    visible.find((o) => key(o) === first) ||
    visible.find((o) => o === local) ||
    visible[0];
  if (!primary) return <p>{tr("Қолжетімді ұсыныс жоқ.")}</p>;
  const rest = visible.filter((o) => key(o) !== key(primary));
  const other =
    rest.find((o) => key(o) === second) ||
    rest.find((o) => o.seller !== primary.seller) ||
    rest[0];
  const lines = (other ? [primary, other] : [primary]).map((o) => ({
    offer: o,
    points: series(o, prices, start, end),
  }));
  const values = lines.flatMap((l) => l.points.map((p) => p.value));
  const low = Math.min(...values),
    high = Math.max(...values);
  const pad = Math.max(1, (high - low) * 0.12);
  const floor = Math.max(0, low - pad),
    top = high + pad;
  const x = (time: number) => 100 + ((time - start) / (end - start)) * 576;
  const y = (v: number) => 16 + ((top - v) / (top - floor)) * 158;
  const cursor = start + (at ?? 1) * (end - start);
  const stamp = (o: Offer) =>
    o.seller + " · " + (cities[o.location] || o.location);
  const localGap = local ? local.price - sorted[0].price : 0;
  return (
    <section className="trends">
      <div className="trendHead">
        <h3>{tr("Баға динамикасы")}</h3>
        <div>
          {[7, 30].map((d) => (
            <button
              key={d}
              aria-pressed={days === d}
              onClick={() => {
                period(d);
                focus(undefined);
              }}
            >
              {d} {tr("күн")}{" "}
            </button>
          ))}
        </div>
      </div>
      <div className="trendInfo">
        <label>
          {tr("Қала")}{" "}
          <select
            value={area}
            onChange={(e) => {
              chooseArea(e.target.value);
              pick("");
              compare("");
              focus(undefined);
            }}
          >
            <option value="">{tr("Барлық қала")}</option>
            {Array.from(new Set(sorted.map((o) => o.location))).map((c) => (
              <option key={c} value={c}>
                {cities[c] || c}
              </option>
            ))}
          </select>
        </label>
        <span>
          {tr("Ең төмен баға")} <b>{money(visible[0].price)}</b> ·{" "}
          {stamp(visible[0])}
        </span>
      </div>
      {preferred && !area && (
        <p>
          {local
            ? localGap
              ? language === "en"
                ? `${cities[preferred] || preferred} · Lowest price ${money(local.price)} · ${money(localGap)} above the national minimum`
                : language === "ru"
                  ? `${cities[preferred] || preferred} · Минимальная цена ${money(local.price)} · На ${money(localGap)} выше минимума по Казахстану`
                  : `${cities[preferred] || preferred} қаласында ең төмен баға ${money(local.price)}. Қазақстан бойынша ең арзан ұсыныстан ${money(localGap)} қымбат.`
              : tr("Ең арзан ұсыныс сіздің қалаңызда.")
            : tr("Сіздің қалаңызда ұсыныс жоқ. Басқа қалаларды салыстырыңыз.")}
        </p>
      )}
      <div className="seriesCards">
        {lines.map(({ offer: o, points }, i) => {
          const change = o.price - points[0].value;
          const selected = points.filter((p) => p.time <= cursor).at(-1);
          return (
            <div key={i} style={{ borderTopColor: colors[i] }}>
              <select
                aria-label={i ? tr("Салыстыратын дүкен") : tr("Негізгі дүкен")}
                value={key(o)}
                onChange={(e) => {
                  if (i) compare(e.target.value);
                  else {
                    pick(e.target.value);
                    if (e.target.value === key(other ?? primary))
                      compare(key(primary));
                  }
                }}
              >
                {(i ? rest : visible).map((v) => (
                  <option key={key(v)} value={key(v)}>
                    {stamp(v)}
                  </option>
                ))}
              </select>
              <strong>
                {selected ? money(selected.value) : tr("Дерек жоқ")}
              </strong>
              <small className={change > 0 ? "rise" : change < 0 ? "drop" : ""}>
                {at !== undefined
                  ? date(cursor)
                  : points.length < 2
                    ? tr("Тарих жоқ")
                    : (points[0].time > start + day
                        ? date(points[0].time) + " " + tr("бастап ·") + " "
                        : "") +
                      (change === 0
                        ? tr("Өзгеріс жоқ")
                        : difference(change) +
                          " (" +
                          ((100 * change) / points[0].value).toFixed(1) +
                          "%)")}
              </small>
            </div>
          );
        })}
      </div>
      {lines.some((l) => l.points.length > 1) ? (
        <>
          <svg
            className="trendGraph"
            viewBox="0 0 700 215"
            role="img"
            aria-label={days + " " + tr("күндегі тауар бағасы")}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              focus(
                Math.max(
                  0,
                  Math.min(
                    1,
                    (((e.clientX - r.left) * 700) / r.width - 100) / 576,
                  ),
                ),
              );
            }}
            onPointerLeave={() => focus(undefined)}
          >
            {[0, 1, 2, 3].map((i) => {
              const v = top - ((top - floor) * i) / 3;
              return (
                <g key={i}>
                  <text x="90" y={y(v) + 5} textAnchor="end">
                    {Math.round(v).toLocaleString("ru-RU")}
                  </text>
                  <path
                    stroke="#e1e7f0"
                    strokeDasharray="4 4"
                    d={`M100 ${y(v)}H676`}
                  />
                </g>
              );
            })}
            {[0, 1, 2, 3, 4].map((i) => {
              const t = start + ((end - start) * i) / 4;
              return (
                <text key={i} x={x(t)} y="205" textAnchor="middle">
                  {date(t)}
                </text>
              );
            })}
            {at !== undefined && (
              <path stroke="#70819b" d={`M${x(cursor)} 12V178`} />
            )}
            {lines.map(({ points }, i) => (
              <g key={i}>
                <path
                  fill="none"
                  stroke={colors[i]}
                  strokeWidth="3"
                  strokeLinejoin="round"
                  d={points
                    .map((p, j) =>
                      j
                        ? `H${x(p.time)}V${y(p.value)}`
                        : `M${x(p.time)} ${y(p.value)}`,
                    )
                    .join(" ")}
                />
                {points.map((p, j) => (
                  <circle
                    key={j}
                    cx={x(p.time)}
                    cy={y(p.value)}
                    r="3.8"
                    fill={colors[i]}
                    stroke="#fff"
                  />
                ))}
              </g>
            ))}
          </svg>
          <details>
            <summary>{tr("Күндер бойынша баға")}</summary>
            {lines.map(({ offer, points }) => (
              <div key={key(offer)}>
                <b>{stamp(offer)}</b>
                {points.map((p, j) => (
                  <div className="priceRow" key={j}>
                    {date(p.time)}
                    <span>{money(p.value)}</span>
                  </div>
                ))}
              </div>
            ))}
          </details>
        </>
      ) : (
        <p>
          {tr(
            "Әзірге тек ағымдағы баға бар. Баға өзгергенде график пайда болады.",
          )}{" "}
        </p>
      )}
      {other && (
        <div className="gapNote">
          {primary.price === other.price
            ? tr("Қазіргі бағалары бірдей")
            : stamp(primary.price < other.price ? primary : other) +
              " · " +
              money(Math.abs(primary.price - other.price)) +
              " " +
              tr("арзан")}
        </div>
      )}
      {lines.some((l) => l.offer.sample) && (
        <small>
          {tr(
            "Демо ұсыныстардың баға тарихы модельденген. Жеткізу құны есепке алынбаған.",
          )}{" "}
        </small>
      )}
    </section>
  );
}
