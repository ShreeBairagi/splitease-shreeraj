# SplitEasy MERN mockup

This is a React + Express version of the SplitEasy frontend. The backend currently uses a local JSON file so the product can demonstrate multiple users and shared group updates before MongoDB is connected.

## Run locally

1. Run `npm install` once.
2. Run `npm run dev`.
3. Open the `Local` URL printed by Vite in the terminal. If port `5173` is already occupied, Vite automatically selects the next available port.

Vite serves the React app and proxies `/api` requests to the Express server on port `4300`. For a production-style local run, use `npm run build` and then `npm start`; Express serves the built frontend and API.

## Mock user flows

- Sign in as one of the seeded users or create a local preview account.
- Use **Preview as** in the top bar to view the app as another user.
- Add someone in **Group members**. That person then appears in later expense split forms.
- Add an expense, choose its payer and the members sharing it, and view the resulting personal balances and settlement suggestions.
- Profile edits, groups, members, expenses, and settlements are saved to `server/data/mock-db.json` and can be reset by stopping the server and deleting that generated file. The next server start copies fresh data from `server/data/seed.json`.

## Current mockup limits

There is no MongoDB connection, real authentication, password verification, email invitation, or multi-server synchronization yet. Sign-in is a local preview selector. The JSON file is shared by users of this running copy of the app, but it is not safe for production.

The REST boundary lives under `/api`. When MongoDB is introduced, replace the file-backed data adapter with MongoDB/Mongoose models for `User`, `Group`, `Expense`, and `Settlement`, while keeping the React screens and their API calls. The main membership relationship is `Group.members` referencing user IDs; expenses store a payer ID and a map of participant IDs to their currency shares.
