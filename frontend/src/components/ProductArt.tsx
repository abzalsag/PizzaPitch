import FashionArt from "./FashionArt";
import { useId, useState } from "react";
import { Package } from "lucide-react";

type ArtProps = {
  name: string;
  category: string;
  photo?: string;
  color?: string;
  shape?: string;
  specs?: Record<string, string>;
};
export default function ProductArt(props: ArtProps) {
  const [failed, fail] = useState("");
  const photo = props.photo || props.specs?._photo;
  if (photo && photo !== failed && /^[a-z0-9]+\.(jpg|png|webp)$/.test(photo)) {
    return (
      <img
        alt={props.name}
        src={"/products/" + photo}
        className={"productPhoto " + props.category}
        loading="lazy"
        decoding="async"
        onError={() => fail(photo)}
      />
    );
  }
  return <Illustration {...props} />;
}
function Illustration({ name, category, shape, color, specs }: ArtProps) {
  const id = useId(),
    paint = (s: string) => "url(#" + id + s + ")";
  const kind =
    shape ||
    specs?._shape ||
    (
      {
        clothing: "tee",
        shoes: "sneaker",
        bags: "bag",
        sport: "jogger",
        outerwear: "coat",
      } as Record<string, string>
    )[category];
  if (kind)
    return (
      <FashionArt name={name} shape={kind} color={color || specs?.["Түс"]} />
    );
  const pro = name.includes("Pro"),
    galaxy = name.includes("Galaxy"),
    tablet = category === "tablet";
  const shades = galaxy
    ? ["#ebe5f4", "#a098b8", "#585366"]
    : pro
      ? ["#eae3d8", "#b7aea0", "#6c635b"]
      : ["#eaf7ff", "#bad3e4", "#5c829e"];
  const colors = galaxy
    ? ["#ebe4ff", "#ac8fe2", "#382866"]
    : pro
      ? ["#94826b", "#4a443a", "#111"]
      : category === "laptop"
        ? ["#79d7ff", "#3456d6", "#091441"]
        : ["#c2f8ff", "#67b8fc", "#0b3993"];
  if (
    ![
      "camera",
      "speaker",
      "tv",
      "watch",
      "headphones",
      "smartphone",
      "laptop",
      "tablet",
    ].includes(category)
  )
    return <Package size={80} />;
  return (
    <svg className="art" viewBox="0 0 260 195" aria-label={name} role="img">
      <defs>
        {Object.entries({
          case: shades,
          screen: colors,
          metal: ["#6b6c72", "#25262c", "#090a0d", "#393a40"],
          silver: ["#999fa7", "#f2f3f4", "#999fa7", "#55595f"],
          pad: ["#15171a", "#4b4c51", "#191a1e", "#080808"],
        }).map(([key, c]) => (
          <linearGradient id={id + key} key={key} x2="1" y2=".75">
            {c.map((v, i) => (
              <stop key={i} offset={i / (c.length - 1)} stopColor={v} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id={id + "glass"}>
          <stop stopColor="#1d2036" />
          <stop offset=".45" stopColor="#050712" />
          <stop offset=".62" stopColor="#34384f" />
          <stop offset=".74" stopColor="#101019" />
          <stop offset="1" />
        </radialGradient>
        <radialGradient id={id + "spot"}>
          <stop stopColor="#303242" stopOpacity=".26" />
          <stop offset="1" stopColor="#191920" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id + "clip"}>
          <rect x="4" y="4" width="73" height="154" rx="12" />
        </clipPath>
      </defs>
      <ellipse cx="130" cy="181" rx="98" ry="9" fill={paint("spot")} />
      {category === "camera" ? (
        <g>
          <rect
            x="31"
            y="59"
            width="198"
            height="100"
            rx="17"
            fill={paint("metal")}
          />
          <path d="M82 66L105 34H156L178 66" fill={paint("metal")} />
          <rect
            x="38"
            y="49"
            width="47"
            height="114"
            rx="15"
            fill={paint("pad")}
          />
          <circle
            cx="142"
            cy="112"
            r="63"
            fill={paint("metal")}
            stroke="#5b5966"
            strokeWidth="3"
          />
          <circle cx="142" cy="112" r="52" fill={paint("glass")} />
          <circle cx="126" cy="98" r="9" fill="#9692fe" opacity=".4" />
        </g>
      ) : category === "tv" ? (
        <g>
          <path
            d="M55 143L40 168M206 143L221 168"
            stroke="#252535"
            strokeWidth="6"
          />
          <rect
            x="9"
            y="19"
            width="242"
            height="135"
            rx="4"
            fill={paint("screen")}
            stroke="#292731"
            strokeWidth="5"
          />
          <path
            d="M13 112Q100 60 134 107T247 64V150H13"
            fill={paint("screen")}
          />
          <circle cx="165" cy="67" r="23" fill="#ffeac3" />
        </g>
      ) : category === "speaker" ? (
        <g transform="rotate(-13 130 100)">
          <rect
            x="27"
            y="44"
            width="208"
            height="114"
            rx="48"
            fill={paint("metal")}
          />
          <rect
            x="45"
            y="44"
            width="171"
            height="114"
            rx="32"
            fill={paint("pad")}
          />
          {Array.from({ length: 19 }, (_, i) => (
            <path
              key={i}
              d={"M58 " + (57 + i * 5) + "h143"}
              stroke="#78787d"
              strokeDasharray="2 3"
              strokeWidth="2"
              opacity=".55"
            />
          ))}
          <rect x="114" y="83" width="34" height="34" rx="6" fill="#f45b2c" />
          <path d="M123 99h16m-8-8v16" stroke="white" strokeWidth="3" />
        </g>
      ) : category === "headphones" ? (
        <g transform="rotate(12 130 100)">
          <path
            d="M60 120 C24 -13 226 -22 201 119"
            stroke={paint("metal")}
            fill="none"
            strokeWidth="17"
          />
          <path
            d="M52 80C68-7 192-7 202 80"
            fill="none"
            stroke="#777"
            strokeWidth="2"
          />
          {[0, 1].map((n) => (
            <g key={n} transform={n ? "translate(260 0) scale(-1 1)" : ""}>
              <g transform="rotate(-14 80 135)">
                <rect
                  x="54"
                  y="83"
                  width="18"
                  height="62"
                  rx="7"
                  fill={paint("metal")}
                />
                <rect
                  x="72"
                  y="96"
                  width="37"
                  height="84"
                  rx="18"
                  fill={paint("pad")}
                />
                <ellipse
                  cx="69"
                  cy="136"
                  rx="29"
                  ry="41"
                  fill={paint("metal")}
                />
                <ellipse cx="65" cy="136" rx="23" ry="38" fill={paint("pad")} />
              </g>
            </g>
          ))}
          <text
            x="178"
            y="95"
            transform="rotate(12 180 95)"
            fill="#d8b996"
            fontSize="7"
          >
            {name.startsWith("WH-") ? "SONY" : ""}
          </text>
        </g>
      ) : category === "watch" ? (
        <g transform="rotate(23 130 98)">
          <rect
            x="92"
            y="5"
            rx="26"
            width="76"
            height="185"
            fill={paint("metal")}
          />
          <rect x="183" y="68" width="10" height="24" rx="5" fill="#37383e" />
          <circle cx="130" cy="97" r="63" fill={paint("silver")} />
          <circle cx="130" cy="97" r="60" fill={paint("metal")} />
          <circle cx="130" cy="97" r="54" fill="#07090b" />
          {Array.from({ length: 30 }, (_, i) => (
            <path
              key={i}
              d="M130 48v4"
              stroke="#fafafa"
              transform={"rotate(" + i * 12 + " 130 97)"}
            />
          ))}
          <text
            x="130"
            y="111"
            textAnchor="middle"
            fill="#d7ff74"
            fontWeight="900"
            fontSize="39"
          >
            10
          </text>
          <path
            d="M98 82L130 97 151 64"
            stroke="white"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="130" cy="97" r="4" fill="#ff5d25" />
        </g>
      ) : category === "laptop" ? (
        <g transform="translate(0 6)">
          <rect
            x="30"
            y="23"
            rx="8"
            width="200"
            height="132"
            fill="#16181b"
            stroke="#92969c"
            strokeWidth="2"
          />
          <rect
            x="35"
            y="28"
            width="190"
            height="119"
            rx="4"
            fill={paint("screen")}
          />
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              d={`M35 ${65 + i * 4} Q95 ${10 + i * 7} 122 90 T225 ${50 + i * 5}`}
              stroke={i % 2 ? "#96e2ff" : "#cdb5fc"}
              opacity=".55"
              strokeWidth="3"
              fill="none"
            />
          ))}
          <path
            fill={paint("silver")}
            d="M30 154H230L254 164Q254 170 241 170H19Q6 170 6 164Z"
          />
          <path d="M105 164h50" stroke="#686970" strokeWidth="3" />
        </g>
      ) : (
        <g
          transform={
            tablet ? "translate(-19 0) scale(1.18 1)" : "translate(0 0)"
          }
        >
          <g transform="translate(48 17)">
            <rect
              width="82"
              height="162"
              rx="14"
              fill={paint("case")}
              stroke={shades[2]}
              strokeWidth="1.4"
            />
            {!galaxy && (
              <rect
                x="5"
                y="5"
                width="45"
                height="45"
                rx="11"
                fill={shades[1]}
                stroke={shades[0]}
              />
            )}
            {(galaxy
              ? [
                  [17, 18],
                  [17, 41],
                  [17, 64],
                ]
              : tablet
                ? [[17, 18]]
                : pro
                  ? [
                      [17, 17],
                      [38, 28],
                      [17, 38],
                    ]
                  : [
                      [17, 17],
                      [37, 37],
                    ]
            ).map(([x, y]) => (
              <g key={x + "-" + y}>
                <circle
                  cx={x}
                  cy={y}
                  r="10"
                  fill={paint("glass")}
                  stroke={shades[2]}
                  strokeWidth="1.7"
                />
                <circle
                  cx={x - 2}
                  cy={y - 2}
                  r="1.6"
                  fill="#9498ff"
                  opacity=".55"
                />
              </g>
            ))}
            <circle cx="37" cy="15" r="4" fill="#fffbe7" />
            {(name.includes("iPhone") || name.includes("iPad")) && (
              <path
                d="M41 80c-15-7-14 13-5 19q4-2 9 0q5-2 7-9q-7-4-2-10q-4-3-9 0m0-2q-1-6 6-7q0 6-6 7"
                fill={shades[2]}
                opacity=".56"
              />
            )}
          </g>
          <g
            transform={
              tablet ? "translate(92 15) scale(1.42 1)" : "translate(116 15)"
            }
          >
            <rect
              width="81"
              height="162"
              rx="15"
              fill="#111"
              stroke={shades[2]}
              strokeWidth="2"
            />
            <g clipPath={"url(#" + id + "clip)"}>
              <rect width="81" height="162" fill={paint("screen")} />
              <circle
                cx="15"
                cy="36"
                r="60"
                fill={paint("screen")}
                stroke="white"
                strokeOpacity=".4"
              />
              <circle
                cx="74"
                cy="136"
                r="69"
                fill={paint("screen")}
                stroke="white"
                strokeOpacity=".7"
              />
              <circle
                cx="-12"
                cy="156"
                r="62"
                fill={paint("screen")}
                stroke="white"
                strokeOpacity=".65"
              />
            </g>
            {!tablet && (
              <rect
                x={galaxy ? 38 : 28}
                y="8"
                width={galaxy ? 5 : 25}
                height={galaxy ? 5 : 7}
                rx="4"
              />
            )}
          </g>
        </g>
      )}
    </svg>
  );
}
