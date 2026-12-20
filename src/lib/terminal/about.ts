// Terminal about command: renders the shared about record into the terminal's
// themed content sheet.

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

  const metaLines = about.meta
    .map((row) => `${row.label}: ${row.value}`)
    .join("\n");

  const cards = about.sections.map(
    (section) => `    <div class="MarkdownCard">
      <h3 class="MarkdownCardTitle">${escapeHtml(section.title)}</h3>
      ${section.html}
    </div>`,
  );

  if (about.links.length) {
    const items = about.links
      .map(
        (link) =>
          `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`,
      )
      .join("\n");
    cards.push(`    <div class="MarkdownCard">
      <h3 class="MarkdownCardTitle">Links</h3>
      <ul>${items}</ul>
    </div>`);
  }

  return [
    '<div class="ContentSheet ContentSheet--project">',
    `  <pre class="ContentPre">\n${escapeHtml(about.headline)}\n\n${escapeHtml(about.summary).trim()}${metaLines ? `\n\n${escapeHtml(metaLines)}` : ""}\n  </pre>`,
    '  <div class="MarkdownCards">',
    cards.join("\n"),
    "  </div>",
    "</div>",
  ].join("\n");
};
