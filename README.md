# Derma City website

A website generated from content files, in English and Arabic. Nobody edits the `.html` pages by hand: you change a content file, run one command, and every page that uses it is rebuilt in both languages. A small server (no packages to install) serves the pages, saves what the forms collect to the company's Turso database, and shows it to the team at `/inbox`. It is set up to run on the company's Render account.

## Build and preview

You need [Node.js](https://nodejs.org) 22 or newer.

**Double-click `Preview site.bat`.** It builds the site, starts a local server and opens http://localhost:8080 in your browser. Keep its window open while you look at the site. Run it again (or run `node build.mjs`) after every change.

Do not open the `.html` files by double-clicking them. Browsers block the site's scripts on pages opened as files, so the animations and interactive parts stay off. A dark note at the foot of the page says so when this happens.

From a terminal, the same thing is `node serve.mjs`.

## Where things are

| Folder or file | What it holds |
| --- | --- |
| `content/site.json` | Company details: address, hours, phone, email, the identity line (`identity`), vision, mission, the manifesto, client names, the history line (`history`), the makers' certifications (`standards`), and the two fields (`divisions`) |
| `content/brands.json` | The brands, in the order they appear, each with the fields it belongs to (`division`) |
| `content/products/` | One `.json` file per product |
| `content/news/` | One `.md` file per news article or event |
| `content/ar.json` | The Arabic of every text on the site (see "Arabic") |
| `assets/client/` | Product photos and logos |
| `templates/` | The page layouts (change these to change the design of a page type). `about.mjs` is the About page and its two pages (our story, mission and manifesto), `home.mjs` the entry page and the two field pages, `brands.mjs` the list of all brands, `catalog.mjs` the products list and the brand and product pages, `pages.mjs` Science, Training, News, Partners, feedback and privacy, `face.mjs` the face map with the head in 3D, `contact.mjs` the contact page, `lib.mjs` the frame around every page (menu, footer), `i18n.mjs` turns a page into its Arabic copy |
| `assets/derma/` | The site's own styles and scripts. `bits.css` and `bits.js` hold the moving pieces listed under "The interactive pieces"; `blocks.css` and `blocks.js` hold the page sections listed under "The page sections"; `rtl.css` is loaded on Arabic pages only |
| `ar/` | The Arabic pages. Built, never edited |
| `assets/derma/vendor/` | Lenis, the smooth-scrolling script, with its licence |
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
   - `specsImage`: a second photo, shown beside the specifications. With `"mode": "contain"` the whole picture is kept in view on the colour given as `bg`.
   - `callouts`: the main photo carries three small figure labels taken from the science facts. `"callouts": false` leaves them off, for a photo whose own label they would cover (Dysport 500U).
3. Put the photos in `assets/client/` as `.webp` or `.png`.
4. Run `node build.mjs`.

The product then appears on its own page, in the product list, in the menu, on its brand's page and in the site map.

If a step uses an icon the site has not used before, fetch it once with the design kit's icon tool (`icons.mjs scan products/my-product.html --out assets/icons --colour`), or reuse an icon from another product.

### Every product page has the same parts, in the same order

1. The opening: name, first paragraph, three facts, main photo.
2. A row of links to the parts below ("On this page"). It shows when the page has more than three parts.
3. The science (dark section), told while the page scrolls: the section holds the screen, the product stays in the middle inside a ring that fills, and the steps pass one at a time. It needs `steps` in `science`; without them, with scripts off or with "reduce motion" on, the section shows everything at once.
4. In the clinic (optional, `use`).
5. Specifications.
6. From the maker's documents (optional, `docs`).
7. What the maker reports (optional, `evidence`).
8. More from the brand, then "Where to next".

Each part carries a small numbered label over its heading (the numbers are counted by the page), and a heading's second phrase is set lighter than its first. The three optional parts appear only when the product file has them. Write only what a maker's document prints, and name that document.

- `use`: how the product is used. `heading`, `rows` (name and value pairs, like `specs`), `image` (`image` and `alt`), `caption`, `source` (one line naming the document). A value written as two numbers, `[3.5, 4]`, is drawn as a row of dots: 3.5 of 4.
- `docs`: pages of the maker's documents as pictures. A visitor opens one to read it at full size and turns the pages with the arrows. Write it in full (`heading`, `muted`, `lead`, `items`; each item has `image`, `alt`, `title`, `note`, `source` and, if wanted, `group`), or reuse the brand's: `"docs": "louna-fillers"` shows all of that brand's pages, and a list of picture names, `"docs": ["louna-doc-range.webp", "louna-doc-steps.webp"]`, shows only those. With more than one `group` the gallery gets a row of buttons to show one group at a time.
- `evidence`: statements with their sources. `heading`, `muted`, `note`, and `items`, each a statement and the document it is printed in. The statements run on as one paragraph, each followed by the number of its source, and the sources are listed under it. `"evidence": "louna-fillers"` reuses the brand's list.
- `science` and `specsImage` can be the product's own brand (`"science": "louna-fillers"`): the page then shows the brand's technology section (`tech`) and the brand's `specsImage`.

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

The three newest articles show at the top of the news page. Older ones move to an "Earlier news" list.

A new article is in English until its Arabic is added (see "Arabic"): the build names every text that still needs it.

## Add a brand

Add an entry to `content/brands.json`. Give it a `division`: the fields it belongs to (see "The entry page, About and the two fields"). With `"page": false` the brand shows in the brand wheel of its field page and as a tile on `brands.html`; the tile leads to the rep visit form with that brand already chosen. With `"page": true` it also gets its own page at `brands/<slug>.html`; copy the fields of an existing brand (`h1`, `lead`, `heroFacts`, `hero`, `rangeHeading`, `tech`). Its products are the product files whose `brand` is its `slug`.

A brand with no `logo` shows its name as a word wherever the logo would be (Dysport, until Ipsen sends a logo file). A brand with one product words its page for one product: the second button reads "See" and the product's name.

A brand can also carry `docs` and `evidence`, written as on a product page (see "Every product page has the same parts"). They show on the brand's page after its technology section, and its products can reuse them. LOUNA Fillers, Innovyal, RegenLab, JBP and Dysport have `docs`; LOUNA Fillers and Dysport have `evidence`. Dysport's pages come from one document, Ipsen's brochure "New Flow of Dysport Soft copy brochure.pdf": every statement names the page it is printed on and the reference the brochure gives. Left out by rule: the comparisons with other botulinum toxins, and anything the brochure does not print.

## The entry page, About and the two fields

A visitor arrives on a page with two choices, and About is the main page of the site behind it.

The site is a tree, the way the large pharmaceutical sites are built (roche.com, sanofi.com, novartis.com): a few main parts, one page at the top of each part that leads on, and one page for each longer topic. Each topic has one page that owns it; other pages link to it and do not repeat it.

| Part | Page | What it holds, in order |
| --- | --- | --- |
| The way in | `index.html` | Two doors, floor to ceiling, Medical and Aesthetics, under a sign with the identity line and one sentence. A door fills with its field's colour under the pointer and swings open when chosen. The page has no menu, only the logo, the language link and a link to About |
| About | `about.html` | The main page, first in the menu, and where the logo leads. The company at a glance: the opening (the identity line, "Official medical supplier", with three pictures of the range beside it; see "The opening of the main page"), the two fields as wide bars, who we are, Derma City in figures (four cards that turn), the vision, the globe of where the brands are made, brands and clinics |
| | `story.html` | Our story: the history line |
| | `manifesto.html` | Mission and manifesto: the mission with the profile card, then the eight commitments |
| Products | `products.html` | The page above everything that is supplied: the opening, the two fields as two cards, the stack to go through one by one, the full list |
| | `medical.html` | The Medical field: the opening, how PRP is prepared (the 3D scene), its products, a bar across to Aesthetics |
| | `aesthetics.html` | The Aesthetics field: the opening, the ring of products, the brand wheel, where each filler goes (the face), dermboosters, a bar across to Medical |
| | `brands.html` | Every brand: the opening, what we do (a sentence that lights up while pictures pass), a tile for each brand, the range in numbers |
| | `brands/<brand>.html`, `products/<product>.html` | One page for each brand that has one, and one for each product |
| Science | `science.html` | How the products work, the makers' clinical figures by product, the makers' standards |
| Training | `training.html` | The founder's line, how a rep visit and training work in three steps, courses and events |
| News | `news.html`, `news/<article>.html` | Latest news, upcoming events, the sign-up for product news; one page for each article |
| Partners | `partners.html`, `feedback.html` | For clinics that already buy: product pages to share, a request for visuals, a thank-you; the feedback form |
| Contact | `contact.html` | The rep visit request in four steps, the office with its map and hours, a short message form, and the questions clinics ask. This is the only request form on the site |

### The menu

The bar has five main words (About, Products, Science, Training, News) and two quieter ones on the far side, beside the language link (Partners, Contact). Under each word a panel lists the pages of that part first, then the sections of the part's own page.

The sections build themselves. Each page layout ends with a `sections` list, for example in `templates/pages.mjs`:

```js
sections: [['Overview', ''], ['How training works', '#how'], ['Courses and events', '#dates']],
```

Each entry is the words in the menu, the `id` of the section it leads to (empty for the top of the page), and an optional small line under it. To add a section to a page, give its `<section>` an `id` and add an entry to that page's `sections`; it then appears in the menu on every page, in both languages. The other columns and the picture card of a panel are written in `nav` in `templates/lib.mjs`. To move a word between the main group and the quiet one, add or remove `nav__item--quiet` there (the first quiet word also carries `nav__item--aside`, which pushes the group to the far side).

On a phone the seven words are a list, and the arrow beside a word opens its panel. Between 1024 and 1099 px wide the "Request a rep visit" button leaves the bar to make room; the round button at the bottom right always offers it.

### Where a page sits, and where it leads

Two small pieces keep a visitor from getting lost, on every page below the top of a part:

- **The way back up**, over the headline: "Products / Kysense / Precise". It is `trail(root, [[words, address], ...], 'this page')` from `templates/lib.mjs`, passed to the page's opening as `trail`.
- **Where to next**, at the foot: three cards. A page names them by key, for example `next: ['science', 'training', 'news']` in what its layout returns. The keys and their words are the `all` list in `nextSteps` in `templates/lib.mjs`, so every page words them the same way. The contact and privacy pages have none.

**The identity line** is `identity` in `content/site.json`. It is the label on the sign over the doors of the entry page, the headline of About, the lettering on the turning badge and a line in the footer.

**Which brand is in which field** is decided in `content/brands.json`: each brand has a `division` list, for example `"division": ["aesthetics"]` or `"division": ["medical", "aesthetics"]`. Change the list, run `node build.mjs`, and the brand, its products and its section (the PRP scene for RegenLab, the face map for Kysense, the vials for Innovyal) move with it. The build stops if a brand has no field or names one that does not exist.

**The fields themselves** are `divisions` in `content/site.json`. Each has a `slug` (the page address), `name`, `sub` (the line under the name), `lead`, `tint` (its colour), and `hero` (a picture in `assets/client/`: `"mode": "photo"` for a photograph that fills the right half, `"mode": "cut"` for a cut-out). `"vision": true` adds the company vision to that page as a sentence that lights up while pictures pass (no field has it now: the vision is on About), and `brandsHeading` is the end of the brand wheel's heading ("Eight ..."). A third field would be a third entry: it gets its own page and its own bar.

A field page builds itself from its brands: five or more products show as the ring and fewer as cards; three or more brands show as the wheel. A brand's own section (the PRP scene, the face, the vials) shows on one field only: the first one in its `division` list.

Every "Request a rep visit" button leads to the four-step form on `contact.html`. From a field page the form opens with that field already chosen, and from a product or brand page with that brand already chosen. In a layout, `visitHref(root, { field })` or `visitHref(root, { brand })` in `templates/home.mjs` writes such a link.

### The opening of the main page

The first screen of `about.html` has the headline and two buttons on one side and three pictures of the range on the other, then a row with three figures and a "Scroll" cue that leads to the two fields. It is `opening` in `content/site.json`:

- `label`: the short line over the headline ("Premium quality, packed with science").
- `pictures`: up to three, each with `brand` (a brand that has its own page; the card leads there and shows the brand's name and kind), `image`, `alt`, and either `"cut": true` for a cut-out or `pos` for which part of a photograph to keep in view.

The cards drift a little by themselves and move with the pointer (`lead` in `assets/derma/blocks.js`; styles are the `.lead2` rules in `assets/derma/blocks.css`). With "reduce motion" on, or on a touch screen, they stay still.

### The Google listing

The entry page, About and Contact each carry the company's name, address, phone, hours and accounts in the form search engines read (`business` in `templates/lib.mjs`, written from `content/site.json`). Keep these the same, letter for letter, as on the company's Google Business Profile. When the profile exists, add its address to `social` in `content/site.json` so the pages point to it.

## Photos

- Use `.webp` or `.png`. The build reads each image's size itself.
- A smaller copy named `<name>-<width>.webp` (for example `kysense-precise-340.webp`) is picked up automatically and served to small screens.
- Product photos look best as cut-outs on a transparent background, at least 800 px on the long side.
- The originals from the company's Google Drive folder ("Dermacity Product Asset") are kept in `client-raw/drive/` on this computer and are not part of the repository. Only the web copies in `assets/client/` are published.
- A page of a maker's document (`docs`) is a picture of that page, named `<brand>-doc-<what>.webp`, about 1800 px on the long side, with two smaller copies for the gallery tiles (`-1000` and `-520` for a wide page, `-800` and `-480` for a tall one). Take it from the maker's PDF or presentation as printed, without redrawing it. Leave out pages marked confidential, pages with patient photos, and charts that name other companies' products.
- The logo in the header is `assets/client/logo-dermacity-260.png`, with `-520` for sharp screens. These were redrawn from the small original with clean edges; a vector file (SVG, AI or PDF) from the logo's designer would replace them.
- A product's main picture is `hero` in its file in `content/products/`, and the picture beside its specifications is `specsImage`. A brand's pictures are `tile` (its card on a field page) and `hero` (its own page) in `content/brands.json`.

## The interactive pieces

All of them are in `assets/derma/bits.css` and `assets/derma/bits.js`. Each one still shows a finished, readable state when scripts are off, and rests when the visitor's device has "reduce motion" switched on.

| Piece | Where it is | What to edit |
| --- | --- | --- |
| Turning badge with the identity line around it | The entry page (where the two doors meet) and About, first screen | The lettering is the company name and `identity` in `content/site.json` |
| Ring of products | A field page with five or more products (Aesthetics) | The ring shows the products of the field's brands. The words are in `ringSection` in `templates/home.mjs` |
| A sentence that lights up while pictures pass | `brands.html`, "What we do" (and a field page with `"vision": true`) | The sentence is `whatWeDo` in `content/site.json`. The pictures are the `FLOATS` list at the top of `templates/home.mjs`; the section is `vistaSection` there |
| Brand wheel | A field page with three or more brands (Aesthetics, "Eight brands") | The brands and their one-line descriptions are in `content/brands.json` |
| Face map with a head in 3D | The page of a brand that has `face` in `content/brands.json` (Kysense, LOUNA Fillers), and the field page that is Kysense's first field (Aesthetics) | See "The face map" below |
| Flip cards | About, "Derma City in figures" | The `figures` list in `about()` in `templates/about.mjs`: the figure, what it counts, the back of the card, the colour. The brand and product figures are counted from the content files. The section is `flipSection` in `templates/home.mjs` |
| Hold to send, bell switch, star rating | The forms | See "Forms and the inbox" below |
| Glass navigation bar | Every page, on a computer | The look is in `bits.css` ("the glass navigation bar"). In Chrome and Edge the glass also bends what is behind it; other browsers show frosted glass |
| Social media loop | The footer of every page | `social` in `content/site.json`. Add an account there (for example `"youtube": "https://..."`) and it joins the loop |
| Profile card | `manifesto.html`, beside the mission | `people` in `content/site.json` |
| Three steps ("Every product comes with training") | `training.html`, second section | `training` in `templates/pages.mjs` |
| Globe of where the brands are made | About, "From Switzerland, Japan and the United Kingdom to Riyadh" | A brand's `origin` in `content/brands.json`. A new country also needs its place on the globe in `ORIGINS` at the top of `templates/home.mjs`. Brands with no `origin` are left off |
| PRP in 3D, in five steps | The field page that is RegenLab's first field (Medical) | The model is drawn by `assets/derma/prp3d.js`. The five captions are `PRP_STEPS` in `templates/home.mjs` and use the RegenKit ACP figures |
| Product stack | Products page, second section | Shows every product in `content/products/`; swipe the top card or use the arrows |
| Floating action button | Every page, bottom right | The four actions are the `fabMenu` list in `templates/lib.mjs` |
| Soft squares and rings behind the opening | Field pages, first screen | `pixels` in `bits.js` |
| A background that answers the pointer: squares that light up, dots that swell and move aside, or short lines that turn towards the pointer | The first screen of the inner pages: squares on Products, Partners and the "not found" page; dots on Brands and Feedback; lines on Science and Our story | `ground: 'pixels'`, `'dots'` or `'lines'` in the page's `heroStatement({ ... })` call (`'off'` for none). Drawn by `ground` in `assets/derma/blocks.js`, in the page's own colour. Our own code, after three React Bits backgrounds (Pixel Blast, Dot Grid, Magnet Lines). Still, and faint, with "reduce motion" on |
| Three pictures that drift and follow the pointer | About, first screen | See "The opening of the main page" |
| Curtain transitions | Between pages, and between brands in the wheel | "curtains" in `bits.css` |
| "Who we are": words that darken as they scroll into place | About, after the two fields | `whoWeAre` and `ambition` in `content/site.json`. Script: `litWords` in `bits.js` |
| Figures that count up | The flip cards on About | `countUp` in `bits.js` |
| Fluid gradient behind every page | Every page, fixed behind the content. It moves by itself, and it carries on where it was when the visitor changes page | The four colours and their strength are `--flow-a` to `--flow-d` and `--flow-strength` on `.flow` in `bits.css` (0 is white, .26 is the default, .4 is strong). A field, brand or product page leads with its own `tint`. Script: `flowField` in `bits.js`. Every colour is kept light enough for the text on it |
| The two doors | The entry page | Built from `divisions` in `content/site.json`: the name, the line under it (`sub`), the colour (`tint`) and the picture in the window (`hero`). Styles are "the way in" in `blocks.css`; the opening is `doors` in `blocks.js`. With "reduce motion" on, a door is a plain link |
| The two bars (Medical, Aesthetics) | About, second screen ("Two fields"); one bar near the foot of each field page | Built from `divisions` in `content/site.json` and each brand's `division`. With a mouse a band in the field's colour slides over the bar from the edge the pointer crossed, and the field's kinds of product and pictures run across it; on a phone the band is a strip that always runs. Script: `flowBar` in `bits.js` |
| The field's name travels to the next page | From a door or a bar to the field page's headline (Chrome, Edge and Safari; other browsers change page plainly) | The shared `view-transition-name` on the bar's word and the headline, in `fieldBar` and `fieldPage` in `templates/home.mjs` |
| Product in 3D | A product page, in place of its main picture | See "A product in 3D" below. No product has a 3D file yet |

### The face map

A head in 3D turns a little by itself and toward the pointer, and can be dragged round. Pointing at an area of the face (or tapping it, or tabbing to its pin) lights the area on the skin and marks the products that treat it in the list beside it; pointing at a product lights its areas.

A brand gets one with `face` in `content/brands.json`:

```
"face": {
  "heading": "Where each filler goes.", "muted": "Point at an area of the face.",
  "lead": "One paragraph: where the areas come from.",
  "alt": "A face with the areas each LOUNA filler treats",
  "zones": [["cheeks", "Cheeks", ["louna-shape-volume", "louna-maxi-lift"]], ["lips", "Lips", ["louna-glossy-lips"]]]
}
```

- A zone is an area of the head, the words shown for it, and the products that treat it (their file names without `.json`). Write only the areas the maker's documents give for a product.
- The areas are `forehead`, `temples`, `undereye`, `cheeks`, `nasolabial`, `perioral`, `lips`, `corners`, `chin` and `jaw`. Where each sits on the head is `AREAS` in `assets/derma/face3d.js`.
- The layout is `templates/face.mjs`. The head is `assets/derma/models/head.glb` (about 420 KB), loaded with its viewer only when the map comes near the screen. Until then, with scripts off, and where a browser cannot draw 3D, a flat line drawing of a face shows the same areas.
- To use another head, replace `head.glb` with a file of the same kind (one mesh; its materials named `skin`, `sclera` and `iris`; positions and indices only) and set the areas again in `AREAS`.

### People

`people` in `content/site.json` is a list of `{ "name": "...", "title": "...", "photo": "" }`. The first person is shown beside the mission on `manifesto.html`. Put a portrait in `assets/client/` and write its file name in `photo`; with no photo the card shows the person's initials.

### A product in 3D

A product page can show a model the visitor turns with the mouse or a finger. It needs a 3D file of the product in the `.glb` format, which the maker's packaging or marketing team can usually supply (ask for "GLB or glTF, not compressed with Draco").

1. Put the file in `assets/client/models/`, for example `assets/client/models/innovyal-lightening.glb`.
2. In the product's file in `content/products/`, add `"model": "innovyal-lightening.glb"`.
3. Run `node build.mjs`.

The still picture stays in place until the model has loaded, and for visitors whose browser cannot show 3D. Only pages with a model load the viewer (about 1 MB).

Smooth scrolling is on for a mouse or trackpad and off on phones, which already scroll smoothly.

Headlines are set in Mona Sans (bold) and the second voice is Newsreader (serif). To change either, edit the `--font-display` and `--font-serif` lines in `templates/lib.mjs`.

Credits. The interactions follow patterns published by React Bits (reactbits.dev, MIT + Commons Clause licence, © David Haz); the code here was written for this site. The two field bars follow its Flowing Menu (reactbits.dev/components/flowing-menu). Smooth scrolling is Lenis (MIT licence, © darkroom.engineering); its licence is in `assets/derma/vendor/lenis.LICENSE.txt`. The 3D viewer is Google's model-viewer (Apache 2.0 licence); its licence is in `assets/derma/vendor/model-viewer.LICENSE.txt`. The PRP scene and the head of the face map use three.js (MIT licence); its licence is in `assets/derma/vendor/three.LICENSE.txt`. The head is the neutral head of ICT FaceKit (USC Institute for Creative Technologies, MIT licence), cut down to face, head, neck and eyes; its licence is in `assets/derma/vendor/ict-facekit.LICENSE.txt`. The product pages' numbered labels follow the Framer template Tellen, their two-weight headings and numbered sources follow Teoxane's product text, and the science told on scroll follows Apple's AirPods Pro page: the patterns only, none of their code, words or pictures. The product stack, the action button and the curtain transition follow examples published on motion.dev, and the calmer look follows ardor.cloud. The picture-first structure follows the Framer template Visage, and the order of the About page follows the "Our Company" pages of missionpharmacal.com. The shape of the whole site (a few main words in the bar, one page at the top of each part, the way back up and the next steps on every page) follows roche.com, sanofi.com, novartis.com, viivhealthcare.com, recursion.com and isomorphiclabs.com: their structure only, none of their design, words or pictures. The globe's land outline is Natural Earth data (public domain). The page sections below follow layouts shown on shadcnblocks.com and two React Bits pieces (Scroll Expand, Count Up): they were used as references for the layout only, and the code, words and pictures here are the site's own.

## The page sections

These are in `assets/derma/blocks.css` and `assets/derma/blocks.js`. Like the interactive pieces, each shows a finished state with scripts off and rests under "reduce motion".

| Section | Where it is | What to edit |
| --- | --- | --- |
| Opening in words, with the turning badge | About, first screen | `about()` in `templates/about.mjs`; the headline is `identity` in `content/site.json` |
| A photograph that opens to the whole screen while the vision is read | About, "Our vision" | `vision` in `content/site.json`; the picture is in `visionSection` in `templates/about.mjs` |
| History line, dragged or stepped with the arrows | `story.html` | `history` in `content/site.json`: each step has a `title`, a `text`, a picture and, when it is known, a `date`. A step with no date shows its number |
| The range in bars | `brands.html`, "The range in numbers" | Counted from `content/products/` and `content/brands.json`; nothing to type. The section is `rangeSection` in `templates/about.mjs` |
| A tile for every brand | `brands.html`, "Every brand" | `content/brands.json`: the name, the one-line description and the `tile` picture. The page is `brandsIndex` in `templates/brands.mjs` |
| Brands and clinics, two rows moving in opposite directions | About | Brand logos from `content/brands.json`, clinic names from `clients` in `content/site.json` |
| The makers' standards, as seals | `science.html`, last section | `standards` in `content/site.json`. These are certifications of the makers named on each seal, not of Derma City |
| The two fields as two cards | `products.html`, "Start with your field" | `divisions` in `content/site.json`: the name, the line under it and the `hero` picture. `fieldCard` in `templates/catalog.mjs` |
| Where to next: three cards at the foot of a page | Every page except contact and privacy | See "Where a page sits, and where it leads" above |
| Training: the founder's line, three steps, courses and events | `training.html` | `training` in `templates/pages.mjs`; the founder's name is `founder` in `content/site.json` |
| Rep visit in four steps, with a summary beside it | `contact.html#visit` | `visitSection` in `templates/contact.mjs`; fields accepted by the server are in `server/forms.mjs` |
| The office: ways to reach us, street map, hours | `contact.html#office` | Address, phone, email, hours and `mapQuery` in `content/site.json` |
| A short message form | `contact.html#message` | `messageSection` in `templates/contact.mjs` |
| Questions with a short and a full answer | `contact.html#faq` | `faqItems` in `templates/contact.mjs` |
| News as a grid with a filter by category, and a sign-up for product news | `news.html` | The articles in `content/news/`; the sign-up is in `newsIndex` in `templates/pages.mjs` |
| Privacy page in tabs with a table of what each form collects | `privacy.html` | `privacy` in `templates/pages.mjs`. The table reads the forms from `server/forms.mjs`, so it stays true when a field changes |
| Quick rating: five faces over a slider | Every page, "Rate this site" in the footer | `rateDialog` in `templates/lib.mjs` |
| Footer with the moving social row | Every page except the entry page | `footer` in `templates/lib.mjs`; accounts are `social` in `content/site.json` |

## Arabic

Every page exists twice: in English at its own address (`/about.html`) and in Arabic under `/ar/` (`/ar/about.html`). The link in the header ("العربية" on English pages, "English" on Arabic ones) leads to the same page in the other language. It is an ordinary link: nothing is remembered about the visitor and nobody is switched by where they are.

The Arabic pages are not written separately. The build makes each English page, then swaps every text for its Arabic from `content/ar.json` and turns the page right to left. So a product added in English shows on the Arabic site at once, with its new texts still in English until their Arabic is added.

**To add or correct a translation**, open `content/ar.json`. Each line is `"The English text": "its Arabic"`. Change the Arabic, or add a line, and run `node build.mjs`.

- After a build, the texts that still have no Arabic are listed in `content/ar.todo.json` as `"The English text": ""` lines: fill in the Arabic and move the lines into `content/ar.json`. The build prints how many there are, and names each one with its page when there are twelve or fewer. When nothing is missing the file is removed and the build says "every text has its Arabic".
- The English must match the page exactly, including the full stop.
- A text with a number or a date in it can be written once for every number: `"{n} products": "عدد المنتجات: {n}"`, `"{d} · Events": "{d} · الفعاليات"`. `{n}` is a number and `{d}` a date; month names are put into Arabic by the build.
- `__keep`, at the top of the file, lists texts that stay as they are: brand and product names, certification marks, and client names that have no confirmed Arabic spelling.
- What a visitor chooses in a form (the field, the brand, the kind of clinic) is stored in English from either language, so the inbox reads the same.

Things that stay in English on Arabic pages: brand and product names, the lettering on the turning badge and the seals, the labels inside the PRP scene and the diagrams, and the "This page is not here" page. Numbers use Western digits.

The Arabic face is IBM Plex Sans Arabic. The right-to-left adjustments are in `assets/derma/rtl.css`; `templates/i18n.mjs` holds the rules for how texts are found and swapped.

The current Arabic is a draft translation. Have a native speaker at the company read every page before launch, and confirm the company's official Arabic name and the Arabic spelling of client clinics.

## Forms and the inbox

The six forms are saved to a database, and the team reads them at `/inbox`.

| Form | Where it is | Name on the server |
| --- | --- | --- |
| Rep visit request | `contact.html`, in four steps; a short version on each field page | `visit` |
| Visuals request | `partners.html` | `visuals` |
| Feedback | `feedback.html` | `feedback` |
| Message | `contact.html` | `message` |
| Product news sign-up | `news.html` | `newsletter` |
| Quick rating | "Rate this site" in the footer of every page | `quick` |

- **In preview** (`Preview site.bat`) they are saved to a file on your computer, `.data/preview.db`. The inbox is at http://localhost:8080/inbox: type any name, and the password `preview`. Delete the `.data` folder to empty it.
- **On the live site** they are saved to the Turso database. The inbox is at `https://dermacity.net/inbox`, with the password set in Render as `INBOX_PASSWORD`.

In the inbox you can mark a message as handled, reopen it, delete it for good (use this when someone asks for their data to be removed), and download everything as a spreadsheet.

Nobody is emailed when a message arrives. Someone has to open the inbox, so make it part of a daily routine.

What protects the forms: a form is only accepted from the site's own pages, one address can send 6 in 10 minutes, a hidden field catches simple robots, and each field has a length limit. With a message the database keeps the time and the page it was sent from, nothing else.

Three pieces in the forms:

- **Hold to send.** With a mouse or a finger, the send button is held for about a second. A short click sends nothing and the button says "Keep holding". The keyboard sends at once. To change the time, edit `HOLD` in `holdButton` in `assets/derma/bits.js`. To go back to a plain button, replace `holdButton(...)` in the form with an ordinary `<button class="btn btn--primary" type="submit">`.
- **The bell switch**, "Email me product news", on the rep visit and visuals forms. It is off unless the visitor turns it on, and the inbox then shows "Wants product news by email: Yes". Nothing is emailed by the site itself: the list of people who said yes is in the inbox and its spreadsheet. The privacy page explains the switch.
- **The star rating** on the feedback form, 1 to 5 and optional. It shows in the inbox as "Rating, 1 to 5".

The product news sign-up only stores the address in the inbox. The site sends no emails itself.

**To add or change a field**, change it in two places: the form in `templates/home.mjs`, `templates/contact.mjs`, `templates/pages.mjs` or `templates/lib.mjs`, and the list of accepted fields in `server/forms.mjs`. A field the server does not know is dropped. Then add the Arabic of its label to `content/ar.json`.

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
