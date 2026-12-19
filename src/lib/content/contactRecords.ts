// Shared contact content adapter. Terminal and Bulletuin read the same record;
// each mode keeps its own rendering.
import { getCollection } from "astro:content";
import resumeUrl from "../../content/resume/resume.pdf?url";
import {
  splitMarkdownSections,
  type MarkdownSection,
} from "./markdownSections";

export type ContactLink = {
  id: string;
  label: string;
  value: string;
  href: string;
};
export type ContactMeta = { label: string; value: string };

export type ContactRecord = {
  headline: string;
  summary: string;
  links: ContactLink[];
  meta: ContactMeta[];
  sections: MarkdownSection[];
  resumeUrl: string;
};



// Returns the contact record, or null when the collection is empty.
export const getContact = async (): Promise<ContactRecord | null> => {
  const entries = await getCollection("contact");
  const entry = entries.sort((a, b) => a.id.localeCompare(b.id)).at(0);
  if (!entry) return null;

  return {
    headline: entry.data.headline,
    summary: entry.data.summary,
    links: entry.data.links,
    meta: entry.data.meta,
    sections: splitMarkdownSections(entry.rendered?.html ?? ""),
    resumeUrl,
  };
};
