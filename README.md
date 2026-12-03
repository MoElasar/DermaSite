# Derma City website

A website generated from content files. Nobody edits the `.html` pages by hand: you change a content file, run one command, and every page that uses it is rebuilt. A small server (no packages to install) serves the pages, saves what the forms collect to the company's Turso database, and shows it to the team at `/inbox`. It is set up to run on the company's Render account.

## Build and preview

You need [Node.js](https://nodejs.org) 22 or newer.

**Double-click `Preview site.bat`.** It builds the site, starts a local server and opens http://localhost:8080 in your browser. Keep its window open while you look at the site. Run it again (or run `node build.mjs`) after every change.

Do not open the `.html` files by double-clicking them. Browsers block the site's scripts on pages opened as files, so the animations and interactive parts stay off. A dark note at the foot of the page says so when this happens.

From a terminal, the same thing is `node serve.mjs`.

## Where things are

| Folder or file | What it holds |
| --- | --- |
| `content/site.json` | Company details: address, hours, phone, email, vision, mission, the manifesto, client names, milestones |
| `content/brands.json` | The brands, in the order they appear |
| `content/products/` | One `.json` file per product |
| `content/news/` | One `.md` file per news article or event |
| `assets/client/` | Product photos and logos |
| `templates/` | The page layouts (change these to change the design of a page type) |
| `assets/derma/` | The site's own styles and scripts |
| `assets/` (everything else) | The design kit. Leave it as it is |
| `content/redirects.json` | Old addresses of the previous website and the new page each one leads to |
| `server/`, `server.mjs` | The server: pages, forms, inbox |
| `render.yaml` | How Render builds and runs the site |

## Add a product

1. Copy a file in `content/products/` that is close to the new product, for example `kysense-precise.json`, and rename it. The file name becomes the page address: `my-product.json` gives `products/my-product.html`.
2. Edit the fields:
   - `slug`: the same as the file name, without `.json`.
   - `brand`: the brand's `slug` from `content/brands.json`.
   - `order`: its position within the brand (1, 2, 3).
   - `name`, `kind`, `category`, `summary`: how it is named and described in lists.
   - `h1` and `lead`: the headline and first paragraph of its page. Keep the headline under 40 characters.
   - `heroFacts`: three short label and value pairs shown under the first paragraph.
   - `hero`: the main photo. `"mode": "cut"` is a cut-out on a transparent background, `"photo43"` is a 4:3 photograph.
   - `science`: the heading, paragraph, four steps and four facts of the dark section. Step icons are [Lucide](https://lucide.dev/icons) names with `ui:` in front.
   - `specs`: the specification rows, each a name and a value. Seven rows fit the page.
   - `specsImage`: a second photo, shown beside the specifications.
3. Put the photos in `assets/client/` as `.webp` or `.png`.
4. Run `node build.mjs`.

The product then appears on its own page, in the product list, in the menu, on its brand's page and in the site map.

If a step uses an icon the site has not used before, fetch it once with the design kit's icon tool (`icons.mjs scan products/my-product.html --out assets/icons --colour`), or reuse an icon from another product.

## Add a news article or an event

Create a file in `content/news/`, named with the date first so the folder stays in order, for example `2027-02-riyadh-workshop.md`:

```
---
title: The headline
date: 2027-02-14
category: Events
summary: One sentence shown on cards and under the headline.
image: a-photo-in-assets-client.webp
imageAlt: What the photo shows
---
The article, in plain paragraphs.

## A sub-heading

- A list item
- Another, with a [link to a page on this site](/products/kysense-precise.html)
```

- `category` is `Company`, `Products` or `Events`.
- `date` can be a day (`2027-02-14`) or a month (`2027-02`).
- For an event that has not happened yet, add `eventDate: 2027-03-01` and `place: Riyadh`. It is then listed under "Upcoming events" on the news page until that date passes.
- Optional lines: `source` and `sourceLabel` (a link to a press release), `imageMode: cut` (the image is a cut-out), `imagePos: 30% 50%` (which part of the photo to keep in view).

The three newest articles show on the home page and at the top of the news page. Older ones move to an "Earlier news" list.

## Add a brand

Add an entry to `content/brands.json`. With `"page": false` the brand only shows as a tile on the home page. With `"page": true` it also gets its own page at `brands/<slug>.html`; copy the fields of an existing brand (`h1`, `lead`, `heroFacts`, `hero`, `rangeHeading`, `tech`). Its products are the product files whose `brand` is its `slug`.

## Photos

- Use `.webp` or `.png`. The build reads each image's size itself.
- A smaller copy named `<name>-<width>.webp` (for example `kysense-precise-340.webp`) is picked up automatically and served to small screens.
- Product photos look best as cut-outs on a transparent background, at least 800 px on the long side.

## Forms and the inbox

The three forms (rep visit, visuals request, feedback) are saved to a database, and the team reads them at `/inbox`.

- **In preview** (`Preview site.bat`) they are saved to a file on your computer, `.data/preview.db`. The inbox is at http://localhost:8080/inbox: type any name, and the password `preview`. Delete the `.data` folder to empty it.
- **On the live site** they are saved to the Turso database. The inbox is at `https://dermacity.net/inbox`, with the password set in Render as `INBOX_PASSWORD`.

In the inbox you can mark a message as handled, reopen it, delete it for good (use this when someone asks for their data to be removed), and download everything as a spreadsheet.

Nobody is emailed when a message arrives. Someone has to open the inbox, so make it part of a daily routine.

What protects the forms: a form is only accepted from the site's own pages, one address can send 6 in 10 minutes, a hidden field catches simple robots, and each field has a length limit. With a message the database keeps the time and the page it was sent from, nothing else.

**To add or change a field**, change it in two places: the form in `templates/home.mjs` or `templates/pages.mjs`, and the list of accepted fields in `server/forms.mjs`. A field the server does not know is dropped.

**To go back to email** (a site with no server): set `"forms": { "endpoint": "" }` in `content/site.json`. Each form then opens the visitor's mail app.

## Old addresses

`content/redirects.json` lists addresses of the previous website and where each one now leads, so old links and Google results keep working. Add a line for any other old address you find. When the store opens, point `/shop` and `/online-store` at it. The build stops with a message if a line leads to a page that does not exist.

An address typed without `.html` (`/about`) is sent to the page, and anything else gets the "This page is not here" page.

## Publish on Render, with Turso

You do this once. After that, every change pushed to GitHub goes live by itself within a few minutes.

1. **GitHub.** Create a private repository in a company-owned GitHub account and push this folder to it. Render deploys from a repository. The `.gitignore` file already leaves out the built pages, working files and anything secret.
2. **Turso.** Create a database for the site, in the location closest to Frankfurt. Copy two things: its address and a database token. With the Turso command line that is `turso db create dermacity-site`, then `turso db show dermacity-site --http-url` for the address and `turso db tokens create dermacity-site` for the token. The address can start with `https://` or `libsql://`: both work. The site makes its own table the first time it runs.
3. **Render.** Choose New, then Blueprint, and pick the repository. Render reads `render.yaml` and asks for `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`: paste the two values. It builds the site and gives it a test address ending in `onrender.com`.
4. **Inbox password.** Render makes a long random `INBOX_PASSWORD`. Read it in the dashboard: the service, then Environment. Share it only with the people who answer the forms. To change it, edit the value there (12 characters or more).
5. **Check the test address.** Open the pages, send one of each form, open `/inbox`. The service's Logs page says `Forms: saved to Turso` and `Inbox: on at /inbox` when both are set up.
6. **Go live.** In Render, add `dermacity.net` under the service's custom domains (it adds `www` too). Render shows the DNS records to create. Add them where the domain's DNS is managed (Microsoft 365 today). Email is not affected: do not touch the MX records.

The test address is marked "do not index", so Google only lists the real domain.

### What runs where

| Piece | Where | Who holds the account |
| --- | --- | --- |
| Code | GitHub (private repository) | Derma City |
| Website and forms | Render web service, Frankfurt | Derma City |
| Form messages | Turso database | Derma City |
| Domain, DNS, email | Microsoft 365 | Derma City |

### Settings on Render

| Name | What it is |
| --- | --- |
| `TURSO_DATABASE_URL` | The database address, `https://<database>-<organisation>.turso.io` (or the same with `libsql://`) |
| `TURSO_AUTH_TOKEN` | A token for that database |
| `INBOX_PASSWORD` | The password for `/inbox`, 12 characters or more |

To try the preview on your computer against the real database, copy `.env.example` to `.env`, fill it in, and run `node --env-file=.env serve.mjs`. Never put `.env` in the repository.
