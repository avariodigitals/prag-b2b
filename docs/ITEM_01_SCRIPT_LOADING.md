# Item 1 — script embed handling

Date: 21 December 2026. State: **implemented and verified locally; not deployed**.

## Before

The live homepage audit recorded a script-insertion `SyntaxError` with `Unexpected token '<'`. A subsequent public-render check found two HTML script tags in the corporate Admin head snippet, which the layout passed as one inline JavaScript body. Both corporate and shop code used the same raw-inline handling for their custom script settings.

## Change

Added an embed-format adapter and an `AdminScripts` component on both frontends. Plain JavaScript keeps its existing behaviour. HTML script embeds become separate external or inline Next Scripts, preserving applicable IDs, script types, async/defer and relevant source attributes. Comments, noscript contents and non-script HTML remain inert. Script bodies are not HTML-entity decoded. Loading stays deferred; content rendering and ISR behaviour are preserved.

This accepts trusted administrator snippets; it is not a sanitizer or a new way to admit untrusted scripts. Attributes outside the explicitly supported set are not executed as inline HTML event handlers.

## Proof

- All **32** regression tests passed, including **12** embed tests covering both sites. The tests reproduce the old parse exception and check executable inline bodies, external attributes, inert wrappers, raw JavaScript and deferred component output.
- Both production builds passed, including TypeScript and static generation.
- An isolated local Next.js browser fixture reproduced the same old exception and then showed **PASS** for the new path: inline sequence **3/3**, external script execution **1/1**, new-path runtime exceptions **0**.
- The intentionally failing before case is isolated in an iframe; the after case runs through the changed Next Script component. No real analytics scripts or production settings are used.

Evidence: `evidence/2026-12-21-script-fix/` contains the screenshot, visible result, fixture source archive, test output, verification record and checksums. The fixture's node_modules are deliberately excluded; use the project's installed dependencies to reproduce it.

![Isolated browser verification](evidence/2026-12-21-script-fix/local-browser-proof.jpg)

## Release and remaining console work

The user has explicitly requested **no deployment**. No portal scripts, campaign settings or published containers were changed.

Before a future release, reconcile the configured and legacy GTM references. Correctly parsing a previously unexecuted embed can activate its tags; that must be assessed against the chosen provider ownership. This code fix does not decide which container should own measurement.

The four CSP/fetch messages relating to two Meta-initiated connections are a separate console item. Their authorised endpoint ownership and event impact still need verification. Do not expand the CSP merely to hide the messages. Production console clearance remains pending a separately authorised release and browser retest.
