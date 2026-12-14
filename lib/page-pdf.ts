/**
 * Admin "Share as PDF": saves the current page, laid out as it is on screen,
 * as an A4 PDF with working links.
 *
 * The page is captured once as an SVG (the browser renders it, so every CSS
 * effect survives) and each PDF page is drawn from a slice of it. Slicing a
 * vector image keeps pages sharp however long the page is, where one giant
 * canvas would hit the browser's size limit and be scaled down.
 *
 * The capture libraries load only when an export starts, so importing this
 * module costs visitors nothing.
 */

const A4 = { width: 210, height: 297 }; // mm
/** Page margins (mm). The top and bottom ones hold the letterhead. */
const MARGIN = { top: 30, bottom: 27, side: 15 };
/**
 * Letterhead colours: the site's secondary green, muted text and primary
 * green, and its border colour a shade darker so the rules survive printing.
 */
const INK = { brand: [54, 92, 80], muted: [100, 120, 114], accent: [0, 166, 113], rule: [190, 207, 200] } as const;
/** A CSS px at its natural print size (96 per inch). */
const MM_PER_CSS_PX = 25.4 / 96;
/** Pixel width each PDF page is rendered at — about 225 dpi inside the margins. */
const RENDER_WIDTH = 1600;
const JPEG_QUALITY = 0.85;
/** How much of what follows a heading (CSS px) must share its page. */
const KEEP_WITH_HEADING = 120;
/** Room (CSS px) left above the first thing on a page after a break. */
const PAGE_LEAD = 8;
/** Marks a block, such as the similar treks, that moves to the next page whole rather than be split, when it fits on one. */
const KEEP_TOGETHER = "data-pdf-keep";
/** Window width (CSS px) a narrower screen's export is laid out for: a desktop's, with every breakpoint on. */
const DESKTOP_WIDTH = 1280;
/** How far (CSS px) a break may move to land in a gap that nothing drawn crosses (settleOnRender). */
const SETTLE = 12;
/** Rows per CSS px the capture is rendered at to find that gap. */
const PROBE_SCALE = 2;

interface Box {
  top: number;
  bottom: number;
  /** The extent of a block marked KEEP_TOGETHER. */
  keep?: boolean;
  /** A line of text or a picture: what a break never cuts through while there is any other choice. */
  atom?: boolean;
  /** A heading together with the start of what it introduces (KEEP_WITH_HEADING). */
  heading?: boolean;
}

interface LinkBox {
  x: number;
  y: number;
  width: number;
  height: number;
  url: string;
}

interface Capture {
  svg: SVGElement;
  width: number;
  height: number;
  boxes: Box[];
  ink: Box[];
  links: LinkBox[];
}

/**
 * What goes on the letterhead of every page. Header: the company logo, then
 * `title` in the middle, then `contactLabel` over `contactNumber`, which
 * links to `contactUrl`. Footer: the logo beside `website`, then the page
 * number in a compass, then `location`.
 */
export interface PdfOptions {
  fileName: string;
  title: string;
  contactLabel: string;
  contactNumber: string;
  contactUrl: string;
  website: string;
  location: string;
}

/**
 * Fired on window as a capture starts, with the page laid out for paper.
 * What the capture can't copy as it is (anything drawn with WebGL reads back
 * blank) puts a still of itself in its place and passes waitUntil a promise,
 * settled once the still is shown, of what puts it back.
 */
export type PdfCaptureEvent = CustomEvent<{ waitUntil(standIn: Promise<() => void>): void }>;

declare global {
  interface WindowEventMap {
    "pdf-capture": PdfCaptureEvent;
  }
}

/**
 * Saves `root` as the PDF: by default the whole page, which the capture lays
 * out for paper (.pdf-capture in globals.css). Any other element must already
 * be laid out for paper, 680px wide inside a .pdf-capture container, as the
 * admin PDF builder's document is (app/admin/pdf-builder/_builder/document.tsx).
 */
export async function downloadPagePdf(options: PdfOptions, root: HTMLElement = document.body): Promise<void> {
  const [{ domToForeignObjectSvg }, { jsPDF }, logo] = await Promise.all([
    import("modern-screenshot"),
    import("jspdf"),
    loadLogo(),
  ]);

  const { svg, width, height, boxes, ink, links } = await capturePage(domToForeignObjectSvg, root);
  const image = await loadSvg(svg);

  // The page is captured 680px wide on any screen (.pdf-capture in
  // globals.css), which at natural print size fills the width between the
  // margins. It is scaled down if ever wider, and never blown up.
  const area = { width: A4.width - 2 * MARGIN.side, height: A4.height - MARGIN.top - MARGIN.bottom };
  const mm = Math.min(area.width / width, MM_PER_CSS_PX);
  const left = (A4.width - width * mm) / 2;
  const pageHeight = area.height / mm; // CSS px of page content per A4 page
  // Blank space after the last thing on the page would only add a blank page.
  const contentEnd = Math.min(height, Math.ceil(ink.reduce((end, box) => Math.max(end, box.bottom), 0)));
  const scale = Math.min(3, RENDER_WIDTH / width);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(pageHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");

  // Safari draws images inside an SVG only once they have been drawn before.
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  await new Promise((resolve) => setTimeout(resolve, 100));

  const starts = pageStarts(boxes, ink, contentEnd, pageHeight, settleOnRender(image, width, contentEnd));

  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  starts.forEach((start, i) => {
    const end = starts[i + 1] ?? contentEnd;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, start, width, end - start, 0, 0, canvas.width, (end - start) * scale);

    if (i > 0) pdf.addPage();
    pdf.addImage(canvas.toDataURL("image/jpeg", JPEG_QUALITY), "JPEG", left, MARGIN.top, width * mm, area.height, undefined, "FAST");
    for (const link of links) {
      if (link.y < start || link.y >= end) continue;
      pdf.link(left + link.x * mm, MARGIN.top + (link.y - start) * mm, link.width * mm, Math.min(link.height, end - link.y) * mm, {
        url: link.url,
      });
    }
  });

  for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
    pdf.setPage(page);
    drawLetterhead(pdf, options, logo, page);
  }
  pdf.save(options.fileName);
}

type Pdf = InstanceType<typeof import("jspdf").jsPDF>;

/** Header and footer of one page, spanning the side margins. */
function drawLetterhead(pdf: Pdf, options: PdfOptions, logo: Uint8Array | null, page: number) {
  const left = MARGIN.side;
  const right = A4.width - MARGIN.side;
  const middle = A4.width / 2;
  const ink = (colour: readonly [number, number, number]) => pdf.setTextColor(...colour);

  // Header: logo | tour name | call / WhatsApp.
  if (logo) pdf.addImage(logo, "PNG", left, 9, 14, 14, "logo", "FAST");

  pdf.setFont("helvetica", "bold").setFontSize(11);
  ink(INK.brand);
  const titleLines = headerLines(pdf, options.title, 105);
  titleLines.forEach((line, i) => {
    pdf.text(line, middle, 17.4 - ((titleLines.length - 1) * 4.8) / 2 + i * 4.8, { align: "center" });
  });

  pdf.setFont("helvetica", "normal").setFontSize(7.5);
  ink(INK.muted);
  pdf.text(options.contactLabel, right, 14.8, { align: "right" });
  pdf.setFont("helvetica", "bold").setFontSize(9.5);
  ink(INK.brand);
  pdf.textWithLink(options.contactNumber, right, 19.4, { align: "right", url: options.contactUrl });

  // Rules under the header and over the footer, between them and the content.
  pdf.setDrawColor(...INK.rule);
  pdf.setLineWidth(0.3);
  pdf.line(left, 26, right, 26);
  pdf.line(left, A4.height - 23.5, right, A4.height - 23.5);

  // Footer: logo and website | page number in a compass | location.
  const base = A4.height - 13;
  pdf.setFont("helvetica", "normal").setFontSize(8);
  let x = left;
  if (logo) {
    pdf.addImage(logo, "PNG", left, base - 6, 8.5, 8.5, "logo", "FAST");
    x += 10.5;
  }
  ink(INK.brand);
  pdf.textWithLink(options.website, x, base, { url: options.website });
  ink(INK.muted);
  pdf.text(options.location, right, base, { align: "right" });
  drawCompassPageNumber(pdf, middle, base - 1.7, page);
}

/**
 * The tour name in at most two lines of `maxWidth` mm. Two lines are split at
 * the word that makes them closest in length rather than leaving one word on
 * its own; a name too long even for that is cut short with an ellipsis.
 */
function headerLines(pdf: Pdf, text: string, maxWidth: number): string[] {
  if (pdf.getTextWidth(text) <= maxWidth) return [text];
  const words = text.split(/\s+/);
  let best: string[] | null = null;
  let bestWidth = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const width = Math.max(...lines.map((line) => pdf.getTextWidth(line)));
    if (width <= maxWidth && width < bestWidth) {
      best = lines;
      bestWidth = width;
    }
  }
  if (best) return best;
  const [first, second] = pdf.splitTextToSize(text, maxWidth) as string[];
  return [first, `${second.replace(/\s+\S*$/, "")}…`];
}

/**
 * The page number inside a compass like the logo's: a ring with four points.
 * The points are drawn first so the ring's white fill hides their bases.
 */
function drawCompassPageNumber(pdf: Pdf, cx: number, cy: number, page: number) {
  const ring = 4.2;
  const tip = ring + 2.3;
  const half = 1.15;
  pdf.setFillColor(...INK.accent);
  pdf.triangle(cx, cy - tip, cx - half, cy - ring + 0.5, cx + half, cy - ring + 0.5, "F");
  pdf.triangle(cx, cy + tip, cx - half, cy + ring - 0.5, cx + half, cy + ring - 0.5, "F");
  pdf.triangle(cx - tip, cy, cx - ring + 0.5, cy - half, cx - ring + 0.5, cy + half, "F");
  pdf.triangle(cx + tip, cy, cx + ring - 0.5, cy - half, cx + ring - 0.5, cy + half, "F");

  pdf.setDrawColor(...INK.accent);
  pdf.setLineWidth(0.45);
  pdf.setFillColor(255, 255, 255);
  pdf.circle(cx, cy, ring, "FD");

  pdf.setFont("helvetica", "bold").setFontSize(page > 99 ? 7 : 8.5);
  pdf.setTextColor(...INK.brand);
  pdf.text(String(page), cx, cy, { align: "center", baseline: "middle" });
}

/**
 * The company logo from site settings, as a PNG for the letterhead. Fetched
 * fresh at export time; the letterhead goes without it if it can't be had.
 */
async function loadLogo(): Promise<Uint8Array | null> {
  try {
    const { url } = (await (await fetch("/api/logo")).json()) as { url: string | null };
    if (!url) return null;
    const response = await fetch(url.replace("/image/upload/", "/image/upload/f_png,h_240/"));
    return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/**
 * Puts the page in its finished state, captures `root`, and puts the page
 * back the way the reader left it.
 */
async function capturePage(
  domToForeignObjectSvg: typeof import("modern-screenshot").domToForeignObjectSvg,
  root: HTMLElement
): Promise<Capture> {
  const wholePage = root === document.body;
  const scrollY = window.scrollY;
  const undo: Array<() => void> = [];

  try {
    // Every reveal landed and the parts marked data-pdf-hide gone (.pdf-capture
    // in globals.css). An element captured on its own sits inside a
    // .pdf-capture container already; on <html> the class would also narrow
    // the page around it to 680px.
    const html = document.documentElement;
    if (wholePage) {
      html.classList.add("pdf-capture");
      undo.push(() => html.classList.remove("pdf-capture"));
    }

    // A phone or tablet gets the desktop layout, so the PDF is the same from any screen.
    if (window.innerWidth < DESKTOP_WIDTH) undo.push(layOutAsDesktop());

    // Collapsed itinerary days and FAQs can't be clicked open on paper.
    const closed = wholePage ? document.querySelectorAll<HTMLDetailsElement>("main details:not([open])") : root.querySelectorAll<HTMLDetailsElement>("details:not([open])");
    for (const details of closed) {
      details.open = true;
      undo.push(() => {
        details.open = false;
      });
    }

    // Sticky elements must sit where they are in the flow, not pinned to
    // wherever the reader had scrolled.
    window.scrollTo({ top: 0, behavior: "instant" });

    // Live maps show a still of themselves, framed for the laid-out page.
    undo.push(await standInStills());

    await loadImages(root);

    const rect = root.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.ceil(rect.height);
    const { boxes, ink, links, marked } = measure(root, width);
    undo.push(() => {
      for (const element of marked) {
        element.removeAttribute(ONE_LINE);
        element.removeAttribute(ONE_ROW);
      }
    });

    const svg = await domToForeignObjectSvg(root, {
      width,
      height,
      backgroundColor: "#ffffff",
      // The library drops the root's own margins, which would leave <body>
      // with the browser's default 8px and shift the whole page right.
      style: { margin: "0" },
      filter: (node) => !(node instanceof Element) || !isLeftOut(node),
      onCloneEachNode: (cloned) => {
        clearRevealLeftovers(cloned);
        keepLines(cloned);
      },
    });
    return { svg, width, height, boxes, ink, links };
  } finally {
    for (const step of undo.reverse()) step();
    window.scrollTo({ top: scrollY, behavior: "instant" });
  }
}

/**
 * Makes every media query on the window's width answer as it would
 * DESKTOP_WIDTH wide (Tailwind's sm: to xl: on, max-*: off), and returns what
 * puts them back. The capture copies each element's computed style, so it
 * comes out laid out as on a desktop whatever the window's real width.
 */
function layOutAsDesktop(): () => void {
  const changed: Array<[media: MediaList, text: string]> = [];
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule) {
        const holds = holdsOnDesktop(rule.media.mediaText);
        if (holds !== null) {
          changed.push([rule.media, rule.media.mediaText]);
          rule.media.mediaText = holds ? "all" : "not all";
        }
      }
      // Media rules nest inside layers, other media rules and (in Tailwind's output) style rules.
      if ("cssRules" in rule) visit(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules);
    } catch {
      // A stylesheet from another origin can't be read, and is left as it is.
    }
  }
  return () => {
    for (const [media, text] of changed) media.mediaText = text;
  };
}

const WIDTH_TEST = /^\(\s*(min-width\s*:|max-width\s*:|width\s*(?:>=|<=|>|<))\s*([\d.]+)(px|r?em)\s*\)$/i;

/**
 * Whether a media query on the window's width alone, such as Tailwind's
 * `(width >= 64rem)`, holds DESKTOP_WIDTH wide; null for any other query
 * (print, hover, reduced motion...), which is left alone.
 */
function holdsOnDesktop(query: string): boolean | null {
  let holds = true;
  for (const part of query.trim().split(/\s+and\s+/i)) {
    if (/^(only\s+)?(all|screen)$/i.test(part)) continue;
    const match = WIDTH_TEST.exec(part);
    if (!match) return null;
    const [, test, value, unit] = match;
    // A media query's rem and em are the browser's default 16px.
    const limit = Number(value) * (unit.toLowerCase() === "px" ? 1 : 16);
    const sign = /^min/i.test(test) ? ">=" : /^max/i.test(test) ? "<=" : test.replace(/^width\s*/i, "");
    if (sign === ">=") holds &&= DESKTOP_WIDTH >= limit;
    else if (sign === "<=") holds &&= DESKTOP_WIDTH <= limit;
    else if (sign === ">") holds &&= DESKTOP_WIDTH > limit;
    else holds &&= DESKTOP_WIDTH < limit;
  }
  return holds;
}

/**
 * Hidden parts (the header, footer, gallery and the rest marked data-pdf-hide)
 * are dropped from the capture rather than copied with their images, which
 * would cost time and memory for nothing. Fixed overlays (section nav,
 * floating buttons, this export's own progress screen) would otherwise land
 * on top of the first page.
 */
function isLeftOut(element: Element) {
  const { display, position } = getComputedStyle(element);
  // Only HTML: SVG <defs> can report display:none and still hold the
  // gradients a chart's shapes are filled with.
  return (display === "none" && element instanceof HTMLElement) || position === "fixed";
}

/**
 * The library clears each copy's inline style before applying the computed
 * one, but its loop skips properties as the list shrinks. A reveal the reader
 * hadn't scrolled to can then keep the opacity:0 the page parks it at, and
 * print blank although .pdf-capture shows it. Reveals, and itinerary or FAQ
 * panels that were closed at some point, are shown in full in the capture,
 * so their leftover inline values are dropped: opacity 1 and no transform
 * are the defaults, which the library never writes back.
 */
function clearRevealLeftovers(cloned: Node) {
  if (cloned instanceof HTMLElement && cloned.hasAttribute("data-reveal")) {
    cloned.style.removeProperty("opacity");
    cloned.style.removeProperty("transform");
  }
  if (cloned instanceof HTMLDetailsElement) {
    for (const panel of cloned.children) {
      if (panel instanceof HTMLDivElement) panel.style.removeProperty("opacity");
    }
  }
}

/** Set by measure on what lay on one line on screen, for keepLines. */
const ONE_LINE = "data-pdf-one-line";
/** Set by measure on a wrapping flex container whose items lay in one row on screen, for keepLines. */
const ONE_ROW = "data-pdf-one-row";

/**
 * The capture lays the page out again inside the SVG, at 100% zoom, with
 * every box held at the size it measured on screen. In a browser zoomed to
 * anything else, text and gaps come out a fraction of a pixel wider there
 * (glyph widths are hinted for the size they are drawn at, and lengths snap
 * to a 1/64px grid). A heading, label or row of chips sized to fit its
 * content then pushes its last word or chip onto a second line, which prints
 * over whatever follows. What lay on one line on screen keeps to one line in
 * the capture, overflowing by that fraction of a pixel instead.
 */
function keepLines(cloned: Node) {
  if (!(cloned instanceof HTMLElement)) return;
  if (cloned.hasAttribute(ONE_LINE)) cloned.style.setProperty("text-wrap-mode", "nowrap");
  if (cloned.hasAttribute(ONE_ROW)) cloned.style.setProperty("flex-wrap", "nowrap");
}

/**
 * Lets what the capture can't copy put a still of itself in its place (see
 * PdfCaptureEvent), and returns what puts them all back. One that fails is
 * left as it is rather than stopping the export.
 */
async function standInStills(): Promise<() => void> {
  const pending: Array<Promise<() => void>> = [];
  const detail: PdfCaptureEvent["detail"] = { waitUntil: (standIn) => pending.push(standIn) };
  window.dispatchEvent(new CustomEvent("pdf-capture", { detail }));

  const restores: Array<() => void> = [];
  for (const result of await Promise.allSettled(pending)) {
    if (result.status === "fulfilled") restores.push(result.value);
    else console.warn("PDF export: no still for part of the page:", result.reason);
  }
  return () => restores.forEach((restore) => restore());
}

/** Lazy images below the fold haven't loaded yet: load the ones shown, waiting up to 15s. */
async function loadImages(root: HTMLElement) {
  const images = Array.from(root.querySelectorAll("img")).filter((image) => image.getClientRects().length > 0);
  for (const image of images) image.loading = "eager";
  await Promise.race([
    Promise.all(images.map((image) => image.decode().catch(() => undefined))),
    new Promise((resolve) => setTimeout(resolve, 15000)),
  ]);
}

/**
 * The vertical extent of every element and line of text, shadows included,
 * and of each block marked KEEP_TOGETHER — what page breaks are chosen
 * around — and of what actually shows (`ink`: text, images, and elements
 * with a background, border or shadow), in px from the top of the page; and
 * every link. Also marks what lies on one line, and wrapping flex rows whose
 * items lie in one row, for keepLines, and returns the marked elements.
 */
function measure(root: HTMLElement, width: number) {
  const origin = root.getBoundingClientRect();
  const boxes: Box[] = [];
  const ink: Box[] = [];
  const links: LinkBox[] = [];
  const marked: Element[] = [];
  // Each line of text and each image or icon, in page order, and the run of
  // them inside each element.
  const inline: DOMRect[] = [];
  const runs: Array<[element: Element, first: number, end: number]> = [];
  const range = document.createRange();

  const visit = (node: Node) => {
    if (node instanceof Text) {
      if (!node.data.trim()) return;
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) {
        if (!line.height) continue;
        const box = { top: line.top - origin.top, bottom: line.bottom - origin.top, atom: true };
        boxes.push(box);
        ink.push(box);
        inline.push(line);
      }
      return;
    }
    if (!(node instanceof Element) || isLeftOut(node)) return;

    const rect = node.getBoundingClientRect();
    if (rect.width && rect.height) {
      const top = rect.top - origin.top;
      const style = getComputedStyle(node);
      const picture = node instanceof HTMLImageElement || node instanceof SVGSVGElement || node instanceof HTMLCanvasElement || node instanceof HTMLVideoElement;
      // A card's shadow falls below it: a break right under the card would
      // carry a sliver of shadow over to the next page.
      const box = { top, bottom: top + rect.height + shadowBelow(style), ...(picture && { atom: true }) };
      boxes.push(box);
      if (paints(node, style)) ink.push(box);
      // A heading stays on the same page as the start of what it introduces.
      if (/^H[1-4]$/.test(node.tagName)) {
        boxes.push({ top, bottom: top + rect.height + KEEP_WITH_HEADING, heading: true });
      }

      const x = rect.left - origin.left;
      if (node instanceof HTMLAnchorElement && /^(https?|mailto|tel):/.test(node.href) && x < width && x + rect.width > 0) {
        links.push({ x, y: top, width: rect.width, height: rect.height, url: node.href });
      }
      if (node instanceof HTMLImageElement || node instanceof SVGSVGElement) inline.push(rect);
    }

    if (inOneRow(node)) {
      node.setAttribute(ONE_ROW, "");
      marked.push(node);
    }
    const first = inline.length;
    const firstBox = boxes.length;
    for (const child of node.childNodes) visit(child);
    runs.push([node, first, inline.length]);

    // A block kept together spans its contents, not its own padding.
    if (node.hasAttribute(KEEP_TOGETHER) && boxes.length > firstBox) {
      const inside = boxes.slice(firstBox);
      boxes.push({
        top: inside.reduce((top, box) => Math.min(top, box.top), Infinity),
        bottom: inside.reduce((bottom, box) => Math.max(bottom, box.bottom), 0),
        keep: true,
      });
    }
  };
  for (const child of root.childNodes) visit(child);

  // Something starts a new line when it sits more than half its height above
  // or below the thing before it. breaks[i] counts the new lines up to inline[i].
  const breaks = [0];
  for (let i = 1; i < inline.length; i++) {
    const [before, after] = [inline[i - 1], inline[i]];
    const newLine = Math.abs(after.top - before.top) > Math.min(before.height, after.height) / 2;
    breaks.push(breaks[i - 1] + (newLine ? 1 : 0));
  }
  for (const [element, first, end] of runs) {
    if (end > first && breaks[end - 1] === breaks[first]) {
      element.setAttribute(ONE_LINE, "");
      marked.push(element);
    }
  }
  return { boxes, ink, links, marked };
}

/** How far an element's box shadows reach below it (CSS px). */
function shadowBelow(style: CSSStyleDeclaration): number {
  if (style.boxShadow === "none") return 0;
  let reach = 0;
  // Computed as "<colour> <x> <y> <blur> <spread> [inset]", one per comma
  // outside a colour's brackets.
  for (const shadow of style.boxShadow.split(/,(?![^(]*\))/)) {
    if (shadow.includes("inset")) continue;
    const [, y = 0, blur = 0, spread = 0] = (shadow.match(/-?[\d.]+px/g) ?? []).map(parseFloat);
    reach = Math.max(reach, y + blur + spread);
  }
  return reach;
}

const TRANSPARENT = /^rgba\((?:[^,]+,){3}\s*0\)$|\/\s*0\)$/;

/** Whether an element shows anything of its own: an image, a background, a border or a shadow. */
function paints(element: Element, style: CSSStyleDeclaration): boolean {
  return (
    element instanceof HTMLImageElement ||
    element instanceof SVGSVGElement ||
    element instanceof HTMLCanvasElement ||
    element instanceof HTMLVideoElement ||
    style.backgroundImage !== "none" ||
    !TRANSPARENT.test(style.backgroundColor) ||
    [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].some((w) => parseFloat(w) > 0) ||
    shadowBelow(style) > 0
  );
}

/** A wrapping flex row whose items all share one row: each overlaps the one before it vertically. */
function inOneRow(element: Element) {
  const { display, flexWrap, flexDirection } = getComputedStyle(element);
  if (!display.endsWith("flex") || flexWrap === "nowrap" || flexDirection.startsWith("column")) return false;
  const items = Array.from(element.children)
    .filter((item) => !isLeftOut(item) && getComputedStyle(item).position !== "absolute")
    .map((item) => item.getBoundingClientRect());
  return items.length > 1 && items.every((item, i) => i === 0 || (item.top < items[i - 1].bottom && items[i - 1].top < item.bottom));
}

/**
 * Where each PDF page begins. A page ends at the lowest point in its bottom
 * half that doesn't cut through anything — a paragraph, an image, a card — and
 * a block kept together that would run over the edge starts the next page
 * instead, if it fits on one. Where the bottom half holds no such point (a run
 * of short FAQ answers, or a long itinerary day, each one a paragraph or a
 * heading still within reach of its text), the page ends between two lines
 * instead, after a heading's opening lines if it can, and through a line only
 * when one line or picture fills the whole half. The next page then begins
 * just above the first thing on it, and each break is settled into the gap it
 * falls in on the rendered capture (settleOnRender).
 */
function pageStarts(
  boxes: Box[],
  ink: Box[],
  total: number,
  pageHeight: number,
  settle: (at: number, lowest: number, highest: number) => number
): number[] {
  // Anything taller than this is cut wherever it falls: keeping it whole
  // would leave pages half empty.
  const solid = boxes.filter((box) => box.bottom - box.top < (box.keep ? pageHeight - PAGE_LEAD : pageHeight * 0.4));
  const loose = solid.filter((box) => !box.keep);
  const fits = (box: Box) => box.bottom - box.top < pageHeight - PAGE_LEAD;
  const linesAndHeadings = boxes.filter((box) => (box.atom || box.heading) && fits(box));
  const lines = linesAndHeadings.filter((box) => box.atom);
  const starts = [0];

  for (let top = 0; top + pageHeight < total; ) {
    const limit = top + pageHeight;
    const floor = top + pageHeight / 2;
    const lowestClearPoint = (around: Box[]) => {
      const nearby = around.filter((box) => box.bottom > floor && box.top < limit);
      return nearby
        .map((box) => box.bottom)
        .filter((y) => y <= limit)
        .sort((a, b) => b - a)
        .find((y) => !nearby.some((box) => box.top < y && y < box.bottom));
    };
    // Starting in the top half, a block kept together leaves no clear point
    // below its start, so the page ends there, however much room that leaves.
    const kept = solid.find((box) => box.keep && box.top > top && box.top < limit && box.bottom > limit);
    const cut =
      lowestClearPoint(solid) ??
      kept?.top ??
      lowestClearPoint(loose) ??
      lowestClearPoint(linesAndHeadings) ??
      lowestClearPoint(lines) ??
      limit;
    top = settle(startAfter(cut, ink), top + 1, limit);
    starts.push(top);
  }
  return starts;
}

/**
 * Where the page after a break at `cut` begins: just above the first thing
 * below it, so the page doesn't open on the blank space the break fell in —
 * unless something showing, such as a coloured panel, runs through the break.
 */
function startAfter(cut: number, ink: Box[]): number {
  let first = Infinity;
  for (const box of ink) {
    if (box.top < cut && cut < box.bottom) return cut;
    if (box.top >= cut) first = Math.min(first, box.top);
  }
  return first === Infinity ? cut : Math.max(cut, first - PAGE_LEAD);
}

/**
 * Moves a break to the nearest point within SETTLE px that nothing drawn
 * crosses, judged on the rendered capture itself. Breaks are chosen from
 * positions measured on the page, and the capture, laid out again inside the
 * SVG, can sit a pixel or two off them: enough for a break in the narrow gap
 * between two lines to shave the bottom off one. A point is clear when the
 * rendered rows just above and below it all match one another, which no line
 * of text, picture or rule allows. `lowest` and `highest` bound where the
 * break may go: the page it ends must still fit its sheet.
 */
function settleOnRender(image: HTMLImageElement, width: number, height: number) {
  const span = 2 * SETTLE + 4;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * PROBE_SCALE);
  canvas.height = span * PROBE_SCALE;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  return (at: number, lowest: number, highest: number): number => {
    const from = Math.max(0, Math.floor(at - SETTLE - 2));
    const to = Math.min(height, from + span);
    const rows = Math.round((to - from) * PROBE_SCALE);
    if (!context || rows < 4) return at;

    let data: Uint8ClampedArray;
    try {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, from, width, to - from, 0, 0, canvas.width, rows);
      data = context.getImageData(0, 0, canvas.width, rows).data;
    } catch {
      return at;
    }

    // still[r]: rendered row r matches the row above it.
    const rowLength = canvas.width * 4;
    const still = new Uint8Array(rows);
    for (let r = 1; r < rows; r++) {
      still[r] = 1;
      for (let i = r * rowLength, j = i - rowLength, end = i + rowLength; i < end; i += 4, j += 4) {
        if (Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]) > 24) {
          still[r] = 0;
          break;
        }
      }
    }
    const clear = (y: number) => {
      const r = Math.round((y - from) * PROBE_SCALE);
      return r >= 2 && r + 1 < rows && still[r - 1] === 1 && still[r] === 1 && still[r + 1] === 1;
    };

    if (clear(at)) return at;
    for (let d = 1 / PROBE_SCALE; d <= SETTLE; d += 1 / PROBE_SCALE) {
      if (at - d >= lowest && clear(at - d)) return at - d;
      if (at + d <= highest && clear(at + d)) return at + d;
    }
    return at;
  };
}

async function loadSvg(svg: SVGElement): Promise<HTMLImageElement> {
  // Control characters make the SVG fail to parse (the same clean-up
  // modern-screenshot applies to its own output).
  const markup = new XMLSerializer()
    .serializeToString(svg)
    .replace(/[\u0000-\u0008\v\f\u000E-\u001F\uD800-\uDFFF￾￿]/gu, "");
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  return image;
}
