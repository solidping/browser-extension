import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FIREFOX_DEFAULT, omniboxError, omniboxRows, omniboxUrl } from "../src/lib/omnibox.ts";
import type { Check } from "../src/lib/types.ts";

const DASHBOARD = "https://solidping.io/d/orgs/acme";

function check(uid: string, name: string, slug: string, host: string): Check {
  return {
    uid,
    name,
    slug,
    type: "ntp",
    enabled: true,
    period: "00:01:00",
    status: "up",
    config: { host },
    createdAt: "2026-12-01T00:00:00Z",
  };
}

const checks = [
  check("u1", "Backup NTP", "pool-backup", "backup.acme.com"),
  check("u2", "NTP <Pool> & co", "pool", "ntp.acme.com"),
];

describe("omniboxRows", () => {
  it("gives Firefox plain text, a fixed first row and every match", () => {
    assert.deepEqual(omniboxRows(checks, "ntp", DASHBOARD, true), {
      first: FIREFOX_DEFAULT,
      suggestions: [
        { content: "pool-backup", description: "Backup NTP · Up · backup.acme.com" },
        { content: "pool", description: "NTP <Pool> & co · Up · ntp.acme.com" },
      ],
    });
  });

  it("gives Chrome escaped markup, with the first match in the first row", () => {
    assert.deepEqual(omniboxRows(checks, "ntp", DASHBOARD, false), {
      first: "Open <match>Backup NTP</match> <dim>(Up)</dim>",
      suggestions: [
        {
          content: `${DASHBOARD}/checks/u2`,
          description: "NTP &lt;Pool&gt; &amp; co <dim>Up · ntp.acme.com</dim>",
        },
      ],
    });
  });

  it("escapes errors for Chrome only", () => {
    assert.equal(omniboxError("a < b", true), "SolidPing: a < b");
    assert.equal(omniboxError("a < b", false), "SolidPing: a &lt; b");
  });
});

describe("omniboxUrl", () => {
  it("opens the chosen suggestion, not the first check containing its slug", () => {
    assert.equal(omniboxUrl(checks, "pool", DASHBOARD), `${DASHBOARD}/checks/u2`);
    assert.equal(omniboxUrl(checks, `${DASHBOARD}/checks/u2`, DASHBOARD), `${DASHBOARD}/checks/u2`);
  });

  it("opens the first match, or the search page", () => {
    assert.equal(omniboxUrl(checks, "ntp", DASHBOARD), `${DASHBOARD}/checks/u1`);
    assert.equal(omniboxUrl(checks, "no match", DASHBOARD), `${DASHBOARD}/checks?q=no%20match`);
  });
});
