/**
 * Content loader for CMS-managed content
 * Reads CMS JSON from content/; missing optional fields fall back to defaults
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Content Types

export interface SiteContent {
  name: string;
  title: string;
  description: string;
  url: string;
  profilePhoto?: string;
  resume?: string;
}

export interface AboutContent {
  sectionTitle: string;
  sectionSubtitle?: string;
  intro: string;
  careerGoal: string;
  highlights: string[];
  cpaStatus: string;
}

export interface SkillCategory {
  title: string;
  items: string[];
}

export interface SkillsContent {
  sectionTitle: string;
  sectionSubtitle?: string;
  accounting: SkillCategory;
  audit: SkillCategory;
  tax: SkillCategory;
  tools: SkillCategory;
}

export interface ExperienceEntry {
  title: string;
  company: string;
  type: string;
  period: string;
  current: boolean;
  description: string;
  achievements: string[];
}

export interface ExperienceContent {
  sectionTitle: string;
  sectionSubtitle?: string;
  entries: ExperienceEntry[];
}

export interface ProjectEntry {
  title: string;
  type: string;
  description: string;
  highlights: string[];
  skills: string[];
}

export interface ProjectsContent {
  sectionTitle: string;
  sectionSubtitle?: string;
  entries: ProjectEntry[];
}

export interface OngoingCertification {
  name: string;
  issuer: string;
  status: string;
  expected?: string;
}

export interface CompletedCertification {
  name: string;
  issuer: string;
  year: string;
}

export interface CertificationsContent {
  sectionTitle: string;
  sectionSubtitle?: string;
  ongoing: OngoingCertification[];
  completed: CompletedCertification[];
}

export interface EducationEntry {
  degree: string;
  institution: string;
  year: string;
  highlights?: string[];
}

export interface EducationContent {
  sectionTitle: string;
  sectionSubtitle?: string;
  entries: EducationEntry[];
}

export interface ContactLink {
  title: string;
  url: string;
  icon?: string;
}

export interface ContactContent {
  sectionTitle: string;
  sectionSubtitle?: string;
  email: string;
  phone?: string;
  location?: string;
  links?: ContactLink[];
}

// All content combined
export interface Content {
  site: SiteContent;
  about: AboutContent;
  skills: SkillsContent;
  experience: ExperienceContent;
  projects: ProjectsContent;
  certifications: CertificationsContent;
  education: EducationContent;
  contact: ContactContent;
}

// Default content (fallback if files are missing)
const defaults: Content = {
  site: {
    name: "Your Name",
    title: "Your Title",
    description: "Your description",
    url: "https://example.com",
    profilePhoto: "/uploads/profile.jpg",
    resume: "",
  },
  about: {
    sectionTitle: "About Me",
    sectionSubtitle: "Professional introduction.",
    intro: "Your introduction",
    careerGoal: "Your career goal",
    highlights: [],
    cpaStatus: "",
  },
  skills: {
    sectionTitle: "Core Skills",
    sectionSubtitle: "Technical expertise.",
    accounting: { title: "Accounting", items: [] },
    audit: { title: "Audit", items: [] },
    tax: { title: "Tax", items: [] },
    tools: { title: "Tools", items: [] },
  },
  experience: {
    sectionTitle: "Professional Experience",
    sectionSubtitle: "Career journey.",
    entries: [],
  },
  projects: {
    sectionTitle: "Projects",
    sectionSubtitle: "Academic and practical work.",
    entries: [],
  },
  certifications: {
    sectionTitle: "Professional Qualifications",
    sectionSubtitle: "Industry certifications.",
    ongoing: [],
    completed: [],
  },
  education: {
    sectionTitle: "Education",
    sectionSubtitle: "Academic qualifications.",
    entries: [],
  },
  contact: {
    sectionTitle: "Get in Touch",
    sectionSubtitle: "Open to discussing opportunities.",
    email: "email@example.com",
    phone: "",
    location: "",
    links: [],
  },
};

export const CONTENT_DIR = fileURLToPath(new URL("../content/", import.meta.url));

// A broken or missing file must fail the build, so Vercel keeps the last good deploy live.
function readContentFile<T extends object>(dir: string, filename: string, defaultValue: T): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(join(dir, filename), "utf8"));
  } catch (error) {
    throw new Error(`content/${filename}: ${(error as Error).message}`, { cause: error });
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`content/${filename}: expected a JSON object`);
  }
  // Fields Decap leaves out (optional ones) fall back; values in the file win.
  return { ...defaultValue, ...(parsed as Partial<T>) };
}

export function loadContent(dir: string = CONTENT_DIR): Content {
  return {
    site: readContentFile(dir, "site.json", defaults.site),
    about: readContentFile(dir, "about.json", defaults.about),
    skills: readContentFile(dir, "skills.json", defaults.skills),
    experience: readContentFile(dir, "experience.json", defaults.experience),
    projects: readContentFile(dir, "projects.json", defaults.projects),
    certifications: readContentFile(dir, "certifications.json", defaults.certifications),
    education: readContentFile(dir, "education.json", defaults.education),
    contact: readContentFile(dir, "contact.json", defaults.contact),
  };
}
