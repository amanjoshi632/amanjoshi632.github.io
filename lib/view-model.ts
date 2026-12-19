import type { SiteConfig } from "./config.ts";
import type { Content } from "./content.ts";

export interface CtaLink {
  label: string;
  href: string;
  variant: "primary" | "secondary" | "outline";
  external: boolean;
}

export interface SkillCategoryView {
  key: string;
  title: string;
  items: string[];
}

export interface ViewModel {
  content: Content;
  config: SiteConfig;
  page: { title: string; description: string };
  heroCta: CtaLink[];
  heroPhoto: string;
  skillCategories: SkillCategoryView[];
  projectLayout: { list: string; inner: string; skills: string };
  sha: string;
  year: number;
}

export function resolveCtaHref(href: string, resume: string | undefined): string {
  return href === "#resume" && resume ? resume : href;
}

export function isExternal(href: string): boolean {
  return href.startsWith("http") || href.endsWith(".pdf");
}

export function shortSha(raw: string | undefined): string {
  return raw ? raw.slice(0, 7) : "dev";
}

const SECTION_META = new Set(["sectionTitle", "sectionSubtitle"]);

export function buildViewModel(
  content: Content,
  config: SiteConfig,
  options: { sha?: string; year: number },
): ViewModel {
  const single = content.projects.entries.length === 1;
  return {
    content,
    config,
    page: {
      title: `${content.site.name} | ${content.site.title}`,
      description: content.site.description,
    },
    heroCta: config.heroCta.map((cta) => {
      const href = resolveCtaHref(cta.href, content.site.resume);
      return { label: cta.label, href, variant: cta.variant, external: isExternal(href) };
    }),
    heroPhoto: content.site.profilePhoto || "/uploads/profile.jpg",
    skillCategories: Object.entries(content.skills)
      .filter(([key]) => !SECTION_META.has(key))
      .map(([key, category]) => ({ key, ...(category as { title: string; items: string[] }) })),
    projectLayout: single
      ? { list: "max-w-3xl mx-auto", inner: "grid grid-2 gap-6", skills: "" }
      : { list: "grid grid-2 gap-6", inner: "", skills: "mt-4" },
    sha: shortSha(options.sha),
    year: options.year,
  };
}
