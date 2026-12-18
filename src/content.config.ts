// Astro content collections: local project entries shared by terminal and
// Bulletuin, with group ids derived from the tab registry.
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import {
  PROJECT_GROUP_IDS,
  type ProjectGroupId,
} from "./lib/content/projectGroups";

// Group ids stay derived from the tab config so adding a tab only touches one file.
const groupIds = PROJECT_GROUP_IDS as [ProjectGroupId, ...ProjectGroupId[]];

// About content shared by the terminal about command and the Bulletuin pages.
const about = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./public/content/about" }),
  schema: z.object({
    headline: z.string(),
    summary: z.string(),
    meta: z
      .array(z.object({ label: z.string(), value: z.string() }))
      .default([]),
    links: z
      .array(z.object({ label: z.string(), href: z.string() }))
      .default([]),
  }),
});

// Contact links shared by the terminal command and the Bulletuin contact page.
const contact = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./public/content/contact" }),
  schema: z.object({
    headline: z.string(),
    summary: z.string(),
    links: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
          value: z.string(),
          href: z.string(),
        }),
      )
      .default([]),
    meta: z
      .array(z.object({ label: z.string(), value: z.string() }))
      .default([]),
  }),
});

// Grouped external links shown on the Bulletuin resources page.
const resources = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "./public/content/resources" }),
  schema: z.object({
    label: z.string(),
    order: z.number().default(0),
    links: z.array(
      z.object({
        label: z.string(),
        href: z.url(),
        note: z.string().optional(),
      }),
    ),
  }),
});

// Projects feed both the terminal detail renderer and the Bulletuin project page.
// Copy public/content/project-template.md into public/content/projects/ to add one.
const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./public/content/projects" }),
  schema: z.object({
    name: z.string(),
    repo: z.string(),
    url: z.url(),
    description: z.string(),
    tags: z.array(z.string()).default([]),
    groups: z.array(z.enum(groupIds)),
    excluded: z.boolean().default(false),
    order: z.number().default(0),
    links: z
      .array(z.object({ label: z.string(), href: z.url() }))
      .default([]),
    intro: z.string(),
  }),
});

export const collections = { about, contact, projects, resources };
