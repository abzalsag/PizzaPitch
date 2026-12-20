import { countLabel, tr, language, languages, setLanguage } from "./i18n";
import type { PricePoint } from "./components/prices";
import { ShopRail } from "./components/ShopRail";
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
  ChevronRight,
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
const states: Record<string, string> = {
  get pending() {
    return tr("Күтілуде");
  },
  get shipped() {
    return tr("Жолда");
  },
  get delivered() {
    return tr("Жеткізілді");
  },
  get cancelled() {
    return tr("Бас тартылды");
  },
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
const covers: Record<string, string> = {
  clothing: "ncloth13.jpg",
  shoes: "puma0.jpg",
  outerwear: "njack10.jpg",
  bags: "nbag1.jpg",
  sport: "npant0.jpg",
  smartphone: "ss.jpg",
  laptop: "a118551.png",
  headphones: "bose.png",
  tablet: "a119894.png",
  watch: "gar.jpg",
  tv: "tv.jpg",
  speaker: "marshall.jpg",
  camera: "nikon.jpg",
};
const highlights = [
  "ss.jpg",
  "nike0.jpg",
  "bose.png",
  "njack10.jpg",
  "gar.jpg",
  "nbag1.jpg",
  "a111831.png",
  "puma0.jpg",
  "a118551.png",
  "ncloth13.jpg",
  "nikon.jpg",
  "nrun0.jpg",
  "a111832.png",
  "a119894.png",
  "marshall.jpg",
  "npant0.jpg",
];
function featureRank(item: Product) {
  const rank = highlights.indexOf(item.photo || "");
  return rank >= 0 ? rank : item.photo ? 100 : 200;
}
const label = (p: Product) =>
  p.name.toLowerCase().includes(p.brand.toLowerCase())
    ? p.name
    : p.brand + " " + p.name;
const token = () => localStorage.getItem("pitch-token");
api.interceptors.request.use((cfg) => {
  cfg.headers["Accept-Language"] = language;
  if (token()) cfg.headers.Authorization = "Bearer " + token();
  return cfg;
});
function App() {
  const [locale, setLocale] = useState(language);
  useEffect(() => {
    if (!location.pathname.startsWith("/p/"))
      document.title = tr("PizzaPitch · Тауар іздеу");
  }, [locale]);
  const categories = [
    ["", tr("Барлығы"), LayoutGrid],
    ["clothing", tr("Киім"), Shirt],
    ["shoes", tr("Аяқ киім"), Footprints],
    ["outerwear", tr("Сырт киім"), Briefcase],
    ["bags", tr("Сөмкелер"), ShoppingBag],
    ["sport", tr("Спорт"), Dumbbell],
    ["smartphone", tr("Смартфондар"), Smartphone],
    ["laptop", tr("Ноутбуктер"), Laptop],
    ["headphones", tr("Құлаққаптар"), Headphones],
    ["tablet", tr("Планшеттер"), Tablet],
    ["watch", tr("Сағаттар"), Watch],
    ["tv", tr("Теледидарлар"), Tv],
    ["speaker", tr("Колонкалар"), Speaker],
    ["camera", tr("Камералар"), Camera],
    ["other", tr("Басқа"), Package],
  ] as const;

  const [user, setUser] = useState<Account | null>(null),
    [modal, open] = useState(""),
    [error, fail] = useState(""),
    [note, notify] = useState("");
  const [items, setItems] = useState<Product[]>([]),
    [all, setAll] = useState<Product[]>([]),
    [cats, setCats] = useState<Category[]>([]),
    [saved, save] = useState<Product[]>([]);
  const catalogRef = useRef<{
    revision: number;
    request: Promise<Product[]>;
  } | null>(null);
  const [input, type] = useState(""),
    [query, search] = useState(""),
    [filters, filter] = useState(initial),
    [sort, orderBy] = useState("popular"),
    [onlyFav, fav] = useState(false),
    [loading, load] = useState(true),
    [refresh, rerun] = useState(0);
  const [product, select] = useState<Product>(),
    [offers, setOffers] = useState<Offer[]>([]),
    [prices, setPrices] = useState<PricePoint[]>([]),
    [orders, setOrders] = useState<Order[]>([]),
    [list, setList] = useState<Listing[]>([]);
  const [draft, setDraft] = useState("");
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
  const [photosOnly, setPhotosOnly] = useState(false);
  const [brandText, findBrand] = useState("");
  const [expanded, expand] = useState(false);
  const categoryTitle = categories.find(
    ([key]) => key === filters.category,
  )?.[1];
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
          400: tr("Енгізілген деректерді тексеріңіз."),
          401: tr("Email немесе құпиясөз қате. Қайта кіріңіз."),
          403: tr("Бұл әрекетке рұқсат жоқ."),
          404: tr("Тауар қолжетімсіз немесе дерек табылмады."),
          409: tr("Мұндай жазба бар немесе деректер дұрыс емес."),
        } as Record<number, string>
      )[status || 0] || tr("Сервиске қосылу мүмкін болмады. Қайта көріңіз."),
    );
  }, []);
  const [facets, setFacets] = useState<{ name: string; total: number }[]>([]);
  const area = filters.location || town || "";
  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/brands", {
        signal: controller.signal,
        params: {
          category: filters.category,
          location: area,
          source: filters.source,
          photos: photosOnly,
        },
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setFacets(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setFacets([]);
          report(e);
        }
      });
    return () => controller.abort();
  }, [area, filters.category, filters.source, photosOnly, refresh, report]);
  const brandCounts = new Map(facets.map((b) => [b.name, b.total]));
  const brands = facets.map((b) => b.name).sort((a, b) => a.localeCompare(b));
  const cityShops = shops.filter((s) => !area || s.cities.includes(area));
  function pickBrand(brand: string) {
    filter({ ...filters, brand: filters.brand === brand ? "" : brand });
    type("");
    search("");
    fav(false);
    show("");
  }
  const dialog = useRef<HTMLDialogElement>(null);
  function show(s: string) {
    if (!s) {
      if (location.pathname.startsWith("/p/")) {
        history.replaceState(null, "", "/");
        document.title = tr("PizzaPitch · Тауар іздеу");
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
    setPhotosOnly(false);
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
    setPhotosOnly(photosOnly);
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
  }, [filters, query, sort, onlyFav, photosOnly]);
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
          location: filters.location || town || "",
        }).filter(([, v]) => v !== ""),
      );
      if (catalogRef.current?.revision !== refresh) {
        const request = api.get<Product[]>("/products").then((r) => r.data);
        catalogRef.current = { revision: refresh, request };
        request.catch(() => {
          if (catalogRef.current?.request === request)
            catalogRef.current = null;
        });
      }
      const catalog = await catalogRef.current.request;
      if (!active) return;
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
  }, [refresh, filters, query, report, shops, town]);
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
        if (user.alerts) notify(tr("Жаңа баға ·") + " " + money(msg.price));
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
  useEffect(() => {
    if (!product || modal !== "detail" || !refresh) return;
    let cancelled = false;
    api
      .get<PricePoint[]>("/products/" + product.id + "/history")
      .then(({ data }) => {
        if (!cancelled) setPrices(data);
      })
      .catch(report);
    return () => {
      cancelled = true;
    };
  }, [product, modal, refresh, report]);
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
  )
    .filter((p) => !photosOnly || p.photo)
    .sort((a, b) =>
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
      notify(
        exists ? tr("Таңдаулылардан алынды") : tr("Таңдаулыларға қосылды"),
      );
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
    setPrices(h.data);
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
        document.title = tr("PizzaPitch · Тауар іздеу");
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
        notify(tr("Қош келдіңіз!"));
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
        notify(tr("Профиль жаңартылды"));
      } else if (modal === "filters") {
        if (+f.max_price && +f.min_price > +f.max_price)
          return fail(tr("Баға аралығын тексеріңіз"));
        if (f.location !== (town || "")) {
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
            return fail(tr("Сипаттаманы «Түс: Қара» түрінде жазыңыз"));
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
        notify(tr("Ұсыныс жарияланды"));
      } else if (modal === "chat") {
        const r = await api.post("/assistant/chat", {
          query: f.query,
          history: chat
            .slice(0, 4)
            .map((c) => c.question)
            .reverse(),
          location: preferred || null,
        });
        setDraft("");
        setChat((v) => [
          { question: f.query, answer: r.data.answer, ids: r.data.product_ids },
          ...v,
        ]);
      }
    });
  }
  const [existing, choose] = useState("");
  const heading: Record<string, string> = {
    brands: tr("Брендтер"),
    stores: tr("Дүкендер"),
    settings: tr("Баптаулар"),
    about: tr("Сервис туралы"),
    payments: tr("Демо төлемдер"),
    checkout: tr("Тапсырысты рәсімдеу"),
    receipt: tr("Демо төлем сәтті өтті"),
    geo: tr("GEO және іздеу"),
    orders: tr("Тапсырыстар"),
    seller: tr("Сатушы кабинеті"),
    sell: tr("Ұсыныс қосу"),
    profile: tr("Сатушы болу"),
    filters: tr("Сүзгілер"),
    login: tr("Кіру"),
    register: tr("Тіркелу"),
    account: tr("Жеке кабинет"),
    chat: tr("AI көмекші"),
    detail: tr("Тауар туралы"),
  };
  const cityOptions = Object.entries(city).map(([key, name]) => (
    <option key={key} value={key}>
      {name}
    </option>
  ));
  const active = Object.values(filters).filter(Boolean).length;
  return (
    <>
      <header className="mast">
        <div className="utility">
          <div className="wrap cityRow">
            <label>
              <MapPin size={16} />
              <select
                aria-label={tr("Менің қалам")}
                value={
                  town === null && user?.local_first && user.city
                    ? "nearby"
                    : town || ""
                }
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === "nearby") {
                    move(null);
                    localStorage.removeItem("pitch-city");
                  } else {
                    move(value);
                    localStorage.setItem("pitch-city", value);
                  }
                  filter({ ...filters, location: "", source: "" });
                }}
              >
                {user?.local_first && user.city && (
                  <option value="nearby">
                    {city[user.city] || user.city} {tr("бірінші")}{" "}
                  </option>
                )}
                <option value="">{tr("Қазақстан")}</option>
                {cityOptions}
              </select>
            </label>
            <button onClick={() => show("stores")}>
              <Store />
              {tr("Дүкендер")}{" "}
            </button>
            <div className="languageSwitch" role="group" aria-label={tr("Тіл")}>
              {languages.map((l) => (
                <button
                  key={l}
                  lang={l}
                  aria-pressed={locale === l}
                  onClick={() => {
                    setLanguage(l);
                    setLocale(l);
                  }}
                >
                  {l === "kk" ? "KZ" : l.toUpperCase()}
                </button>
              ))}
            </div>
            <button onClick={() => show("about")}>
              <Info />
              {tr("Сервис туралы")}{" "}
            </button>
            <button onClick={() => dashboard("seller")}>
              <Plus />
              {tr("Тауар сату")}{" "}
            </button>
          </div>
        </div>
        <div className="wrap top">
          <button className="logo" onClick={reset}>
            <span>
              <ShoppingBag />
            </span>
            PizzaPitch
          </button>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              fail("");
              fav(false);
              if (query === input.trim()) rerun((n) => n + 1);
              search(input.trim());
            }}
          >
            <Search />
            <input
              aria-label={tr("Тауар іздеу")}
              placeholder={tr("Тауар, бренд немесе модель іздеу")}
              value={input}
              onChange={(e) => type(e.target.value)}
              maxLength={500}
            />
            {input && (
              <button
                type="button"
                aria-label={tr("Тазарту")}
                onClick={() => {
                  type("");
                  search("");
                }}
              >
                <X />
              </button>
            )}
            <button className="primary">{tr("Іздеу")}</button>
          </form>
          <nav>
            <button
              onClick={() => {
                if (!user) return show("login");
                reset();
                fav(!onlyFav);
              }}
              className={onlyFav ? "selected" : ""}
            >
              <Heart />
              {tr("Таңдаулылар")} {saved.length || ""}
            </button>
            <button className="primary" onClick={() => protect("account")}>
              <UserRound />
              {user ? tr("Профиль") : tr("Кіру")}
            </button>
          </nav>
        </div>
      </header>
      <main className="wrap">
        <section className="catalogBlock" aria-label={tr("Каталог")}>
          <div className="catalogTitle">
            {filters.category ? (
              <>
                <button
                  onClick={() =>
                    filter({
                      ...filters,
                      category: "",
                      brand: "",
                      size: "",
                      color: "",
                    })
                  }
                >
                  <ChevronLeft />
                  {tr("Каталог")}{" "}
                </button>
                <h2>{categoryTitle}</h2>
              </>
            ) : (
              <>
                <h1>{tr("Каталог")}</h1>
                <button
                  className="expandCats"
                  aria-expanded={expanded}
                  onClick={() => expand(!expanded)}
                >
                  {expanded ? tr("Жинау") : tr("Барлығын көру")}
                  <ChevronDown />
                </button>
              </>
            )}
          </div>
          {!filters.category && (
            <div className={"catalogGrid" + (expanded ? " expanded" : "")}>
              {categories
                .filter(
                  ([key]) =>
                    key &&
                    (key !== "other" || all.some((p) => p.category === key)),
                )
                .map(([key, title]) => (
                  <button
                    key={key}
                    onClick={() => {
                      filter({
                        ...filters,
                        category: key,
                        brand: "",
                        size: "",
                        color: "",
                      });
                      search("");
                      type("");
                      fav(false);
                    }}
                  >
                    <span>{title}</span>
                    {covers[key] ? (
                      <img
                        className={"cover " + key}
                        alt=""
                        src={"/products/" + covers[key]}
                      />
                    ) : (
                      <Package />
                    )}
                  </button>
                ))}
              <button
                className="brandShortcut"
                onClick={() => {
                  findBrand("");
                  show("brands");
                }}
              >
                <span>{tr("Брендтер")}</span>
                <Tags />
              </button>
            </div>
          )}
        </section>
        <ShopRail
          shops={cityShops}
          selected={filters.source}
          pick={(s) => pickShop(s, preferred)}
          directory={() => show("stores")}
        />
        <ShopRail
          reverse
          shops={facets.map(({ name }) => ({
            name,
            code: name,
            logo: shops.find((s) => s.name === name),
            icon: icons[name],
          }))}
          selected={filters.brand}
          pick={(s) => pickBrand(s.name)}
          directory={() => {
            findBrand("");
            show("brands");
          }}
        />
        {Object.entries(filters).some(
          ([k, v]) =>
            !["source", "category"].includes(k) &&
            !(k === "seller_type" && filters.seller_type === "external") &&
            v,
        ) && (
          <div className="applied">
            {Object.entries(filters)
              .filter(
                ([k, v]) =>
                  v &&
                  !["source", "category"].includes(k) &&
                  !(k === "seller_type" && filters.seller_type === "external"),
              )
              .map(([k, v]) => (
                <button key={k} onClick={() => filter({ ...filters, [k]: "" })}>
                  {city[v] || tr(v)}
                  <X size={14} />
                </button>
              ))}
            <button onClick={reset}>{tr("Тазарту")}</button>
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
              {tr("Барлығы")} <X />
            </button>
          </div>
        )}
        <div className="tabs platformScope">
          <button
            className={!filters.seller_type && !photosOnly ? "on" : ""}
            onClick={() => {
              setPhotosOnly(false);
              filter({ ...filters, seller_type: "", source: "" });
            }}
          >
            {tr("Барлық тауарлар")}{" "}
          </button>
          <button
            className={filters.seller_type === "external" ? "on" : ""}
            onClick={() =>
              filter({
                ...filters,
                seller_type: "external",
                source: filters.source.startsWith("s") ? "" : filters.source,
              })
            }
          >
            <Globe />
            {tr("Басқа платформалар")}{" "}
          </button>
          <button
            aria-pressed={photosOnly}
            className={photosOnly ? "on" : ""}
            onClick={() => setPhotosOnly(!photosOnly)}
          >
            <Camera />
            {tr("Ресми фотосы бар")}{" "}
          </button>
        </div>
        <div className="bar">
          <h2>
            {onlyFav
              ? tr("Таңдаулылар")
              : query
                ? "«" + query + "»"
                : active
                  ? tr("Іздеу нәтижесі")
                  : tr("Танымал тауарлар")}{" "}
            <small>{visible.length}</small>
          </h2>
          <div className="right">
            <button className="outline" onClick={() => show("filters")}>
              <SlidersHorizontal />
              {tr("Сүзгілер")} {active || ""}
            </button>
            <label className="sort">
              <select
                aria-label={tr("Сұрыптау")}
                value={sort}
                onChange={(e) => orderBy(e.target.value)}
              >
                <option value="popular">{tr("Ұсынылғандар")}</option>
                <option value="asc">{tr("Алдымен арзан")}</option>
                <option value="desc">{tr("Алдымен қымбат")}</option>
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
              {tr("Қайталау")}{" "}
            </button>
          </div>
        )}
        {loading ? (
          <div className="center">{tr("Жүктелуде…")}</div>
        ) : !visible.length ? (
          <div className="center">
            <Package size={42} />
            <h3>
              {onlyFav ? tr("Таңдаулы тауар жоқ") : tr("Тауар табылмады")}
            </h3>
            <button
              className="primary"
              onClick={() => {
                move("");
                localStorage.setItem("pitch-city", "");
                reset();
              }}
            >
              {tr("Барлық тауарлар")}{" "}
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
                      {!p.photo && (
                        <span className="sketchLabel">{tr("Иллюстрация")}</span>
                      )}
                    </div>
                    <div className="caption">
                      <strong>
                        {p.price ? money(p.price) : tr("Қорда жоқ")}
                      </strong>
                      <h3 title={label(p)}>{label(p)}</h3>
                      <div className="byShop">
                        <Logo
                          shop={shops.find((s) => s.code === "m" + p.source_id)}
                        />
                        {p.seller}
                        {preferred && p.cities?.includes(preferred) && (
                          <em>
                            {city[preferred]}
                            {!town ? " " + tr("· бар") : ""}
                          </em>
                        )}
                      </div>
                      <span className="compare">
                        {countLabel(p.offer_count || 0, "ұсыныс")}{" "}
                        <ArrowRight />
                      </span>
                    </div>
                  </button>
                  <button
                    className={"like " + (liked ? "liked" : "")}
                    aria-label={
                      liked ? tr("Таңдаулыдан алу") : tr("Таңдаулыға қосу")
                    }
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
              {tr("Тағы көрсету ·")} {visible.length - limit}
            </button>
          </div>
        )}
        <footer>
          {tr("PizzaPitch · Демо каталог")}{" "}
          <button onClick={() => dashboard("orders")}>
            {tr("Тапсырыстарым")}
          </button>
        </footer>
      </main>
      <button className="assistant" onClick={() => show("chat")}>
        <Sparkles /> {tr("AI көмекші")}{" "}
      </button>
      <dialog
        className={
          modal === "detail" ||
          modal === "stores" ||
          modal === "brands" ||
          modal === "account"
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
            {["settings", "payments", "orders"].includes(modal) && user && (
              <button
                className="accountBack"
                aria-label={tr("Профильге оралу")}
                onClick={() => show("account")}
              >
                <ChevronLeft />
              </button>
            )}
            <h2>{heading[modal]}</h2>
            <button
              className="dismiss"
              aria-label={tr("Жабу")}
              onClick={() => show("")}
            >
              <X />
            </button>
          </div>
          {error && <div className="error">{error}</div>}
          {modal === "brands" && (
            <>
              <input
                placeholder={tr("Брендті іздеу")}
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
                          pickBrand(b);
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
                            {countLabel(brandCounts.get(b) || 0, "тауар")}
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
              platforms={filters.seller_type === "external"}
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
                {tr("Ақша алынған жоқ.")}{" "}
                {user
                  ? tr("Чек профильдегі демо төлемдерге сақталды.")
                  : tr("Қонақ чегі осы терезеде ғана көрсетіледі.")}
              </p>
              <button className="primary" onClick={() => show("")}>
                {tr("Каталогқа оралу")}{" "}
              </button>
            </>
          )}
          {modal === "payments" && (
            <>
              {!payments.length && <p>{tr("Әзірге төлем жоқ")}</p>}
              {payments.map((r) => (
                <ReceiptInfo key={r.id} r={r} />
              ))}
            </>
          )}
          {modal === "about" && (
            <>
              <h3>PizzaPitch</h3>
              <p>
                {tr(
                  "Қазақстандағы дүкендер мен жеке сатушылардың бағаларын салыстырыңыз. Қалаңызды таңдасаңыз, жақын ұсыныстар алдымен көрсетіледі.",
                )}{" "}
              </p>
              <h3>{tr("Демо режим")}</h3>
              <p>
                {tr(
                  "Дүкендердің атауы мен логотипі таныстыру үшін берілген. Демо бағалар, суреттер, сипаттамалар мен пікірлер мысал ретінде жасалған. Төлемдер модельденеді, ақша алынбайды.",
                )}{" "}
              </p>
              <button className="outline" onClick={() => show("stores")}>
                {tr("Дүкендер тізімі")}{" "}
              </button>
              <button className="outline" onClick={() => show("geo")}>
                {tr("Сатушыларға арналған GEO")}{" "}
              </button>
            </>
          )}
          {modal === "geo" && (
            <>
              <h3>{tr("Тауарыңызды табуды жеңілдетіңіз")}</h3>
              <p>
                {tr(
                  "Бренд пен модельді нақты жазыңыз. Әр сипаттаманы жеке жолға қосыңыз. Қалаңыздағы ұсыныс жергілікті сатып алушыларға бірінші көрсетіледі.",
                )}{" "}
              </p>
              <p>
                {tr(
                  "Тауардың тұрақты сілтемесінде баға, қала мен сатушы туралы құрылымдалған деректер бар. Демо дүкендердің бағасы іздеу жүйелеріне берілмейді. Сайт жарияланғанда индекстеу үшін sitemap.xml қолданылады.",
                )}{" "}
              </p>
              <p>
                {tr(
                  "Тауар бетіндегі «Баға графигі» арқылы қаланы және екі дүкенді таңдап, 7 не 30 күндегі өзгерісті көріңіз. Демо баға тарихы шартты.",
                )}{" "}
              </p>
              <button className="primary" onClick={() => dashboard("seller")}>
                {tr("Сатушы кабинеті")}{" "}
              </button>
            </>
          )}
          {modal === "account" && user && (
            <>
              <section className="profileHero">
                <span>
                  {(user.display_name || user.email)[0].toUpperCase()}
                </span>
                <div>
                  <h3>{user.display_name || user.email.split("@")[0]}</h3>
                  <p>{user.email}</p>
                  <small>
                    <MapPin />
                    {city[user.city] || tr("Қазақстан")} ·{" "}
                    {user.role === "customer"
                      ? tr("Сатып алушы")
                      : user.role === "seller"
                        ? tr("Сатушы")
                        : tr("Әкімші")}
                  </small>
                </div>
                <button onClick={() => show("settings")}>
                  <PenLine />
                  {tr("Өңдеу")}{" "}
                </button>
              </section>
              <div className="profileTiles">
                <button onClick={() => dashboard("orders")}>
                  <Package />
                  {tr("Тапсырыстарым")}{" "}
                </button>
                <button
                  onClick={() => {
                    reset();
                    fav(true);
                  }}
                >
                  <Heart />
                  {tr("Таңдаулылар ·")} {saved.length}
                </button>
                <button onClick={receipts}>
                  <ReceiptText />
                  {tr("Демо төлемдер")}{" "}
                </button>
              </div>
              <section className="profileLinks">
                <button onClick={() => show("settings")}>
                  <Settings />
                  <span>
                    {tr("Баптаулар")}{" "}
                    <small>
                      {user.alerts
                        ? tr("Хабарламалар қосулы")
                        : tr("Хабарламалар өшірулі")}{" "}
                      ·{" "}
                      {user.local_first && user.city
                        ? city[user.city] + " " + tr("бірінші")
                        : tr("Барлық қала")}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
                <button onClick={() => dashboard("seller")}>
                  <Store />
                  <span>
                    {tr("Сатушы кабинеті")}
                    <small>{tr("Тауар, баға және қор")}</small>
                  </span>
                  <ChevronRight />
                </button>
                <button onClick={() => show("geo")}>
                  <Globe />
                  <span>
                    {tr("GEO және іздеу")}{" "}
                    <small>
                      {tr("Қала бойынша ұсыныстар мен тауардың көрінуі")}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
                <button onClick={() => show("about")}>
                  <Info />
                  <span>{tr("Сервис туралы")}</span>
                  <ChevronRight />
                </button>
              </section>
              <button
                className="exitProfile"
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
                {tr("Шығу")}{" "}
              </button>
            </>
          )}
          {modal === "orders" && (
            <>
              {!orders.length && <p>{tr("Әзірге тапсырыс жоқ")}</p>}
              {orders.map((o) => (
                <div className="offer" key={o.id}>
                  <b>
                    #{o.id} · {states[o.status]}
                  </b>
                  <p>
                    {tr("Ұсыныс №")}
                    {o.listing_id} {o.size && "· " + o.size} · {o.quantity} ×{" "}
                    {money(o.unit_price)}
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
                {tr("GEO және іздеу")}{" "}
              </button>
              <button
                className="primary"
                onClick={() => {
                  choose("");
                  show("sell");
                }}
              >
                <Plus />
                {tr("Ұсыныс қосу")}{" "}
              </button>
              <button className="outline" onClick={() => dashboard("orders")}>
                {tr("Тапсырыстар")}{" "}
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
                      notify(tr("Сақталды"));
                    });
                  }}
                >
                  <b>
                    {all.find((p) => p.id === l.product_id)?.name ||
                      tr("Тауар №") + l.product_id}{" "}
                    · {city[l.location] || l.location} · №{l.id}
                  </b>
                  <a
                    className="byShop"
                    href={"/p/" + l.product_id}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Globe />
                    {tr("Тауардың GEO беті · /p/")}
                    {l.product_id}
                  </a>
                  <div className="row">
                    <label>
                      {tr("Баға, ₸")}{" "}
                      <input
                        type="number"
                        min="1"
                        name="price"
                        defaultValue={l.price}
                        required
                      />
                    </label>
                    <label>
                      {tr("Қор")}{" "}
                      <input
                        type="number"
                        name="stock"
                        defaultValue={l.stock}
                        min="0"
                        required
                      />
                    </label>
                    <button className="primary" aria-label={tr("Сақтау")}>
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
                  {tr("Құпиясөз")}{" "}
                  <input
                    type="password"
                    name="password"
                    minLength={8}
                    maxLength={72}
                    placeholder={tr("Кемінде 8 таңба")}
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
                  {modal === "login" ? tr("Аккаунт ашу") : tr("Аккаунтым бар")}
                </button>
              </>
            )}
            {modal === "settings" && user && (
              <>
                <div className="settingsNote">
                  <UserRound /> {user.email}
                </div>
                <label>
                  {tr("Атыңыз")}{" "}
                  <input
                    name="display_name"
                    pattern=".*\S.*"
                    required
                    maxLength={60}
                    defaultValue={user.display_name}
                    placeholder={tr("Көпшілікке көрінетін ат")}
                  />
                </label>
                <label>
                  {tr("Қала")}{" "}
                  <select name="city" defaultValue={user.city || chosenTown}>
                    <option value="">{tr("Қазақстан")}</option>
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
                  {tr("Алдымен менің қаламдағы ұсыныстарды көрсету")}{" "}
                </label>
                <label className="switch">
                  <input
                    type="checkbox"
                    name="alerts"
                    defaultChecked={user.alerts}
                  />
                  <Bell />
                  {tr("Баға мен тапсырыс хабарламалары")}{" "}
                </label>
                <button className="primary">
                  <PenLine />
                  {tr("Өзгерістерді сақтау")}{" "}
                </button>
              </>
            )}
            {modal === "filters" && (
              <>
                <label>
                  {tr("Дүкен")}{" "}
                  <select name="source" defaultValue={filters.source}>
                    <option value="">{tr("Барлығы")}</option>
                    {shops.map((s) => (
                      <option value={s.code} key={s.code}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="row">
                  <label>
                    {tr("Өлшем")}{" "}
                    <select name="size" defaultValue={filters.size}>
                      <option value="">{tr("Барлығы")}</option>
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
                        <option key={v} value={v}>
                          {tr(v || "")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {tr("Түс")}{" "}
                    <select name="color" defaultValue={filters.color}>
                      <option value="">{tr("Барлығы")}</option>
                      {Array.from(
                        new Set(all.map((p) => p.color).filter(Boolean)),
                      ).map((v) => (
                        <option key={v} value={v}>
                          {tr(v || "")}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  {tr("Бренд")}{" "}
                  <select name="brand" defaultValue={filters.brand}>
                    <option value="">{tr("Барлығы")}</option>
                    {brands.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {tr("Қала")}{" "}
                  <select name="location" defaultValue={town || ""}>
                    <option value="">{tr("Барлығы")}</option>
                    {cityOptions}
                  </select>
                </label>
                <label>
                  {tr("Сатушы")}{" "}
                  <select name="seller_type" defaultValue={filters.seller_type}>
                    <option value="">{tr("Барлығы")}</option>
                    <option value="business">{tr("Дүкен")}</option>
                    <option value="private">{tr("Жеке сатушы")}</option>
                    <option value="external">{tr("Сыртқы дүкен")}</option>
                  </select>
                </label>
                <div className="row">
                  <label>
                    {tr("Бастап, ₸")}{" "}
                    <input
                      type="number"
                      name="min_price"
                      defaultValue={filters.min_price}
                      min="1"
                    />
                  </label>
                  <label>
                    {tr("Дейін, ₸")}{" "}
                    <input
                      type="number"
                      name="max_price"
                      defaultValue={filters.max_price}
                      min="1"
                    />
                  </label>
                </div>
                <button className="primary">{tr("Қолдану")}</button>
                <button type="button" onClick={reset}>
                  {tr("Сүзгілерді тазарту")}{" "}
                </button>
              </>
            )}
            {modal === "profile" && (
              <>
                <label>
                  {tr("Сатушы атауы")}{" "}
                  <input required name="name" maxLength={100} />
                </label>
                <label>
                  {tr("Сатушы түрі")}{" "}
                  <select name="kind">
                    <option value="private">{tr("Жеке сатушы")}</option>
                    <option value="business">{tr("Дүкен")}</option>
                  </select>
                </label>
                <button className="primary">{tr("Профиль ашу")}</button>
              </>
            )}
            {modal === "sell" && (
              <>
                <label>
                  {tr("Тауар")}{" "}
                  <select
                    name="product_id"
                    value={existing}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="">{tr("Жаңа тауар")}</option>
                    {all.map((p) => (
                      <option value={p.id} key={p.id}>
                        {label(p)}
                      </option>
                    ))}
                  </select>
                </label>
                {!existing && (
                  <>
                    <input
                      name="name"
                      required
                      placeholder={tr("Тауар атауы")}
                    />
                    <input name="brand" required placeholder={tr("Бренд")} />
                    <textarea
                      name="description"
                      required
                      minLength={15}
                      maxLength={1000}
                      placeholder={tr(
                        "Сипаттама · тауардың күйін және ерекшелігін жазыңыз",
                      )}
                    />
                    <textarea
                      name="specs"
                      required
                      maxLength={1000}
                      placeholder={tr(
                        "Сипаттамалар, әр жолда бір жұп\nТүс: Қара\nЖад: 128 ГБ",
                      )}
                    />
                    <small>
                      {tr(
                        "GEO үшін нақты модель мен қала атауын таңдаңыз.",
                      )}{" "}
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
                  placeholder={tr("Баға, ₸")}
                />
                <input
                  type="number"
                  name="stock"
                  min="1"
                  required
                  placeholder={tr("Саны")}
                />
                <button disabled={busy} className="primary">
                  {tr("Жариялау")}{" "}
                </button>
              </>
            )}
            {modal === "chat" && (
              <>
                <p>
                  {tr(
                    "Демо каталогтан іздеймін. Қаланы, бағаны немесе өлшемді келесі хабарламада нақтылай аласыз.",
                  )}{" "}
                </p>
                <div className="row">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    name="query"
                    required
                    maxLength={500}
                    placeholder={tr("Сұрағыңызды жазыңыз…")}
                  />
                  <button
                    className="primary"
                    aria-label={tr("Жіберу")}
                    disabled={busy}
                  >
                    <Send />
                  </button>
                </div>
                {busy && <p>{tr("Іздеп жатырмын…")}</p>}
                <div className="applied">
                  {(chat.length
                    ? [tr("Ал Астанада ше?"), tr("Ең арзанын көрсет")]
                    : [
                        tr("Zara худи M"),
                        tr("iPhone 15 пен Galaxy S24 салыстыр"),
                      ]
                  ).map((q) => (
                    <button key={q} type="button" onClick={() => setDraft(q)}>
                      {q}
                    </button>
                  ))}
                  {!!chat.length && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setChat([]);
                        setDraft("");
                      }}
                    >
                      {tr("Жаңа чат")}{" "}
                    </button>
                  )}
                </div>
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
