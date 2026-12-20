// Terminal about command: renders the shared about record with the same card
// layout rules used by the projects detail view.
import {
  decideColumnSplit,
  decideSpan,
  estimateWeight,
  getMedian,
  hasWideBlock,
  splitTopLevelBlocks,
} from "../content/cardMetrics";

type AboutSnapshot = {
  headline: string;
  summary: string;
  meta: Array<{ label: string; value: string }>;
  links: Array<{ label: string; href: string }>;
  sections: Array<{ title: string; html: string }>;
};

// Escapes text before it is embedded in HTML.
const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

// Reads the about record embedded on the page.
const readAbout = (): AboutSnapshot | null => {
  const node = document.getElementById("content-about");
  if (!node?.textContent) return null;

  try {
    return JSON.parse(node.textContent) as AboutSnapshot | null;
  } catch {
    return null;
  }
};

// Renders whoami exactly like the Bulletuin home about block.
export const renderWhoamiHtml = (): string => {
  const about = readAbout();
  if (!about) throw new Error("About content is not available.");

  const metaRows = about.meta
    .map(
      (row) =>
        `<div class="IntroMetaRow"><dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.value)}</dd></div>`,
    )
    .join("\n");

  const links = about.links
    .map(
      (link, index) =>
        `${index > 0 ? " · " : ""}<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`,
    )
    .join("");

  return [
    '<h2 class="SectionRule"><span>about</span></h2>',
    `<p class="IntroText">${escapeHtml(about.summary)}</p>`,
    '<hr class="IntroRule" />',
    '<dl class="IntroMeta">',
    metaRows,
    links
      ? `<div class="IntroMetaRow"><dt>elsewhere</dt><dd>${links}</dd></div>`
      : "",
    "</dl>",
  ]
    .filter(Boolean)
    .join("\n");
};

// Builds the about output shown by the terminal command.
export const fetchAboutRenderedHtml = async (): Promise<string> => {
  const about = readAbout();
  if (!about) throw new Error("About content is not available.");

  const sections = about.sections.map((section) => {
    const blocks = splitTopLevelBlocks(section.html);
    return {
      ...section,
      blocks,
      weight: blocks.reduce((sum, block) => sum + estimateWeight(block), 0),
    };
  });
  const medianWeight = getMedian(sections.map((section) => section.weight));

  const cards = sections
    .map((section) => {
      const span = decideSpan(
        section.weight,
        medianWeight,
        hasWideBlock(section.html),
      );
      const split = decideColumnSplit(
        section.blocks.map(estimateWeight),
        span,
      );
      const columns =
        split === null
          ? `<div class="ProjectCardColumn">${section.html}</div>`
          : `<div class="ProjectCardColumn">${section.blocks.slice(0, split).join("")}</div>
      <div class="ProjectCardColumn">${section.blocks.slice(split).join("")}</div>`;

      return `  <div class="ProjectCard${span ? " ProjectCard--span" : ""}">
    <h3 class="ProjectCardTitle">${escapeHtml(section.title)}</h3>
    <div class="ProjectCardBody${split === null ? "" : " ProjectCardBody--twoColumn"}">
      ${columns}
    </div>
  </div>`;
    })
    .join("\n");

  const metaRows = about.meta
    .map(
      (row) =>
        `<div class="ProjectMetaRow"><dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.value)}</dd></div>`,
    )
    .join("");
  const links = about.links
    .map(
      (link) =>
        `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`,
    )
    .join(" · ");
  const linksRow = links
    ? `<div class="ProjectMetaRow"><dt>links</dt><dd>${links}</dd></div>`
    : "";

  return [
    '<div class="ProjectDetail">',
    '  <div class="ProjectIdentity">',
    `    <h2 class="ProjectIdentityTitle">${escapeHtml(about.headline)}</h2>`,
    '    <div class="ProjectIdentityBody">',
    `      <p class="ProjectIntro">${escapeHtml(about.summary).trim()}</p>`,
    `      <dl class="ProjectMetaGrid">${metaRows}${linksRow}</dl>`,
    "    </div>",
    "  </div>",
    '  <div class="ProjectSectionGrid">',
    cards,
    "  </div>",
    "</div>",
  ].join("\n");
};
