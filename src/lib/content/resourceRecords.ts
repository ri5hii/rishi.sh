// Shared resource directory adapter for the Bulletuin resources page.
import { getCollection } from "astro:content";

export type ResourceLink = { label: string; href: string; note?: string };
export type ResourceGroup = {
  id: string;
  label: string;
  links: ResourceLink[];
};

// Returns resource groups in display order.
export const getResourceGroups = async (): Promise<ResourceGroup[]> => {
  const entries = await getCollection("resources");

  return entries
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id))
    .map((entry) => ({
      id: entry.id,
      label: entry.data.label,
      links: entry.data.links,
    }));
};
