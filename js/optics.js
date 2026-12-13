// Civic Optics Protocol — deterministic audit calculations.
// Scores are editorial judgments. These signals are prompts for review, not certification.
export const CRITERIA = Object.freeze([
  { id: "legibility", name: "Legibility", weight: 0.2 },
  { id: "understandability", name: "Understandability", weight: 0.3 },
  { id: "navigability", name: "Navigability", weight: 0.2 },
  { id: "currency", name: "Currency", weight: 0.15 },
  { id: "actionability", name: "Actionability", weight: 0.15 },
]);
export const SCHEMA = "cop-audit/2";
const jargon = [
  "pursuant",
  "herein",
  "thereof",
  "therein",
  "affidavit",
  "statutory",
  "jurisdiction",
  "ordinance",
  "notwithstanding",
  "promulgated",
  "adjudicate",
  "thereunder",
];
const actions = [
  "apply",
  "submit",
  "register",
  "download",
  "print",
  "sign",
  "upload",
  "complete",
  "check",
  "find",
  "contact",
  "call",
  "email",
  "visit",
  "bring",
  "mail",
  "vote",
  "request",
  "return",
  "track",
];
const months =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const wordsIn = (s) => String(s || "").match(/[A-Za-z]+(?:['’][A-Za-z]+)?|\d+(?:[.,]\d+)*/g) || [];
const hits = (text, terms) =>
  terms.reduce((n, term) => n + (text.match(new RegExp("\\b" + term + "\\b", "gi")) || []).length, 0);
const clamp = (n) => Math.max(0, Math.min(10, Math.round(n)));

export function totalScore(scores) {
  if (!scores || typeof scores !== "object") throw new TypeError("Scores are required");
  let sum = 0;
  for (const c of CRITERIA) {
    const n = scores[c.id];
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 10) {
      throw new RangeError(c.name + " must be a finite number from 0 to 10");
    }
    sum += c.weight * n;
  }
  return Math.round(sum * 100) / 10; // score on a 0–100 scale, one decimal
}
export function band(score) {
  if (!Number.isFinite(score) || score < 0 || score > 100) throw new RangeError("Invalid score");
  return score >= 85
    ? "Excellent"
    : score >= 70
      ? "Strong"
      : score >= 55
        ? "Usable but flawed"
        : "Hard to use";
}
function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return 1;
  let n = (w.match(/[aeiouy]+/g) || []).length || 1;
  if (w.endsWith("e") && !w.endsWith("le")) n--;
  return Math.max(1, n);
}
function datesIn(text) {
  const full = new RegExp("\\b" + months + "\\s+\\d{1,2},?\\s+\\d{4}\\b", "gi");
  const numeric = /\b\d{1,2}[/-]\d{1,2}[/-]\d{4}\b/g;
  return Array.from(new Set([...(text.match(full) || []), ...(text.match(numeric) || [])])).slice(0, 30);
}
export function analyzeText(rawText, structure = null) {
  if (typeof rawText !== "string") throw new TypeError("Source text must be a string");
  const text = rawText.replace(/\r\n?/g, "\n").trim();
  if (text.length > 500000) throw new RangeError("Source exceeds the 500,000 character limit");
  const tokens = wordsIn(text),
    wordCount = tokens.length;
  if (wordCount < 10) throw new Error("Not enough readable text to analyze (minimum 10 words).");
  const sentences = Math.max(1, (text.match(/[.!?]+(?=\s|$)/g) || []).length);
  const averageSentence = wordCount / sentences;
  const readingEase =
    wordCount >= 80
      ? Math.round(
          (206.835 -
            1.015 * averageSentence -
            (84.6 * tokens.reduce((s, w) => s + syllables(w), 0)) / wordCount) *
            10,
        ) / 10
      : null;
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => wordsIn(p).length)
    .filter(Boolean);
  const longParagraphs = paragraphs.filter((n) => n > 120).length;
  const termCount = hits(text, jargon);
  const actionCount = hits(text, actions);
  const stepLanguage = /\b(step\s+[1-9]|how to|first,|next,|instructions|follow these steps)\b/i.test(text);
  const deadlineLanguage = /\b(deadline|due date|must be received|no later than|before \w+ \d+)\b/i.test(
    text,
  );
  const contactCount =
    (text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || []).length +
    (text.match(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g) || []).length;
  const htmlKnown = structure?.kind === "html";
  const headingCount = htmlKnown ? Math.max(0, Number(structure.headings) || 0) : null;
  const linkCount = htmlKnown ? Math.max(0, Number(structure.links) || 0) : null;
  const listCount = htmlKnown ? Math.max(0, Number(structure.listItems) || 0) : null;
  const buttonCount = htmlKnown ? Math.max(0, Number(structure.buttons) || 0) : null;
  const formCount = htmlKnown ? Math.max(0, Number(structure.forms) || 0) : null;
  const dates = datesIn(text);
  const metrics = {
    wordCount,
    readingEase,
    averageSentence: Math.round(averageSentence * 10) / 10,
    longParagraphs,
    jargonSignals: termCount,
    actionWords: actionCount,
    contactSignals: contactCount,
    dates,
    headingCount,
    linkCount,
    listCount,
    buttonCount,
    formCount,
    stepLanguage,
    deadlineLanguage,
  };
  const evidence = {};
  const scores = {};
  let legibility = 5;
  if (readingEase !== null)
    legibility +=
      readingEase >= 60 ? 2 : readingEase >= 45 ? 1 : readingEase < 25 ? -2 : readingEase < 35 ? -1 : 0;
  if (averageSentence > 24) legibility--;
  if (longParagraphs >= 2) legibility--;
  if (htmlKnown && headingCount >= 3) legibility++;
  if (htmlKnown && listCount >= 4) legibility++;
  scores.legibility = clamp(legibility);
  evidence.legibility = [
    wordCount + " words; average sentence " + metrics.averageSentence + " words",
    readingEase === null
      ? "Too little text for a useful reading-ease estimate"
      : "Approximate Flesch reading ease " + readingEase,
    longParagraphs + " paragraphs over 120 words",
    "Visual contrast, font size and mobile layout cannot be judged from pasted source",
  ];
  let understanding = 5;
  if (readingEase !== null)
    understanding +=
      readingEase >= 60 ? 2 : readingEase >= 45 ? 1 : readingEase < 25 ? -2 : readingEase < 35 ? -1 : 0;
  if (termCount >= 8) understanding -= 2;
  else if (termCount >= 3) understanding--;
  if (stepLanguage) understanding++;
  scores.understandability = clamp(understanding);
  evidence.understandability = [
    termCount + " occurrences of selected bureaucratic terms",
    stepLanguage ? "Instructional phrasing found" : "No familiar instructional phrase found",
    "This does not establish legal or factual clarity",
  ];
  if (htmlKnown) {
    let nav = 4;
    if (headingCount >= 3) nav += 2;
    else if (headingCount >= 1) nav++;
    if (linkCount >= 3) nav++;
    if (listCount >= 4) nav++;
    if (formCount + buttonCount >= 1) nav++;
    if (wordCount >= 1500 && headingCount < 3) nav--;
    scores.navigability = clamp(nav);
    evidence.navigability = [
      headingCount + " headings, " + linkCount + " links",
      listCount + " list items, " + formCount + " forms and " + buttonCount + " buttons",
      "Link destinations, keyboard access and mobile navigation require live inspection",
    ];
  } else {
    scores.navigability = null;
    evidence.navigability = [
      "Plain text does not preserve headings, links or site navigation",
      "Assign a score after inspecting the real page",
    ];
  }
  scores.currency = null;
  evidence.currency = [
    dates.length
      ? "Date strings found: " + dates.slice(0, 4).join("; ")
      : "No unambiguous dated text found",
    "A date on a page does not prove its instructions are current",
    "Verify applicable laws, deadlines, and office guidance independently",
  ];
  let actionability = 4;
  if (actionCount >= 5) actionability += 2;
  else if (actionCount >= 2) actionability++;
  if (contactCount) actionability++;
  if (stepLanguage) actionability++;
  if (deadlineLanguage) actionability++;
  if (htmlKnown && formCount + buttonCount) actionability++;
  scores.actionability = clamp(actionability);
  evidence.actionability = [
    actionCount + " occurrences of action words",
    contactCount + " email/telephone signals",
    deadlineLanguage ? "Deadline wording detected" : "No recognizable deadline phrase detected",
    "No validation that forms, contacts or instructions actually work",
  ];
  return { scores, metrics, evidence };
}
export function validateAudit(audit) {
  if (!audit || audit.schema !== SCHEMA || typeof audit !== "object")
    throw new Error("Unsupported audit format");
  if (typeof audit.page !== "string" || audit.page.length > 300) throw new Error("Invalid page name");
  if (typeof audit.url !== "string" || audit.url.length > 2000) throw new Error("Invalid URL");
  if (typeof audit.notes !== "string" || audit.notes.length > 20000) throw new Error("Invalid notes");
  if (!audit.scores || !audit.reviewed || typeof audit.reviewed !== "object")
    throw new Error("Missing review fields");
  for (const c of CRITERIA) {
    const v = audit.scores[c.id];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 10)
      throw new Error("Invalid " + c.name + " score");
    if (typeof audit.reviewed[c.id] !== "boolean") throw new Error("Invalid " + c.name + " review flag");
  }
  return audit;
}
