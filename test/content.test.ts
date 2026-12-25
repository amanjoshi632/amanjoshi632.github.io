import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { CONTENT_DIR, loadContent } from "../lib/content.ts";

const scratch = mkdtempSync(join(tmpdir(), "content-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

function copyOfContent(): string {
  const dir = mkdtempSync(join(scratch, "c-"));
  cpSync(CONTENT_DIR, dir, { recursive: true });
  return dir;
}

test("loads the real content files", () => {
  const site = JSON.parse(readFileSync(join(CONTENT_DIR, "site.json"), "utf8"));
  const content = loadContent();
  assert.equal(content.site.name, site.name);
  assert.ok(content.experience.entries.length > 0);
});

test("throws and names the file when JSON is broken", () => {
  const dir = copyOfContent();
  writeFileSync(join(dir, "about.json"), "{ not json");
  assert.throws(() => loadContent(dir), /content\/about\.json/);
});

test("throws and names the file when a file is missing", () => {
  const dir = copyOfContent();
  rmSync(join(dir, "skills.json"));
  assert.throws(() => loadContent(dir), /content\/skills\.json/);
});

test("throws when a file holds an array instead of an object", () => {
  const dir = copyOfContent();
  writeFileSync(join(dir, "contact.json"), "[]");
  assert.throws(() => loadContent(dir), /content\/contact\.json: expected a JSON object/);
});

test("fills a missing optional field from defaults", () => {
  const dir = copyOfContent();
  const about = JSON.parse(readFileSync(join(dir, "about.json"), "utf8"));
  delete about.highlights;
  writeFileSync(join(dir, "about.json"), JSON.stringify(about));
  assert.deepEqual(loadContent(dir).about.highlights, []);
});
