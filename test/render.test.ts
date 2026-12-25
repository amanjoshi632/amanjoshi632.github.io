import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Eta } from "eta";
import { siteConfig } from "../lib/config.ts";
import { type Content, loadContent } from "../lib/content.ts";
import { TEMPLATES_DIR } from "../lib/eta-plugin.ts";
import { buildViewModel } from "../lib/view-model.ts";

const eta = new Eta({ views: TEMPLATES_DIR, cache: false });
const shell = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const render = (content: Content) =>
  eta.renderString(shell, buildViewModel(content, siteConfig, { year: 2026 }));
const real = loadContent();

test("escapes HTML in CMS text", () => {
  const html = render({
    ...real,
    about: { ...real.about, intro: `Audited R&D costs <3 weeks> "fast" & it's done` },
  });
  assert.ok(
    html.includes("Audited R&amp;D costs &lt;3 weeks&gt; &quot;fast&quot; &amp; it&#39;s done"),
  );
  assert.ok(!html.includes("<3 weeks>"));
});

test("renders with empty lists", () => {
  const html = render({
    ...real,
    projects: { ...real.projects, entries: [] },
    certifications: { ...real.certifications, ongoing: [], completed: [] },
    education: { ...real.education, entries: [] },
    contact: { sectionTitle: "Get in Touch", email: "a@b.example" },
  });
  for (const id of ["projects", "certifications", "education", "contact"]) {
    assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  }
  assert.ok(html.includes("a@b.example"));
});

test("section header is skipped when title and subtitle are both empty", () => {
  const html = render({ ...real, about: { ...real.about, sectionTitle: "", sectionSubtitle: "" } });
  const about = html.slice(html.indexOf('id="about"'), html.indexOf('id="skills"'));
  assert.ok(!about.includes("section-header"));
});

test("current role gets the Current badge and the highlighted dot", () => {
  const html = render(real);
  const currentCount = real.experience.entries.filter((e) => e.current).length;
  assert.equal(html.split("timeline-dot-current").length - 1, currentCount);
});
