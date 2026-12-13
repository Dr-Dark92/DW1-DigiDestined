# Working on the Digimon World: Digidestined website

A guide for AI coding agents (Claude Code, OpenAI Codex / ChatGPT, and others) asked to change the project website,
https://dr-dark92.github.io/DW1-DigiDestined/. Read all of it before editing anything.

## 1. Read this first: this repository is generated

The public repository **`Dr-Dark92/DW1-DigiDestined`** holds only the *built* website (branch `gh-pages`, which
GitHub Pages serves) and the installer *releases*. Nothing here is written by hand:

- Every publish replaces the whole `gh-pages` branch with a single fresh commit (`force_orphan`). **Any file you
  edit or add here is deleted by the next publish.** This guide itself is copied in by the build, from
  `site/AGENTS.md` in the source repository.
- The source is the private repository **`Dr-Dark92/DW-Native-Coop-vanilla`**, branch **`digi-guild`**, folder
  **`site/`**. Make every website change there.

If you only have this public repository, do not edit its files: tell the user that the change belongs in the source
repository's `site/` folder, and what you would change there.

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

`site/build_site.py` builds static pages from the repository's own data. It uses only Python's standard library.

| Page | File | Made from |
|---|---|---|
| Home | `index.html` | counts from the data below, the latest releases (read live from GitHub in the browser), the six newest commits |
| Features | `features.html` | `README.md`: the table under `## What it adds` and the section `## What it doesn't do yet` |
| Partners | `partners.html` | `site/data/evolutions.json` (routes, requirements) and `docs/task-master/catalog.json` (names, types, elements); icons from `zones/chart-icons/<id>.png` |
| Digi-Guild | `guild.html` | `docs/task-master/quests.csv`, `mastery.csv`, `card-drops.csv` (quests whose `design_status` starts with "Disabled" are left out) |
| Install | `install.html` | `site/content/install.md`, `site/content/faq.md`, and the public repository's releases (read live) |
| Changes | `changes.html` | the "Partners new to the port" list (from the partner data) and the git log of `digi-guild` |

Other files in `site/`:

- `config.json`: title, tagline, public repository name, site and issues URLs, which branch's log the Changes page
  reads (`changelog_branch`) and how many commits (`changelog_limit`, 120).
- `goatcounter`, also in `config.json`: the GoatCounter site code that counts visitors ("" turns it off). With a
  code, every page loads GoatCounter's script (no cookies) and Home gets a "visitors" tile read from the code's public
  total. The "installer downloads" tile needs no setup: `site.js` adds up GitHub's download counts of every release.
- `assets/site.css`: all styling. Colours are CSS variables at the top (`--bg`, `--panel`, `--line`, `--text`,
  `--dim`, `--lcd` green, `--amber`, `--vaccine`, `--virus`, `--data`). Reuse the existing classes: `panel`,
  `prose`, `note` (amber side bar), `dim`, `chip` / `chips`, `stage-group`, `split` (two columns), `page-head`,
  `lead`, `stat`.
- `assets/site.js`: the interactive parts (`DW.release`, `DW.featureFilter`, `DW.changeFilter`, `DW.partners`,
  `DW.guild`). The Partners and Digi-Guild pages draw themselves from `data/partners.json` and `data/guild.json`,
  which the build writes.
- `README.md`: the maintainer's notes for the site.
- `AGENTS.md`: this guide. The build copies it to the public repository as `AGENTS.md`, plus a `CLAUDE.md` that
  points here.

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
- The release boxes need internet access: they call the GitHub API from the browser, not at build time.
- `_site/` is build output. Never commit it.

## 5. Publishing

`.github/workflows/site.yml` ("Publish site") runs on every push to `digi-guild` that touches one of: `site/**`,
`README.md`, `docs/task-master/quests.csv`, `mastery.csv`, `card-drops.csv`, `catalog.json`,
`zones/chart-icons/**`, or the workflow itself. It builds the site and pushes `_site` to `gh-pages` here, using the
deploy key secret `SITE_DEPLOY_KEY`. It can also be started by hand (`workflow_dispatch`).

After a push, check that it worked:

```bash
gh run list --workflow site.yml --branch digi-guild --limit 1
```

It finishes in about 20 seconds. Pages may take a minute or two more to show the new version. If the run failed,
read its log (`gh run view <id> --log-failed`) and fix the cause. Do not work around it by editing this
repository.

A push that touches none of those paths (game code only, say) does not rebuild the site. The Changes page then
waits for the next site rebuild to show the new commits. To refresh it, run the workflow by hand, but only when the
user asks.

## 6. Releases (the installer downloads)

The Install and Home pages list releases live from this repository's GitHub Releases, so a new release appears
without rebuilding the site.

Releases are made by `.github/workflows/installer.yml` in the source repository. Pushing a tag `v<version>` (for
example `v0.5.2-beta.1`) builds the Windows installer and publishes it here as a **pre-release** named
"Digidestined demo beta <tag>". Its notes come from `docs/releases/<tag>.md`, which must exist before the tag is
pushed. Tagging and releasing are the user's decisions: never create, move or delete tags or releases unless asked.

Release assets must never contain disc files or anything generated from a disc.

## 7. Common tasks

**Change the install steps or the FAQ.** Edit `site/content/install.md` or `faq.md`, within the supported Markdown
(section 3).

**Add a box beside the downloads** (an announcement, a platform note). Edit the `page_install` function in
`build_site.py`. Use `<h2>` for the title and `<div class="panel prose">` for the box. `<p class="note">` gives the
amber side bar. Example: the "Android: coming soon" panel.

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

**The change log.** The Changes page is the commit log of `digi-guild`. It shows subject lines, with bodies folded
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
5. You committed and pushed only if the user said so, and then `gh run list --workflow site.yml` shows the run
   succeeded.
6. You told the user what changed, the commit id, and whether it is live.
