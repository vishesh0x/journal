import { Link } from "react-router-dom";
import { Blot } from "@/components/blot";
import { Banner } from "@/components/elastic";
import { useDocumentMeta } from "@/lib/head";

const FACTS = [
  ["One Worker", "A single Cloudflare Worker answers every request. It sends the React app as static files and runs the API, which is written with Hono."],
  ["One database", "Posts, topics, pages, settings and subscribers live in D1, Cloudflare’s SQLite. A backup of the whole journal is one zip file."],
  ["One bucket", "Images sit in R2 and are served by the same Worker, so pictures come from the same address as the words."],
  ["One owner", "There is one account and one dashboard. The first person to sign up owns the journal, and then sign-up closes."],
];

const TITLE = "A reader’s browser talks to one Cloudflare Worker. The Worker serves the React app itself, and reads data from D1 and images from R2.";
type Box = [x: number, y: number, w: number, name: string, note: string];
const MAPS = {
  wide: {
    box: "0 0 960 380",
    core: [376, 138],
    wires: ["M222 190H376", "M584 190H640V82H706", "M584 190H706", "M584 190H640V298H706"],
    nodes: [[78, 154, 144, "Your browser", "asks for a page"], [706, 46, 208, "Static files", "the React app"], [706, 154, 208, "D1", "posts and settings"], [706, 262, 208, "R2", "covers and images"]] as Box[],
  },
  tall: {
    box: "0 0 360 620",
    core: [76, 164],
    wires: ["M180 96V164", "M110 268V376H130", "M110 268V466H130", "M110 268V556H130"],
    nodes: [[76, 24, 208, "Your browser", "asks for a page"], [130, 340, 206, "Static files", "the React app"], [130, 430, 206, "D1", "posts and settings"], [130, 520, 206, "R2", "covers and images"]] as Box[],
  },
};

/** The site drawn as the route a request takes. The dots travel the same way the data does. Phones get the tall drawing. */
function RouteMap({ shape }: { shape: keyof typeof MAPS }) {
  const { box, core, wires, nodes } = MAPS[shape];
  return (
    <svg className={`route-map route-${shape}`} viewBox={box} role="img" aria-label={TITLE}>
      <g className="rm-wires">
        {wires.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g className="rm-dots">
        {wires.map((d) => (
          <circle key={d} r="6" style={{ offsetPath: `path("${d}")` }} />
        ))}
      </g>
      {nodes.map(([x, y, w, name, note]) => (
        <g key={name}>
          <rect className="rm-node" x={x} y={y} width={w} height="72" rx="10" />
          <text className="rm-name" x={x + w / 2} y={y + 32} textAnchor="middle">
            {name}
          </text>
          <text className="rm-note" x={x + w / 2} y={y + 53} textAnchor="middle">
            {note}
          </text>
        </g>
      ))}
      <rect className="rm-core" x={core[0]} y={core[1]} width="208" height="104" rx="14" />
      <text className="rm-name rm-big" x={core[0] + 104} y={core[1] + 48} textAnchor="middle">
        The Worker
      </text>
      <text className="rm-note" x={core[0] + 104} y={core[1] + 74} textAnchor="middle">
        app and API together
      </text>
    </svg>
  );
}

export default function Colophon() {
  useDocumentMeta({ title: "How it’s built", description: "This journal runs entirely on Cloudflare: one Worker, one database, one bucket and no server to look after." });
  return (
    <>
      <Banner text="No server to look after" hue="forest">
        <p className="lead">This journal runs entirely on Cloudflare. Here is what happens between your click and the page.</p>
      </Banner>
      <div className="container">
      <div className="route-sheet" role="region" aria-label="Request map" tabIndex={0}>
        <RouteMap shape="wide" />
        <RouteMap shape="tall" />
      </div>
      <dl className="facts">
        {FACTS.map(([name, text]) => (
          <div key={name}>
            <dt className="h-title">{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <div className="colophon-end">
        <Blot whole />
        <p>
          The headlines stretch to fill whatever space they get. The letters are Mona Sans, which can change its own width, and the text is Instrument Sans, unless the owner picked another pairing. The blot is called Blot.{" "}
          <Link to="/" className="text-link">
            Read the posts
          </Link>
        </p>
      </div>
      </div>
    </>
  );
}
