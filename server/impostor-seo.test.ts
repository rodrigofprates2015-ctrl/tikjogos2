import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { IMPOSTOR_PLAY_PATH } from "../shared/impostor-page";
import { getSeoForPath, injectSeoIntoHtml } from "./seo";
import { registerSitemapRoutes } from "./sitemap";

test("classic Impostor landing has distinct, crawlable SEO", () => {
  const home = getSeoForPath("/")!;
  const game = getSeoForPath(IMPOSTOR_PLAY_PATH)!;
  assert.equal(home.canonical, "https://tikjogos.com.br/");
  assert.equal(game.canonical, home.canonical.slice(0, -1) + IMPOSTOR_PLAY_PATH);
  assert.notEqual(home.title, game.title);
  assert.match(getSeoForPath("/rankmaster")!.title, /Rankify/);
  assert.match(getSeoForPath("/sala/ABC")!.robots!, /noindex/);
  const html = injectSeoIntoHtml(readFileSync("client/index.html", "utf8"), game);
  assert.ok(html.includes(`<link rel="canonical" href="${game.canonical}"`));
  assert.match(html, /<h1>Jogo do Impostor Online/);
});

test("robots points to the sitemap index and the main sitemap lists the game once", () => {
  const handlers = new Map<string, (req: object, res: object) => void>();
  registerSitemapRoutes({ get: (path: string, handler: (req: object, res: object) => void) => handlers.set(path, handler) } as unknown as Parameters<typeof registerSitemapRoutes>[0]);
  const read = (path: string) => {
    let body = "";
    const res = { type: () => res, set: () => res, setHeader: () => res, send: (value: string) => { body = value; } };
    handlers.get(path)!({}, res);
    return body;
  };
  assert.match(read("/robots.txt"), /Sitemap: https:\/\/tikjogos\.com\.br\/sitemap_index\.xml/);
  assert.equal(read("/sitemap.xml").split(`<loc>https://tikjogos.com.br${IMPOSTOR_PLAY_PATH}</loc>`).length, 2);
});
