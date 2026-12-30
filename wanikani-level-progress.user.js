// ==UserScript==
// @name         WaniKani Dashboard Level Progress Bar
// @namespace    https://github.com/tobiasgbg/wanikani-level-progress
// @version      1.2.0
// @description  Displays a progress bar for your current WaniKani level in the top-right navigation bar across WaniKani using WaniKani Open Framework (WKOF).
// @author       tobiasgbg
// @license      MIT
// @homepageURL  https://github.com/tobiasgbg/wanikani-level-progress
// @supportURL   https://github.com/tobiasgbg/wanikani-level-progress/issues
// @match        https://www.wanikani.com/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    const SCRIPT_NAME = 'WaniKani Dashboard Level Progress Bar';
    const WIDGET_ID = 'wk-level-progress-widget';
    const STYLE_ID = 'wk-level-progress-style';
    const LEVEL_DISPLAY_ID = 'wk-level-display-badge';
    const DARK_MODE_TOGGLE_ID = 'wk-dark-mode-toggle';
    const PASS_RATIO = 0.9;
    const GURU_STAGE = 5;

    // Ensure WaniKani Open Framework (WKOF) is installed
    if (!window.wkof) {
        if (
            confirm(
                `${SCRIPT_NAME} requires WaniKani Open Framework (WKOF).\n` +
                    'Do you want to open the WKOF installation guide?'
            )
        ) {
            window.location.href =
                'https://community.wanikani.com/t/installing-wanikani-open-framework/28549';
        }
        return;
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            #${WIDGET_ID} {
                display: inline-flex;
                align-items: center;
                align-self: center;
                list-style: none;
                margin: 0 8px 0 0;
                padding: 0;
            }

            #${WIDGET_ID} .wk-level-progress__pill {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 6px 12px;
                border-radius: 999px;
                font-size: 16px;
                font-weight: 700;
                line-height: 1.2;
                white-space: nowrap;
                text-decoration: none;
                cursor: pointer;
                background: var(--color-wk-panel-background, rgba(0, 0, 0, 0.06));
                color: var(--color-text, #333333);
                border: 1px solid var(--color-wk-panel-border, rgba(0, 0, 0, 0.12));
                transition: filter 0.15s ease, border-color 0.15s ease;
            }

            #${WIDGET_ID} .wk-level-progress__pill:hover,
            #${WIDGET_ID} .wk-level-progress__pill:focus-visible {
                text-decoration: none;
                color: var(--color-text, #333333);
                border-color: var(--color-pink, #ff00aa);
                filter: brightness(0.96);
            }

            #${WIDGET_ID} .wk-level-progress__track {
                display: block;
                position: relative;
                width: 112px;
                height: 14px;
                border-radius: 999px;
                overflow: hidden;
                background: rgba(0, 0, 0, 0.18);
                border: 1px solid var(--color-wk-panel-border, rgba(0, 0, 0, 0.16));
                box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.3);
            }

            @media (max-width: 1320px) {
                #${WIDGET_ID} .wk-level-progress__track {
                    width: 80px;
                }
            }

            #${WIDGET_ID} .wk-level-progress__apprentice {
                display: block;
                position: absolute;
                inset: 0 auto 0 0;
                width: 0%;
                border-radius: 999px;
                background: var(--color-pink, #ff00aa);
                opacity: 0.28;
                transition: width 0.35s ease;
            }

            #${WIDGET_ID} .wk-level-progress__fill {
                display: block;
                position: relative;
                height: 100%;
                width: 0%;
                border-radius: 999px;
                background: linear-gradient(
                    180deg,
                    #ff5cc8 0%,
                    var(--color-pink, #ff00aa) 55%,
                    #cc0088 100%
                );
                box-shadow:
                    inset 0 1px 1px rgba(255, 255, 255, 0.55),
                    0 0 6px rgba(255, 0, 170, 0.35);
                transition: width 0.35s ease;
            }

            #${WIDGET_ID} .wk-level-progress__fill::after {
                content: '';
                position: absolute;
                top: 2px;
                left: 4px;
                right: 4px;
                height: 4px;
                border-radius: 999px;
                background: linear-gradient(
                    180deg,
                    rgba(255, 255, 255, 0.65) 0%,
                    rgba(255, 255, 255, 0) 100%
                );
                pointer-events: none;
            }

            #${WIDGET_ID} .wk-level-progress__percent {
                font-size: 14px;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
                color: var(--color-pink, #ff00aa);
            }
        `;
        document.head.appendChild(style);
    }

    async function getUserLevel() {
        if (window.wkof.user && typeof window.wkof.user.level === 'number') {
            return window.wkof.user.level;
        }

        const userData = await window.wkof.Apiv2.get_endpoint('user');
        const level = userData?.level ?? userData?.data?.level;
        if (typeof level !== 'number') {
            throw new Error('Could not read user level from WKOF Apiv2.');
        }
        return level;
    }

    function isPassed(item) {
        const assignment = item.assignments;
        if (!assignment) return false;
        return Boolean(assignment.passed_at) || assignment.srs_stage >= GURU_STAGE;
    }

    function isApprentice(item) {
        const assignment = item.assignments;
        if (!assignment || isPassed(item)) return false;
        return assignment.srs_stage >= 1 && assignment.srs_stage < GURU_STAGE;
    }

    function getSrsProgressSteps(item) {
        const assignment = item.assignments;
        if (!assignment) return 0;
        if (isPassed(item)) return GURU_STAGE;
        if (typeof assignment.srs_stage === 'number' && assignment.srs_stage > 0) {
            return Math.min(GURU_STAGE - 1, assignment.srs_stage);
        }
        return 0;
    }

    async function getLevelProgress(level) {
        const items = await window.wkof.ItemData.get_items({
            wk_items: {
                options: {
                    assignments: true,
                },
                filters: {
                    level: String(level),
                    item_type: ['rad', 'kan'],
                },
            },
        });

        const activeItems = items.filter((item) => !item.data?.hidden_at);
        const radicals = activeItems.filter((item) => item.object === 'radical');
        const kanji = activeItems.filter((item) => item.object === 'kanji');

        const radicalsTotal = radicals.length;
        const radicalsPassed = radicals.filter(isPassed).length;
        const radicalsApprentice = radicals.filter(isApprentice).length;

        const kanjiTotal = kanji.length;
        const kanjiRequired = Math.ceil(kanjiTotal * PASS_RATIO);
        const kanjiPassed = kanji.filter(isPassed).length;
        const kanjiApprentice = kanji.filter(isApprentice).length;

        // SRS-weighted progress across all current-level radicals and the 90% kanji required to level up.
        // Each item contributes 0..5 steps (Locked/Lesson = 0, Apprentice 1-4 = 1-4, Guru+ = 5).
        const radicalSteps = radicals.reduce((sum, item) => sum + getSrsProgressSteps(item), 0);
        const topKanjiSteps = kanji
            .map(getSrsProgressSteps)
            .sort((a, b) => b - a)
            .slice(0, kanjiRequired)
            .reduce((sum, steps) => sum + steps, 0);

        const totalRequiredItems = radicalsTotal + kanjiRequired;
        const totalMaxSteps = totalRequiredItems * GURU_STAGE;
        const totalCurrentSteps = radicalSteps + topKanjiSteps;

        let weightedPercent;
        if (kanjiRequired === 0 || kanjiPassed >= kanjiRequired) {
            weightedPercent = 100;
        } else if (totalMaxSteps > 0) {
            // Cap at 99% until enough kanji have actually reached Guru
            weightedPercent = Math.min(99, Math.round((totalCurrentSteps / totalMaxSteps) * 100));
        } else {
            weightedPercent = 100;
        }

        // Soft underlay showing how many required items (radicals + kanji) have been started (Apprentice or Guru+)
        const startedRadicals = radicalsPassed + radicalsApprentice;
        const startedKanji = Math.min(kanjiRequired, kanjiPassed + kanjiApprentice);
        const startedPercent =
            totalRequiredItems > 0
                ? Math.min(
                      100,
                      Math.round(((startedRadicals + startedKanji) / totalRequiredItems) * 100)
                  )
                : 100;

        return {
            level,
            radicalsTotal,
            radicalsPassed,
            radicalsApprentice,
            kanjiTotal,
            kanjiRequired,
            kanjiPassed,
            kanjiApprentice,
            weightedPercent,
            startedPercent,
        };
    }

    function isVisible(el) {
        return Boolean(el && el.isConnected && el.getClientRects().length > 0);
    }

    function findFirstVisible(selector, transform) {
        const nodes = document.querySelectorAll(selector);
        for (const node of nodes) {
            const target = transform ? transform(node) : node;
            if (isVisible(target)) return target;
        }
        return null;
    }

    function findInsertAnchor() {
        // Prefer inserting directly to the left of WaniKani Dashboard Level Display
        const levelBadge = document.getElementById(LEVEL_DISPLAY_ID);
        if (isVisible(levelBadge)) {
            return levelBadge;
        }

        // Next prefer to the left of WaniKani Dark Mode toggle
        const darkModeToggle = document.getElementById(DARK_MODE_TOGGLE_ID);
        if (isVisible(darkModeToggle) && darkModeToggle.closest('header, .global-header')) {
            return darkModeToggle;
        }

        // Otherwise insert directly to the left of the visible avatar section
        const accountFromBtn = findFirstVisible(
            '.sitemap__section-header--account',
            (el) => el.closest('.sitemap__section, li') || el
        );
        if (accountFromBtn) return accountFromBtn;

        const accountSection = findFirstVisible('.sitemap__section--account');
        if (accountSection) return accountSection;

        const avatarEl = findFirstVisible(
            'header .sitemap__avatar, header .user-avatar, .global-header .sitemap__avatar',
            (el) => el.closest('.sitemap__section, li, button, a') || el
        );
        if (avatarEl) return avatarEl;

        const lastSitemapItem = findFirstVisible(
            '.global-header ul.sitemap > li:last-child, header ul.sitemap > li:last-child'
        );
        if (lastSitemapItem) return lastSitemapItem;

        return null;
    }

    function waitForInsertAnchor(timeoutMs = 2500) {
        const existing = findInsertAnchor();
        if (existing) return Promise.resolve(existing);
        if (!document.body) return Promise.resolve(null);

        return new Promise((resolve) => {
            const observer = new MutationObserver(() => {
                const anchor = findInsertAnchor();
                if (anchor) {
                    observer.disconnect();
                    clearTimeout(timer);
                    resolve(anchor);
                }
            });

            const timer = setTimeout(() => {
                observer.disconnect();
                resolve(null);
            }, timeoutMs);

            observer.observe(document.body, { childList: true, subtree: true });
        });
    }

    function createOrUpdateWidget(anchor, progress) {
        let widget = document.getElementById(WIDGET_ID);

        if (widget && !isVisible(widget)) {
            widget.remove();
            widget = null;
        }

        if (!widget) {
            const parentTag = anchor.parentElement?.tagName;
            const tagName = parentTag === 'UL' || parentTag === 'OL' ? 'li' : 'div';

            widget = document.createElement(tagName);
            widget.id = WIDGET_ID;
            if (tagName === 'li') {
                widget.className = 'sitemap__section wk-level-progress';
            }

            const pill = document.createElement('a');
            pill.className = 'wk-level-progress__pill';
            pill.href = `/level/${progress.level}`;

            const track = document.createElement('span');
            track.className = 'wk-level-progress__track';
            track.setAttribute('role', 'progressbar');
            track.setAttribute('aria-valuemin', '0');
            track.setAttribute('aria-valuemax', '100');

            const apprenticeBar = document.createElement('span');
            apprenticeBar.className = 'wk-level-progress__apprentice';

            const fillBar = document.createElement('span');
            fillBar.className = 'wk-level-progress__fill';

            track.append(apprenticeBar, fillBar);

            const percent = document.createElement('span');
            percent.className = 'wk-level-progress__percent';

            pill.append(track, percent);
            widget.append(pill);

            anchor.before(widget);
        }

        const pillEl = widget.querySelector('.wk-level-progress__pill');
        const trackEl = widget.querySelector('.wk-level-progress__track');
        const apprenticeEl = widget.querySelector('.wk-level-progress__apprentice');
        const fillEl = widget.querySelector('.wk-level-progress__fill');
        const percentEl = widget.querySelector('.wk-level-progress__percent');

        const tooltipLines = [
            `Level ${progress.level} Progress: ${progress.weightedPercent}% (SRS-weighted)`,
            `Kanji passed (Guru+): ${progress.kanjiPassed} / ${progress.kanjiRequired} needed (${progress.kanjiTotal} total)`,
            `Kanji in Apprentice: ${progress.kanjiApprentice}`,
            `Radicals passed (Guru+): ${progress.radicalsPassed} / ${progress.radicalsTotal} (${progress.radicalsApprentice} in Apprentice)`,
        ];

        if (pillEl) {
            pillEl.href = `/level/${progress.level}`;
            pillEl.title = tooltipLines.join('\n');
            pillEl.setAttribute(
                'aria-label',
                `Level ${progress.level} progress: ${progress.weightedPercent}% (${progress.kanjiPassed} of ${progress.kanjiRequired} required kanji passed)`
            );
        }

        if (trackEl) {
            trackEl.setAttribute('aria-valuenow', String(progress.weightedPercent));
        }

        if (apprenticeEl) {
            apprenticeEl.style.width = `${progress.startedPercent}%`;
        }

        if (fillEl) {
            fillEl.style.width = `${progress.weightedPercent}%`;
        }

        if (percentEl) {
            percentEl.textContent = `${progress.weightedPercent}%`;
        }
    }

    async function renderProgress() {
        try {
            injectStyles();
            const [level, anchor] = await Promise.all([
                getUserLevel(),
                waitForInsertAnchor(),
            ]);

            if (!anchor) return;
            const progress = await getLevelProgress(level);

            // Re-check anchor in case companion scripts mounted while fetching items
            const currentAnchor = findInsertAnchor() || anchor;
            createOrUpdateWidget(currentAnchor, progress);
        } catch (err) {
            console.error(`[${SCRIPT_NAME}]`, err);
        }
    }

    function initPage() {
        window.wkof.include('Apiv2, ItemData');
        window.wkof.ready('Apiv2, ItemData').then(renderProgress);
    }

    // Use WKOF's built-in Turbo support (wkof.on_pageload) when available,
    // falling back to turbo:load for older versions of WKOF.
    if (typeof window.wkof.on_pageload === 'function') {
        window.wkof.on_pageload(/.*/, initPage);
    } else {
        document.addEventListener('turbo:load', initPage);
        initPage();
    }
})();
