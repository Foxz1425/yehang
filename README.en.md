# Night Flight · 夜航

> A personal blog template for people who write. Bone-white paper, a curtain that moves, a few lines written at night.

Night Flight began as the blog behind [amossun.online](https://amossun.online/). This template keeps the typography, reading experience and visual identity, and removes the author's own posts, domain, keys and server configuration.

**Live demo:** <https://demo.amossun.online/> (ten fictional posts, no database)

- **No backend needed** — run the demo with ten fictional posts.
- **Connect Mix Space** — use it as a real blog.
- **Borrow the layout** — restyle it for your own site.

It is a Next.js 15 App Router frontend. Content comes from [Mix Space](https://github.com/mx-space) v16; without a backend it falls back to local fixtures.

![Home](docs/screenshots/home-1440-light.png)

## Design

1. **Bone-white paper, ink-black type, plum as a mark.** `--paper #f1f0ec`, `--ink #1b1916`, `--accent #a8475a`; one palette for light, one for dark.
2. **One typeface.** Noto Serif SC 400/500, self-hosted and subset to the characters actually used.
3. **Lines are rulers, not decoration.** The ink sea chart, the writing line, the friend-link star map.
4. **Only two things move.** The curtain, and page entrances.

## Preview

| Home | Article |
| --- | --- |
| ![Home](docs/screenshots/home-1440-light.png) | ![Article](docs/screenshots/post-1440-light.png) |

| Links | Mobile |
| --- | --- |
| ![Links](docs/screenshots/links-1440-light.png) | ![Mobile](docs/screenshots/home-390-light.png) |

| Images and gallery | Lightbox |
| --- | --- |
| ![Media](docs/screenshots/media-1440-light.png) | ![Lightbox](docs/screenshots/media-lightbox-1440.png) |

## Quick start

Requirements: Node.js 20.11+, npm 10+.

```bash
git clone https://github.com/<your-name>/yehang.git
cd yehang
npm install
cp .env.example .env.local     # YEHANG_DEMO=1 by default
npm run dev                    # http://localhost:3000
```

Demo mode connects to no database and reads no secrets: ten sample posts, comments and links live in `mock/`; likes and comments are written to memory. The demo author "司南" is fictional.

### Connect your backend

1. Deploy Mix Space core v16.4+ and admin with PostgreSQL.
2. Create three pages in admin: `about`, `guestbook`, `says` (slugs are fixed; the site still starts without them).
3. Create the template tables: `npm run db:init` (only `yehang_*`; core tables are untouched).
4. Fill `MX_API_URL` and `PG_*` in `.env.local`, set `YEHANG_DEMO=0`.
5. `npm run dev`.

Night Flight only reads posts, pages, links and comments from core; it writes only its own like, quote and translation-cache tables. See [`docs/04-接入后台.md`](docs/04-接入后台.md) (Chinese).

## Configuration

Site identity lives in `site.config.json`, read at runtime — edit, refresh, no rebuild. Fields: `site.*` (url, name, description, locale, icon, ogImage, since), `author.*`, `home.hero.*`, `footer.*`, `nav`, `features`, `admin.path`, `links`, `integrations.mixspace` / `integrations.umami`, `theme.accent`.

Icons and share cards are files: replace `app/icon.png`, `app/apple-icon.png`, `public/og/site.png`.

Fonts: a self-hosted subset of Noto Serif SC (2,511 characters, ~456 KB). To rebuild:

```bash
npm run setup:tools
npm run font:check                    # check for characters missing from the current subset
npm run font:build                    # characters actually used in the repo
npm run font:build -- --from-db       # plus posts/pages/comments/translations in the database
npm run font:build -- --with-common   # plus GB2312 level-1 as a fallback
```

## Deploy

```bash
npm ci
npm run build
node .next/standalone/server.js
```

Copy `public/` and `.next/static` next to the standalone server. standalone does not read the project-root `.env.local`; pass env vars to the process (`YEHANG_DEMO=1 SITE_URL=... node server.js`). `site.config.json` is traced into the build; edit it in place at runtime.

## Stack

Next.js 15 (App Router, standalone), React 19, PostgreSQL, Lexical + Markdown, self-hosted WOFF2, optional Umami and DeepSeek. No UI framework, no animation library.

## Known limitations

- Install and build verified on Windows and Ubuntu (Node 26, PostgreSQL 18); macOS not separately tested.
- Image upload depends on Mix Space admin; the template only renders. The media publish loop was verified against an isolated real core.
- UI copy for four languages lives in `lib/lang-dict.js`; adding a language means adding a table.
- AI translation is optional and requires your own DeepSeek key.
- Per-post share-card generation is not included; the site-wide card is.
- iOS / Android real-device typography is untested.

## License

- **Code**: MIT, © 2026 Sun San (Amos Sun). See [LICENSE](LICENSE).
- **Sample posts and site copy**: all rights reserved by the author; included for demonstration only, not covered by the MIT license. See [NOTICE.md](NOTICE.md).
- **Fonts**: Noto Serif SC / Noto Serif KR, SIL Open Font License 1.1 (© Adobe). See `docs/OFL.txt`.
- **Dependencies**: MIT / BSD-3-Clause / Apache-2.0 (sharp is optional LGPL); not vendored.

## Credits

Designed and written by **Sun San (Amos Sun)** — original site: [amossun.online](https://amossun.online/). Sample posts are fictional.
