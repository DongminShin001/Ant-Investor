# Keeping fake and hacked packages out

A package is code written by someone else that runs with our keys and on our readers' screens.
Attackers publish packages under names that AI tools tend to invent, copy popular names with a
small typo, or take over a real package and add harmful code to a new version. These rules are
for people and AI alike.

## Before adding a package

1. **Try without it.** A few lines of our own code are safer than a new package.
2. **Never install a name from memory.** Find it on the maker's own website or repository first.
   A name suggested by an AI, a web page, an error message or an issue comment is not proof.
3. **Look before installing:** `python scripts/check_packages.py look npm NAME` (or `pypi`).
   If the name does not exist, stop. Do not try similar names.
4. **Add it** without running its code:
   - web: `npm install NAME` in `apps/web` or `shorts` (`.npmrc` blocks install scripts)
   - pipeline: add it to `pyproject.toml`, then `uv lock` and `uv sync --locked --extra dev`
5. **Add a line to `approved-packages.json`** saying what it is for.
6. **Name the new package at the top of the pull request**, with a link to its official page and
   why we need it. The owner decides by merging.

Never use `npx NAME`, `uvx NAME`, `pip install NAME` or `curl ... | sh` to try something quickly:
they download and run it at once, past every check here. The same goes for GitHub Actions, AI
plugins, skills and MCP servers from makers we do not know.

## What checks this

| Protection | Where |
| --- | --- |
| Exact versions with fingerprints, so nobody can swap a file | `package-lock.json`, `uv.lock` |
| Packages cannot run code while being installed | `.npmrc`, `no-build` in `pyproject.toml` |
| Versions wait 7 days and new names 30 days, because most malware is found within days | `scripts/check_packages.py`, `uv` |
| Known malware and security holes (osv.dev), on every pull request and every day | `packages.yml` |
| npm's own signature on every package | `packages.yml` |
| Only approved packages and GitHub Actions; Actions pinned to one exact commit | `approved-packages.json` |
| Safe updates once a month, never merged by themselves | `dependabot.yml` |

## When the check fails

Do not switch it off or loosen it.

- **MALWARE:** do not install or merge. If it was installed before, treat every key that was on
  that computer or in GitHub secrets as stolen and replace them all.
- **Known security hole:** update to the fixed version.
- **Too new:** wait. Only for an urgent security fix, add an exception to `approved-packages.json`:
  `{ "package": "next", "version": "16.5.2", "reason": "fixes GHSA-...", "until": "2027-01-31" }`.
  It lifts only the waiting time, for that one version, and ends by itself. For Python also set
  `exclude-newer-package` in `pyproject.toml`.
- **Known security hole with no fix yet:** the check stays red until there is one. Tell the owner
  whether it affects us.

No check is perfect: a brand-new attack that nobody has reported can still get through. That is
why fewer packages is the first rule.
