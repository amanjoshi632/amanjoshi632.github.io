import assert from "node:assert/strict";
import { test } from "node:test";
import { siteConfig } from "../lib/config.ts";
import { type Content, loadContent } from "../lib/content.ts";
import { buildViewModel, isExternal, resolveCtaHref, shortSha } from "../lib/view-model.ts";

const content = loadContent();
const build = (c: Content = content, sha?: string) =>
  buildViewModel(c, siteConfig, { sha, year: 2026 });

test("#resume points at the CMS resume URL when set", () => {
  assert.equal(resolveCtaHref("#resume", "https://drive.example/cv"), "https://drive.example/cv");
  assert.equal(resolveCtaHref("#resume", ""), "#resume");
  assert.equal(resolveCtaHref("#projects", "https://drive.example/cv"), "#projects");
});

test("external means http(s) or a PDF", () => {
  assert.equal(isExternal("https://x.example"), true);
  assert.equal(isExternal("/uploads/cv.pdf"), true);
  assert.equal(isExternal("#contact"), false);
});

test("sha is 7 chars, or dev when unset", () => {
  assert.equal(shortSha("7f5227a0d1c2e3f4"), "7f5227a");
  assert.equal(shortSha(undefined), "dev");
  assert.equal(shortSha(""), "dev");
});

test("page title and description come from site content", () => {
  const vm = build();
  assert.equal(vm.page.title, `${content.site.name} | ${content.site.title}`);
  assert.equal(vm.page.description, content.site.description);
});

test("hero CTAs keep config order and resolve the resume", () => {
  const vm = build({ ...content, site: { ...content.site, resume: "https://drive.example/cv" } });
  assert.deepEqual(
    vm.heroCta.map((c) => c.label),
    siteConfig.heroCta.map((c) => c.label),
  );
  const resume = vm.heroCta.find((c) => c.label === "View Resume");
  assert.deepEqual(resume, {
    label: "View Resume",
    href: "https://drive.example/cv",
    variant: "primary",
    external: true,
  });
});

test("hero photo falls back to /uploads/profile.jpg", () => {
  const vm = build({ ...content, site: { ...content.site, profilePhoto: "" } });
  assert.equal(vm.heroPhoto, "/uploads/profile.jpg");
});

test("skill categories skip section metadata and keep file order", () => {
  const vm = build();
  assert.deepEqual(
    vm.skillCategories.map((c) => c.key),
    ["accounting", "audit", "tax", "tools"],
  );
});

test("one project gets the full-width layout, several get the grid", () => {
  const one = build({
    ...content,
    projects: { ...content.projects, entries: [content.projects.entries[0]] },
  });
  assert.deepEqual(one.projectLayout, {
    list: "max-w-3xl mx-auto",
    inner: "grid grid-2 gap-6",
    skills: "",
  });
  const two = build();
  assert.deepEqual(two.projectLayout, { list: "grid grid-2 gap-6", inner: "", skills: "mt-4" });
});

test("sha and year pass through", () => {
  const vm = build(content, "abcdef1234");
  assert.equal(vm.sha, "abcdef1");
  assert.equal(vm.year, 2026);
});
