import { tr } from "../i18n";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Tags,
  Store,
} from "lucide-react";
import { Logo, type Shop } from "./Market";

type Brand = { name: string; code: string; logo?: Shop; icon?: string };
export function ShopRail<T extends Shop | Brand>({
  shops,
  selected,
  pick,
  directory,
  reverse = false,
}: {
  shops: T[];
  selected: string;
  pick: (s: T) => void;
  directory: () => void;
  reverse?: boolean;
}) {
  const title = reverse ? tr("Брендтер") : tr("Дүкендер");
  const rail = useRef<HTMLDivElement>(null);
  const [paused, pause] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const waitUntil = useRef(0);
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const track = node.children[0];
    const measure = () => {
      node.dataset.static = String(
        track.getBoundingClientRect().width <= node.clientWidth,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observer.observe(track);
    return () => observer.disconnect();
  }, [shops.length]);
  const key = shops.map((s) => s.code).join(",");
  useEffect(() => {
    if (rail.current) rail.current.scrollLeft = 0;
  }, [key]);
  useEffect(() => {
    const node = rail.current;
    if (!node || paused || !shops.length) return;
    let handle = 0,
      last = 0,
      fraction = 0;
    const step = (now: number) => {
      const delta = Math.min(50, now - last);
      last = now;
      if (
        now > waitUntil.current &&
        !document.hidden &&
        !node.matches(":hover,:focus-within") &&
        node.dataset.static === "false" &&
        !document.querySelector("dialog[open]")
      ) {
        const span = node.children[0].getBoundingClientRect().width;
        if (span > node.clientWidth) {
          fraction += delta * 0.029;
          const px = Math.floor(fraction);
          fraction -= px;
          if (px)
            node.scrollLeft =
              (node.scrollLeft + (reverse ? -px : px) + span) % span;
        }
      }
      handle = requestAnimationFrame(step);
    };
    handle = requestAnimationFrame(step);
    return () => cancelAnimationFrame(handle);
  }, [paused, shops.length, reverse]);
  function shift(dir: number) {
    const node = rail.current;
    if (!node || !node.children.length) return;
    waitUntil.current = performance.now() + 2400;
    const span = node.children[0].getBoundingClientRect().width;
    if (span <= node.clientWidth) return;
    if (dir < 0 && node.scrollLeft < node.clientWidth) node.scrollLeft += span;
    if (dir > 0 && node.scrollLeft >= span) node.scrollLeft -= span;
    node.scrollBy({
      left: dir * node.clientWidth * 0.72,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  if (!shops.length) return null;
  return (
    <section className="marketBar compactRail" aria-label={title}>
      <div className="browseTools">
        <button className="allShops" onClick={directory}>
          {reverse ? <Tags /> : <Store />}
          {title}
          <small>{shops.length}</small>
          <ChevronRight />
        </button>
        <div className="railButtons">
          <button
            aria-label={
              reverse ? tr("Алдыңғы брендтер") : tr("Алдыңғы дүкендер")
            }
            onClick={() => shift(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={paused ? tr("Айналдыру") : tr("Кідірту")}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <button
            aria-label={reverse ? tr("Келесі брендтер") : tr("Келесі дүкендер")}
            onClick={() => shift(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div
        className="shopWindow"
        ref={rail}
        onWheel={() => {
          waitUntil.current = performance.now() + 2300;
        }}
        onTouchMove={() => {
          waitUntil.current = performance.now() + 2300;
        }}
      >
        {[0, 1].map((copy) => (
          <div className="shopTrack" key={copy} aria-hidden={!!copy}>
            {shops.map((s) => (
              <button
                tabIndex={copy ? -1 : 0}
                key={s.code}
                onClick={() => pick(s)}
                className={selected === s.code ? "chosen" : ""}
              >
                {"kind" in s ? (
                  <Logo shop={s} />
                ) : s.logo ? (
                  <Logo shop={s.logo} />
                ) : s.icon ? (
                  <img className="shopLogo" alt="" src={s.icon} />
                ) : (
                  <Tags />
                )}
                {s.name}
              </button>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
