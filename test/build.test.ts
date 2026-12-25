import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { build } from "vite";
import { loadContent } from "../lib/content.ts";

const outDir = mkdtempSync(join(tmpdir(), "portfolio-build-"));
after(() => rmSync(outDir, { recursive: true, force: true }));
await build({ logLevel: "silent", build: { outDir, emptyOutDir: true } });

const content = loadContent();
const index = readFileSync(join(outDir, "index.html"), "utf8");
// Eta escapes every interpolated value, so compare against the escaped CMS text.
const esc = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] as string,
  );

test("index.html has no leftover Eta tags", () => {
  assert.ok(!index.includes("<%"), "found <% in dist/index.html");
});

test("title, header name and hero come from content", () => {
  assert.ok(
    index.includes(`<title>${esc(content.site.name)} | ${esc(content.site.title)}</title>`),
  );
  assert.ok(index.includes('class="hero"'));
  assert.ok(index.includes('class="header"'));
  assert.ok(index.includes('class="footer"'));
});

test("CSS is bundled with a hashed name", () => {
  assert.match(index, /href="\/assets\/[\w-]+-[\w-]{8}\.css"/);
  assert.ok(!index.includes("/src/styles.css"));
});

test("public files are copied", () => {
  assert.ok(existsSync(join(outDir, "favicon.svg")));
  assert.ok(existsSync(join(outDir, "uploads", "profile.jpg")));
});

test("all seven section anchors are present", () => {
  for (const id of [
    "about",
    "skills",
    "experience",
    "projects",
    "certifications",
    "education",
    "contact",
  ]) {
    assert.ok(index.includes(`id="${id}"`), `missing #${id}`);
  }
});

test("404.html is built from the template", () => {
  const notFound = readFileSync(join(outDir, "404.html"), "utf8");
  assert.ok(!notFound.includes("<%"));
  assert.ok(notFound.includes("Page Not Found"));
  assert.ok(notFound.includes('class="header"'));
  assert.ok(notFound.includes('href="/"'));
});

test("Decap admin is copied with the pinned script and safe config", () => {
  const adminHtml = readFileSync(join(outDir, "admin", "index.html"), "utf8");
  assert.match(adminHtml, /https:\/\/unpkg\.com\/decap-cms@\d+\.\d+\.\d+\/dist\/decap-cms\.js/);
  assert.ok(adminHtml.includes('rel="cms-config-url"'));
  assert.ok(adminHtml.includes('href="/admin/config.yml"'));
  const config = readFileSync(join(outDir, "admin", "config.yml"), "utf8");
  assert.match(config, /^local_backend: true$/m);
  assert.match(config, /^\s+auth_scope: public_repo$/m);
  assert.match(config, /^media_folder: public\/uploads$/m);
  assert.ok(
    config.includes(
      "Experience letter only. Do not upload offer letters: salary details become public.",
    ),
  );
});
