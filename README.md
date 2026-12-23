# ShuttleRank
Find your court. Meet your next doubles partner.

Three ascending Pace strokes mark a place to play. Graphite anchors navigation and high contrast pins. Lime highlights the next action. Archivo keeps names and numbers legible. Rank belongs on a player's record, with the match and confirmation behind every change. Casual games welcome every level.

## Discovery order
|Priority|Display|Reason|
|---|---|---|
|1|Court map and accessible list|Compare location, session availability and hourly price before travelling|
|2|Events and groups|See who plays there and join or host|
|3|Players|Find a compatible partner by area and level|
|Detail|Match record|Check the score and opponent before accepting a rating change|

Mobile prototype built with Capacitor 8, React, TypeScript and Vite. The UI is bundled inside the app. All venues, prices, schedules, results and people are fictional. Map tiles require internet. Local browser storage only. No real bookings, messages, identity checks or rating service.

## Run on a phone or simulator
Install Node 22+, run `npm ci`, then choose the target.

- iOS with Xcode and a simulator installed — `npm run ios`
- Android with Android Studio, SDK and an emulator installed — `npm run android`

For interface smoke tests run `npm run dev` and then `npm test` with Chrome installed. Native projects use bundled assets and require no development server.

## Try it
1. Tap an hourly price, inspect the venue, and join an event.
2. Check in and record a game. The score stays pending in your profile.
3. Tap JR to confirm or dispute the separate opponent submission. Only confirmation changes the illustrative rating.
4. Open Players, choose a partner and plan a game. Copy the invitation to share manually.

The two arena illustrations were created with Gemini via Antigravity. Vector tiles by [OpenFreeMap](https://openfreemap.org), schema © [OpenMapTiles](https://openmaptiles.org). Map data © OpenStreetMap contributors. See https://www.openstreetmap.org/copyright.

## Pace sprint
See [design guidelines](BRAND.md) and [matchmaking research](MATCHMAKING.md). Court reviews, discussions, reactions and compressed images persist locally. Only use sample content. No server, photo sharing, moderation or verified identities are implemented.

### Account preview

On first launch choose Sign in, Sign up or Continue as guest. Guest mode is remembered locally. My profile also offers both account actions. Enter a sample email and use the displayed demo code 246810. Sign up previews a custom display name for this session. Sign in uses the Jamie Reyes sample profile. Both flows share the prototype’s sample data. Sign out resets the display name. No account is created and no email is stored or sent.

The local illustrations in public/illustrations also appear when a court search has no results and when the Friends list is empty.

## Verification screen review

With the local app running, use `node verify-account.mjs` to check **Continue → Verification** on both Sign in and Sign up. The same checks run in `npm test`. Review the `test-results/verify*.png` captures for both flows, including the short keyboard layout, focus, partial entry, error and completed states.

- Confirm six distinct digit boxes in one row and one labeled numeric entry for assistive technology. Check a leading zero, backspace, replacing a digit, and pasting a full code.
- Check the disabled action before the sixth digit and the inline error for an incorrect code. Change email should clear the code.
- On iOS, focus the email and code fields. Check the header clears the clock and the submit action remains reachable with the keyboard open. The browser suite checks the autofill hint and whole-value entry. The prototype does not send messages for testing live system autofill.
