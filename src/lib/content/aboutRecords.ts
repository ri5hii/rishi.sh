// Shared about content adapter. Terminal and Bulletuin read the same record;
// each mode keeps its own rendering.
import { getCollection } from "astro:content";
import {
  splitMarkdownSections,
  type MarkdownSection,
} from "./markdownSections";

export type AboutMeta = { label: string; value: string };
export type AboutLink = { label: string; href: string };

export type AboutRecord = {
  headline: string;
  summary: string;
  meta: AboutMeta[];
  links: AboutLink[];
  sections: MarkdownSection[];
};

// Returns the about record, or null when the collection is empty.
export const getAbout = async (): Promise<AboutRecord | null> => {
  const entries = await getCollection("about");
  const entry = entries.sort((a, b) => a.id.localeCompare(b.id)).at(0);
  if (!entry) return null;

  return {
    headline: entry.data.headline,
    summary: entry.data.summary,
    meta: entry.data.meta,
    links: entry.data.links,
    sections: splitMarkdownSections(entry.rendered?.html ?? ""),
  };
};
