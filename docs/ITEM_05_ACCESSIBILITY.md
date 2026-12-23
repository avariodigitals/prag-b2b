# Item 5 — contrast and link descriptions

Date: 21 December 2026. State: **recorded source improvements implemented locally; browser/manual acceptance pending**.

Before evidence: the saved homepage mobile and desktop audits each report Accessibility **97**, **15** low-contrast elements and **3** generic visible solution links. The exact affected groups and before/target/after register are in `WEBSITE_BASELINE_AND_TARGETS.md`.

All fifteen recorded homepage text elements now use #666666 instead of #787878. The calculated contrast is **5.50:1 on #fafafa** and **5.74:1 on white**, above the 4.5:1 normal-text target for these colour pairs. This calculation does not certify every rendered state, background or screen-reader journey.

The three generic solution links now display their solution names, while descriptive configured labels are retained. Calculator quantity buttons include their appliance names, and the recorded calculator text colours were strengthened separately.

The footer's known assessment-label/calculator-destination combination now displays **Use the Power Calculator**. Its destination remains `/power-calculator`. The corresponding Admin default matches that label; an existing stored copy of the old label is handled in the frontend. The actual assessment CTA remains a separate journey.

No production page has changed. Targets are zero repeated contrast/link findings in the tested scope, plus keyboard/focus, zoom, form labels/errors and screen-reader checks on representative templates. Browser after scans and manual journeys remain necessary before closing this category; a Lighthouse score alone is not whole-site conformance evidence.
