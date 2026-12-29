"""Checks every package the project installs. Rules and what to do: docs/PACKAGES.md

    python scripts/check_packages.py                  check the whole project
    python scripts/check_packages.py look npm NAME    facts about a package BEFORE installing it
    python scripts/check_packages.py look pypi NAME

It never installs or runs a package. Standard library only, so the guard itself needs no packages.
"""

import json
import re
import sys
import tomllib
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
NPM_PROJECTS = ["apps/web", "shorts"]
MIN_VERSION_DAYS = 7  # most malicious releases are found and removed within days
MIN_PACKAGE_DAYS = 30  # names invented by AI and then registered by attackers are brand new
INSTALL_SCRIPTS = ("preinstall", "install", "postinstall")
UNSAFE_INSTALLS = {
    r"\bnpm (install|i|add|update)\b": "use `npm ci`, which installs only what the lock file says",
    r"\bnpx (?!--no )": "use `npx --no`, which runs only what is already installed",
    r"\b(pnpm|yarn|bun) ": "this project uses npm only",
    r"\bpip3? install\b": "use `uv sync --locked`",
    r"\b(uvx|pipx|uv tool|uv pip|uv add)\b": "use `uv sync --locked`",
    r"(curl|wget)\b[^\n]*\|\s*(sudo )?(ba|z)?sh\b": "never run a script straight from the internet",
}

Json = Any


def fetch(url: str, body: Json = None) -> Json:
    data = None if body is None else json.dumps(body).encode()
    request = urllib.request.Request(url, data, {"Content-Type": "application/json"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code < 500 or attempt == 2:
                raise
        except (urllib.error.URLError, TimeoutError):
            if attempt == 2:
                raise
    raise AssertionError("unreachable")


def days_old(when: str) -> float:
    return (datetime.now(UTC) - datetime.fromisoformat(when)).total_seconds() / 86400


# --- Rules that only read our own files ---


def npm_lock_problems(lock: Json) -> list[str]:
    """A changed lock file can point a trusted name at someone else's download."""
    problems = []
    for path, info in lock["packages"].items():
        if not path:
            continue
        name = path.split("node_modules/")[-1]
        expected = f"https://registry.npmjs.org/{name}/-/"
        if not info.get("resolved", "").startswith(expected):
            problems.append(f"{name}: not downloaded from its own page on the npm registry")
        if not info.get("integrity"):
            problems.append(f"{name}: has no fingerprint, so a swapped file would go unnoticed")
        if info.get("hasInstallScript"):
            problems.append(f"{name}: wants to run its own code while being installed")
    return problems


def uv_lock_problems(lock: Json) -> list[str]:
    problems = []
    for package in lock["package"]:
        if package["source"] == {"virtual": "."}:
            continue
        if package["source"] != {"registry": "https://pypi.org/simple"}:
            problems.append(f"{package['name']}: does not come from PyPI")
        wheels = package.get("wheels", [])
        if not wheels:
            problems.append(
                f"{package['name']}: has no ready-made file, so installing runs its code"
            )
        for wheel in wheels:
            if not wheel["url"].startswith("https://files.pythonhosted.org/"):
                problems.append(f"{package['name']}: a file is not downloaded from PyPI")
            if not wheel.get("hash", "").startswith("sha256:"):
                problems.append(f"{package['name']}: a file has no fingerprint")
    return problems


def workflow_problems(text: str, approved: Json) -> list[str]:
    problems = []
    for line in text.splitlines():
        code = line.split(" #")[0]
        if code.lstrip().startswith("#"):
            continue
        if used := re.search(r"\buses:\s*[\"']?([^\s\"']+)", code):
            name, _, version = used[1].partition("@")
            if name.startswith("./"):
                continue
            if name not in approved:
                problems.append(f"{name}: this GitHub Action is not in approved-packages.json")
            if not re.fullmatch(r"[0-9a-f]{40}", version):
                problems.append(f"{name}: pin the full commit id, because a tag can be moved")
        for pattern, advice in UNSAFE_INSTALLS.items():
            if re.search(pattern, code):
                problems.append(f"`{code.strip()}`: {advice}")
    return problems


def direct_npm(manifest: Json) -> dict[str, str]:
    groups = ("dependencies", "devDependencies", "optionalDependencies")
    return {name: spec for group in groups for name, spec in manifest.get(group, {}).items()}


def direct_pypi(project: Json) -> set[str]:
    tables = [project["project"].get("dependencies", [])]
    tables += project["project"].get("optional-dependencies", {}).values()
    tables += project.get("dependency-groups", {}).values()
    names = [re.match(r"[A-Za-z0-9._-]+", item) for table in tables for item in table]
    return {re.sub(r"[-_.]+", "-", found[0]).lower() for found in names if found}


def active_exceptions(entries: Json, today: date) -> tuple[set[tuple[str, str]], list[str]]:
    """An exception names one version, says why, and ends by itself."""
    active, problems = set(), []
    for entry in entries:
        if missing := {"package", "version", "reason", "until"} - entry.keys():
            problems.append(f"exception {entry}: missing {', '.join(sorted(missing))}")
        elif date.fromisoformat(entry["until"]) < today:
            problems.append(
                f"{entry['package']}: its exception ended on {entry['until']}, remove it"
            )
        else:
            active.add((entry["package"], entry["version"]))
    return active, problems


# --- Rules that ask the registries ---


def age_problems(name: str, version_days: float, package_days: float) -> list[str]:
    problems = []
    if version_days < MIN_VERSION_DAYS:
        problems.append(f"{name}: this version is {version_days:.0f} days old, wait until it is 7")
    if package_days < MIN_PACKAGE_DAYS:
        problems.append(f"{name}: the package first appeared {package_days:.0f} days ago, too new")
    return problems


def npm_registry(name: str) -> Json:
    return fetch("https://registry.npmjs.org/" + urllib.parse.quote(name, safe="@"))


def npm_problems(item: tuple[str, str, str]) -> list[str]:
    name, version, integrity = item
    info = npm_registry(name)
    if version not in info["versions"]:
        return [f"{name} {version}: was removed from npm, which often means it was malicious"]
    problems = age_problems(
        name, days_old(info["time"][version]), days_old(info["time"]["created"])
    )
    if info["versions"][version]["dist"].get("integrity") != integrity:
        problems.append(f"{name} {version}: our fingerprint differs from the npm registry's")
    if any(key in info["versions"][version].get("scripts", {}) for key in INSTALL_SCRIPTS):
        problems.append(f"{name}: wants to run its own code while being installed")
    return problems


def pypi_problems(item: tuple[str, str, frozenset[str]]) -> list[str]:
    name, version, hashes = item
    releases = fetch(f"https://pypi.org/pypi/{name}/json")["releases"]
    files = releases.get(version)
    if not files:
        return [f"{name} {version}: was removed from PyPI, which often means it was malicious"]
    uploads = [f["upload_time_iso_8601"] for r in releases.values() for f in r]
    # The newest file counts: an attacker can add a file to an old version.
    problems = age_problems(
        name,
        days_old(max(f["upload_time_iso_8601"] for f in files)),
        days_old(min(uploads)),
    )
    if not hashes <= {f"sha256:{f['digests']['sha256']}" for f in files}:
        problems.append(f"{name} {version}: our fingerprint differs from PyPI's")
    if any(f["yanked"] for f in files):
        problems.append(f"{name} {version}: was withdrawn by its makers")
    return problems


def known_bad(packages: list[tuple[str, str, str]]) -> list[str]:
    """Asks osv.dev, which lists security holes and the packages reported as malware (MAL-...)."""
    problems = []
    for start in range(0, len(packages), 500):
        part = packages[start : start + 500]
        queries = [
            {"package": {"ecosystem": eco, "name": name}, "version": version}
            for eco, name, version in part
        ]
        results = fetch("https://api.osv.dev/v1/querybatch", {"queries": queries})["results"]
        if len(results) != len(part):
            raise RuntimeError("osv.dev did not answer for every package")
        for (_, name, version), result in zip(part, results, strict=True):
            for found in result.get("vulns", []):
                kind = "MALWARE" if found["id"].startswith("MAL-") else "known security hole"
                link = f"https://osv.dev/vulnerability/{found['id']}"
                problems.append(f"{name} {version}: {kind}, {link}")
    return problems


def check() -> int:
    approved = json.loads((ROOT / "approved-packages.json").read_text())
    allowed, problems = active_exceptions(approved["exceptions"], datetime.now(UTC).date())
    npm: set[tuple[str, str, str]] = set()
    used_npm: set[str] = set()
    for folder in NPM_PROJECTS:
        lock = json.loads((ROOT / folder / "package-lock.json").read_text())
        problems += npm_lock_problems(lock)
        direct = direct_npm(json.loads((ROOT / folder / "package.json").read_text()))
        used_npm |= direct.keys()
        for path, info in lock["packages"].items():
            if path:
                name = path.split("node_modules/")[-1]
                npm.add((name, info["version"], info.get("integrity", "")))

    uv_lock = tomllib.loads((ROOT / "pipeline/uv.lock").read_text())
    problems += uv_lock_problems(uv_lock)
    pypi = {
        (p["name"], p["version"], frozenset(w.get("hash", "") for w in p.get("wheels", [])))
        for p in uv_lock["package"]
        if p["source"] != {"virtual": "."}
    }
    used_pypi = direct_pypi(tomllib.loads((ROOT / "pipeline/pyproject.toml").read_text()))

    for kind, used in (("npm", used_npm), ("pypi", used_pypi)):
        problems += [
            f"{n}: not in approved-packages.json" for n in sorted(used - approved[kind].keys())
        ]
        problems += [
            f"{n}: approved but no longer used, remove it"
            for n in sorted(approved[kind].keys() - used)
        ]
    for workflow in sorted((ROOT / ".github/workflows").glob("*.y*ml")):
        found = workflow_problems(workflow.read_text(), approved["actions"])
        problems += [f"{workflow.name}: {problem}" for problem in found]

    # Folders the lists above do not know about would otherwise go unchecked.
    known = {ROOT / folder / "package.json" for folder in NPM_PROJECTS}
    known.add(ROOT / "pipeline/pyproject.toml")
    skip = {"node_modules", ".venv", ".next", ".git"}
    for pattern in ("package.json", "pyproject.toml", "requirements*.txt"):
        for file in ROOT.rglob(pattern):
            if file not in known and not skip & set(file.parts):
                problems.append(
                    f"{file.relative_to(ROOT)}: not covered by scripts/check_packages.py"
                )

    every = [("npm", n, v) for n, v, _ in sorted(npm)] + [
        ("PyPI", n, v) for n, v, _ in sorted(pypi, key=lambda p: p[0])
    ]
    with ThreadPoolExecutor(12) as pool:
        for answers, items in (
            (pool.map(npm_problems, npm), npm),
            (pool.map(pypi_problems, pypi), pypi),
        ):
            for item, found in zip(items, answers, strict=True):
                # An exception only lifts the waiting time, never anything else.
                waiting = (item[0], item[1]) in allowed
                problems += [p for p in found if not (waiting and "days old, wait" in p)]
    try:
        problems += known_bad(every)
    except OSError as error:
        problems.append(f"osv.dev could not be asked for known malware and security holes: {error}")

    for problem in sorted(set(problems)):
        print(f"PROBLEM  {problem}")
    print(
        f"Checked {len(npm)} npm and {len(pypi)} Python packages: {len(set(problems))} problem(s)."
    )
    return 1 if problems else 0


def look(kind: str, name: str) -> int:
    try:
        if kind == "npm":
            info = npm_registry(name)
            version = info["dist-tags"]["latest"]
            latest = info["versions"][version]
            created, released = info["time"]["created"], info["time"][version]
            makers = ", ".join(m["name"] for m in info.get("maintainers", []))
            repo = latest.get("repository") or {}
            home = repo.get("url") if isinstance(repo, dict) else repo
            scripts = [s for s in INSTALL_SCRIPTS if s in latest.get("scripts", {})]
        else:
            info = fetch(f"https://pypi.org/pypi/{name}/json")
            version = info["info"]["version"]
            uploads = [f["upload_time_iso_8601"] for r in info["releases"].values() for f in r]
            created, released = min(uploads), info["urls"][0]["upload_time_iso_8601"]
            makers = info["info"].get("author") or info["info"].get("author_email") or ""
            home = json.dumps(info["info"].get("project_urls") or {})
            wheel = any(f["packagetype"] == "bdist_wheel" for f in info["urls"])
            scripts = [] if wheel else ["no ready-made file"]
    except urllib.error.HTTPError as error:
        if error.code != 404:
            raise
        print(
            f"STOP: {name} does not exist on {kind}. The name may be made up. Do not guess another."
        )
        return 1
    problems = age_problems(name, days_old(released), days_old(created))
    print(f"{name} {version}, {released[:10]}; package since {created[:10]}")
    print(f"Makers: {makers}\nSource code: {home or 'NOT GIVEN'}")
    print(f"Runs code when installed: {', '.join(scripts) or 'no'}")
    for problem in problems:
        print(f"PROBLEM  {problem}")
    print(
        "Now open the maker's own website or repository and check that it names this exact package."
    )
    return 1 if problems or scripts else 0


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "look" and sys.argv[2] in ("npm", "pypi"):
        sys.exit(look(sys.argv[2], sys.argv[3]))
    if len(sys.argv) != 1:
        sys.exit(__doc__)
    sys.exit(check())
