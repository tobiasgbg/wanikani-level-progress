# WaniKani Dashboard Level Progress Bar

A WaniKani userscript that displays a sleek level progress bar in the top-right navigation bar across WaniKani using **WaniKani Open Framework (WKOF)**.

Designed as a companion to **[WaniKani Dashboard Level Display](https://github.com/tobiasgbg/wanikani-level-display)** — it matches the same visual style and automatically positions itself directly to the left of the level badge (or directly to the left of your avatar if used standalone).

## Features

- **SRS-weighted level-up progress bar:** Tracks incremental SRS progress (`Apprentice 1–4` = 20–80%, `Guru+` = 100%) across all current-level radicals and the 90% kanji required to level up — so every review session visibly moves the bar forward (capped at 99% until the 90% kanji Guru requirement is met).
- **Started items preview:** Shows a subtle secondary bar behind the main fill indicating how many of the required radicals and kanji have been started.
- **Detailed hover tooltip:** Hover to see the SRS-weighted percentage alongside exact counts of Guru'd and Apprentice kanji and radicals.
- **Clickable:** Clicking the progress bar opens your current level page (`/level/<current-level>`).
- **Theme-aware:** Uses WaniKani CSS custom properties so it blends with light and dark themes.
- **Turbo-compatible:** Uses `wkof.on_pageload(/.*/, ...)` (with `turbo:load` fallback) so progress appears on all pages with the top navigation bar and refreshes cleanly after reviews or lessons.

## Prerequisites

1. A browser userscript manager such as **Tampermonkey** or **Violentmonkey**.
2. **[WaniKani Open Framework (WKOF)](https://community.wanikani.com/t/installing-wanikani-open-framework/28549)** installed and placed **first** in your script execution order (position #1) so it loads before this script.

## Installation

### From Greasy Fork (Recommended)

Install directly from **[Greasy Fork](https://greasyfork.org/en/scripts/612010-wanikani-dashboard-level-progress-bar)** and reload [WaniKani](https://www.wanikani.com/dashboard).

### Manual Installation

1. Open Tampermonkey / Violentmonkey and create a new script.
2. Copy the contents of `wanikani-level-progress.user.js` and paste them into the editor.
3. Save the script and reload [WaniKani](https://www.wanikani.com/dashboard).
