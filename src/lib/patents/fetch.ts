import "server-only";

// Automated fetch-by-number is backed by Google Patents' public,
// server-rendered patent pages (patents.google.com/patent/{number}/en),
// parsed for the structured itemprop sections it already ships in plain
// HTML (no JS execution needed — verified against a live fetch during
// implementation). This is a deliberate substitute for PatentsView/USPTO
// ODP: both require a registered API key (ODP additionally requires
// ID.me identity verification), and PatentsView's claims-text endpoint is
// currently beta-limited to 2023 filings only — neither works for
// arbitrary patent numbers today. Scraping a public page is inherently
// more fragile than a documented API (Google can change markup, and this
// should be revisited if usage grows past MVP scale) — every caller must
// treat a null result as "ask the user to paste the text instead," never
// as an error to surface as a fetch bug.
export interface FetchedPatent {
  patentNumber: string;
  title: string | null;
  claimsText: string;
  descriptionText: string | null;
  assignee: string | null;
  rawMetadata: Record<string, unknown>;
}

// Accepts common user input shapes ("6,285,999", "US 6,285,999 B1",
// "6285999") and normalizes toward Google Patents' expected slug. Best
// effort only — Google Patents itself tolerates a fair amount of format
// variance and redirects to the canonical kind-coded number.
export function normalizePatentNumber(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[,\s]/g, "");
  if (/^US/.test(cleaned)) return cleaned;
  if (/^\d/.test(cleaned)) return `US${cleaned}`;
  return cleaned;
}

function stripHtml(fragment: string): string {
  return fragment
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<div class="claim-text">/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|section)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}

function extractSection(html: string, itemprop: string): string | null {
  const sectionStart = html.indexOf(`itemprop="${itemprop}"`);
  if (sectionStart === -1) return null;
  const sectionTagStart = html.lastIndexOf("<section", sectionStart);
  if (sectionTagStart === -1) return null;
  const sectionTagEnd = html.indexOf(">", sectionStart);
  const closeTag = "</section>";
  const closeIndex = html.indexOf(closeTag, sectionTagEnd);
  if (closeIndex === -1) return null;
  return html.slice(sectionTagEnd + 1, closeIndex);
}

function extractTitle(html: string): string | null {
  const meta = html.match(/<meta name="DC\.title" content="([^"]*)"/i);
  if (meta?.[1]) return stripHtml(meta[1]).trim();
  return null;
}

function extractAssignee(html: string): string | null {
  const match = html.match(/itemprop="assigneeCurrent"[^>]*>([^<]*)</i);
  return match?.[1]?.trim() || null;
}

// Returns null (never throws for a "not found"/parse-failure case) so
// every caller's fallback path is the same: ask the user to paste the
// text. Network/HTTP errors are the one case worth surfacing distinctly,
// since they usually mean "try again," not "this patent doesn't exist."
export async function fetchPatentFromGooglePatents(rawPatentNumber: string): Promise<FetchedPatent | null> {
  const patentNumber = normalizePatentNumber(rawPatentNumber);
  const url = `https://patents.google.com/patent/${encodeURIComponent(patentNumber)}/en`;

  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    },
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Google Patents fetch failed with status ${response.status}`);
  }

  const html = await response.text();

  const claimsSection = extractSection(html, "claims");
  if (!claimsSection) return null; // couldn't find claims — treat as "not found," fall back to paste

  const claimsText = stripHtml(claimsSection);
  if (!claimsText) return null;

  const descriptionSection = extractSection(html, "description");
  const descriptionText = descriptionSection ? stripHtml(descriptionSection) : null;

  return {
    patentNumber,
    title: extractTitle(html),
    claimsText,
    descriptionText,
    assignee: extractAssignee(html),
    rawMetadata: { sourceUrl: url },
  };
}
