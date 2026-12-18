// Shared project content adapter. Terminal and Bulletuin both read these
// records; each mode keeps its own rendering.
import { getCollection } from "astro:content";
import type { ProjectGroupId } from "./projectGroups";

export type ProjectLink = { label: string; href: string };
export type ProjectSection = { title: string; html: string };

export type ProjectRecord = {
  slug: string;
  name: string;
  repo: string;
  url: string;
  description: string;
  tags: string[];
  groups: ProjectGroupId[];
  excluded: boolean;
  order: number;
  links: ProjectLink[];
  intro: string;
  sections: ProjectSection[];
};

// Splits rendered markdown into the card sections both UIs render.
const splitSections = (html: string): ProjectSection[] =>
  Array.from(html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2|$)/g)).map(
    ([, title, body]) => ({ title: title.trim(), html: body.trim() }),
  );

// Returns every project record sorted for display.
export const getProjects = async (): Promise<ProjectRecord[]> => {
  const entries = await getCollection("projects");

  return entries
    .map((entry) => ({
      slug: entry.id,
      name: entry.data.name,
      repo: entry.data.repo,
      url: entry.data.url,
      description: entry.data.description,
      tags: entry.data.tags,
      groups: entry.data.groups,
      excluded: entry.data.excluded,
      order: entry.data.order,
      links: entry.data.links,
      intro: entry.data.intro,
      sections: splitSections(entry.rendered?.html ?? ""),
    }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
};
