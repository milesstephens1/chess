// All sprites share the same 24-unit grid and two-tone plinth.
const bodies: Record<string, string> = {
  p: "M6 19v-2h2v-3h1v-3H7V9H6V6h1V4h2V3h6v1h2v2h1v3h-1v2h-2v3h1v3h2v2Z",
  r: "M5 19v-2h2v-7H5V8H4V3h4v3h2V3h4v3h2V3h4v5h-1v2h-2v7h2v2Z",
  n: "M3 19v-6h1V9h2V6h2V4h3V3h3V1h2v5h2v2h2v2h2v5h-2v1h-3v-2h-3v-2h-2v3h2v2h3v2Z",
  b: "M5 19v-2h3v-2h1v-2H7v-2H6V8h1V6h2V4h2V2h2v2h2v2h2v2h1v3h-1v2h-2v2h1v2h3v2Z",
  q: "M6 19v-3H5v-3H4V9H3V7H2V4h3v3h2v2h2V7h1V4h1V2h2v2h1v3h1v2h2V7h2V4h3v3h-1v2h-1v4h-1v3h-1v3Z",
  k: "M6 19v-3H5v-2H4V9h2V8h4v1h1V6H8V4h3V1h2v3h3v2h-3v3h1V8h4v1h2v5h-1v2h-1v3Z",
};
const detail: Record<string, string> = {
  p: "M8 11h8v1H8zM8 16h8v1H8z",
  r: "M5 9h14v2H5zM7 16h10v1H7zM11 12h2v3h-2z",
  n: "M14 8h3v2h-3zM19 12h2v1h-2zM9 7h2v2H9v3H7v4H5v-5h2V9h2z",
  b: "M14 5h2v2h-2v2h-2v2h-2V9h2V7h2zM8 13h8v2H8z",
  q: "M6 15h12v2H6zM10 12h4v2h-4z",
  k: "M6 15h12v2H6zM11 9h2v4h-2z",
};
const base = "M4 19h16v2h1v2H3v-2h1Z";

export default function Piece({ kind }: { kind: string }) {
  const shape = bodies[kind] + base;
  return (
    <svg viewBox="0 0 24 25" aria-hidden="true" shapeRendering="crispEdges" focusable="false">
      <path d={shape} stroke="var(--rim)" strokeWidth="2.4" fill="var(--rim)" />
      <path d={shape} stroke="var(--edge)" strokeWidth="1.4" fill="currentColor" paintOrder="stroke" />
      <path d={kind === "n" ? "M14 2h2v4h-2zM16 6h2v2h-2zM18 8h2v2h-2zM20 10h2v5h-2zM17 14h3v2h-3zM14 12h3v2h-3zM12 11h2v1h-2zM12 15h2v2h-2zM14 17h3v1h-3z" : "M7 17h10v1H7z"} fill="var(--shade)" />
      <path d={detail[kind]} fill="var(--ink)" />
      <path d="M4 18h16v1H4zM4 22h16v1H4z" fill="var(--edge)" />
      <path d="M5 19h14v1H5z" fill="var(--shine)" />
      <path d="M4 21h16v1H4z" fill="var(--shade)" />
    </svg>
  );
}
