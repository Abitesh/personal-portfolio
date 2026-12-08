"""Launch the validated loopback asset service and the Day 3 Next.js review."""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import signal
import socket
import subprocess
import sys
import time
from urllib.error import URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
LOOPBACK = "127.0.0.1"
ASSET_PORT = 3310


def free(port: int) -> bool:
    try:
        with socket.socket() as probe:
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            probe.bind((LOOPBACK, port))
        return True
    except OSError:
        return False


def ready(process: subprocess.Popen, url: str, seconds: int, origin: str | None = None):
    deadline = time.monotonic() + seconds
    headers = {"Origin": origin} if origin else {}
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError(f"Startup exited ({process.returncode}) before {url} was ready.")
        try:
            with urlopen(Request(url, headers=headers), timeout=2) as response:
                if response.status == 200 and response.read():
                    return
        except (OSError, URLError):
            pass
        time.sleep(.25)
    raise RuntimeError(f"Timed out waiting for {url}.")


def stop(process: subprocess.Popen):
    # start_new_session gives each child its own process group, including Next workers.
    try:
        os.killpg(process.pid, signal.SIGTERM)
    except ProcessLookupError:
        pass
    try:
        process.wait(timeout=6)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        process.wait()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, choices=[3000, 3100, 3200], help="Use an allowed website port.")
    parser.add_argument("--no-open", action="store_true", help="Print the address without opening a browser.")
    args = parser.parse_args()
    web = ROOT / "web"
    next_cli = web / "node_modules/next/dist/bin/next"
    if not next_cli.is_file():
        parser.exit(1, "Install dependencies first with npm --prefix web ci.\n")
    if not free(ASSET_PORT):
        parser.exit(1, "Port 3310 is occupied. Stop the other asset service from its own terminal and retry.\n")
    ports = [args.port] if args.port else [3000, 3100, 3200]
    port = next((candidate for candidate in ports if free(candidate)), None)
    if port is None:
        parser.exit(1, "The selected website ports are occupied. Stop the relevant server from its own terminal and retry.\n")

    origin = f"http://{LOOPBACK}:{port}"
    running: list[subprocess.Popen] = []
    previous = signal.getsignal(signal.SIGTERM)

    def interrupt(_number, _frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, interrupt)
    try:
        asset = subprocess.Popen([sys.executable, str(ROOT / "tools/city/day3_preview.py")],
                                 cwd=ROOT, start_new_session=True)
        running.append(asset)
        ready(asset, f"http://{LOOPBACK}:{ASSET_PORT}/scene.json", 90, origin)
        env = {**os.environ, "NEXT_PUBLIC_DAY3_REVIEW": "1"}
        site = subprocess.Popen(["node", str(next_cli), "dev", "--hostname", LOOPBACK, "--port", str(port)],
                                cwd=web, env=env, start_new_session=True)
        running.append(site)
        ready(site, origin + "/", 120)
        print(f"Day 3 website ready at {origin}/. Press Ctrl+C to stop the preview.", flush=True)
        if not args.no_open:
            if sys.platform == "darwin":
                subprocess.run(["open", origin + "/"], check=False)
            else:
                import webbrowser
                webbrowser.open(origin + "/")
        while all(process.poll() is None for process in running):
            time.sleep(.4)
        raise RuntimeError("A preview process exited. See its output above.")
    except KeyboardInterrupt:
        return 0
    except (OSError, RuntimeError) as error:
        print(f"Day 3 preview stopped: {error}", file=sys.stderr)
        return 1
    finally:
        signal.signal(signal.SIGTERM, signal.SIG_IGN)
        for process in reversed(running):
            stop(process)
        signal.signal(signal.SIGTERM, previous)


if __name__ == "__main__":
    raise SystemExit(main())
