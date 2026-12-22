// What the "sp" omnibox keyword shows and opens. Chrome parses descriptions as XML
// (<match>, <dim>), Firefox prints them as they are.

import { checkTarget, displayStatus, searchChecks, statusLabel } from "./format.ts";
import type { Check } from "./types.ts";

const MAX_MATCHES = 8;

/**
 * Firefox draws the first row before the extension has answered, so a description that depends on
 * the typed text is always one keystroke late: it stays the same there.
 */
export const FIREFOX_DEFAULT = "Open the first matching check";

export interface OmniboxRows {
  /** Description of the first row, the one Enter opens. */
  first: string;
  suggestions: { content: string; description: string }[];
}

export function omniboxRows(checks: Check[], text: string, dashboardUrl: string, firefox: boolean): OmniboxRows {
  const matches = searchChecks(checks, text).slice(0, MAX_MATCHES);
  if (firefox) {
    return {
      first: FIREFOX_DEFAULT,
      // Firefox also shows the content, next to the description: a slug is shorter than a URL.
      suggestions: matches.map((check) => ({
        content: check.slug || check.uid,
        description: [check.name, statusLabel(displayStatus(check)), checkTarget(check)].filter(Boolean).join(" · "),
      })),
    };
  }
  return {
    first: matches.length
      ? `Open <match>${xml(matches[0].name)}</match> <dim>(${xml(statusLabel(displayStatus(matches[0])))})</dim>`
      : `No check matches <match>${xml(text)}</match>: search in SolidPing`,
    suggestions: matches.slice(1).map((check) => ({
      content: `${dashboardUrl}/checks/${check.uid}`,
      description: `${xml(check.name)} <dim>${xml(statusLabel(displayStatus(check)))} · ${xml(checkTarget(check))}</dim>`,
    })),
  };
}

export function omniboxError(message: string, firefox: boolean): string {
  return `SolidPing: ${firefox ? message : xml(message)}`;
}

/** The page to open for the typed text or the content of the chosen suggestion. */
export function omniboxUrl(checks: Check[], text: string, dashboardUrl: string): string {
  if (text.startsWith(`${dashboardUrl}/`)) return text;
  const key = text.trim();
  const check = checks.find((c) => key && (c.slug === key || c.uid === key)) ?? searchChecks(checks, text)[0];
  return check ? `${dashboardUrl}/checks/${check.uid}` : `${dashboardUrl}/checks?q=${encodeURIComponent(text)}`;
}

function xml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
