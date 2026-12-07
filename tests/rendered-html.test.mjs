import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("Truth opens on the poem with only Back, Left and Right navigation", async () => {
  const response = await render("/truth/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /src="\/truth\/poem-1280.webp"/);
  assert.equal((html.match(/aria-roledescription="slide"/g) ?? []).length, 30);
  const slideNames = [...html.matchAll(/aria-roledescription="slide" aria-label="([^"]+)"/g)].map(match => match[1]);
  assert.equal(slideNames.length, 30);
  for (let copy = 0; copy < 3; copy += 1) {
    assert.deepEqual(slideNames.slice(copy * 10 + 5, copy * 10 + 10), ["Nolan / Time", "Momentum", "Figure and sun", "Unravel", "Judo"]);
  }
  assert.match(html, /aria-label="Nolan \/ Time"/);
  assert.match(html, /src="\/truth\/nolan-time-dark.svg"/);
  assert.match(html, /src="\/truth\/nolan-time-light.svg"/);
  assert.match(html, /aria-label="Play Good Life — ZHU"/);
  assert.match(html, /aria-label="Play Unravel — Animenz Piano Sheets"/);
  assert.match(html, /aria-label="Play Momentum — Av King Hamilton"/);
  assert.match(html, /aria-label="If—"/);
  assert.match(html, /aria-label="Play Hunting Nirvana/);
  assert.match(html, /Back\s*<span>\[B\]<\/span>/);
  assert.match(html, /aria-keyshortcuts="ArrowLeft"/);
  assert.match(html, /aria-keyshortcuts="ArrowRight"/);
  assert.doesNotMatch(html, /class="truth-(?:dot|pagination|current|controls)"/);
  assert.doesNotMatch(html, /<iframe/);
  assert.equal((html.match(/class="truth-song-heading"/g) ?? []).length, 12);
  assert.equal((html.match(/class="truth-song-wave"/g) ?? []).length, 12);
  assert.match(html, /<h2>Hunting Nirvana<\/h2>/);
  assert.doesNotMatch(html, /truth-song-source|truth-song-player|<p>SAINt JHN<\/p>/);
  assert.doesNotMatch(html, /src="\/truth\/(?:hunting-nirvana|good-life|momentum|unravel)-/);
});

test("Truth display images stay within the cold-load budget", async () => {
  const assets = ["poem", "hunting-nirvana", "krishna-arjuna"];
  for (const [size, budget] of [[640, 140000], [1280, 350000]]) {
    const sizes = await Promise.all(assets.map(async (asset) =>
      (await stat(new URL(`../public/truth/${asset}-${size}.webp`, import.meta.url))).size,
    ));
    assert.ok(sizes.reduce((sum, size) => sum + size, 0) < budget);
  }
  const added = ["good-life", "if", "judo", "figure-sun", "unravel", "momentum"];
  for (const [size, budget] of [[640, 450000], [1280, 1100000]]) {
    const sizes = await Promise.all([...assets, ...added].map(async (asset) =>
      (await stat(new URL(`../public/truth/${asset}-${size}.webp`, import.meta.url))).size,
    ));
    assert.ok(sizes.reduce((sum, bytes) => sum + bytes, 0) < budget);
  }
});

test("Nolan artwork stays minimal, scalable and within its asset budget", async () => {
  for (const theme of ["dark", "light"]) {
    const svg = await readFile(new URL(`../public/truth/nolan-time-${theme}.svg`, import.meta.url), "utf8");
    assert.equal((svg.match(/<text /g) ?? []).length, 27);
    assert.match(svg, /viewBox="0 0 1800 1840"/);
    assert.match(svg, />Nolan \/ Time<\/text>/);
    assert.ok(Buffer.byteLength(svg) < 250000);
  }
});

test("server-renders the personal site shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html[^>]*data-theme="dark"/i);
  assert.match(html, /<link[^>]*href="\/models\/formula-runtime-v1.bin.gz"[^>]*>/);
  assert.match(html, /<title>Saneel — Independent Builder<\/title>/i);
  assert.match(html, /property="og:title" content="Saneel"/i);
  assert.match(html, /name="twitter:title" content="Saneel"/i);
  assert.match(html, /property="og:image" content="https:\/\/saneel\.xyz\/og\.png"/i);
  assert.match(html, /property="og:image:width" content="1200"/i);
  assert.match(html, /property="og:image:height" content="630"/i);
  assert.doesNotMatch(html, /I build software, interfaces, and systems/);
  assert.doesNotMatch(html, /Formula \/ telemetry/);
  assert.match(
    html,
    /Interactive full-game backgammon simulation with exact state analysis/,
  );
  assert.doesNotMatch(html, /class="(?:view-hint|scene-overlay)"/);
  assert.match(html, /PIP COUNT \/ EXACT BOARD STATE/);
  assert.match(html, /Live dice roll/);
  assert.doesNotMatch(html, />SILVERSTONE<\/strong>/);
  assert.doesNotMatch(html, /ANTONELLI #12/);
  assert.match(html, /Saneel Sreeni/);
  assert.equal((html.match(/<header class="topbar"/g) ?? []).length, 1);
  assert.ok(html.indexOf('<header class="topbar"') < html.indexOf('<main class="home-page"'));
  assert.match(html, /Home\s*<span>\[H\]<\/span>/);
  assert.match(html, /About\s*<span>\[A\]<\/span>/);
  assert.match(html, /Collection\s*<span>\[C\]<\/span>/);
  assert.match(html, /Find\s*<span>\[F\]<\/span>/);
  assert.match(html, /Vibe\s*<span>\[V\]<\/span>/);
  assert.match(html, />Home<\/span>\s*<i>\/<\/i>/);
  assert.match(html, />About<\/span>\s*<i>\/about<\/i>/);
  assert.match(html, />Truth<\/span>\s*<i>\/truth<\/i>/);
  assert.match(html, />Collection<\/span>\s*<i>\/collection<\/i>/);
  for (const slug of [
    "five-lines",
    "permanence-is-the-rarest-asset-class",
    "when-everything-goes-to-zero",
    "hyperspeculation-genesis-ii",
    "shigetas-dream",
    "genesis-i",
    "the-hedonists-stone",
    "speculation-is-dead",
    "building-trading",
  ]) {
    assert.match(html, new RegExp(`href="/collections/${slug}"`));
  }
  assert.match(html, /class="is-subroute/);
  assert.match(html, />Five Lines to Infinity<\/span>\s*<i>\/collections\/five-lines<\/i>/);
  assert.doesNotMatch(html, />Formula system<\/span>/);
  assert.match(html, /Select backgammon probability visual/);
  assert.match(
    html,
    /Select backgammon probability visual[\s\S]*Select Formula telemetry visual[\s\S]*Select symbol topology visual/,
  );
  assert.match(html, /Select symbol topology visual/);
  assert.match(html, /Show previous visual: symbol topology/);
  assert.match(html, /Show next visual: Formula telemetry/);
  assert.match(html, /PEACE IN VARIANCE/);
  assert.doesNotMatch(html, /codex-preview|Building your site|Open menu \[M\]/i);
});

test("serves the linked About page", async () => {
  for (const path of ["/about/"]) {
    const response = await render(path);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<title>About — Saneel Sreeni<\/title>/i);
    assert.match(html, /Saneel Sreeni/);
    assert.match(html, /I work on diffusing technology to our most critical industries/);
    assert.doesNotMatch(html, /frontier intelligence/);
    assert.match(html, /I\u2019ve been fortunate enough to wear many different/);
    assert.match(
      html,
      /href="https:\/\/www\.linkedin\.com\/in\/snlsrn\/"[^>]*>\s*hats\s*<\/a>/,
    );
    assert.doesNotMatch(html, />\s*LI\s*</);
    assert.match(html, /I also went to[\s\S]*href="https:\/\/met\.berkeley\.edu\/"[^>]*>\s*Cal\s*<\/a>;/);
    assert.doesNotMatch(html, /I currently run independent AI deployments for enterprises/);
    assert.doesNotMatch(html, /Previously, I/);
    assert.match(html, /MOBA\/TCG\/roguelike games and love motorsports and climbing/);
    assert.doesNotMatch(html, /Heartstone|Hearthstone|top 500/);
    assert.match(html, /Go Bears!/);
    assert.match(html, /I also think a lot about/);
    assert.doesNotMatch(html, /Beyond my work/);
    assert.match(html, /If any of that is interesting, please reach out\./);
    assert.doesNotMatch(html, /frontier agentic systems/);
    assert.doesNotMatch(html, /https:\/\/ritual\.net/);
    assert.doesNotMatch(html, /https:\/\/accomplice\.co/);
    assert.doesNotMatch(html, /https:\/\/www\.aniccaresearch\.tech/);
    assert.doesNotMatch(html, /https:\/\/polychain\.capital/);
    assert.doesNotMatch(html, /https:\/\/www\.dragonfly\.xyz/);
    assert.match(html, /https:\/\/met\.berkeley\.edu\//);
    assert.match(html, /https:\/\/atlaseternal\.xyz/);
    assert.match(html, /https:\/\/center\.study\//);
    assert.match(html, /https:\/\/x\.com\/sanlsrni/);
    assert.match(html, /href="\/investments\/">\$<\/a>/);
    assert.match(html, /Home\s*<span>\[H\]<\/span>/);
    assert.match(html, /About\s*<span>\[A\]<\/span>/);
    assert.match(html, /Collection\s*<span>\[C\]<\/span>/);
    assert.doesNotMatch(html, /Interactive Formula car/);
  }
});

test("serves the linked investments page with the requested links", async () => {
  const response = await render("/investments/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>Investments — Saneel Sreeni<\/title>/);
  assert.match(html, /Open-ended learning for financial markets/);
  assert.match(html, /href="https:\/\/nof1\.ai"/);
  assert.match(html, /href="https:\/\/arcana\.io"/);
  assert.match(html, /href="https:\/\/entropy\.io"/);
  assert.match(html, /href="https:\/\/plasma\.org"/);
  assert.match(html, /href="https:\/\/meetautumn\.com"/);
  assert.match(html, />Autumn<\/a>: Full-stack dental billing/);
  assert.doesNotMatch(html, /Pine Street Labs/);
  assert.equal((html.match(/<header class="topbar"/g) ?? []).length, 1);
  assert.match(html, /Back\s*<span>\[B\]<\/span>/);
  assert.doesNotMatch(html, /Home\s*<span>\[H\]<\/span>/);
});

test("serves the linked Collection archive without descriptions", async () => {
  const response = await render("/collection/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>Collection — Saneel Sreeni<\/title>/i);
  assert.doesNotMatch(html, /\d+(?:<!-- -->)?\s+(?:<!-- -->)?\s*ENTRIES/);
  assert.match(html, /Five Lines to Infinity/);
  assert.match(html, /2026\.07\.30/);
  assert.match(html, /href="\/collections\/five-lines"/);
  assert.match(html, /Tracebase/);
  assert.match(html, /2026\.05\.27/);
  assert.match(
    html,
    /https:\/\/x\.com\/sanlsrni\/status\/2059710155881677025/,
  );
  assert.match(html, /Eternal Atlas/);
  assert.match(html, /2026\.05\.08/);
  assert.match(html, /https:\/\/atlaseternal\.xyz/);
  assert.match(html, /GENESIS Pt\. I/);
  assert.match(html, /href="\/collections\/genesis-i"/);
  assert.match(html, /Permanence Is the Rarest Asset Class/);
  assert.match(
    html,
    /href="\/collections\/permanence-is-the-rarest-asset-class"/,
  );
  assert.match(html, /RICKS Mechanism Analysis/);
  assert.match(html, /https:\/\/observablehq\.com\/@ssreeni1\/picklerick/);
  assert.match(html, /Collection entries/);
  assert.match(html, /Collection entries by period/);
  assert.match(
    html,
    /id="collection-period-current"[^>]*role="tab"[^>]*aria-controls="collection-period-list-current"[^>]*aria-selected="true"/,
  );
  assert.match(
    html,
    /id="collection-period-archive"[^>]*role="tab"[^>]*aria-controls="collection-period-list-archive"[^>]*aria-selected="false"/,
  );
  assert.match(html, /\[(?:<!-- -->)?Select(?:<!-- -->)?\]/);
  assert.doesNotMatch(html, /\[(?:<!-- -->)?2026(?:<!-- -->)?\]/);
  assert.match(html, /\[(?:<!-- -->)?ARCHIVE(?:<!-- -->)?\]/);
  assert.match(html, /id="collection-period-list-current"/);
  assert.match(html, /id="collection-period-list-archive"[^>]*hidden=""/);
  const current = html.match(/<ol[^>]*id="collection-period-list-current"[^>]*>([\s\S]*?)<\/ol>/)?.[1];
  const archive = html.match(/<ol[^>]*id="collection-period-list-archive"[^>]*>([\s\S]*?)<\/ol>/)?.[1];
  assert.ok(current && archive);
  assert.deepEqual(
    [...current.matchAll(/href="([^"]+)"/g)].map((match) => match[1]),
    [
      "/collections/painting-scenes",
      "/collections/a-waltz-at-the-end-of-history",
    ],
  );
  for (const href of [
    "/collections/flow",
    "https://x.com/sanlsrni/status/2059710155881677025",
    "https://atlaseternal.xyz",
    "https://superpositioned.co",
    "/collections/fossil-fools",
    "/collections/things-hidden-since-foundation-of-blockspace",
    "/collections/consensus-capital-markets",
    "/collections/technoeschatology",
    "/collections/diffusion-is-all-you-need",
    "/collections/five-lines",
    "/collections/permanence-is-the-rarest-asset-class",
    "/collections/when-everything-goes-to-zero",
    "/collections/hyperspeculation-genesis-ii",
    "/collections/shigetas-dream",
    "/collections/genesis-i",
    "/collections/the-hedonists-stone",
    "/collections/speculation-is-dead",
    "/collections/building-trading",
    "https://pain.flights",
    "https://observablehq.com/@ssreeni1/picklerick",
  ]) {
    assert.ok(!current.includes(`href="${href}"`), href);
    assert.ok(archive.includes(`href="${href}"`), href);
  }
  assert.doesNotMatch(html, /id="collection-year-(?:2025|2021)"/);
  assert.match(html, /Use up and down arrow keys to change selection/);
  assert.match(html, /\[↓\]\s*\[↑\]/);
  assert.doesNotMatch(html, /Investing in early-stage|Products for BTC Miners/);
});

test("Find numbers Collection entries with current first, then archive, both newest first", async () => {
  const html = await (await render("/")).text();
  const directory = html.match(/<nav aria-label="Directory navigation">([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(directory);
  const expected = [
    "/", "/about", "/truth", "/collection",
    "/collections/painting-scenes",
    "/collections/a-waltz-at-the-end-of-history",
    "/collections/flow",
    "/collections/fossil-fools",
    "/collections/technoeschatology",
    "/collections/diffusion-is-all-you-need",
    "/collections/five-lines",
    "https://x.com/sanlsrni/status/2059710155881677025",
    "/collections/permanence-is-the-rarest-asset-class",
    "https://atlaseternal.xyz",
    "https://pain.flights",
    "https://superpositioned.co",
    "/collections/when-everything-goes-to-zero",
    "/collections/hyperspeculation-genesis-ii",
    "/collections/shigetas-dream", "/collections/genesis-i",
    "/collections/the-hedonists-stone", "/collections/speculation-is-dead",
    "/collections/building-trading",
    "/collections/things-hidden-since-foundation-of-blockspace",
    "/collections/consensus-capital-markets",
    "https://observablehq.com/@ssreeni1/picklerick",
  ];
  assert.deepEqual([...directory.matchAll(/href="([^"]+)"/g)].map(match => match[1]), expected);
  assert.deepEqual([...directory.matchAll(/<b class="finder-number">(\d+)<\/b>/g)].map(match => match[1]), expected.map((_, i) => String(i + 1).padStart(2, "0")));
});

test("serves registered posts as Collection subpages", async () => {
  const response = await render("/collections/five-lines/");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /<title>Five Lines to Infinity — Saneel<\/title>/i);
  assert.match(
    html,
    /<link rel="canonical" href="https:\/\/saneel\.xyz\/collections\/five-lines\/"/i,
  );
  assert.match(html, /property="og:type" content="article"/i);
  assert.match(html, /property="article:published_time" content="2026-07-30"/i);
  assert.match(html, /data-post="five-lines"/i);
  assert.match(html, /Home\s*<span>\[H\]<\/span>/);
  assert.match(html, /About\s*<span>\[A\]<\/span>/);
  assert.match(html, /Collection\s*<span>\[C\]<\/span>/);
  assert.match(html, /Back\s*<span>\[B\]<\/span>/);
  assert.match(html, /class="topbar-back"/);
  assert.match(
    html,
    /<span class="title-bracket" aria-hidden="true">\[<\/span>Five<span class="title-bracket" aria-hidden="true">\]<\/span> Lines to Infinity/,
  );
  assert.match(html, /href="\/collection"/);
  assert.match(html, /Two settings changed the apparent frontier/);
  assert.match(html, /The Session You Cannot Take With You/);
  assert.match(html, /@scope \(\.post-document\[data-post=/);
  assert.doesNotMatch(html, /<footer/i);
});

test("preserves the Diffusion essay, charts, links, and Collection entry", async () => {
  const response = await render("/collections/diffusion-is-all-you-need/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>WHO CARES\? \(Diffusion is All You Need\)<\/h1>/);
  assert.match(html, /<em>Who cares\?<\/em>/);
  assert.match(html, /To get there, look no further: Diffusion is All You Need\./);
  assert.match(html, /href="https:\/\/x.com\/JakeDinero"/);
  assert.match(html, /href="https:\/\/x.com\/0xsmac"/);
  assert.match(html, /href="https:\/\/x.com\/TheEthanDing"/);
  const article = html.match(/<article class="imported-article">([\s\S]*?)<\/article>/)?.[1];
  assert.ok(article);
  assert.equal((article.match(/<li>/g) ?? []).length, 5);
  assert.equal((article.match(/<img /g) ?? []).length, 2);
  for (const name of ["productivity", "profit-margins"]) {
    assert.ok(article.includes(`src="/collections/diffusion-is-all-you-need/${name}.png"`));
    const asset = await readFile(new URL(`../public/collections/diffusion-is-all-you-need/${name}.png`, import.meta.url));
    assert.equal(asset.subarray(1, 4).toString(), "PNG");
  }
  assert.doesNotMatch(article, /googleusercontent|docs.google.com|<script/);
  const collection = await (await render("/collection/")).text();
  assert.match(collection, /href="\/collections\/diffusion-is-all-you-need"/);
});

test("preserves the Technoeschatology essay, artwork, references, and principles", async () => {
  const response = await render("/collections/technoeschatology/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>Technoeschatology<\/h1>/);
  assert.match(html, /If you’re reading this and found this, nice\./);
  assert.match(html, /href="https:\/\/firstthings\.com\/voyages-to-the-end-of-the-world/);
  assert.match(html, /href="https:\/\/firstthings\.com\/the-pope-and-the-antichrist/);
  assert.match(html, /The Antichrist is a counterfeit and not an opponent\./);
  assert.match(html, /The order brought by the Antichrist comes at hidden, immense costs\./);
  assert.equal((html.match(/<li>/g) ?? []).length, 5);
  assert.match(html, /src="\/collections\/technoeschatology\/cover\.png"/);
  const artwork = await readFile(new URL("../public/collections/technoeschatology/cover.png", import.meta.url));
  assert.equal(artwork.subarray(1, 4).toString(), "PNG");
  const article = html.match(/<article class="imported-article">([\s\S]*?)<\/article>/)?.[1];
  assert.ok(article);
  assert.doesNotMatch(article, /googleusercontent|docs\.google\.com|<script/);
});

test("serves Painting Scenes with its cover, themed diagram, and linked citations", async () => {
  const response = await render("/collections/painting-scenes/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>Painting Scenes<\/h1>/);
  assert.match(html, /<h2>I\. The grass<\/h2>/);
  assert.match(html, /<h3>The East India Company<\/h3>/);
  assert.match(html, /<h2>Appendix: the construction in full<\/h2>/);
  assert.match(html, /src="\/collections\/painting-scenes\/cover\.png"/);
  assert.match(html, /<figure class="imported-diagram"[^>]*>[\s\S]*?<svg viewBox="0 0 1000 380"/);
  assert.match(html, /<em class="cite-group">\[<a class="cite" href="#a4">A4<\/a>, <a class="cite" href="#p1">P1<\/a>\]<\/em>/);
  assert.match(html, /<li id="a4"><strong>A4\./);
  assert.doesNotMatch(html, /\((?:[ADPRKT]\d+a?)(?:, ?[ADPRKT]\d+a?)*\)/);
  assert.doesNotMatch(html, /googleusercontent|docs\.google\.com|google\.com\/url/);
  for (const file of ["cover.png"]) {
    const image = await readFile(new URL(`../public/collections/painting-scenes/${file}`, import.meta.url));
    assert.equal(image.subarray(1, 4).toString(), "PNG");
  }
});

test("serves Fossil Fools with its supplied hero image", async () => {
  const response = await render("/collections/fossil-fools/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>Fossil Fools<\/h1>/);
  assert.match(html, /Spoilers ahead for the movie Digger\./);
  assert.match(html, /What are the odds <\/em><em>Iñárritu \(director\) has read Girard\?<\/em>/);
  assert.match(html, /src="\/collections\/fossil-fools\/cover\.png"/);
  const artwork = await readFile(new URL("../public/collections/fossil-fools/cover.png", import.meta.url));
  assert.equal(artwork.subarray(1, 4).toString(), "PNG");
});

test("serves A Waltz at the End of History while preserving the essay", async () => {
  const response = await render("/collections/a-waltz-at-the-end-of-history/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, />PERFORMANCE ART<\/span>/);
  assert.match(html, /<h1>A Waltz at the End of History<\/h1>/);
  assert.match(html, /src="\/collections\/a-waltz-at-the-end-of-history\/cover\.png"/);
  const artwork = await readFile(new URL("../public/collections/a-waltz-at-the-end-of-history/cover.png", import.meta.url));
  assert.equal(artwork.subarray(1, 4).toString(), "PNG");
  assert.match(html, /Your invitation to the ball comes in the form of a \$200\/mo subscription\./);
  assert.match(html, /We’re waltzing at the end of history\./);
  assert.match(html, /Maybe it’s time to put in my Airpods\./);
  assert.match(html, /<strong>Maybe it’s time to put in my Airpods\.<\/strong>/);
  assert.match(html, /href="\/collections\/a-waltz-at-the-end-of-history"/);
});

test("keeps prior article URLs as static redirects", async () => {
  for (const oldSlug of ["performance-art", "waltz-at-the-end-of-history"]) {
    const redirect = await readFile(
      new URL(`../dist/client/collections/${oldSlug}/index.html`, import.meta.url),
      "utf8",
    );
    assert.match(redirect, /url=\/collections\/a-waltz-at-the-end-of-history\//);
    assert.match(redirect, /rel="canonical" href="https:\/\/saneel\.xyz\/collections\/a-waltz-at-the-end-of-history\//);
  }
});

test("imports Anicca research as native articles with local figures", async () => {
  const articles = [
    [
      "things-hidden-since-foundation-of-blockspace",
      "Things Hidden Since the Foundation of Blockspace",
      "https://www.aniccaresearch.tech/blog/things-hidden-since-foundation-of-blockspace",
      16,
      8,
    ],
    [
      "consensus-capital-markets",
      "Consensus Capital Markets",
      "https://www.aniccaresearch.tech/blog/consensus-capital-markets",
      6,
      7,
    ],
  ];
  for (const [slug, title, source, imageCount, headingCount] of articles) {
    const response = await render(`/collections/${slug}/`);
    assert.equal(response.status, 200, slug);
    const html = await response.text();
    const article = html.match(/<article class="imported-article">([\s\S]*?)<\/article>/)?.[1];
    assert.ok(article, slug);
    assert.match(article, new RegExp(`<h1>${title}<\\/h1>`), slug);
    assert.match(article, new RegExp(`href="${source}"`), slug);
    assert.equal((article.match(/class="imported-media"/g) ?? []).length, imageCount, slug);
    assert.equal((article.match(/<h2>/g) ?? []).length, headingCount, slug);
    assert.doesNotMatch(article, /squarespace-cdn|images\.squarespace/, slug);
    const assets = await readdir(
      new URL(`../public/collections/${slug}/`, import.meta.url),
    );
    assert.equal(assets.filter((file) => file.endsWith(".png")).length, imageCount, slug);
  }
});

test("preserves lists and clean embeds in imported X articles", async () => {
  const [hyperspeculationResponse, permanenceResponse] = await Promise.all([
    render("/collections/hyperspeculation-genesis-ii/"),
    render("/collections/permanence-is-the-rarest-asset-class/"),
  ]);

  assert.equal(hyperspeculationResponse.status, 200);
  assert.equal(permanenceResponse.status, 200);

  const hyperspeculation = await hyperspeculationResponse.text();
  const permanence = await permanenceResponse.text();

  assert.match(hyperspeculation, /Processing information at unprecedented scale/);
  assert.match(hyperspeculation, /Open environment for incentive engineering/);
  assert.match(hyperspeculation, /<ol><li>/);
  assert.match(hyperspeculation, /--media-width: var\(--article-width\)/);
  assert.match(permanence, /class="imported-embed"/);
  assert.doesNotMatch(permanence, /\d+ (?:reposts|likes|bookmarks|views)/i);
  assert.doesNotMatch(permanence, /<strong>\s*<br>\s*<\/strong>/i);
});

test("keeps every imported article structurally legible", async () => {
  const expectations = [
    ["when-everything-goes-to-zero", 2, 1],
    ["hyperspeculation-genesis-ii", 5, 7],
    ["shigetas-dream", 6, 12],
    ["genesis-i", 2, 1],
    ["the-hedonists-stone", 8, 0],
    ["speculation-is-dead", 0, 1],
    ["building-trading", 0, 4],
    ["permanence-is-the-rarest-asset-class", 6, 0],
  ];

  for (const [slug, headingCount, listCount] of expectations) {
    const html = await readFile(
      new URL(`../content/posts/${slug}/index.html`, import.meta.url),
      "utf8",
    );

    assert.equal((html.match(/<h2>/g) ?? []).length, headingCount, slug);
    assert.equal(
      (html.match(/class="imported-prose"><(?:ol|ul)>/g) ?? []).length,
      listCount,
      slug,
    );
    assert.match(html, /class="imported-cover"/);
    assert.match(html, /Originally published on X/);
    assert.doesNotMatch(html, /<p>\s*<\/p>/);
    assert.doesNotMatch(html, /<p>\s*<br>/);
    assert.doesNotMatch(html, /(?:<br>\s*){2,}/);
    assert.doesNotMatch(html, /<strong>\s*(?:<br>)?\s*<\/strong>/);
  }
});

test("exports the complete GitHub Pages artifact", async () => {
  const [home, about, collection, fiveLines] = await Promise.all([
    readFile(new URL("../dist/client/index.html", import.meta.url), "utf8"),
    readFile(
      new URL("../dist/client/about/index.html", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../dist/client/collection/index.html", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL(
        "../dist/client/collections/five-lines/index.html",
        import.meta.url,
      ),
      "utf8",
    ),
  ]);

  assert.match(home, /<title>Saneel — Independent Builder<\/title>/);
  assert.match(home, /localStorage\.getItem\("saneel-theme"\)/);
  assert.match(home, /href="https:\/\/saneel\.xyz\/"/);
  assert.match(about, /href="https:\/\/saneel\.xyz\/about\/"/);
  assert.match(collection, /href="https:\/\/saneel\.xyz\/collection\/"/);
  assert.match(
    fiveLines,
    /href="https:\/\/saneel\.xyz\/collections\/five-lines\/"/,
  );
  assert.match(fiveLines, /Five Lines to Infinity/);

  const assetDirectory = new URL("../dist/client/assets/", import.meta.url);
  const assetNames = await readdir(assetDirectory);
  const [styles, scripts] = await Promise.all([
    Promise.all(
      assetNames
        .filter((name) => name.endsWith(".css"))
        .map((name) => readFile(new URL(name, assetDirectory), "utf8")),
    ),
    Promise.all(
      assetNames
        .filter((name) => name.endsWith(".js"))
        .map((name) => readFile(new URL(name, assetDirectory), "utf8")),
    ),
  ]);
  assert.match(styles.join("\n"), /data-theme=dark/);
  assert.match(styles.join("\n"), /prefers-color-scheme:\s*dark/);
  assert.match(scripts.join("\n"), /site-themechange/);
});

test("ships bounded model assets and recorded telemetry", async () => {
  const modelUrl = new URL("../public/models/formula-w14.glb", import.meta.url);
  const telemetryUrl = new URL(
    "../public/data/silverstone-antonelli-l18.json",
    import.meta.url,
  );
  const attributionUrl = new URL(
    "../public/models/ATTRIBUTION.md",
    import.meta.url,
  );
  const [modelStats, telemetryRaw, attribution] = await Promise.all([
    stat(modelUrl),
    readFile(telemetryUrl, "utf8"),
    readFile(attributionUrl, "utf8"),
  ]);

  assert.ok(modelStats.size > 1_000_000);
  // Modern 232k-triangle model replaces the simpler historic asset.
  assert.ok(modelStats.size < 8_000_000);

  const telemetry = JSON.parse(telemetryRaw);
  assert.equal(telemetry.source.name, "OpenF1");
  assert.equal(telemetry.source.sessionKey, 11322);
  assert.equal(telemetry.source.driverNumber, 12);
  assert.equal(telemetry.source.lap, 18);
  assert.equal(telemetry.source.lapDurationMs, 88111);
  assert.equal(telemetry.source.replayRate, 4);
  assert.equal(telemetry.car.length, 333);
  assert.equal(telemetry.location.length, 339);
  assert.equal(Math.min(...telemetry.car.map((sample) => sample.gear)), 2);
  assert.equal(Math.max(...telemetry.car.map((sample) => sample.gear)), 8);
  assert.match(attribution, /dark_igorek/i);
  assert.match(attribution, /Creative Commons Attribution 4\.0/i);
});
