import { countLabel, tr, language } from "../i18n";
import PriceChart from "./PriceChart";
import type { PricePoint } from "./prices";
import { ChartNoAxesCombined } from "lucide-react";
import { useState, useEffect } from "react";
import {
  Star,
  Heart,
  Store,
  MapPin,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  QrCode,
  Link2,
  Search,
  Check,
  Truck,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import ProductArt from "./ProductArt";
import { api } from "../services/api";
export type Shop = {
  name: string;
  code: string;
  logo: string;
  kind: string;
  total: number;
  cities: string[];
};
export type Offer = {
  seller: string;
  listing_id: number | null;
  external_id: number | null;
  location: string;
  price: number;
  url: string | null;
  source_id: number | null;
  seller_id: number | null;
  stock: number | null;
  sample: boolean;
};
export type Item = {
  photo?: string;
  name: string;
  brand: string;
  category: string;
  id: number;
  sample?: boolean;
  description?: string;
  specs?: Record<string, string> & { _comments?: string[] };
};
export type Account = {
  id: number;
  role: string;
  email: string;
  display_name: string;
  city: string;
  alerts: boolean;
  local_first: boolean;
};
type Review = {
  author: string;
  body: string;
  rating: number;
  updated_at?: string;
};
export type Receipt = {
  id: number;
  amount: number;
  size?: string;
  quantity: number;
  method: string;
  seller: string;
  name: string;
  city: string;
  delivery: string;
  created_at: string;
  status?: string;
  order_id?: number;
};
export const city: Record<string, string> = {
  get Almaty() {
    return tr("Алматы");
  },
  get Astana() {
    return tr("Астана");
  },
  get Shymkent() {
    return tr("Шымкент");
  },
  get Karaganda() {
    return tr("Қарағанды");
  },
  get Aktobe() {
    return tr("Ақтөбе");
  },
  get Atyrau() {
    return tr("Атырау");
  },
  get Aktau() {
    return tr("Ақтау");
  },
  get Pavlodar() {
    return tr("Павлодар");
  },
  get Taraz() {
    return tr("Тараз");
  },
  get Semey() {
    return tr("Семей");
  },
  get Oskemen() {
    return tr("Өскемен");
  },
  get Kostanay() {
    return tr("Қостанай");
  },
  get Kyzylorda() {
    return tr("Қызылорда");
  },
  get Oral() {
    return tr("Орал");
  },
  get Kokshetau() {
    return tr("Көкшетау");
  },
  get Petropavl() {
    return tr("Петропавл");
  },
  get Turkistan() {
    return tr("Түркістан");
  },
  get Taldykorgan() {
    return tr("Талдықорған");
  },
  get Zhezkazgan() {
    return tr("Жезқазған");
  },
  get Konaev() {
    return tr("Қонаев");
  },
};
const kind: Record<string, string> = {
  get market() {
    return tr("Маркетплейстер");
  },
  get retail() {
    return tr("Дүкендер");
  },
  get fashion() {
    return tr("Сән");
  },
  get classified() {
    return tr("Хабарландырулар");
  },
  get private() {
    return tr("Жеке сатушылар");
  },
  get business() {
    return tr("Компаниялар");
  },
};
const money = (n: number) => n.toLocaleString("ru-RU") + " ₸";
const vectorMarks: Record<string, string> = {
  adidas: "adidas",
  "New Balance": "newbalance",
  Puma: "puma",
  Reebok: "reebok",
  "Under Armour": "underarmour",
};
const shopNames: Record<string, string> = {
  "LC Waikiki": "LCW",
  Reserved: "RESERVED",
  Koton: "KOTON",
  "H&M": "H&M",
  Columbia: "Columbia",
  Converse: "CONVERSE",
};
export function Logo({ shop }: { shop?: Shop }) {
  if (shop && shopNames[shop.name])
    return (
      <span
        aria-hidden="true"
        className="shopLogo shopName"
        data-logo={shop.name}
      >
        <b>{shopNames[shop.name]}</b>
      </span>
    );
  if (shop && vectorMarks[shop.name])
    return (
      <img
        className="shopLogo"
        src={"/stores/" + vectorMarks[shop.name] + ".svg"}
        alt=""
      />
    );
  return shop?.logo ? (
    <img
      className={
        "shopLogo " +
        (shop.logo.includes("wordmark")
          ? "wideLogo"
          : shop.name === "Mechta"
            ? "mechtaLogo"
            : "")
      }
      src={shop.logo}
      alt=""
      loading="lazy"
    />
  ) : (
    <span className="shopLogo">
      <Store />
    </span>
  );
}
export function Directory({
  shops,
  pick,
  preferred,
}: {
  shops: Shop[];
  preferred: string;
  pick: (s: Shop, area: string) => void;
}) {
  const [q, set] = useState(""),
    [type, filter] = useState("");
  const [area, selectCity] = useState(preferred);
  const local = shops.filter((s) => !area || s.cities.includes(area));
  const normalize = (s: string) => s.toLowerCase().replace(/[& .’-]/g, "");
  const matches = local.filter(
    (s) =>
      (!type || s.kind === type) && normalize(s.name).includes(normalize(q)),
  );
  return (
    <>
      <div className="row">
        <Search />
        <select
          aria-label={tr("Дүкен қаласы")}
          className="areaSelect"
          value={area}
          onChange={(e) => selectCity(e.target.value)}
        >
          <option value="">{tr("Қазақстан")}</option>
          {Object.entries(city).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <input
          placeholder={tr("Дүкенді іздеу")}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <div className="tabs">
        {[
          "",
          ...Object.keys(kind).filter((k) => shops.some((s) => s.kind === k)),
        ].map((k) => (
          <button
            key={k}
            className={k === type ? "on" : ""}
            onClick={() => filter(k)}
          >
            {kind[k] || tr("Барлығы")} ·{" "}
            {local.filter((s) => !k || s.kind === k).length}
          </button>
        ))}
      </div>
      <div className="directory">
        {matches.map((s) => (
          <button
            className="shopTile"
            key={s.code}
            onClick={() => pick(s, area)}
          >
            <Logo shop={s} />
            <div>
              {s.name}
              <small>{area ? city[area] : countLabel(s.total, "тауар")}</small>
              <small>
                {area
                  ? ""
                  : s.cities.length <= 2
                    ? s.cities.map((c) => city[c] || c).join(", ")
                    : countLabel(s.cities.length, "қала")}
              </small>
            </div>
            <ChevronRight />
          </button>
        ))}
      </div>
      {!matches.length && <p>{tr("Дүкен табылмады")}</p>}
      <p className="muted">
        {tr("Демо витрина. Бағалар дүкендердің ресми ұсыныстары емес.")}{" "}
      </p>
    </>
  );
}
export function ProductInfo({
  platforms,
  p,
  offers,
  shops,
  liked,
  toggle,
  buy,
  login,
  user,
  preferred,
  source,
  prices,
}: {
  platforms: boolean;
  p: Item;
  offers: Offer[];
  shops: Shop[];
  liked: boolean;
  toggle: () => void;
  buy: (o: Offer) => void;
  login: () => void;
  user: Account | null;
  preferred: string;
  source: string;
  prices: PricePoint[];
}) {
  const [tab, set] = useState(platforms ? 4 : 0),
    [reviews, list] = useState<Review[]>([]),
    [message, say] = useState(""),
    [copied, copy] = useState(false);
  const url = "/products/" + p.id + "/reviews";
  useEffect(() => {
    api
      .get(url)
      .then((r) => list(r.data))
      .catch(() => say(tr("Пікірлер жүктелмеді")));
  }, [url]);
  const comments: Review[] = [
    ...reviews,
    ...(p.specs?._comments || []).map((body, i) => ({
      body,
      author:
        [tr("Аружан"), tr("Диас"), tr("Әлия"), tr("Мирас"), tr("Нұрлан")][
          (p.id + i) % 5
        ] +
        " " +
        tr("· Демо"),
      rating: i ? 4 : 5,
    })),
  ];
  const specs = Object.entries(p.specs || {}).filter(
    ([key]) => !key.startsWith("_"),
  );
  const score = comments.length
    ? (comments.reduce((n, c) => n + c.rating, 0) / comments.length).toFixed(1)
    : "—";
  const code = (o: Offer) =>
    o.source_id ? "m" + o.source_id : "s" + o.seller_id;
  const external = offers
    .filter((o) => o.external_id !== null)
    .sort((a, b) => a.price - b.price);
  const priority = (o: Offer) =>
    Number(source === code(o)) + Number(preferred === o.location) * 2;
  const sorted = [...offers].sort(
    (a, b) => priority(b) - priority(a) || a.price - b.price,
  );
  const best = offers.length ? Math.min(...offers.map((o) => o.price)) : 0;
  const nearby = offers.filter((o) => o.location === preferred);
  const localBest = nearby.length ? Math.min(...nearby.map((o) => o.price)) : 0;
  const title = p.name.toLowerCase().startsWith(p.brand.toLowerCase())
    ? p.name
    : p.brand + " " + p.name;
  return (
    <>
      <div className="summary">
        <div className="visual">
          <ProductArt {...p} />
        </div>
        <div className="stack">
          <small>
            {p.brand} · №{p.id}
            {p.sample ? " " + tr("· Демо") : ""}
          </small>
          <h2>{title}</h2>
          {p.sample && p.specs?._origin?.startsWith("https://") ? (
            <a
              className="photoCredit"
              href={p.specs._origin}
              target="_blank"
              rel="noreferrer"
            >
              {tr("Фото ·")} {p.brand} {tr("ресми сайты ↗")}{" "}
            </a>
          ) : (
            <small>{tr("Үлгі иллюстрация")}</small>
          )}
          <button className="stars" onClick={() => set(3)}>
            <Star size={16} fill="currentColor" />
            {score} · {countLabel(comments.length, "пікір")}{" "}
          </button>
          {offers.length > 0 ? (
            <strong>
              {language === "kk"
                ? money(best) + " бастап"
                : tr("бастап") + " " + money(best)}{" "}
            </strong>
          ) : (
            <p>{tr("Қорда жоқ")}</p>
          )}
          {preferred && offers.length > 0 && (
            <small className="localHint">
              <MapPin size={14} />
              {city[preferred] || preferred} ·{" "}
              {localBest
                ? money(localBest) +
                  (localBest > best
                    ? " (+" + money(localBest - best) + ")"
                    : " " + tr("· ең арзан"))
                : tr("ұсыныс жоқ")}
            </small>
          )}
          <div className="tools">
            <button className="outline" onClick={toggle}>
              <Heart fill={liked ? "currentColor" : "none"} />
              {liked ? tr("Таңдаулыда") : tr("Таңдаулыға")}
            </button>
            <button
              className="outline"
              aria-label={tr("Сілтемені көшіру")}
              onClick={async () => {
                await navigator.clipboard.writeText(
                  location.origin + "/p/" + p.id,
                );
                copy(true);
              }}
            >
              {copied ? <Check /> : <Link2 />}
            </button>
          </div>
        </div>
      </div>
      <div className="tabs">
        {[
          tr("Тауар туралы"),
          tr("Сипаттамалар"),
          tr("Сипаттама"),
          tr("Пікірлер (") + comments.length + ")",
          tr("Басқа платформалар ·") + " " + external.length,
          tr("Баға графигі"),
        ].map((v, i) => (
          <button
            className={tab === i ? "on" : ""}
            key={v}
            onClick={() => set(i)}
          >
            {i === 5 && <ChartNoAxesCombined />}
            {v}
          </button>
        ))}
      </div>
      {tab === 5 && (
        <PriceChart
          prices={prices}
          offers={offers}
          preferred={preferred}
          cities={city}
        />
      )}
      {tab === 0 && (
        <>
          <p>
            {specs
              .slice(0, 3)
              .map(([k, v]) => k + ": " + v)
              .join(" · ") || p.description}
          </p>
          <div className="compareHead">
            <h3>
              {tr("Ұсыныстар ·")} {sorted.length}
            </h3>
            <button onClick={() => set(5)}>
              <ChartNoAxesCombined />
              {tr("Бағаны салыстыру")}{" "}
            </button>
          </div>
          {sorted.map((o) => (
            <div
              className="offerLine"
              key={o.listing_id ? "l" + o.listing_id : "e" + o.external_id}
            >
              <Logo shop={shops.find((s) => s.code === code(o))} />
              <div>
                <b>{o.seller}</b>
                <small>
                  <MapPin size={13} />
                  {city[o.location] || o.location}{" "}
                  {preferred === o.location ? tr("· Сіздің қалаңыз") : ""}{" "}
                  {o.sample
                    ? tr("· Демо")
                    : o.stock !== null
                      ? "· " + o.stock + " " + tr("дана")
                      : ""}
                </small>
              </div>
              <strong>
                {money(o.price)}
                <small className={o.price === best ? "drop" : "extraCost"}>
                  {o.price === best
                    ? tr("Ең арзан")
                    : "+" + money(o.price - best)}
                </small>
              </strong>
              {o.listing_id || o.sample ? (
                <button className="primary" onClick={() => buy(o)}>
                  {tr("Сатып алу")}{" "}
                </button>
              ) : o.url?.startsWith("https://") ? (
                <a href={o.url} target="_blank" rel="noreferrer">
                  {tr("Дүкенге өту")}{" "}
                </a>
              ) : null}
            </div>
          ))}
        </>
      )}
      {tab === 4 &&
        (external.length ? (
          <div className="platformTable">
            <table>
              <caption>
                {tr("Басқа платформалардағы тауарлар · барлық қала")}
              </caption>
              <thead>
                <tr>
                  <th>{tr("Платформа")}</th>
                  <th>{tr("Қала")}</th>
                  <th>{tr("Бағасы")}</th>
                  <th>{tr("Таңдау")}</th>
                </tr>
              </thead>
              <tbody>
                {external.map((o) => (
                  <tr key={o.external_id}>
                    <td>
                      <Logo shop={shops.find((s) => s.code === code(o))} />
                      {o.seller}
                    </td>
                    <td>
                      {city[o.location] || o.location}
                      {preferred === o.location ? " ✓" : ""}
                    </td>
                    <td>
                      <b>{money(o.price)}</b>
                      <small>
                        {o.price === external[0].price
                          ? tr("Ең арзан")
                          : "+" + money(o.price - external[0].price)}
                      </small>
                    </td>
                    <td>
                      {o.sample ? (
                        <button className="primary" onClick={() => buy(o)}>
                          {tr("Демо төлем")}{" "}
                        </button>
                      ) : o.url?.startsWith("https://") ? (
                        <a href={o.url} target="_blank" rel="noreferrer">
                          {tr("Дүкенге өту")}{" "}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>{tr("Басқа платформаларда ұсыныс жоқ.")}</p>
        ))}
      {tab === 1 && (
        <dl>
          {[[tr("Бренд"), p.brand], [tr("Модель"), p.name], ...specs].map(
            ([k, v]) => (
              <div className="row spec" key={k}>
                <dt>{tr(k)}</dt>
                <dd>{typeof v === "string" ? tr(v) : v}</dd>
              </div>
            ),
          )}
        </dl>
      )}
      {tab === 2 && (
        <>
          <h3>{title}</h3>
          <p>{p.description || tr("Сатушы сипаттаманы әлі толтырмады.")}</p>
          {p.sample && (
            <small>
              {tr(
                "Суреттер мен техникалық деректер мысал ретінде берілген. Нақты сипаттаманы сатушыдан тексеріңіз.",
              )}{" "}
            </small>
          )}
        </>
      )}
      {tab === 3 && (
        <>
          {comments.map((r, i) => (
            <div className="offer" key={i}>
              <div className="row">
                <b>{r.author}</b>
                <span className="stars">{"★".repeat(r.rating)}</span>
              </div>
              <p>{r.body}</p>
            </div>
          ))}
          {!comments.length && <p>{tr("Алғашқы пікірді қалдырыңыз.")}</p>}
          {user ? (
            <form
              className="fields"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  f = new FormData(form);
                try {
                  await api.put(url, {
                    rating: Number(f.get("rating")),
                    body: f.get("body"),
                  });
                  list((await api.get(url)).data);
                  say(tr("Пікір сақталды"));
                  form.reset();
                } catch {
                  say(tr("Пікірді сақтау мүмкін болмады"));
                }
              }}
            >
              <h3>{tr("Пікір жазу")}</h3>
              <select name="rating">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
              <textarea
                name="body"
                required
                maxLength={900}
                placeholder={tr("Тауар туралы ойыңыз")}
              />
              <button className="primary">{tr("Пікірді сақтау")}</button>
            </form>
          ) : (
            <button className="outline" onClick={login}>
              {tr("Пікір жазу үшін кіріңіз")}{" "}
            </button>
          )}
          {message && <p>{message}</p>}
        </>
      )}
    </>
  );
}
export function Checkout({
  initialSize,
  p,
  o,
  back,
  done,
  guest,
}: {
  p: Item;
  o: Offer;
  initialSize: string;
  back: () => void;
  done: (r: Receipt) => void;
  guest: boolean;
}) {
  const [quantity, count] = useState(1),
    [method, choose] = useState("card"),
    [delivery, send] = useState("pickup"),
    [step, next] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [key] = useState(() => crypto.randomUUID());
  const sizes = p.specs?.["Өлшемдер"]?.split(", ") || [];
  const [size, changeSize] = useState(
    sizes.includes(initialSize) ? initialSize : sizes[0] || "",
  );
  const total = o.price * quantity;
  async function pay() {
    if (busy) return;
    wait(true);
    try {
      const receipt = guest
        ? {
            id: Date.now(),
            seller: o.seller,
            quantity,
            city: o.location,
            delivery,
            method,
            amount: total,
            size,
            created_at: new Date().toISOString(),
          }
        : (
            await api.post("/checkout", {
              listing_id: o.listing_id || 0,
              external_id: o.external_id || 0,
              delivery,
              method,
              price: o.price,
              quantity,
              request_id: key,
              size,
            })
          ).data;
      done({ ...receipt, name: p.name });
    } catch {
      fail(
        tr(
          "Төлем өтпеді. Баға мен қорды тексеріңіз. Өз ұсынысыңызды сатып ала алмайсыз.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className="back"
        disabled={busy}
        onClick={() => (step ? next(false) : back())}
      >
        <ArrowLeft />
        {tr("Артқа")}{" "}
      </button>
      <div className="notice">
        <ShieldCheck />
        {tr(
          "Демо төлем. Ақша алынбайды, банк деректері қажет емес. Нақты жеткізу жасалмайды.",
        )}{" "}
      </div>
      <div className="row">
        <b>
          {p.name} {size && "· " + size}
        </b>
        <strong>{money(o.price)}</strong>
      </div>
      <p>
        {o.seller} · {city[o.location] || o.location}
      </p>
      {!step ? (
        <>
          {sizes.length > 0 && (
            <label>
              {tr("Өлшем")}{" "}
              <select value={size} onChange={(e) => changeSize(e.target.value)}>
                {sizes.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            {tr("Саны")}{" "}
            <select value={quantity} onChange={(e) => count(+e.target.value)}>
              {Array.from({ length: Math.min(20, o.stock ?? 20) }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
          <h3>{tr("Жеткізу тәсілі")}</h3>
          <div className="tabs">
            <button
              className={delivery === "pickup" ? "on" : ""}
              onClick={() => send("pickup")}
            >
              <ShoppingBag />
              {tr("Өзім аламын")}{" "}
            </button>
            <button
              className={delivery === "courier" ? "on" : ""}
              onClick={() => send("courier")}
            >
              <Truck />
              {tr("Курьер")}{" "}
            </button>
          </div>
          <h3>{tr("Төлем тәсілі")}</h3>
          <div className="tabs">
            <button
              className={method === "card" ? "on" : ""}
              onClick={() => choose("card")}
            >
              <CreditCard />
              {tr("Демо карта")}{" "}
            </button>
            <button
              className={method === "qr" ? "on" : ""}
              onClick={() => choose("qr")}
            >
              <QrCode />
              {tr("Демо QR")}{" "}
            </button>
          </div>
        </>
      ) : (
        <div className="fakeCard">
          {method === "card" ? (
            <>
              <CreditCard size={34} />
              PizzaPitch Demo
              <br />
              •••• •••• •••• 0000
            </>
          ) : (
            <>
              <QrCode size={62} />
              {tr("QR симуляциясы · Сканерлеу қажет емес")}{" "}
            </>
          )}
          <small>
            {quantity} {tr("дана ·")}{" "}
            {delivery === "pickup" ? tr("Өзіңіз аласыз") : tr("Курьер")}
          </small>
        </div>
      )}
      <div className="row">
        <b>{tr("Жалпы сома")}</b>
        <h2>{money(total)}</h2>
      </div>
      {error && <p className="error">{error}</p>}
      <button
        className="primary"
        disabled={busy}
        onClick={() => (step ? pay() : next(true))}
      >
        {step ? tr("Демо төлемді растау") : tr("Төлемге өту")} · {money(total)}
      </button>
    </>
  );
}
export function ReceiptInfo({ r }: { r: Receipt }) {
  return (
    <div className="offer">
      <div className="row">
        <b>
          {tr("Демо чек №")}
          {r.id}
        </b>
        <CheckCircle2 color="#16865d" />
      </div>
      <p>
        {r.name} {r.size && "· " + r.size} × {r.quantity} · {r.seller}
      </p>
      <span>
        {city[r.city] || r.city} ·{" "}
        {r.delivery === "pickup" ? tr("Алып кету") : tr("Курьер")} ·{" "}
        {r.method === "card" ? tr("Карта") : "QR"}
      </span>
      <div className="row">
        <small>{new Date(r.created_at).toLocaleString("kk-KZ")}</small>
        <strong>{money(r.amount)}</strong>
      </div>
      {r.status === "cancelled" && <p>{tr("Тапсырыс тоқтатылды")}</p>}
    </div>
  );
}
