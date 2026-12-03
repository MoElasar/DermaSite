# Taking control of dermacity.net

What Derma City needs to ask for, so the company holds every key to its own website, email and store. Checked on 2 December 2026 from public records.

## Urgent: the domain expires on 21 December 2026

The registration of `dermacity.net` runs out on **21 December 2026**. If it lapses, the website and all company email stop working. Before anything else:

1. Find out who can renew it (see "Domain" below) and renew it for several years.
2. Turn on auto-renew, with a company card on file.

## What exists today, and who holds it

| Piece | What the public records show | Who to ask |
| --- | --- | --- |
| Domain name | `dermacity.net`, registered 21 Dec 2021 through Wild West Domains (GoDaddy's reseller arm). It was last renewed on 22 Dec 2025, for one year | Whoever bought it. Very likely it was bought inside Microsoft 365, which sells domains through this registrar |
| DNS (where the domain points) | Managed by Microsoft 365 (`bdm.microsoftonline.com` name servers) | Your Microsoft 365 administrator |
| Email | Microsoft 365 (Outlook) | Your Microsoft 365 administrator |
| Website | WordPress on a shared server in London run by WHG Hosting Services (the name on the invoice may be one of its brands). Address `77.95.113.16` | Whoever pays the hosting bill |
| Store | `dermacity.myshopify.com`, currently closed ("store unavailable") | Whoever opened the Shopify account |

`www.dermacity.net` has no record at all, so anyone who types "www" gets an error. That is a two-minute fix once you have DNS access.

## What to request

Ask for **ownership**, not a shared password. Each account should end up under a company mailbox (for example `it@dermacity.net`), with two company administrators and two-step sign-in.

### 1. Microsoft 365 (the master key)
- A **Global Administrator** account on the company's Microsoft 365 tenant.
- Confirmation of who the billing owner is.

This one account controls DNS and email, and probably the domain renewal too. To check: Microsoft 365 admin center, then Settings, then Domains. A domain bought from Microsoft shows its renewal date there.

### 2. Domain
- If it was bought through Microsoft 365: the Global Administrator can renew it and set auto-renew.
- If not: the login for the GoDaddy or Wild West Domains account that holds it, or a transfer of the domain into a company-owned account.
- The registrant must be the company (as on the commercial registration), with a company email as contact.

### 3. Website hosting
- The hosting provider's name and the login to its **control panel and billing**.
- SFTP or SSH access, and the database name, user and password.
- A **full backup**: all files plus a database export.

### 4. WordPress
- An **Administrator** account on `dermacity.net/wp-login.php` (the current one is called "admin").
- The list of paid plugins and themes, with their licence keys and renewal dates.

### 5. Shopify store
- The **store owner** login, or a transfer of ownership to a company email.
- Exports of products, customers and orders (CSV files), and the product photos.
- Ask now: Shopify keeps a closed store's data only for a limited time.

### 6. Google and social accounts
- Google Search Console, Analytics, Business Profile, Ads and Merchant Center: owner or admin access.
- Instagram `@dermacity_ksa`, X `@Dermacity_Ksa`, and both YouTube channels (the site links to two different ones; one is dead).
- Meta Business Manager, Snapchat and TikTok ad accounts, if they exist.

### 7. Paperwork and files
- Logo source files, product photos and each brand's marketing kit.
- A list of every subscription: what it is, what it costs, when it renews, whose card pays.

## A message you can send

> Subject: Handover of Derma City's website, domain and store accounts
>
> Hello,
>
> Derma City is bringing the management of its website, domain and online store in-house. Please send the following by [date]:
>
> 1. Global Administrator access to our Microsoft 365 tenant, and the name of its billing owner.
> 2. Confirmation of where the domain dermacity.net is registered and renewed, and access to that account. The domain expires on 21 December 2026, so please confirm today that it is renewed.
> 3. The web hosting provider's name, the control panel and billing login, SFTP access and the database credentials, plus a full backup of the site's files and database.
> 4. An Administrator account on the WordPress site, and the list of paid plugins and themes with their licence keys.
> 5. Owner access to the Shopify store dermacity.myshopify.com, or a transfer of ownership to it@dermacity.net, with exports of products, customers and orders.
> 6. Owner or admin access to our Google Search Console, Analytics, Business Profile and Ads accounts, and to our Instagram, X and YouTube accounts.
> 7. A list of every subscription connected to the website, with its cost and renewal date.
>
> Please transfer ownership to company accounts. Do not send shared passwords by email.
>
> Thank you.

## Running it yourselves

"Internally hosted" works best as **owning every account and the code**, not as a server in the office. A machine in the office goes down with the power, the internet line or a failed disk, and it must be patched and defended every week. Derma City already pays for Render (hosting) and Turso (database), and the new site is set up to run on those two:

| Piece | Recommended setup | Why |
| --- | --- | --- |
| Code | A private repository in a company-owned GitHub account, holding this folder | Every change is recorded and can be undone. Nobody outside holds the only copy. Render publishes straight from it |
| Hosting | The company's Render account, one web service in Frankfurt | The site has no WordPress and no plugins to update. Render renews the security certificate by itself |
| Form messages | The company's Turso database | Rep visit requests, visuals requests and feedback are saved there and read by the team at `/inbox`, behind a password |
| DNS | Stay on Microsoft 365, or move to Cloudflare for more control | Either is fine once you hold the admin account |
| Email | Stay on Microsoft 365 | It works and is already yours |
| Store | A hosted store platform under a company account, at `store.dermacity.net` | See the store note below |

If the company requires its own server (for policy or data-residency reasons), the same code runs on any Linux machine with Node.js, including a cloud server in a Saudi region. That adds a monthly cost and someone must keep it patched.

### Switching over
1. Put the code in a company GitHub repository and connect it to Render (the steps are in `README.md`). Render gives the site a test address.
2. Review the site on the test address: the pages, the three forms and the inbox.
3. Old addresses already lead to their new pages (for example `/regenlab/` to the new RegenLab page), so Google and old links keep working.
4. Add `dermacity.net` to the Render service, then create the DNS records Render shows. This needs the Microsoft 365 administrator account. Email is not affected.
5. Keep the old WordPress backup for three months, then cancel the old hosting.

### Before the forms go live
The forms save names, phone numbers and email addresses in a database whose servers can be outside Saudi Arabia. Have the privacy page and this setup checked against the Saudi Personal Data Protection Law before launch.

## The store

**Recommendation: move the store to Salla or Zid, on `store.dermacity.net`, under a company account.**

- Both are Saudi platforms built for this market. Comparison guides report that mada, Apple Pay, Tabby and Tamara, Saudi shipping carriers and ZATCA e-invoicing are built in. On Shopify, mada and instalment payments need extra payment apps.
- Most of those guides are written by the platforms themselves, so confirm prices and features on each official pricing page before you sign.
- **Stay on Shopify** if you plan to sell outside the Gulf, or want its larger app ecosystem. Then add a Saudi payment gateway for mada.
- **Do not self-host the store.** The current site still carries an abandoned WooCommerce install from 2023. A store that takes cards must be patched constantly, and the platforms do that for you.
- No store is fully independent: card payments always pass through a licensed payment company. Control means the account is yours, the address is yours, and you can export your products, customers and orders at any time.

### What can go in it
- Skin care and home-care products: creams, serums, masks. Each one needs its SFDA cosmetic notification. SFDA publishes the list of notified products, so each is easy to check.
- **Not** injectables, PRP kits or prescription medicines such as Dysport. Those are sold to clinics through reps, not in a public store.

### Ads and search, later
- Both platforms and Shopify connect to Google, Meta, Snapchat and TikTok advertising, and can feed products to Google Shopping. Confirm the exact integrations on the plan you choose.
- The new website already has what search engines need: a page per product, clean addresses, a site map and structured product data.
- The website is ready for the store: once it has an address, a "Buy online" button and a "Store" menu item are switched on from the content files.

## What I need from you to continue
1. The list of products for the store, with prices.
2. Your choice of platform (Salla, Zid or Shopify).
3. Whether the store sells to the public, to clinics, or both.
