# Toybox Tag

3D pass-the-bomb and tag for tiny toys in a giant bedroom. Up to 8 players in a room, on computers and phones.

- `public/` the game. `sim.js` (movement and gadgets), `match.js` (rules) and `bots.js` run in the browser and on the server.
- `worker/` the Cloudflare server. Each room is one Durable Object, and `room.js` holds the room logic.
- `server.js` the same server for your own computer: `npm install`, `npm start`, then open http://localhost:3000
- `public/maps.js` layouts and working parts of every map, `public/room.js` how they look, `public/nav/` where bots can go.
- After changing a layout, run `npm run nav` (or `npm run nav kitchen`) so the bots learn it, then `node test/stars.mjs` and `node test/bots-rounds.mjs`.
- `node test/bots-online.mjs` plays a full online round with fake players. `LAG=90 npm start` adds delay to test with.

Deploying: Cloudflare builds and publishes this repository by itself when `main` changes.
