# Working on the Digimon World: Digidestined website

A guide for AI coding agents (Claude Code, OpenAI Codex / ChatGPT, and others) asked to change the project website,
https://dr-dark92.github.io/DW1-DigiDestined/, or to publish a release of the game. Read all of it before editing
anything.

Every assistant follows this one process, whichever wrote the last change. This file is the only copy: Codex and
ChatGPT read `AGENTS.md`, and Claude Code reads the `CLAUDE.md` beside it, which only points here. When the process
changes, change this file, not a `CLAUDE.md`.

## 1. Read this first: this repository is generated

The public repository **`Dr-Dark92/DW1-DigiDestined`** holds only the *built* website (branch `gh-pages`, which
GitHub Pages serves) and the game's *releases* (the Windows installer and the Android app). Nothing here is written by
hand:

- Every publish replaces the whole `gh-pages` branch with a single fresh commit (`force_orphan`). **Any file you
  edit or add here is deleted by the next publish.** This guide itself is copied in by the build, from
  `site/AGENTS.md` in the source repository.
- The source is the private repository **`Dr-Dark92/DW-Native-Coop-vanilla`**, branch **`digi-guild`**, folder
  **`site/`**. Make every website change there.

If you only have this public repository, do not edit its files: tell the user that the change belongs in the source
repository's `site/` folder, and what you would change there.

### Before you start

More than one assistant works on this project, so never assume your last session was the latest work:

1. In the source repository, run `git fetch`, then `git status -sb` and `git log --oneline -10 origin/digi-guild`.
   If the branch is behind, update it before editing (`git pull --ff-only`). If it can't fast-forward, ask the user.
2. Leave changes you didn't make alone: they may be another assistant's unfinished work.
3. Read the code you are about to change as it is now, even if you wrote it.

## 2. The owner's rules

These are the project owner's standing rules. They are not optional.

- **Commit** only when the user says "Commit it" or "Commit and push". **Push** only on "Push it" or "Commit and
  push". Pushing `digi-guild` publishes the site to the world within a minute, so a push is a public act.
- **Never merge to `main`** unless asked. Website work is committed on `digi-guild`.
- **Ask before deciding.** Wording that makes a promise ("Android is coming", dates, features), anything about
  which Digimon, maps, stats or techniques the game has, and any new page or section are the user's decisions.
  Propose, then build what they choose.
- **Commit only the site's files.** The `digi-guild` working copy often has other uncommitted work (game code,
  tools, notes) that is not yours. Stage files by name (`git add site/build_site.py`), never `git add -A` or
  `git commit -a`.
- **Commit messages:** a short plain-English summary line, then a body saying what changed and why. They are
  published (see section 6), so write them for players to read.
- **Nothing from the disc goes on the site.** No models, textures, map pictures, sounds, music, text dumps or other
  game files. The one exception is the port's own chart icons for its new partners (`zones/chart-icons/`, the
  owner's choice). The game runs from the player's own disc and the site must keep it that way.
- **Nothing private goes on the site:** no local paths, user names, e-mail addresses, tokens, keys, or links into
  the private repository. The site is public.

## 3. How the site is made

`site/build_site.py` builds static pages from the repository's own data and the public repository's release list. It
uses only Python's standard library.

| Page | File | Made from |
|---|---|---|
| Home | `index.html` | counts from the data below, the latest releases (read live from GitHub in the browser), the six newest commits |
| Features | `features.html` | `README.md`: the table under `## What it adds` and the section `## What it doesn't do yet` |
| Partners | `partners.html` | `site/data/evolutions.json` (routes, requirements) and `docs/task-master/catalog.json` (names, types, elements); icons from `zones/chart-icons/<id>.png` |
| Digi-Guild | `guild.html` | `docs/task-master/quests.csv`, `mastery.csv`, `card-drops.csv` (quests whose `design_status` starts with "Disabled" are left out) |
| Install | `install.html` | `site/content/install.md` (Windows), `android.md` (Android), `faq.md`, and the public repository's releases (read live) |
| Changes | `changes.html` | published release versions and notes, new partners, and the development log of `digi-guild` |

Other files in `site/`:

- `config.json`: title, tagline, public repository name, site and issues URLs, which branch's log the Changes page
  reads (`changelog_branch`) and how many commits (`changelog_limit`, 120).
- `goatcounter`, also in `config.json`: the GoatCounter site code that counts visitors ("" turns it off). With a
  code, every page loads GoatCounter's script (no cookies) and Home gets a "visitors" tile read from the code's public
  total. The "downloads" tile needs no setup: `site.js` adds up GitHub's download counts of every release, Windows
  and Android together.
- `assets/site.css`: all styling. Colours are CSS variables at the top (`--bg`, `--panel`, `--line`, `--text`,
  `--dim`, `--lcd` green, `--amber`, `--vaccine`, `--virus`, `--data`). Reuse the existing classes: `panel`,
  `prose`, `note` (amber side bar), `dim`, `chip` / `chips`, `stage-group`, `split` (two columns), `page-head`,
  `lead`, `stat`.
- `assets/site.js`: the interactive parts (`DW.release`, `DW.featureFilter`, `DW.changeFilter`, `DW.partners`,
  `DW.guild`). The Partners and Digi-Guild pages draw themselves from `data/partners.json` and `data/guild.json`,
  which the build writes.
- `README.md`: the maintainer's notes for the site.
- `AGENTS.md`: this guide. The build copies it to the public repository as `AGENTS.md`, plus a `CLAUDE.md` that
  points here. So this file is **public**: the rules of section 2 about private things apply to it too.
- `CLAUDE.md`: loads this guide in Claude Code. It stays in the source repository; the build writes its own.

### The Markdown the content files support

`site/content/*.md` and the README sections go through a small converter in `build_site.py`, not a full Markdown
library. It supports `#` to `####` headings, paragraphs, `-` / `*` bullet lists, `1.` numbered lists (continuation
lines indented two spaces), fenced code blocks, `**bold**`, `*italic*`, `` `code` `` and `[text](https://...)`
links. It does **not** support tables, images, block quotes, nested lists or raw HTML. Links that are not
`http(s)://` keep only their text, so links into the private repository vanish on purpose.

## 4. Build and preview

From the source repository's root:

```bash
python site/build_site.py --out _site
python -m http.server 8765 --directory _site
```

Open http://localhost:8765 and look at every page you changed. The build prints one line, e.g.
`site: 6 pages, 32 features, 110 partners, 174 contracts, 120 changes -> .../_site`. Any other output is an error.

- Opening the `.html` files straight from disk (`file://`) leaves the release boxes and the interactive pages
  empty: use the local server.
- On Windows, stop the preview server before rebuilding. While it runs, it holds `_site` open and the build fails
  with `PermissionError: [WinError 32]`.
- The build reads the public GitHub Releases API for Changes. Home and Install fetch releases separately
  in the browser. The builder makes up to five attempts. Ordinary failures use waits of 2, 4, 8 and 16
  seconds. Those waits total 30 seconds. Five 20-second network timeouts on a single page take about
  130 seconds including the waits. Pagination and throttling can add time.
- The site job uses its own `GITHUB_TOKEN`. Authentication failures can fall back to anonymous requests.
  For HTTP 429 and rate-limited 403 responses, keep the same credentials and honor `Retry-After` and
  the reset time for an exhausted quota. Without usable timing, waits start at one minute and double.
  If a rate-limit wait would pass seven minutes from the start of the lookup, the builder stops instead
  of retrying early. Wait for the indicated delay, then rerun the site job. The workflow allows ten minutes.
- `_site/` is build output. Never commit it.

## 5. Publishing

`.github/workflows/site.yml` ("Publish site") runs on every push to `digi-guild` that touches one of: `site/**`,
`README.md`, `docs/task-master/quests.csv`, `mastery.csv`, `card-drops.csv`, `catalog.json`,
`zones/chart-icons/**`, or the workflow itself. It builds the site and pushes `_site` to `gh-pages` here, using the
deploy key secret `SITE_DEPLOY_KEY`. It can also be started by hand (`workflow_dispatch`).

After a push, check that it worked. The live page is the real test and needs no login: fetch the page you changed
and look for something new in it (allow a minute or two):

```bash
curl -fsS "https://dr-dark92.github.io/DW1-DigiDestined/install.html?fresh=1" | grep -c "<text you added>"
```

Where the GitHub CLI is installed and signed in, `gh run list --workflow site.yml --branch digi-guild --limit 1` shows
the run, and `gh run view <id> --log-failed` a failed one's log. Without it, ask the user to open the run under
Actions and paste the red step's last lines. Fix the cause; do not work around it by editing this repository.

A game-only branch push waits for the next site build. After a release publishes successfully,
`installer.yml` runs `refresh-site`, calling `site.yml` with the published tag and the site deploy key.
The site checks out the current `digi-guild` branch and waits for that tag in the public release list.
A skipped or failed upload does not trigger this job. Dry runs do not publish the site.

## 6. Releases (Windows and Android together)

One tag publishes one release with both files, built from the same commit with the same version. The Install and Home
pages read the releases live from GitHub, so a new release appears without rebuilding the site.

Releasing is the user's decision: never create, move or delete a tag or a release unless asked.

### Names (the owner's, the same every time)

| What | Form | Example |
|---|---|---|
| Version | `VERSION` in `tools/make_installer.py`, four numbers | `(0, 5, 5, 0)` |
| Tag | `v<first three numbers>-beta.<n>` | `v0.5.5-beta.1` |
| Release | "Digidestined demo beta <tag>", a pre-release (the workflow sets both) | Digidestined demo beta v0.5.5-beta.1 |
| Notes | `docs/releases/<tag>.md` | `docs/releases/v0.5.5-beta.1.md` |
| Windows file | `DW-Native-Coop-vanilla-setup.exe` | never has a version in its name |
| Android file | `DW-Native-Coop-vanilla.apk` | never has a version in its name |

### Steps

1. **Raise `VERSION`.** It sets the installer's version and the app's. Every release needs a higher one, because
   Android tells updates apart by it. For a second beta of the same version (`-beta.2`), raise the fourth number.
2. **Write the notes** in `docs/releases/<tag>.md` (below) and show them to the user: they are public.
3. **Commit and push** `digi-guild`, when the user says so.
4. **Tag that commit and push the tag**, when the user says to release:
   `git tag -a <tag> -m "Digidestined demo beta <tag>"`, then `git push origin <tag>`.
5. `.github/workflows/installer.yml` does the rest. Its `version` job stops the run if the tag doesn't match `VERSION`
   or the notes file is missing. The `installer` and `android` jobs build side by side, and `publish` attaches both
   files to one release here. Don't build the files yourself and upload them by hand.
6. **Check the release**, about five minutes later (a run may take longer). Both files must be listed:

   ```bash
   curl -fsS https://api.github.com/repos/Dr-Dark92/DW1-DigiDestined/releases/tags/<tag> | grep '"name"'
   ```

7. **Verify both live pages.** Check that `refresh-site` and the public Pages deployment succeeded.
   Open Install and check the highlighted notes and correct file in both panels. On Changes, search for the
   exact tag and verify the publication date, player-facing notes and link to the public release. The latest
   release opens by default. A successful upload alone does not confirm the site is current.
   For a local check, run `python site/build_site.py --out _site --require-release TAG` with the actual tag.

To try both builds without publishing, the user can run the workflow by hand (Actions, "Build installer", "Run
workflow", on `digi-guild`).

The Android job packages ARMv7, ARM64 and x86 libraries in one APK. ARM64 needs the pinned libclang dependency;
the build checks console record layouts against ARMv7 before compiling it. Keep all three architectures on the
same application ID, version and release key so an architecture change remains an ordinary app update.

### Writing the notes

The Install page previews the latest release for each platform and picks the sections of the
notes by their `###` headings (`release` in `assets/site.js`):

| Heading | Windows panel | Android panel |
|---|---|---|
| names neither system, or both ("Scolding fix for Windows and Android") | shown | shown |
| names Windows only ("Windows") | shown | left out |
| names Android only ("Android (first beta)") | left out | shown |
| exactly "Downloads" | left out | left out (each panel lists its own file) |

- Put what changed for everyone first, then a `### Windows` or `### Android` section only for changes to that one
  system, and `### Downloads` with the two file names last. Home previews the unfiltered notes. GitHub shows the
  full text.
- The boxes show only the first seven lines (a heading, a paragraph or a bullet each), then link to the full notes.
  Put the important changes at the top.
- The notes support headings, lists, paragraphs, bold, italic, code and `http(s)` links. No tables or images.
- Write for players: what changed for them, not which file. Claim only what was built and checked, and say so if
  something is untested.

### When a release fails

Nothing is published until both builds succeed. Read the failed job's log, or ask the user for it, before changing
anything.

- **`403 Resource not accessible by personal access token`** in `publish`: the user's `RELEASE_TOKEN` can't write to
  this repository. The user gives that token "Contents: Read and write" on `DW1-DigiDestined`, then re-runs the failed
  job. The tag stays as it is.
- **The tag doesn't match `VERSION`**, or the notes are missing: fix it in a new commit, then ask the user before
  moving the tag.
- **Release is live but Changes is stale.** Check the public tag, the `refresh-site` log, the deploy key
  and the public Pages run. Retry the failed site job or run Publish site on `digi-guild` after the API
  lists the tag. Leave the game release and its tag intact.
- **A published release is wrong:** tell the user. The usual answer is the next beta, not changing a release people
  have already downloaded.

Keys, tokens and passwords are the user's. They live only in the source repository's Actions secrets
(`installer.yml`'s header names them). Never ask for their values, print them or write them to a file. The Android
app must always be signed with the same release key, or players can't update without losing their saves.

Release files must never contain disc files or anything generated from a disc.

## 7. Common tasks

**Change the install steps or the FAQ.** Edit `site/content/install.md` (Windows), `android.md` (Android) or `faq.md`,
within the supported Markdown (section 3). Keep the two systems apart: each has its own panel and its own steps.

**Add a box beside the downloads** (an announcement, a platform note). Edit the `page_install` function in
`build_site.py`. Use `<h2>` for the title and `<div class="panel prose">` for the box. `<p class="note">` gives the
amber side bar.

**Change the feature list.** The Features page reads `README.md`'s `## What it adds` table: rows of
`| Feature | ... | description |`. The first cell is the name, and the cells after the second become the text.
Keep the table's shape, or rows are silently dropped. `## What it doesn't do yet` becomes the "not yet" list. The
README is also the game's documentation, so change it only for features that really exist.

**Partners and evolutions changed in the game.** The routes are computed by the game itself
(`psx/src/new_ultimates.c`), so the site's copy must be regenerated, never hand-edited. Run `tools/site_routes.py`
(it compiles that file with MSVC, as `tools/test_chart_routes.py` does) with `DW1_DECOMP` pointing at a dw_decomp
checkout and an empty scratch folder as its argument. Then commit the new `site/data/evolutions.json`. A new
partner's icon goes in `zones/chart-icons/<species id>.png`.

**Partner names and the "new to the port" flag** are set in `build_site.py`:

- `NAME_OVERRIDES`: species the port names differently from the disc's table (62 is WereGarurumon).
- `PARTNER_NOTES`: a short note shown with a partner (WereGarurumon needs a Digimon World 2 disc).
- A partner counts as **new** when the PlayStation game has no route to it. Two corrections apply:
  `ORIGINAL_SPECIAL` (original partners that a special trigger evolves, so the route table leaves them out:
  Vademon, 28) are not new, and `RESTORED` (the game's own cut entries the port fills in: WereGarurumon, 62) are
  new.
- The home page count, the Partners page's "Only new to the port" filter and the Changes page list all use this
  one flag. Fix the flag, never one page.

When in doubt whether a Digimon was a partner in the original game, check its route in `evolutions.json`'s
`classic` section and the game code. Then ask the user, rather than guessing.

**The change log.** Changes lists published versions from the public GitHub Releases API, including prereleases,
newest first by publication date. Drafts and unshipped tags are excluded. The generator omits the Downloads
section and links each version to its full release. The filter searches versions, notes and commits.
Below the releases and partner list, the development log shows commit subjects from `digi-guild`, with bodies folded
under "Details" and `Co-Authored-By` / `Signed-off-by` lines removed. To change what it says, write better commit
messages. Rewriting published history is not acceptable. A list that must stay correct over time (like the new
partners) belongs in a generated section of `page_changes`, built from data, not typed by hand.

**Add a page.** Add `('name.html', 'Label')` to `PAGES` (the navigation bar), write a `page_name(config, ...)`
function that returns `layout(config, 'name.html', 'Title', body)`, and add it to the `pages` dictionary in
`build()`. A new page is a design decision: ask first.

**Change the title, tagline or links.** `site/config.json`.

## 8. Before you say it is done

1. `python site/build_site.py --out _site` printed its one summary line and nothing else.
2. You looked at each changed page through the local server, including on a narrow (phone-width) window.
3. The page shows no disc material, no private paths or names, and nothing the user has not decided.
4. `git status` and `git diff --staged` show only the files you meant to change, all under `site/` (or the data
   files listed in section 5).
5. You committed and pushed only if the user said so, and then checked the live page (section 5), and for a release
   that both downloads and the versioned Changes entry are live (section 6).
6. If you changed how the site or a release works, you updated this guide in the same commit.
7. You told the user what changed, the commit id, and whether it is live.
