# Mythmallow

A turn-based match-3 duel for phones. Two players share one board: 4 rounds, 2 moves a turn, highest score wins.

Play: https://mythmallow.vercel.app (pushing to `main` deploys it)

    npm install
    npm start        # http://localhost:8080 (set PORT to change it)
    npm test

- `public/` is the whole game: plain scripts, no build step. Opened without the server it still plays: computer rivals, two players on one phone, cup, event, album and league.
- `public/rules.js` holds the rules. The browser and the server run the same file, so every move is checked on the server in online matches.
- `api/ws.js` is the Vercel entry for the match server; `server/index.js` runs the same thing on any Node host. `node tools/live-check.js wss://host/api/ws` plays a whole duel against a running server.
- `server/` pairs players and referees online matches. Set `REDIS_URL` (or `KV_URL`) to keep matches across restarts or run several copies; without it they live in memory.

## Android app

`android/` wraps `public/` in a small native app (Android 8 or later). The game files are inside the app, so everything but online duels works without a connection; duels use the live match server. Needs the Android SDK (`ANDROID_HOME`) and Gradle 8.13 or later.

    cd android
    MYTH_KEY_PASS=... gradle assembleRelease -PkeyFile=/path/to/mythmallow.jks

The signing key is not in this repository. Updates must be signed with the same key, with a higher `versionCode` in `app/build.gradle`. If `rules.js` changes, release a new app too: phones and server must run the same rules.

Known limits: coins, unlocks and stickers are saved on the phone, so the server cannot check that a player really owns a booster. The weekly league is made of computer players. There are no accounts and no payments.
