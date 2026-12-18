// Terminal projects command: live GitHub repository index plus detail output
// resolved from the local project content embedded on the page.

// GitHub username used for live repository listing in the base projects command.
const GITHUB_USERNAME = "ri5hii";

// Add project names here to hide them from `projects` listing/details.
const EXCLUDED_PROJECT_NAMES: string[] = ["zinnia"];
const EXCLUDED_PROJECT_SET = new Set(
  EXCLUDED_PROJECT_NAMES.map((name) => name.trim().toLowerCase()).filter(
    Boolean,
  ),
);

// Summary shape returned by the GitHub repositories listing endpoint.
type RepoSummary = {
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
  updated_at: string;
};

// Project detail shape serialized into the page by TerminalScreen.astro.
type ProjectSnapshot = {
  slug: string;
  name: string;
  repo: string;
  url: string;
  intro: string;
  links: Array<{ label: string; href: string }>;
  sections: Array<{ title: string; html: string }>;
};

const projectIndexCache = new Map<string, string>();
let repoSummaryCache: RepoSummary[] | null = null;

// Escapes dynamic text before injection into html output.
const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

// Normalizes repository identifiers for case-insensitive comparisons.
const normalizeRepoName = (repoName: string) => repoName.trim().toLowerCase();

// Checks if a project is excluded by local config.
const isProjectExcluded = (name: string) =>
  EXCLUDED_PROJECT_SET.has(normalizeRepoName(name));

// Fetches repositories from GitHub for the live projects index.
const fetchRepos = async (): Promise<RepoSummary[]> => {
  if (repoSummaryCache) return repoSummaryCache;

  const response = await fetch(
    `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated`,
    {
      headers: {
        Accept: "application/vnd.github+json",
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Unable to load repositories (${response.status}).`);
  }

  repoSummaryCache = (await response.json()) as RepoSummary[];
  return repoSummaryCache;
};

// Reads the local project details embedded on the page.
const readProjectSnapshots = (): ProjectSnapshot[] => {
  const node = document.getElementById("content-projects");
  if (!node?.textContent) return [];

  try {
    return JSON.parse(node.textContent) as ProjectSnapshot[];
  } catch {
    return [];
  }
};

// Renders a local project record with the same section structure used by
// Bulletuin's project dialog.
const renderProjectDetailHtml = (project: ProjectSnapshot): string => {
  const repoLine = `Repository: <a href="${escapeHtml(project.url)}">${escapeHtml(project.url.replace(/^https?:\/\//, ""))}</a>`;
  const metaLines = [
    repoLine,
    ...project.links.map(
      (link) =>
        `${escapeHtml(link.label)}: <a href="${escapeHtml(link.href)}">${escapeHtml(link.href.replace(/^https?:\/\//, ""))}</a>`,
    ),
  ].join("<br />");

  const sections = project.sections
    .map(
      (section) => `  <section class="ProjectSection">
    <h3 class="ProjectSectionTitle">${escapeHtml(section.title)}</h3>
    ${section.html}
  </section>`,
    )
    .join("\n");

  return [
    '<div class="ProjectDetail">',
    `  <h2 class="ProjectDetailTitle">${escapeHtml(project.name)}</h2>`,
    `  <p class="ProjectMeta">${metaLines}</p>`,
    `  <p class="ProjectIntro">${escapeHtml(project.intro).trim()}</p>`,
    sections,
    "</div>",
  ].join("\n");
};

// Builds the live GitHub projects index shown for the base `projects` command.
export const fetchProjectsIndexHtml = async (
  includeAll = false,
): Promise<string> => {
  const exclusionKey = Array.from(EXCLUDED_PROJECT_SET).sort().join(",");
  const cacheKey = `${includeAll ? "all" : "default"}:${exclusionKey}`;
  const cached = projectIndexCache.get(cacheKey);
  if (cached) return cached;

  const repos = await fetchRepos();
  const filtered = (
    includeAll ? repos : repos.filter((repo) => !repo.archived)
  ).filter((repo) => !isProjectExcluded(repo.name));

  const items = filtered
    .map((repo) => {
      const description = repo.description
        ? escapeHtml(repo.description)
        : "No description provided.";

      return `<li><a href="${repo.html_url}">${escapeHtml(repo.name)}</a> — ${description} (★ ${repo.stargazers_count})</li>`;
    })
    .join("\n");

  const html = [
    `<h2>Projects — ${GITHUB_USERNAME}</h2>`,
    "<p>Repository list is fetched live from GitHub. Detailed project output is resolved from local project content.</p>",
    `<ul>${items || "<li>No projects available.</li>"}</ul>`,
    "<p>Run <code>projects &lt;repo&gt;</code> to open project details.</p>",
  ].join("\n");

  projectIndexCache.set(cacheKey, html);
  return html;
};

// Loads local detail content for a repo that appears in the live listing.
export const fetchProjectReadmeHtml = async (
  repoName: string,
  includeAll = false,
): Promise<string> => {
  const normalized = repoName.trim();
  if (!normalized) {
    throw new Error(
      "Please provide a project name. Example: projects rishi.sh",
    );
  }

  if (isProjectExcluded(normalized)) {
    throw new Error(`Project is excluded by local config: ${normalized}`);
  }

  const repos = await fetchRepos();
  const visible = repos.filter(
    (repo) => (includeAll || !repo.archived) && !isProjectExcluded(repo.name),
  );
  const repo = visible.find(
    (item) => normalizeRepoName(item.name) === normalizeRepoName(normalized),
  );

  if (!repo) {
    throw new Error("repo name wrong.");
  }

  const project = readProjectSnapshots().find(
    (item) => normalizeRepoName(item.repo) === normalizeRepoName(repo.name),
  );

  if (!project) {
    throw new Error(`No local detail sheet for: ${repo.name}`);
  }

  return renderProjectDetailHtml(project);
};
