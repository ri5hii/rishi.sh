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

export const collections = { projects };
