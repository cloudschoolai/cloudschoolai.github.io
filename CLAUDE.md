## Brand

This project is part of CloudSchool.ai and must follow the brand system in `cloudschoolai/cloudschool-branding`.

- Use the tokens: copy `tokens/tokens.css` and `tokens/components.css` from that repo into this project (e.g. `assets/css/`), or use `tokens/tailwind.preset.js`. Don't hard-code new colours; use `var(--cs-*)`.
- Logo files come from `logos/` in that repo. Never redraw the logo.
- Colours: Navy `#08284F`, Signal Blue `#0787F6`, text-safe blue `#0670D2`, Neural Cyan `#0DBFFA`, Midnight `#070B14`. Legacy `#155BD5` must be replaced when touched.
- Font: Inter (JetBrains Mono for code). Sentence-case headings and buttons. 8px radius.
- Keep the shared CloudSchool network bar (`csai-network.css`) in the footer of every microsite.
- Copy: why → what → how, warm and practical, no hype.
- Before finishing UI work, check contrast (≥ 4.5:1) and both light/dark themes.
- Websites and microsites: keep the Copy for LLM widget (`copy-for-llm.js`) on every page, and keep the CSAI-BRAND `<head>` block and `/brand/` folder that `cloudschoolai/sitemap` network/build.py writes (favicons, OG image, Inter, csai-brand.css).
