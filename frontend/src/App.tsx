import { icons } from "./components/brandIcons";
import {
  Directory,
  Logo,
  ProductInfo,
  Checkout,
  ReceiptInfo,
  city,
  type Account,
  type Offer,
  type Item,
  type Shop,
  type Receipt,
} from "./components/Market";
import {
  Settings,
  Shirt,
  Footprints,
  Dumbbell,
  Briefcase,
  Tags,
  ChevronLeft,
  Info,
  ReceiptText,
  Tv,
  Camera,
  Speaker,
  ChevronRight,
  PenLine,
  Globe,
  ChartNoAxesColumn,
} from "lucide-react";
import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type FormEvent,
} from "react";
import {
  Heart,
  UserRound,
  Store,
  Search,
  Sparkles,
  SlidersHorizontal,
  ChevronDown,
  ArrowRight,
  LayoutGrid,
  Smartphone,
  Laptop,
  Headphones,
  Tablet,
  Watch,
  Package,
  X,
  LogOut,
  ShoppingBag,
  Send,
  MessageCircle,
  Plus,
  Check,
  MapPin,
  Bell,
} from "lucide-react";
import { api } from "./services/api";
import ProductArt from "./components/ProductArt";
import { isAxiosError } from "axios";

type Product = Item & {
  cities?: string[];
  sizes?: string;
  color?: string;
  shape?: string;
  source_id?: number;
  seller?: string;
  local_offer?: boolean;
  id: number;
  name: string;
  brand: string;
  category: string;
  price: number;
  offer_count: number;
  description?: string;
  category_id?: number;
};
type Listing = {
  id: number;
  product_id: number;
  price: number;
  stock: number;
  location: string;
};
type Order = {
  id: number;
  user_id: number;
  listing_id: number;
  status: string;
  quantity: number;
  unit_price: number;
  size?: string;
};
type Category = { id: number; name: string };
const categories = [
  ["", "Барлығы", LayoutGrid],
  ["clothing", "Киім", Shirt],
  ["shoes", "Аяқ киім", Footprints],
  ["outerwear", "Сырт киім", Briefcase],
  ["bags", "Сөмкелер", ShoppingBag],
  ["sport", "Спорт", Dumbbell],
  ["smartphone", "Смартфондар", Smartphone],
  ["laptop", "Ноутбуктер", Laptop],
  ["headphones", "Құлаққаптар", Headphones],
  ["tablet", "Планшеттер", Tablet],
  ["watch", "Сағаттар", Watch],
  ["tv", "Теледидарлар", Tv],
  ["speaker", "Колонкалар", Speaker],
  ["camera", "Камералар", Camera],
  ["other", "Басқа", Package],
] as const;
const states: Record<string, string> = {
  pending: "Күтілуде",
  shipped: "Жолда",
  delivered: "Жеткізілді",
  cancelled: "Бас тартылды",
};
const money = (n: number) => n.toLocaleString("ru-RU") + " ₸";
const initial = {
  size: "",
  color: "",
  source: "",
  category: "",
  brand: "",
  location: "",
  seller_type: "",
  min_price: "",
  max_price: "",
};
const popular = [
  "Apple iPhone 15",
  "Zara Basic худи · Сүт түсті",
  "Nike Street кроссовкалар · Көк",
  "Pull&Bear City сөмке · Ақ",
  "Sony WH-1000XM5",
  "Bershka Straight джинсы · Беж",
  "Apple MacBook Air M2",
  "Samsung Galaxy S24",
  "Samsung Galaxy Watch 6",
  "Apple iPad Air",
  "ASUS ZenBook 14",
  "Apple iPhone 15 Pro",
];
function featureRank(item: Product) {
  const rank = popular.indexOf(item.brand + " " + item.name);
  return rank < 0 ? 100 : rank;
}
const label = (p: Product) =>
  p.name.toLowerCase().includes(p.brand.toLowerCase())
    ? p.name
    : p.brand + " " + p.name;
const token = () => localStorage.getItem("pitch-token");
api.interceptors.request.use((cfg) => {
  if (token()) cfg.headers.Authorization = "Bearer " + token();
  return cfg;
});
function App() {
  const [user, setUser] = useState<Account | null>(null),
    [modal, open] = useState(""),
    [error, fail] = useState(""),
    [note, notify] = useState("");
  const [items, setItems] = useState<Product[]>([]),
    [all, setAll] = useState<Product[]>([]),
    [cats, setCats] = useState<Category[]>([]),
    [saved, save] = useState<Product[]>([]);
  const [input, type] = useState(""),
    [query, search] = useState(""),
    [filters, filter] = useState(initial),
    [sort, orderBy] = useState("popular"),
    [onlyFav, fav] = useState(false),
    [loading, load] = useState(true),
    [refresh, rerun] = useState(0);
  const [product, select] = useState<Product>(),
    [offers, setOffers] = useState<Offer[]>([]),
    [prices, setPrices] = useState<number[]>([]),
    [orders, setOrders] = useState<Order[]>([]),
    [list, setList] = useState<Listing[]>([]);
  const [chat, setChat] = useState<
      { question: string; answer: string; ids: number[] }[]
    >([]),
    [busy, wait] = useState(false);
  const [shops, setShops] = useState<Shop[]>([]),
    [purchase, pay] = useState<Offer>(),
    [receipt, issue] = useState<Receipt>(),
    [payments, setPayments] = useState<Receipt[]>([]),
    [limit, more] = useState(16);
  const [town, move] = useState(() => localStorage.getItem("pitch-city"));
  const chosenTown = town ?? (user?.local_first ? user.city : "");
  const preferred = filters.location || chosenTown;

  const current = shops.find((s) => s.code === filters.source);
  const [resume, after] = useState("");
  const rail = useRef<HTMLDivElement>(null);
  const [brandText, findBrand] = useState("");
  const brands = Array.from(new Set(all.map((p) => p.brand))).sort((a, b) =>
    a.localeCompare(b),
  );
  const cityShops = shops.filter(
    (s) => !preferred || s.cities.includes(preferred),
  );
  const dialog = useRef<HTMLDialogElement>(null);
  function show(s: string) {
    if (!s) {
      if (location.pathname.startsWith("/p/")) {
        history.replaceState(null, "", "/");
        document.title = "PizzaPitch · Тауар іздеу";
      }
      after("");
    }
    fail("");
    open(s);
  }
  function reset() {
    type("");
    search("");
    filter(initial);
    fav(false);
    orderBy("popular");
    show("");
  }
  function pickShop(s: Shop, area = preferred) {
    if (area !== chosenTown) {
      move(area);
      localStorage.setItem("pitch-city", area);
    }
    reset();
    filter({ ...initial, source: s.code });
    show("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function receipts() {
    action(async () => {
      setPayments((await api.get("/payments")).data);
      show("payments");
    });
  }
  useEffect(() => {
    api
      .get<Shop[]>("/stores")
      .then((r) => {
        const priority = [
          "Kaspi.kz",
          "Zara",
          "Bershka",
          "Pull&Bear",
          "Mechta",
          "Alser",
          "Intertop",
          "Nike",
          "adidas",
          "Mango",
          "Lamoda",
          "Halyk Market",
          "Wildberries",
          "Ozon",
          "Technodom",
          "Sulpak",
          "Mechta",
          "Flip.kz",
          "ForteMarket",
          "Satu.kz",
        ];
        const rank = (s: Shop) =>
          priority.includes(s.name) ? priority.indexOf(s.name) : 100;
        setShops(r.data.sort((a, b) => rank(a) - rank(b)));
      })
      .catch(() => setShops([]));
  }, [refresh]);
  useEffect(() => {
    more(16);
  }, [filters, query, sort, onlyFav]);
  const report = useCallback((e: unknown) => {
    const status = isAxiosError(e) ? e.response?.status : 0;
    if (status === 401) {
      localStorage.removeItem("pitch-token");
      setUser(null);
      save([]);
      open("login");
    }
    fail(
      (
        {
          400: "Енгізілген деректерді тексеріңіз.",
          401: "Email немесе құпиясөз қате. Қайта кіріңіз.",
          403: "Бұл әрекетке рұқсат жоқ.",
          404: "Тауар қолжетімсіз немесе дерек табылмады.",
          409: "Мұндай жазба бар немесе деректер дұрыс емес.",
        } as Record<number, string>
      )[status || 0] || "Сервиске қосылу мүмкін болмады. Қайта көріңіз.",
    );
  }, []);
  const account = useCallback(async () => {
    if (!token()) return;
    const [u, f] = await Promise.all([api.get("/me"), api.get("/favorites")]);
    setUser(u.data);
    save(f.data);
  }, []);
  useEffect(() => {
    account().catch(report);
    api
      .get("/categories")
      .then((r) => setCats(r.data))
      .catch(report);
  }, [account, report]);
  useEffect(() => {
    let active = true;
    load(true);
    async function run() {
      const filterArgs = Object.fromEntries(
        Object.entries({
          ...filters,
          location: filters.location || chosenTown,
        }).filter(([, v]) => v !== ""),
      );
      const catalog = (await api.get<Product[]>("/products")).data;
      if (active) setAll(catalog);
      let result = catalog;
      if (query) {
        const q = query.trim().toLowerCase();
        const exact = catalog.some((p) => label(p).toLowerCase().includes(q));
        const shop = shops.find((s) => s.name.toLowerCase() === q);
        if (shop && !exact)
          result = (
            await api.get<Product[]>("/products", {
              params: { ...filterArgs, source: shop.code },
            })
          ).data;
        else if (exact)
          result = (
            await api.get<Product[]>("/products", {
              params: { ...filterArgs, q },
            })
          ).data;
        else
          result = (
            await api.post<Product[]>(
              "/search",
              { query },
              { params: filterArgs },
            )
          ).data;
      } else if (Object.keys(filterArgs).length)
        result = (await api.get<Product[]>("/products", { params: filterArgs }))
          .data;
      if (active) setItems(result);
    }
    run()
      .catch((e) => {
        if (active) report(e);
      })
      .finally(() => {
        if (active) load(false);
      });
    return () => {
      active = false;
    };
  }, [refresh, filters, query, report, shops, chosenTown]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => notify(""), 4000);
    return () => clearTimeout(t);
  }, [note]);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (!user) return;
    const socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/ws",
    );
    socket.onopen = () => socket.send(token() || "");
    socket.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "price") {
        if (user.alerts) notify("Жаңа баға · " + money(msg.price));
        rerun((n) => n + 1);
        setOffers((old) =>
          old
            .map((o) =>
              o.listing_id === msg.listing_id ? { ...o, price: msg.price } : o,
            )
            .sort((a, b) => a.price - b.price),
        );
      }
      if (msg.type === "order") {
        if (user.alerts) notify("#" + msg.id + " · " + states[msg.status]);
        setOrders((old) =>
          old.map((o) => (o.id === msg.id ? { ...o, status: msg.status } : o)),
        );
      }
    };
    return () => socket.close();
  }, [user]);
  const visible = (
    onlyFav
      ? saved
          .map(
            (p) =>
              all.find((a) => a.id === p.id) || {
                ...p,
                category: cats.find((c) => c.id === p.category_id)?.name || "",
              },
          )
          .filter(
            (p) =>
              items.some((i) => i.id === p.id) ||
              (!query && !preferred && !Object.values(filters).some(Boolean)),
          )
      : [...items]
  ).sort((a, b) =>
    sort === "popular"
      ? Number(!!b.cities?.includes(preferred)) -
          Number(!!a.cities?.includes(preferred)) ||
        Number(!!b.local_offer) - Number(!!a.local_offer) ||
        featureRank(a) - featureRank(b) ||
        a.id - b.id
      : sort === "asc"
        ? a.price - b.price
        : b.price - a.price,
  );
  async function action(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      report(e);
    } finally {
      wait(false);
    }
  }
  function protect(next: string) {
    if (!user) {
      show("login");
      return;
    }
    show(next);
  }
  function toggle(p: Product) {
    if (!user) return show("login");
    action(async () => {
      const exists = saved.some((s) => s.id === p.id);
      await api.request({
        method: exists ? "delete" : "put",
        url: "/favorites/" + p.id,
      });
      save(exists ? saved.filter((s) => s.id !== p.id) : [...saved, p]);
      notify(exists ? "Таңдаулылардан алынды" : "Таңдаулыларға қосылды");
    });
  }
  const loadDetail = useCallback(async (id: number) => {
    const url = "/products/" + id;
    const [d, o, h] = await Promise.all([
      api.get(url),
      api.get(url + "/offers"),
      api.get(url + "/history"),
    ]);
    select(d.data);
    setOffers(o.data);
    setPrices(h.data.map((v: { price: number }) => v.price));
    fail("");
    open("detail");
    document.title = d.data.name + " · PizzaPitch";
  }, []);
  useEffect(() => {
    const route = () => {
      const match = location.pathname.match(/^\/p\/(\d+)$/);
      if (match) loadDetail(+match[1]).catch(report);
      else {
        open("");
        document.title = "PizzaPitch · Тауар іздеу";
      }
    };
    route();
    window.addEventListener("popstate", route);
    return () => window.removeEventListener("popstate", route);
  }, [loadDetail, report]);
  function details(p: Product) {
    action(async () => {
      await loadDetail(p.id);
      if (location.pathname != "/p/" + p.id)
        history.pushState(null, "", "/p/" + p.id);
    });
  }
  function dashboard(tab: string) {
    if (!user) return show("login");
    if (tab === "seller" && user.role === "customer") return show("profile");
    action(async () => {
      if (tab === "orders") setOrders((await api.get("/orders")).data);
      else setList((await api.get("/listings")).data);
      show(tab);
    });
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    await action(async () => {
      if (modal === "login" || modal === "register") {
        const r = await api.post("/auth/" + modal, f);
        localStorage.setItem("pitch-token", r.data.token);
        await account();
        show(resume);
        after("");
        notify("Қош келдіңіз!");
      } else if (modal === "settings") {
        await api.put("/profile", {
          display_name: f.display_name,
          city: f.city,
          alerts: !!f.alerts,
          local_first: !!f.local_first,
        });
        localStorage.removeItem("pitch-city");
        move(null);
        await account();
        show("account");
        notify("Профиль жаңартылды");
      } else if (modal === "filters") {
        if (+f.max_price && +f.min_price > +f.max_price)
          return fail("Баға аралығын тексеріңіз");
        if (f.location !== chosenTown) {
          move(f.location);
          localStorage.setItem("pitch-city", f.location);
        }
        filter({ ...filters, ...f, location: "" });
        show("");
      } else if (modal === "profile") {
        await api.post("/sellers", f);
        await account();
        setList([]);
        show("seller");
      } else if (modal === "sell") {
        let id = +f.product_id;
        if (!id) {
          if (
            !f.specs
              .split("\n")
              .every((line) => !line.trim() || /^[^:]+:\s*\S/.test(line))
          )
            return fail("Сипаттаманы «Түс: Қара» түрінде жазыңыз");
          const r = await api.post("/products", {
            name: f.name,
            brand: f.brand,
            description: f.description,
            specs: Object.fromEntries(
              f.specs
                .split("\n")
                .filter((l) => l.includes(":"))
                .map((l) => [
                  l.slice(0, l.indexOf(":")).trim(),
                  l.slice(l.indexOf(":") + 1).trim(),
                ])
                .filter(([k, v]) => k && v),
            ),
            category_id: +f.category_id,
          });
          id = r.data.id;
        }
        await api.post("/listings", {
          product_id: id,
          location: f.location,
          price: +f.price,
          stock: +f.stock,
        });
        setList((await api.get("/listings")).data);
        rerun((n) => n + 1);
        show("seller");
        notify("Ұсыныс жарияланды");
      } else if (modal === "chat") {
        const r = await api.post("/assistant/chat", { query: f.query });
        setChat((v) => [
          { question: f.query, answer: r.data.answer, ids: r.data.product_ids },
          ...v,
        ]);
      }
    });
  }
  const [existing, choose] = useState("");
  const heading: Record<string, string> = {
    brands: "Брендтер",
    stores: "Магазины",
    settings: "Баптаулар",
    about: "Сервис туралы",
    payments: "Демо төлемдер",
    checkout: "Тапсырысты рәсімдеу",
    receipt: "Демо төлем сәтті өтті",
    geo: "GEO және іздеу",
    orders: "Тапсырыстар",
    seller: "Сатушы кабинеті",
    sell: "Ұсыныс қосу",
    profile: "Сатушы болу",
    filters: "Сүзгілер",
    login: "Кіру",
    register: "Тіркелу",
    account: "Жеке кабинет",
    chat: "AI көмекші",
    detail: "Тауар туралы",
  };
  const cityOptions = Object.entries(city).map(([key, name]) => (
    <option key={key} value={key}>
      {name}
    </option>
  ));
  const active = Object.values(filters).filter(Boolean).length;
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="logo" onClick={reset}>
            <span>
              <ShoppingBag size={24} />
            </span>
            PizzaPitch
          </button>
          <nav>
            <button className="shopNav" onClick={() => show("stores")}>
              <ShoppingBag />
              Магазины
            </button>
            <button onClick={() => dashboard("seller")}>
              <Store />
              Сатушы кабинеті
            </button>
            <button
              onClick={() => {
                if (!user) return show("login");
                reset();
                fav(!onlyFav);
              }}
              className={onlyFav ? "selected" : ""}
            >
              <Heart />
              Таңдаулылар {saved.length || ""}
            </button>
            <button className="primary" onClick={() => protect("account")}>
              <UserRound />
              {user ? "Профиль" : "Кіру"}
            </button>
          </nav>
        </div>
      </header>
      <main className="wrap">
        <div className="cityRow">
          <label>
            <MapPin size={16} />
            <select
              aria-label="Менің қалам"
              value={preferred}
              onChange={(e) => {
                move(e.target.value);
                localStorage.setItem("pitch-city", e.target.value);
                filter({ ...filters, location: "", source: "" });
              }}
            >
              <option value="">Қазақстан</option>
              {cityOptions}
            </select>
          </label>
          <button onClick={() => show("about")}>
            <Info /> Сервис туралы
          </button>
        </div>
        <section className="hero">
          <img src="/market.svg" alt="" />
          <div className="intro">
            <div className="eyebrow">
              <Sparkles size={17} /> AI арқылы іздеу
            </div>
            <h1>Не іздеп жүрсіз?</h1>
            <p>Әртүрлі дүкендегі бағаларды бір жерден салыстырыңыз.</p>
            <form
              className="search"
              onSubmit={(e) => {
                e.preventDefault();
                fail("");
                fav(false);
                search(input.trim());
                rerun((n) => n + 1);
              }}
            >
              <Search />
              <input
                aria-label="Тауар іздеу"
                placeholder="Zara худи, Nike кроссовкалар, iPhone…"
                value={input}
                onChange={(e) => type(e.target.value)}
                maxLength={500}
              />
              {input && (
                <button
                  type="button"
                  aria-label="Тазарту"
                  onClick={() => {
                    type("");
                    search("");
                  }}
                >
                  <X />
                </button>
              )}
              <button className="primary">
                Іздеу <ArrowRight size={18} />
              </button>
            </form>
          </div>
        </section>
        <div className="marketBar">
          <div className="browseTools">
            {" "}
            <button className="allShops" onClick={() => show("stores")}>
              Магазины <ChevronRight />
            </button>
            <button
              className="brandPick"
              onClick={() => {
                findBrand("");
                show("brands");
              }}
            >
              <Tags />
              Брендтер · {brands.length}
            </button>
            <div className="railButtons">
              <button
                aria-label="Алдыңғы дүкендер"
                onClick={() =>
                  rail.current?.scrollBy({ left: -350, behavior: "smooth" })
                }
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Келесі дүкендер"
                onClick={() =>
                  rail.current?.scrollBy({ left: 350, behavior: "smooth" })
                }
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="rail" ref={rail}>
            {cityShops.map((s) => (
              <button
                key={s.code}
                className={s.code === filters.source ? "chosen" : ""}
                onClick={() => pickShop(s, preferred)}
              >
                <Logo shop={s} />
                {s.name}
              </button>
            ))}
          </div>
        </div>
        {Object.entries(filters).some(
          ([k, v]) => !["source", "category"].includes(k) && v,
        ) && (
          <div className="applied">
            {Object.entries(filters)
              .filter(([k, v]) => v && !["source", "category"].includes(k))
              .map(([k, v]) => (
                <button key={k} onClick={() => filter({ ...filters, [k]: "" })}>
                  {city[v] || v}
                  <X size={14} />
                </button>
              ))}
            <button onClick={reset}>Тазарту</button>
          </div>
        )}
        {current && (
          <div className="shopBanner">
            <Logo shop={current} />
            <h2>{current.name}</h2>
            <button
              className="outline"
              onClick={() => filter({ ...filters, source: "" })}
            >
              Барлығы <X />
            </button>
          </div>
        )}
        <div className="categories">
          {categories
            .filter(
              ([key]) =>
                key !== "other" || all.some((i) => i.category === "other"),
            )
            .map(([key, title, Icon]) => (
              <button
                className={filters.category === key ? "active" : ""}
                key={key}
                onClick={() => {
                  filter({ ...filters, category: key, size: "" });
                  search("");
                  type("");
                }}
              >
                <Icon />
                {title}
              </button>
            ))}
        </div>
        <div className="bar">
          <h2>
            {onlyFav
              ? "Таңдаулылар"
              : query
                ? "«" + query + "»"
                : active
                  ? "Іздеу нәтижесі"
                  : "Танымал тауарлар"}{" "}
            <small>{visible.length}</small>
          </h2>
          <div className="right">
            <button className="outline" onClick={() => show("filters")}>
              <SlidersHorizontal />
              Сүзгілер {active || ""}
            </button>
            <label className="sort">
              <select
                aria-label="Сұрыптау"
                value={sort}
                onChange={(e) => orderBy(e.target.value)}
              >
                <option value="popular">Ұсынылғандар</option>
                <option value="asc">Алдымен арзан</option>
                <option value="desc">Алдымен қымбат</option>
              </select>
              <ChevronDown />
            </label>
          </div>
        </div>
        {error && !modal && (
          <div className="error">
            {error}
            <button
              onClick={() => {
                fail("");
                rerun((n) => n + 1);
              }}
            >
              Қайталау
            </button>
          </div>
        )}
        {loading ? (
          <div className="center">Жүктелуде…</div>
        ) : !visible.length ? (
          <div className="center">
            <Package size={42} />
            <h3>{onlyFav ? "Таңдаулы тауар жоқ" : "Тауар табылмады"}</h3>
            <button
              className="primary"
              onClick={() => {
                move("");
                localStorage.setItem("pitch-city", "");
                reset();
              }}
            >
              Барлық тауарлар
            </button>
          </div>
        ) : (
          <div className="gridCards">
            {visible.slice(0, limit).map((p) => {
              const liked = saved.some((x) => x.id === p.id);
              return (
                <article key={p.id}>
                  <button className="card" onClick={() => details(p)}>
                    <div className="visual">
                      <ProductArt {...p} />
                    </div>
                    <div className="caption">
                      <h3>{label(p)}</h3>
                      <div className="byShop">
                        <Logo
                          shop={shops.find((s) => s.code === "m" + p.source_id)}
                        />
                        {p.seller}
                        {preferred && p.cities?.includes(preferred) && (
                          <em>{city[preferred]}</em>
                        )}
                      </div>
                      <strong>{p.price ? money(p.price) : "Қорда жоқ"}</strong>
                      <span className="compare">
                        {p.offer_count || 0} ұсыныс <ArrowRight />
                      </span>
                    </div>
                  </button>
                  <button
                    className={"like " + (liked ? "liked" : "")}
                    aria-label={liked ? "Таңдаулыдан алу" : "Таңдаулыға қосу"}
                    onClick={() => toggle(p)}
                  >
                    <Heart fill={liked ? "currentColor" : "none"} />
                  </button>
                </article>
              );
            })}
          </div>
        )}
        {visible.length > limit && (
          <div className="more">
            <button className="outline" onClick={() => more(limit + 16)}>
              Тағы көрсету · {visible.length - limit}
            </button>
          </div>
        )}
        <footer>
          PizzaPitch · Демо каталог{" "}
          <button onClick={() => dashboard("orders")}>Тапсырыстарым</button>
        </footer>
      </main>
      <button className="assistant" onClick={() => show("chat")}>
        <MessageCircle /> AI көмекші
      </button>
      <dialog
        className={
          modal === "detail" || modal === "stores" || modal === "brands"
            ? "wide"
            : ""
        }
        ref={dialog}
        onCancel={() => show("")}
        onClick={(e) => {
          if (e.target === e.currentTarget) show("");
        }}
      >
        <div className="panel">
          <div className="row">
            <h2>{heading[modal]}</h2>
            <button
              className="dismiss"
              aria-label="Жабу"
              onClick={() => show("")}
            >
              <X />
            </button>
          </div>
          {error && <div className="error">{error}</div>}
          {modal === "brands" && (
            <>
              <input
                placeholder="Брендті іздеу"
                value={brandText}
                onChange={(e) => findBrand(e.target.value)}
              />
              <div className="directory">
                {brands
                  .filter((b) =>
                    b.toLowerCase().includes(brandText.trim().toLowerCase()),
                  )
                  .map((b) => {
                    const shop = shops.find((s) => s.name === b);
                    return (
                      <button
                        className="shopTile"
                        key={b}
                        onClick={() => {
                          reset();
                          filter({ ...initial, brand: b });
                        }}
                      >
                        {shop ? (
                          <Logo shop={shop} />
                        ) : icons[b] ? (
                          <img className="shopLogo" alt="" src={icons[b]} />
                        ) : (
                          <span className="letter">
                            {b === "OnePlus" ? "1+" : b}
                          </span>
                        )}
                        <div>
                          {b}
                          <small>
                            {all.filter((p) => p.brand === b).length} тауар
                          </small>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </>
          )}
          {modal === "stores" && (
            <Directory shops={shops} pick={pickShop} preferred={preferred} />
          )}
          {modal === "detail" && product && (
            <ProductInfo
              key={product.id}
              p={product}
              offers={offers}
              shops={shops}
              user={user}
              liked={saved.some((s) => s.id === product.id)}
              toggle={() => {
                if (!user) after("detail");
                toggle(product);
              }}
              buy={(o) => {
                pay(o);
                if (!user && !o.sample) {
                  after("checkout");
                  show("login");
                } else show("checkout");
              }}
              login={() => {
                after("detail");
                show("login");
              }}
              preferred={preferred}
              source={filters.source}
              prices={prices}
            />
          )}
          {modal === "checkout" && purchase && product && (
            <Checkout
              initialSize={filters.size}
              p={product}
              o={purchase}
              guest={!user && purchase.sample}
              back={() => show("detail")}
              done={(r) => {
                issue(r);
                show("receipt");
                rerun((n) => n + 1);
              }}
            />
          )}
          {modal === "receipt" && receipt && (
            <>
              <ReceiptInfo r={receipt} />
              <p>
                Ақша алынған жоқ.{" "}
                {user
                  ? "Чек профильдегі демо төлемдерге сақталды."
                  : "Қонақ чегі осы терезеде ғана көрсетіледі."}
              </p>
              <button className="primary" onClick={() => show("")}>
                Каталогқа оралу
              </button>
            </>
          )}
          {modal === "payments" && (
            <>
              {!payments.length && <p>Әзірге төлем жоқ</p>}
              {payments.map((r) => (
                <ReceiptInfo key={r.id} r={r} />
              ))}
            </>
          )}
          {modal === "about" && (
            <>
              <h3>PizzaPitch</h3>
              <p>
                Қазақстандағы дүкендер мен жеке сатушылардың бағаларын
                салыстырыңыз. Қалаңызды таңдасаңыз, жақын ұсыныстар алдымен
                көрсетіледі.
              </p>
              <h3>Демо режим</h3>
              <p>
                Дүкендердің атауы мен логотипі таныстыру үшін берілген. Демо
                бағалар, суреттер, сипаттамалар мен пікірлер мысал ретінде
                жасалған. Төлемдер модельденеді, ақша алынбайды.
              </p>
              <button className="outline" onClick={() => show("stores")}>
                Дүкендер тізімі
              </button>
              <button className="outline" onClick={() => show("geo")}>
                Сатушыларға арналған GEO
              </button>
            </>
          )}
          {modal === "geo" && (
            <>
              <h3>Тауарыңызды табуды жеңілдетіңіз</h3>
              <p>
                Бренд пен модельді нақты жазыңыз. Әр сипаттаманы жеке жолға
                қосыңыз. Қалаңыздағы ұсыныс жергілікті сатып алушыларға бірінші
                көрсетіледі.
              </p>
              <p>
                Тауардың тұрақты сілтемесінде баға, қала мен сатушы туралы
                құрылымдалған деректер бар. Демо дүкендердің бағасы іздеу
                жүйелеріне берілмейді. Сайт жарияланғанда индекстеу үшін
                sitemap.xml қолданылады.
              </p>
              <button className="primary" onClick={() => dashboard("seller")}>
                Сатушы кабинеті
              </button>
            </>
          )}
          {modal === "account" && (
            <>
              <div className="identity">
                <span>
                  {(user?.display_name || user?.email || "?")[0].toUpperCase()}
                </span>
                <div>
                  <h3>{user?.display_name || "Менің профилім"}</h3>
                  <p>{user?.email}</p>
                  <small>{city[user?.city || ""] || "Қазақстан"}</small>
                </div>
              </div>
              <button className="outline" onClick={() => show("settings")}>
                <Settings />
                Баптаулар
              </button>
              <button className="outline" onClick={receipts}>
                <ReceiptText />
                Демо төлемдер
              </button>
              <button
                className="outline"
                onClick={() => {
                  reset();
                  fav(true);
                }}
              >
                <Heart />
                Таңдаулылар · {saved.length}
              </button>
              <button className="outline" onClick={() => show("about")}>
                <Info />
                Сервис туралы
              </button>
              <button className="outline" onClick={() => dashboard("orders")}>
                <Package />
                Тапсырыстарым
              </button>
              <button className="outline" onClick={() => dashboard("seller")}>
                <Store />
                Сатушы кабинеті
              </button>
              <button
                onClick={() =>
                  action(async () => {
                    await api.post("/auth/logout");
                    localStorage.removeItem("pitch-token");
                    setUser(null);
                    save([]);
                    setChat([]);
                    reset();
                  })
                }
              >
                <LogOut />
                Шығу
              </button>
            </>
          )}
          {modal === "orders" && (
            <>
              {!orders.length && <p>Әзірге тапсырыс жоқ</p>}
              {orders.map((o) => (
                <div className="offer" key={o.id}>
                  <b>
                    #{o.id} · {states[o.status]}
                  </b>
                  <p>
                    Ұсыныс №{o.listing_id} {o.size && "· " + o.size} ·{" "}
                    {o.quantity} × {money(o.unit_price)}
                  </p>
                  {user?.id !== o.user_id &&
                    (o.status === "pending"
                      ? ["shipped", "cancelled"]
                      : o.status === "shipped"
                        ? ["delivered"]
                        : []
                    ).map((status) => (
                      <button
                        key={status}
                        className="outline"
                        onClick={() =>
                          action(async () => {
                            await api.patch("/orders/" + o.id, { status });
                            setOrders((await api.get("/orders")).data);
                            rerun((n) => n + 1);
                          })
                        }
                      >
                        {states[status]}
                      </button>
                    ))}
                </div>
              ))}
            </>
          )}
          {modal === "seller" && (
            <>
              <button className="outline" onClick={() => show("geo")}>
                <ChartNoAxesColumn />
                GEO және іздеу
              </button>
              <button
                className="primary"
                onClick={() => {
                  choose("");
                  show("sell");
                }}
              >
                <Plus />
                Ұсыныс қосу
              </button>
              <button className="outline" onClick={() => dashboard("orders")}>
                Тапсырыстар
              </button>
              {list.map((l) => (
                <form
                  className="offer"
                  key={l.id}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    action(async () => {
                      await api.patch("/listings/" + l.id, {
                        price: Number(f.get("price")),
                        stock: Number(f.get("stock")),
                      });
                      rerun((n) => n + 1);
                      setList((await api.get("/listings")).data);
                      notify("Сақталды");
                    });
                  }}
                >
                  <b>
                    {all.find((p) => p.id === l.product_id)?.name ||
                      "Тауар №" + l.product_id}{" "}
                    · {city[l.location] || l.location} · №{l.id}
                  </b>
                  <a
                    className="byShop"
                    href={"/p/" + l.product_id}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Globe />
                    Тауардың GEO беті · /p/{l.product_id}
                  </a>
                  <div className="row">
                    <label>
                      Баға, ₸
                      <input
                        type="number"
                        min="1"
                        name="price"
                        defaultValue={l.price}
                        required
                      />
                    </label>
                    <label>
                      Қор
                      <input
                        type="number"
                        name="stock"
                        defaultValue={l.stock}
                        min="0"
                        required
                      />
                    </label>
                    <button className="primary" aria-label="Сақтау">
                      <Check />
                    </button>
                  </div>
                </form>
              ))}
            </>
          )}
          <form className="fields" onSubmit={submit} key={modal}>
            {(modal === "login" || modal === "register") && (
              <>
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                  />
                </label>
                <label>
                  Құпиясөз
                  <input
                    type="password"
                    name="password"
                    minLength={8}
                    maxLength={72}
                    placeholder="Кемінде 8 таңба"
                    autoComplete={
                      modal === "login" ? "current-password" : "new-password"
                    }
                    required
                  />
                </label>
                <button className="primary" disabled={busy}>
                  {heading[modal]}
                </button>
                <button
                  type="button"
                  onClick={() => show(modal === "login" ? "register" : "login")}
                >
                  {modal === "login" ? "Аккаунт ашу" : "Аккаунтым бар"}
                </button>
              </>
            )}
            {modal === "settings" && user && (
              <>
                <label>
                  Атыңыз
                  <input
                    name="display_name"
                    required
                    maxLength={60}
                    defaultValue={user.display_name}
                    placeholder="Көпшілікке көрінетін ат"
                  />
                </label>
                <label>
                  Қала
                  <select name="city" defaultValue={user.city || chosenTown}>
                    <option value="">Қазақстан</option>
                    {cityOptions}
                  </select>
                </label>
                <label className="switch">
                  <input
                    type="checkbox"
                    name="local_first"
                    defaultChecked={user.local_first}
                  />
                  <Globe />
                  Менің қаламдағы ұсыныстар бірінші
                </label>
                <label className="switch">
                  <input
                    type="checkbox"
                    name="alerts"
                    defaultChecked={user.alerts}
                  />
                  <Bell />
                  Баға мен тапсырыс хабарламалары
                </label>
                <button className="primary">
                  <PenLine />
                  Өзгерістерді сақтау
                </button>
              </>
            )}
            {modal === "filters" && (
              <>
                <label>
                  Дүкен
                  <select name="source" defaultValue={filters.source}>
                    <option value="">Барлығы</option>
                    {shops.map((s) => (
                      <option value={s.code} key={s.code}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="row">
                  <label>
                    Өлшем
                    <select name="size" defaultValue={filters.size}>
                      <option value="">Барлығы</option>
                      {[
                        "XS",
                        "S",
                        "M",
                        "L",
                        "XL",
                        "XXL",
                        "One Size",
                        ...Array.from({ length: 10 }, (_, i) => String(i + 36)),
                      ].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Түс
                    <select name="color" defaultValue={filters.color}>
                      <option value="">Барлығы</option>
                      {Array.from(
                        new Set(all.map((p) => p.color).filter(Boolean)),
                      ).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Бренд
                  <select name="brand" defaultValue={filters.brand}>
                    <option value="">Барлығы</option>
                    {brands.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Қала
                  <select name="location" defaultValue={preferred}>
                    <option value="">Барлығы</option>
                    {cityOptions}
                  </select>
                </label>
                <label>
                  Сатушы
                  <select name="seller_type" defaultValue={filters.seller_type}>
                    <option value="">Барлығы</option>
                    <option value="business">Дүкен</option>
                    <option value="private">Жеке сатушы</option>
                    <option value="external">Сыртқы дүкен</option>
                  </select>
                </label>
                <div className="row">
                  <label>
                    Бастап, ₸
                    <input
                      type="number"
                      name="min_price"
                      defaultValue={filters.min_price}
                      min="1"
                    />
                  </label>
                  <label>
                    Дейін, ₸
                    <input
                      type="number"
                      name="max_price"
                      defaultValue={filters.max_price}
                      min="1"
                    />
                  </label>
                </div>
                <button className="primary">Қолдану</button>
                <button type="button" onClick={reset}>
                  Сүзгілерді тазарту
                </button>
              </>
            )}
            {modal === "profile" && (
              <>
                <label>
                  Сатушы атауы
                  <input required name="name" maxLength={100} />
                </label>
                <label>
                  Сатушы түрі
                  <select name="kind">
                    <option value="private">Жеке сатушы</option>
                    <option value="business">Дүкен</option>
                  </select>
                </label>
                <button className="primary">Профиль ашу</button>
              </>
            )}
            {modal === "sell" && (
              <>
                <label>
                  Тауар
                  <select
                    name="product_id"
                    value={existing}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="">Жаңа тауар</option>
                    {all.map((p) => (
                      <option value={p.id} key={p.id}>
                        {label(p)}
                      </option>
                    ))}
                  </select>
                </label>
                {!existing && (
                  <>
                    <input name="name" required placeholder="Тауар атауы" />
                    <input name="brand" required placeholder="Бренд" />
                    <textarea
                      name="description"
                      required
                      minLength={15}
                      maxLength={1000}
                      placeholder="Сипаттама · тауардың күйін және ерекшелігін жазыңыз"
                    />
                    <textarea
                      name="specs"
                      required
                      maxLength={1000}
                      placeholder={
                        "Сипаттамалар, әр жолда бір жұп\nТүс: Қара\nЖад: 128 ГБ"
                      }
                    />
                    <small>
                      GEO үшін нақты модель мен қала атауын таңдаңыз.
                    </small>
                    <select name="category_id" required>
                      {cats.map((c) => (
                        <option key={c.id} value={c.id}>
                          {categories.find((k) => k[0] === c.name)?.[1] ||
                            c.name}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                <select name="location">{cityOptions}</select>
                <input
                  type="number"
                  name="price"
                  min="1"
                  max="10000000000"
                  required
                  placeholder="Баға, ₸"
                />
                <input
                  type="number"
                  name="stock"
                  min="1"
                  required
                  placeholder="Саны"
                />
                <button disabled={busy} className="primary">
                  Жариялау
                </button>
              </>
            )}
            {modal === "chat" && (
              <>
                <p>
                  Қазақша немесе орысша сұраңыз. Мысалы, «Алматыда 300 мыңға
                  дейін айфон керек».
                </p>
                <div className="row">
                  <input
                    name="query"
                    required
                    maxLength={500}
                    placeholder="Сұрағыңызды жазыңыз…"
                  />
                  <button
                    className="primary"
                    aria-label="Жіберу"
                    disabled={busy}
                  >
                    <Send />
                  </button>
                </div>
                {busy && <p>Іздеп жатырмын…</p>}
                {chat.map((c, i) => (
                  <div key={i} className="offer">
                    <b>{c.question}</b>
                    <p>{c.answer}</p>
                    {all
                      .filter((p) => c.ids.includes(p.id))
                      .map((p) => (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => details(p)}
                        >
                          {label(p)}
                          <ArrowRight />
                        </button>
                      ))}
                  </div>
                ))}
              </>
            )}
          </form>
        </div>
        {note && modal && (
          <div className="toast">
            <Bell />
            {note}
          </div>
        )}
      </dialog>
      {note && !modal && (
        <div className="toast">
          <Bell />
          {note}
        </div>
      )}
    </>
  );
}
export default App;
