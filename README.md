# Toybox Tag

3D pass-the-bomb and tag for tiny toys in a giant bedroom. Up to 8 players in a room, on computers and phones.

- `public/` the game. `sim.js` (movement and room layout), `match.js` (rules) and `bots.js` run in the browser and on the server.
- `worker/` the Cloudflare server. Each room is one Durable Object, and `room.js` holds the room logic.
- `server.js` the same server for your own computer: `npm install`, `npm start`, then open http://localhost:3000
- After changing furniture in `sim.js`, run `npm run nav` so the bots learn the new layout.
- `node test/bots-online.mjs` plays a full online round with fake players. `LAG=90 npm start` adds delay to test with.

Deploying: Cloudflare builds and publishes this repository by itself when `main` changes.
