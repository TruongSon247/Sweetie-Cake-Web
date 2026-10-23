import { Page, expect } from "@playwright/test";

/**
 * Short, explicitly justified allowlist of harmless errors in headless testing:
 * 1. Favicon 404: The Next.js test server may not serve a /favicon.ico file.
 * 2. Font / prefetch abort: Occurs when navigating before background font finishes loading.
 */
const IGNORED_PATTERNS = [
  {
    pattern: /favicon\.ico/i,
    reason: "Benign: Missing favicon icon in headless test runner",
  },
  {
    pattern: /net::ERR_ABORTED/i,
    reason: "Benign: Non-critical font or image fetch aborted during rapid page navigation",
  },
];

export function attachConsoleGuard(page: Page): () => void {
  const capturedErrors: string[] = [];

  // 1. Capture uncaught page exceptions (window.onerror) without throwing immediately inside the event listener
  page.on("pageerror", (err) => {
    const errorMsg = `[PageError] ${err.message || String(err)}`;
    const isIgnored = IGNORED_PATTERNS.some((item) => item.pattern.test(errorMsg));
    if (!isIgnored) {
      capturedErrors.push(errorMsg);
    }
  });

  // 2. Capture console.error messages without throwing immediately inside the event listener
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      const isIgnored = IGNORED_PATTERNS.some((item) => item.pattern.test(text));
      if (!isIgnored) {
        capturedErrors.push(`[ConsoleError] ${text}`);
      }
    }
  });

  // Return an assertion callback to be invoked at the end of the test
  return () => {
    expect(
      capturedErrors,
      `Test failed due to unexpected browser console/page errors:\n${capturedErrors.join("\n")}`
    ).toHaveLength(0);
  };
}
