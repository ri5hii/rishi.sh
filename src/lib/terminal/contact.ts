// Terminal contact command: renders the shared contact record and resolves
// destination flags to configured links.

type ContactSnapshot = {
  headline: string;
  summary: string;
  links: Array<{ id: string; label: string; value: string; href: string }>;
  meta: Array<{ label: string; value: string }>;
  sections: Array<{ title: string; html: string }>;
  resumeUrl: string;
};

// Escapes text before it is embedded in HTML.
const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

// Reads the contact record embedded on the page.
const readContact = (): ContactSnapshot | null => {
  const node = document.getElementById("content-contact");
  if (!node?.textContent) return null;

  try {
    return JSON.parse(node.textContent) as ContactSnapshot | null;
  } catch {
    return null;
  }
};

// Resolves a configured link id such as github or email.
export const resolveContactLink = (id: string) =>
  readContact()?.links.find((link) => link.id === id) ?? null;

// Builds the contact output shown by the terminal command.
export const fetchContactHtml = async (): Promise<string> => {
  const contact = readContact();
  if (!contact) throw new Error("Contact content is not available.");

  const links = contact.links
    .map(
      (link) =>
        `<li>${escapeHtml(link.label)}: <a href="${escapeHtml(link.href)}">${escapeHtml(link.value)}</a></li>`,
    )
    .join("\n");

  const resume = contact.resumeUrl
    ? `<li>resume: <a href="${escapeHtml(contact.resumeUrl)}">resume.pdf</a></li>`
    : "";

  const meta = contact.meta
    .map((row) => `${escapeHtml(row.label)}: ${escapeHtml(row.value)}`)
    .join(" · ");

  const sections = contact.sections
    .map((section) => `<h3>${escapeHtml(section.title)}</h3>\n${section.html}`)
    .join("\n");

  return [
    `<h2>${escapeHtml(contact.headline)}</h2>`,
    `<p>${escapeHtml(contact.summary)}</p>`,
    `<ul>${links}${resume}</ul>`,
    meta ? `<p>${meta}</p>` : "",
    sections,
  ]
    .filter(Boolean)
    .join("\n");
};
