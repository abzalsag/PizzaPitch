import { useId } from "react";
const palette: Record<string, string> = {
  Қара: "#303139",
  "Сүт түсті": "#f0e6d7",
  Көк: "#42628c",
  Беж: "#c4a17b",
  Жасыл: "#3b6656",
  Қызғылт: "#dfa4b7",
  Күлгін: "#9580bd",
  Сұр: "#a3a6ae",
  Қоңыр: "#754b3a",
  Ақ: "#f9fafb",
};
export default function FashionArt({
  shape,
  color,
  name,
}: {
  shape: string;
  color?: string;
  name: string;
}) {
  const id = useId(),
    fill = palette[color || ""] || "#64499e";
  const pants = shape === "jeans" || shape === "jogger",
    hood = shape === "hoodie",
    short = shape === "tee",
    open = ["bomber", "shirt", "coat"].includes(shape),
    coat = shape === "coat";
  const seam = {
    stroke: "#101522",
    strokeOpacity: 0.28,
    strokeWidth: 1.1,
    fill: "none",
  };
  return (
    <svg
      className="art garment"
      viewBox="0 0 260 195"
      role="img"
      aria-label={name}
    >
      <defs>
        <linearGradient id={id}>
          <stop stopColor={fill} />
          <stop offset=".16" stopColor={fill} stopOpacity=".83" />
          <stop offset=".37" stopColor={fill} />
          <stop offset=".74" stopColor={fill} stopOpacity=".88" />
          <stop offset=".96" stopColor={fill} />
        </linearGradient>
      </defs>
      <g
        fill={"url(#" + id + ")"}
        stroke="#26222e"
        strokeOpacity=".19"
        strokeLinejoin="round"
      >
        {shape === "sneaker" ? (
          <g transform="rotate(-10 130 100)">
            <path d="M23 132Q28 103 67 98L130 53Q157 86 179 70L204 54Q218 67 230 123Q227 152 43 146Z" />
            <path
              d="M24 123Q70 139 142 123L226 108L231 128Q204 144 82 149Q17 151 24 123"
              fill="#f6f4ed"
            />
            <path d="M24 139Q97 154 229 122" {...seam} strokeWidth="4" />
            <path
              d="M43 123Q83 119 85 91L131 57L163 81L182 79L166 115L93 128Z"
              fill="white"
              fillOpacity=".24"
            />
            <path
              d="M116 61L139 86L99 111L78 93"
              fill="#171826"
              fillOpacity=".13"
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={`M${84 + i * 9} ${86 - i * 6}l18 14`}
                stroke="white"
                strokeOpacity=".86"
                strokeWidth="4"
              />
            ))}
            <path
              d="M179 80L208 64L223 102L178 111Z"
              fill="#131622"
              opacity=".22"
            />
          </g>
        ) : shape === "bag" || shape === "pack" ? (
          <g>
            <path
              d="M95 92Q96 -25 164 45L168 87"
              fill="none"
              stroke={fill}
              strokeOpacity="1"
              strokeWidth="9"
            />
            <rect
              x={shape === "pack" ? 74 : 46}
              y={shape === "pack" ? 33 : 64}
              width={shape === "pack" ? 112 : 168}
              height={shape === "pack" ? 146 : 100}
              rx={shape === "pack" ? 36 : 14}
            />
            {shape === "pack" ? (
              <>
                <rect x="82" y="107" width="96" height="64" rx="17" />
                <path d="M89 121H171M85 89Q85 46 131 46T175 89" {...seam} />
                <rect x="119" y="70" width="22" height="17" fill="#be9465" />
              </>
            ) : (
              <>
                <path d="M47 80Q124 134 213 80V70H47Z" />
                <rect
                  x="117"
                  y="95"
                  width="26"
                  height="15"
                  fill="#dec08b"
                  rx="3"
                />
              </>
            )}
          </g>
        ) : pants ? (
          <g>
            <path d="M89 12H171L185 183L139 185L130 72L121 185L75 183Z" />
            <path
              d="M88 23H172M90 42Q110 39 110 22M151 22Q153 39 171 42M129 22V62L139 53V23M130 66L116 179M132 66L144 179M76 176L121 178M139 178L184 176"
              {...seam}
            />
            <circle cx="130" cy="17" r="2.6" fill="#c9af83" />
            {shape === "jogger" && (
              <path
                d="M127 18L121 47M132 18L140 39"
                stroke="#fff"
                strokeOpacity=".85"
                strokeWidth="2"
              />
            )}
          </g>
        ) : shape === "dress" ? (
          <g>
            <path d="M106 12Q130 42 154 12L181 31L167 64L155 57L151 77Q181 124 193 172Q131 197 67 172Q80 119 109 77L105 57L93 64L79 31Z" />
            <path
              d="M109 74H151V81H109ZM116 81L98 175M144 81L165 175M127 81L125 180"
              {...seam}
            />
          </g>
        ) : (
          <g>
            {hood && <path d="M96 49Q92 2 131 5Q167 6 165 49Z" />}
            <path
              d={
                short
                  ? "M105 19Q129 42 155 19L199 38L220 89L184 105L176 88L180 171Q126 177 80 171L84 89L75 105L39 89L61 38Z"
                  : `M105 25Q130 45 155 25L192 42Q200 50 218 151L191 159L172 87L180 ${coat ? 184 : 166}H80L88 87L69 159L42 151Q60 49 68 42Z`
              }
            />
            <path
              d={
                short
                  ? "M63 40L84 89M197 40L176 88M81 165Q131 170 179 165M102 21Q129 53 158 21"
                  : "M69 43L88 87M192 43L172 87M43 143L70 150M190 150L215 143M82 157H178"
              }
              {...seam}
            />
            {hood && (
              <>
                <path d="M102 109H158L170 139H90Z" />
                <path
                  d="M120 42L116 79M140 42L145 82"
                  stroke="#f2eee9"
                  strokeOpacity=".8"
                  strokeWidth="2"
                />
              </>
            )}
            {open && (
              <>
                <path
                  d="M130 37V166M95 128L111 115M165 128L149 115"
                  {...seam}
                />
                <path d="M105 23L130 37L154 23L166 38L145 56L130 37L115 56L94 38Z" />
                {[0, 1, 2, 3, 4].map((i) => (
                  <circle
                    key={i}
                    cx="131"
                    cy={60 + i * 22}
                    r="2.2"
                    fill="#fff"
                    opacity=".72"
                  />
                ))}
              </>
            )}
          </g>
        )}
      </g>
    </svg>
  );
}
