# Bay Đi Đừng Cáu

The flight keeps the existing three difficulties, shared Arcade identity,
leaderboard modes, local record key and Vietnam-date daily seed. Physics and
collisions run at 120 Hz, independent of painting. Previous positions and world
distance interpolate each display frame, including screens above 60 Hz.

`render.js` paints original 3D-style artwork locally with cached lighting,
rounded bodies, layered wings, highlights and shaded facets. It does not load
external art, a 3D engine, textures, models or fonts. Clouds, three mountain
layers and ground use truly periodic tiles. Unlike regenerating mountains from
an index after a modulo reset, wrapping cannot change their silhouette. Sky
gradients are cached per viewport; wall sprites have a bounded 32-entry cache.
The output canvas caps DPR at 1.5 and area at 2.4 million pixels. Resize only
reallocates it if pixel dimensions change. HUD writes occur at most every
80 ms and stable text is retained; unrelated class changes do not scan for
account dialogs. The 320-unit mobile world retains 1.3 seconds of reaction time.

Collecting three consecutive stars awards 30 points times the current combo
and removes 1.5 seconds from the remaining dash cooldown, never below zero.
Passing a star without collecting it resets the collection streak; earned
points and the best streak remain. Restart clears temporary rewards. No new
currency, payment, account requirement or tracking is introduced.

Validation: `node --test tests/ncn-flight.test.cjs` covers seeded routes,
corridors, collisions, shielding, dash, pause, scoring, collection streaks,
restart, interpolation samples and mobile reaction time.
`node tests/browser/ncn-flight.mjs` checks real keyboard/touch/hold/cancel,
HUD/rewards, pause/help/replay, preserved records, desktop/mobile layout,
125 Hz interpolation, pixel continuity through each tile wrap, bounded
buffers and a six-times CPU throttle. `NCN_BUILT_TEST=1` repeats the interaction
checks against `dist`; run `node scripts/build-public.mjs` first. All browser
requests are intercepted on a synthetic HTTPS origin with fixture identities
and scores; production data is never written by tests. Performance timings
describe the test environment, not a guarantee for every physical device.
