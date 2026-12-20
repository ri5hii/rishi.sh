// Shared markdown section splitter used by the content adapters. Each "##"
// heading and everything after it becomes one renderable section.

export type MarkdownSection = { title: string; html: string };

// Reduces a rendered heading to plain text for use outside HTML contexts.
const plainText = (value: string) =>
  value
    .replace(/<[^>]*>/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");

// Splits rendered markdown on its h2 headings.
export const splitMarkdownSections = (html: string): MarkdownSection[] =>
  Array.from(html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2|$)/g)).map(
    ([, title, body]) => ({
      title: plainText(title.trim()),
      html: body.trim(),
    }),
  );
