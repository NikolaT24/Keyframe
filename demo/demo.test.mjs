import { test } from "node:test";
import assert from "node:assert/strict";
import record from "../lab/observed.json" with { type: "json" };
import { assets } from "./build.mjs";
import { preview } from "./serve.mjs";
import {
  readScenario,
  initial,
  modes,
  versionText,
  scenarioQuery,
} from "./view.ts";

const files = await assets();
const query = (text) => readScenario(new URLSearchParams(text));

test("ambiguous or malformed links fall back as a whole", () => {
  assert.deepEqual(query("ref=github"), initial);
  for (const bad of [
    "mode=read&mode=read",
    "mode=env&cut=2&cut=3",
    "rollout=0&rollout=1",
    "mode=READ",
    "mode=",
    "mode=__proto__",
    "cut=",
    "cut=04",
    "cut=11",
    "cut=2.5",
    "cut=-1",
    "cut=1e0",
    "rollout=true",
    "rollout=2",
  ])
    assert.equal(query(bad), null, bad);
});

test("share and language links preserve the run and omit unrelated query parameters", () => {
  const scenario = query("ref=private&mode=env&rollout=1&cut=10");
  const clean = scenarioQuery(scenario).toString();
  assert.equal(clean, "mode=env&cut=10&rollout=1");
  for (const [page, other] of [
    ["index.html", "de/"],
    ["de/index.html", ""],
  ]) {
    const html = files.get(page);
    const anchor = (id) => {
      const [, href] = html.match(
        new RegExp('id="' + id + '"[^>]*href="([^"]+)"'),
      );
      const url = new URL(
        href.replaceAll("&amp;", "&"),
        "https://example.org/Keyframe/" + page,
      );
      url.search = clean;
      assert.deepEqual(readScenario(url.searchParams), scenario);
      return url;
    };
    assert.equal(anchor("kf-link").hash, "#experiment");
    assert.equal(anchor("kf-language").pathname, "/Keyframe/" + other);
    assert.equal(anchor("kf-live").host, "nikolatopalov.com");
  }
});

test("version indices are typeset without changing plain names or injecting markup", () => {
  const html = versionText("v1, v2, v10, rev2 & <v1>");
  assert.match(html, /<span class="sr">v1<\/span>/);
  assert.match(html, /<var>v<\/var><sub>2<\/sub>/);
  assert.match(html, /v10, rev2 &amp; &lt;/);
  assert.doesNotMatch(html, /<v1>/);
});

test("shipped browser modules render all 88 scenarios in both languages", async () => {
  const moduleUrl = (code) =>
    "data:text/javascript;base64," + Buffer.from(code).toString("base64");
  const source = files
    .get("demo/view.js")
    .replace("../model.js", moduleUrl(files.get("model.js")));
  const { present } = await import(moduleUrl(source));
  assert.match(files.get("demo/client.js"), /from "\.\/view.js"/);
  for (const mode of modes) {
    for (const rollout of [true, false]) {
      for (let cut = 0; cut <= 10; cut++) {
        const scenario = query(
          `mode=${mode}&cut=${cut}&rollout=${Number(rollout)}`,
        );
        assert.deepEqual(scenario, { mode, cut, rollout });
        for (const de of [true, false]) {
          const { bars, panels, reason, stat, report } = present(scenario, de);
          assert.equal(bars.match(/data-cut=/g).length, 11);
          assert.equal(bars.match(/data-cut="true"/g).length, 1);
          assert.equal(
            panels.includes('data-pass="false"'),
            report.failed !== 0,
          );
          assert.equal(
            panels.includes('data-pass="true"'),
            report.failed < report.total,
          );
          const expected = [report.passing, report.failing]
            .filter(Boolean)
            .flat()
            .map(({ loaded }) => (loaded === null || loaded > cut ? "1" : "2"));
          assert.deepEqual(
            [...panels.matchAll(/<sub>([12])<\/sub>/g)].map((m) => m[1]),
            expected,
          );
          assert.match(stat, de ? /4\.096/ : /4,096/);
          assert.doesNotMatch(reason + panels, /undefined|null|NaN/);
        }
      }
    }
  }
});

test("without JavaScript both pages show the default witnesses and recorded evidence", () => {
  for (const name of ["index.html", "de/index.html"]) {
    const html = files.get(name);
    assert.match(
      html,
      name.startsWith("de/") ? /3\.096 von 4\.096/ : /3,096 of 4,096/,
    );
    assert.match(html, /id="kf-controls" hidden/);
    assert.match(html, /id="kf-bound" hidden/);
    assert.match(html, /<noscript>/);
    assert.match(html, /data-pass="true"/);
    assert.match(html, /data-pass="false"/);
    assert.ok(html.includes(`/actions/runs/${record.run}/job/${record.job}`));
    const rows = [...html.matchAll(/<tr><th scope="row">(.*?)<\/tr>/g)];
    assert.equal(rows.length, record.observations.length);
    for (const [i, row] of rows.entries()) {
      const o = record.observations[i];
      assert.ok(row[1].includes(`+${o.seconds} s`));
      assert.deepEqual(
        [...row[1].matchAll(/data-v="([12])"/g)].map((m) => m[1]),
        [o.volume, o.loaded, o.environment, o.subPath].map((value) =>
          value === "old" ? "1" : "2",
        ),
      );
    }
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, new Set(ids).size);
    for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const resolved = new URL(ref, "https://example.org/Keyframe/" + name);
      if (resolved.host !== "example.org") continue;
      const path = resolved.pathname.replace(/\/$/, "/index.html");
      assert.ok(files.has(path.slice("/Keyframe/".length)), ref);
      if (resolved.hash) assert.ok(ids.includes(resolved.hash.slice(1)), ref);
    }
  }
});

test("preview limits requests to the built files and preserves German deep links", () => {
  const handler = preview(files);
  function request(url, method = "GET") {
    const response = {
      writeHead(status, headers) {
        this.status = status;
        this.headers = headers;
        return this;
      },
      end(content) {
        this.content = content;
      },
    };
    handler({ url, method }, response);
    return response;
  }
  assert.equal(request("/").content, files.get("index.html"));
  assert.equal(request("/de?cut=7").headers.Location, "/de/?cut=7");
  assert.equal(request("/de/?cut=7").content, files.get("de/index.html"));
  assert.match(
    request("/demo/client.js").headers["Content-Type"],
    /^text\/javascript/,
  );
  assert.equal(request("/", "HEAD").content, undefined);
  assert.equal(request("/", "POST").status, 405);
  for (const name of [
    "/.env",
    "/../model.ts",
    "/demo/client.ts",
    "/.git/config",
    "/%2e%2e/README.md",
  ])
    assert.equal(request(name).status, 404);
});
