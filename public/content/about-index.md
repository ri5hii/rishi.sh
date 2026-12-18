---
# Reference example for public/content/about/index.md.
# Frontmatter fields feed the identity card, the Bulletuin home intro and whoami.
headline: "Backend Engineer | Systems Designer"
summary: >-
  One or two sentences shown as the card summary. Keep it plain text; the
  summary is rendered as text, not markdown.
meta:
  - label: focus
    value: backend · systems · security
  - label: now
    value: building rishi.sh + local-first tools
links:
  - label: github
    href: https://github.com/ri5hii
  - label: email
    href: mailto:rishi.0.4789@gmail.com
---

## A Normal Section
- Each "##" heading becomes one card.
- Short cards tile in the grid.

## A Two-Column Section
Two top-level blocks can split into two columns when the card spans the grid and the container is wide enough.

The right column lists what the split rule checks:
- both sides keep at least 30% of the weight
- no block is split in half
- two columns maximum

## A Code Block

```ts
const groups = await getGroups();
```

## A Long Section
A deliberately long paragraph so the weight estimate can push this card past the span threshold. The estimate counts wrapped lines at a sixty character measure and adds one for each list item, table row, heading or code line. Edit the copy and the layout reflows on the next build.

## A Nested List
- Parent item
  - Child item
  - Another child item
- Back to the top level

## A Footer Section
A trailing footer element is routed to the card footer slot.

<footer>footer slot · <a href="https://github.com/ri5hii">github</a></footer>

## A Collapsible Section
<details>
<summary>Nested section</summary>
<p>Collapsible content inside a card body.</p>
</details>
