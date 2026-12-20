// Bulletuin project tab registry. This is the single place to add, remove,
// rename or reorder categories; projects reference these ids in frontmatter.
export const PROJECT_GROUPS = [
  { id: "personal", label: "Personal" },
  { id: "oss", label: "OSS" },
] as const;

export type ProjectGroupId = (typeof PROJECT_GROUPS)[number]["id"];

export const PROJECT_GROUP_IDS = PROJECT_GROUPS.map(
  (group) => group.id,
) as ProjectGroupId[];
