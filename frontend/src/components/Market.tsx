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
};
const kind: Record<string, string> = {
};
const money = (n: number) => n.toLocaleString("ru-RU") + " ₸";
export function Logo({ shop }: { shop?: Shop }) {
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
          className="areaSelect"
          value={area}
          onChange={(e) => selectCity(e.target.value)}
        >
          {Object.entries(city).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <input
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
              <small>
                {area
                  ? ""
                  : s.cities.length <= 2
                    ? s.cities.map((c) => city[c] || c).join(", ")
              </small>
            </div>
            <ChevronRight />
          </button>
        ))}
      </div>
      <p className="muted">
      </p>
    </>
  );
}
export function ProductInfo({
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
}) {
    [reviews, list] = useState<Review[]>([]),
    [message, say] = useState(""),
    [copied, copy] = useState(false);
  const url = "/products/" + p.id + "/reviews";
  useEffect(() => {
    api
      .get(url)
      .then((r) => list(r.data))
  }, [url]);
  const comments: Review[] = [
    ...reviews,
    ...(p.specs?._comments || []).map((body, i) => ({
      body,
      author:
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
  const priority = (o: Offer) =>
  const sorted = [...offers].sort(
    (a, b) => priority(b) - priority(a) || a.price - b.price,
  );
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
          </small>
          <h2>{title}</h2>
          <button className="stars" onClick={() => set(3)}>
            <Star size={16} fill="currentColor" />
          </button>
          {offers.length > 0 ? (
            <strong>
            </strong>
          ) : (
          )}
          <div className="tools">
            <button className="outline" onClick={toggle}>
              <Heart fill={liked ? "currentColor" : "none"} />
            </button>
            <button
              className="outline"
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
        ].map((v, i) => (
          <button
            className={tab === i ? "on" : ""}
            key={v}
            onClick={() => set(i)}
          >
            {v}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <p>
            {specs
              .slice(0, 3)
              .map(([k, v]) => k + ": " + v)
              .join(" · ") || p.description}
          </p>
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
                  {o.sample
                    : o.stock !== null
                      : ""}
                </small>
              </div>
              {o.listing_id || o.sample ? (
                <button className="primary" onClick={() => buy(o)}>
                </button>
              ) : o.url?.startsWith("https://") ? (
                <a href={o.url} target="_blank" rel="noreferrer">
                </a>
              ) : null}
            </div>
          ))}
        </>
      )}
      {tab === 1 && (
        <dl>
              <div className="row spec" key={k}>
              </div>
        </dl>
      )}
      {tab === 2 && (
        <>
          <h3>{title}</h3>
          {p.sample && (
            <small>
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
                  form.reset();
                } catch {
                }
              }}
            >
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
              />
            </form>
          ) : (
            <button className="outline" onClick={login}>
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
          "Төлем өтпеді. Баға мен қорды тексеріңіз. Өз ұсынысыңызды сатып ала алмайсыз.",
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
      </button>
      <div className="notice">
        <ShieldCheck />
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
              <select value={size} onChange={(e) => changeSize(e.target.value)}>
                {sizes.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            <select value={quantity} onChange={(e) => count(+e.target.value)}>
              {Array.from({ length: Math.min(20, o.stock ?? 20) }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
          <div className="tabs">
            <button
              className={delivery === "pickup" ? "on" : ""}
              onClick={() => send("pickup")}
            >
              <ShoppingBag />
            </button>
            <button
              className={delivery === "courier" ? "on" : ""}
              onClick={() => send("courier")}
            >
              <Truck />
            </button>
          </div>
          <div className="tabs">
            <button
              className={method === "card" ? "on" : ""}
              onClick={() => choose("card")}
            >
              <CreditCard />
            </button>
            <button
              className={method === "qr" ? "on" : ""}
              onClick={() => choose("qr")}
            >
              <QrCode />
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
            </>
          )}
          <small>
          </small>
        </div>
      )}
      <div className="row">
        <h2>{money(total)}</h2>
      </div>
      {error && <p className="error">{error}</p>}
      <button
        className="primary"
        disabled={busy}
        onClick={() => (step ? pay() : next(true))}
      >
      </button>
    </>
  );
}
export function ReceiptInfo({ r }: { r: Receipt }) {
  return (
    <div className="offer">
      <div className="row">
        <CheckCircle2 color="#16865d" />
      </div>
      <p>
        {r.name} {r.size && "· " + r.size} × {r.quantity} · {r.seller}
      </p>
      <span>
        {city[r.city] || r.city} ·{" "}
      </span>
      <div className="row">
        <small>{new Date(r.created_at).toLocaleString("kk-KZ")}</small>
        <strong>{money(r.amount)}</strong>
      </div>
    </div>
  );
}
