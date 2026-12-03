# CRUISE polish, realtime fixes, and paid backgrounds

## What will change
- Add a moustache brand mark and refine the nearby grid to three rounded 3:4 profile cards per row, with glossy purple accents.
- Compact the feed and refresh the signup page’s visual treatment.
- Surface currently live profiles in the feed and refresh the most-liked status highlight every 30 seconds.
- Fix chat opening and realtime inbox/message updates. Add a private, ten-second disappearing-photo send and view flow.
- Add user-customizable backgrounds in Settings, unlocked by a one-time R99 PayPal payment.

## Safety and verification
- Keep PayPal order creation and capture on the server; verify the completed amount and signed-in owner before granting access. The linked PayPal account is live, so no test charges will be made.
- Change homepage social/search wording only after the user supplies the exact accurate CRUISE title and description. No Google ranking can be promised.
- Do not display a verification badge without a real verification process. No admin account or credentials were created; none will be shared.
- Check the preview at mobile and desktop sizes and review the current build/runtime signals. Signed-in cross-account realtime behavior will be reported as unverified unless a real two-user session is available.

## Technical details
- Keep chat and profile reads browser-authenticated under existing row access rules; use unique, cleaned-up realtime subscriptions.
- Store background purchases and preferences in narrowly granted, row-protected tables. Use authenticated server functions for PayPal checkout and privileged entitlement recording.
- Use the existing private photo bucket and its expiry-aware access rules; never turn disappearing photos into public media.
