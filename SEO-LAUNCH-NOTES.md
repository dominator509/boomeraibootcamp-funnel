# SEO / AEO / GEO launch notes - Boomer AI Boot Camp (Dec 2, 2026)

What the seo-fixes branch adds (all inert while noindex stays on):

1. Titles, meta descriptions, canonical links, Open Graph and Twitter card
   tags on the 9 pages that should be indexed at launch: optin, sales, offer,
   guarantee, teaser, taster-1..4.
2. JSON-LD structured data on sales.html: Course (name, $49 Offer, online
   CourseInstance, ~3h workload), Organization (Boomer AI Boot Camp, founder D. James Wiley), and FAQPage whose 7 Q&As
   are extracted verbatim from the visible FAQ section (AEO: answer engines
   can quote them directly). When FAQ copy changes, regenerate the JSON-LD.
3. sitemap.xml (the 9 indexable pages) and robots.launch.txt.
4. GEO: brand, instructor, price, guarantee and audience are now stated
   consistently in copy and machine-readable data, which is what answer
   engines cite.

ASSUMPTION: canonical, OG and sitemap URLs use https://boomeraibootcamp.com
(the domain already used for sending email). If the launch domain differs,
one find-replace across the 9 pages + sitemap.xml + robots.launch.txt.

LAUNCH CHECKLIST (flips, in order):
1. Point the domain in Cloudflare Pages; set SITE_URL to the real domain.
2. Decide what serves at "/": index.html is currently an internal ladder
   preview page. Recommend serving optin at / and moving the ladder page.
3. Remove <meta name="robots" content="noindex"> from the 9 indexable pages
   only; keep it on checkout, upsell, downsell, thanks, welcome, bump.
4. In functions/_middleware.js, stop setting X-Robots-Tag: noindex globally
   (keep it for gated/member paths if desired).
5. Replace robots.txt with robots.launch.txt.
6. Submit sitemap.xml in Google Search Console and Bing Webmaster Tools.
7. OG image is assets/photo/hero.webp (1300x1011). Works, but a 1200x630
   image crops cleaner in Facebook/LinkedIn previews. Optional polish.
8. Optional later: VideoObject schema if a public sample lesson video gets a
   stable public URL; review stars schema only when real reviews exist
   (never mark up the labeled sample quotes).
