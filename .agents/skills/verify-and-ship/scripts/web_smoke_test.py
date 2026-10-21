"""Playwright web app test: recon, then act.

Run:  SERVER_CMD="npm run dev" PORT=5173 python3 web_smoke_test.py
Omit SERVER_CMD if the server is already running. Set BASE_URL if the URL differs from http://localhost:PORT.
"""
import os
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

PORT = int(os.environ.get("PORT", "5173"))
BASE_URL = os.environ.get("BASE_URL", f"http://localhost:{PORT}")
SERVER_CMD = os.environ.get("SERVER_CMD", "")
SHOTS = Path("screenshots")
VIEWPORTS = {"phone": (375, 800), "desktop": (1280, 800)}


def wait_for_port(port, timeout=60):
    end = time.time() + timeout
    while time.time() < end:
        try:
            with socket.create_connection(("localhost", port), timeout=1):
                return
        except OSError:
            time.sleep(0.5)
    raise TimeoutError(f"Server did not open port {port} within {timeout}s")


def recon(page, name):
    """Recon step: screenshot and list elements from the rendered state."""
    page.wait_for_load_state("networkidle")
    page.screenshot(path=str(SHOTS / f"{name}.png"), full_page=True)
    print(f"[{name}] buttons:", [b.inner_text().strip() for b in page.get_by_role("button").all()])
    print(f"[{name}] links:", len(page.get_by_role("link").all()),
          "| inputs:", len(page.get_by_role("textbox").all()))


def scenario(page):
    """Sample scenario - REPLACE with the project's real flow (labels like "Sign in" must match its real UI). Use durable selectors and expect()."""
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("status")).to_have_text("Please enter your email")
    page.get_by_label("Email").fill("an@example.com")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("status")).to_have_text("Hello an@example.com")


def main():
    SHOTS.mkdir(exist_ok=True)
    server = None
    if SERVER_CMD:
        server = subprocess.Popen(SERVER_CMD, shell=True, start_new_session=True)
    errors = []
    try:
        wait_for_port(PORT)
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            try:
                for name, (w, h) in VIEWPORTS.items():
                    page = browser.new_page(viewport={"width": w, "height": h})
                    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda e: errors.append(str(e)))
                    page.goto(BASE_URL)
                    recon(page, name)
                    scenario(page)
                    page.close()
            finally:
                browser.close()
    finally:
        if server:
            if hasattr(os, "killpg"):
                os.killpg(server.pid, signal.SIGTERM)
            else:  # Windows
                subprocess.run(["taskkill", "/T", "/F", "/PID", str(server.pid)])
            server.wait()
    if errors:
        print("BROWSER ERRORS:", errors)
        sys.exit(1)
    print("PASS: scenario finished, no browser errors")


if __name__ == "__main__":
    main()
