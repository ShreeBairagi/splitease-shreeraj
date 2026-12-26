# SplitEasy MERN mockup

This is a React + Express version of the SplitEasy frontend. The backend currently uses a local JSON file so the product can demonstrate multiple users and shared group updates before MongoDB is connected.

## Run locally

1. Run `npm install` once.
2. Run `npm run dev`.
3. Open the `Local` URL printed by Vite in the terminal. If port `5173` is already occupied, Vite automatically selects the next available port.

Vite serves the React app and proxies `/api` requests to the Express server on port `4300`. For a production-style local run, use `npm run build` and then `npm start`; Express serves the built frontend and API.

## Week 2 backend (Express + MongoDB Atlas)

The real backend is in `server/` and has its own packages. The app's **Saved Data** page uses it; the other screens still use the mock API in `mock-server/`.

You need Node.js 20.19 or newer and a free MongoDB Atlas cluster.

**Terminal 1, the server:**

1. `cd server`, then `npm install`.
2. Copy `.env.example` to `.env` and put your own Atlas connection string in `MONGO_URI`.
3. `npm run dev`. It prints "Connected to MongoDB" and listens on http://localhost:5001.

**Terminal 2, the React app (client):**

1. In the main folder, `npm install`.
2. `npm run dev`, then open the `Local` URL, sign in with a demo account and choose **Saved Data** (sidebar on desktop, profile menu on phones).

If the API runs somewhere else, set `VITE_API_URL` (for example `https://example.com/api`) when starting or building the client.

| Method and path | What it does | Success |
|---|---|---|
| `GET /api/people` | List all people | 200 |
| `POST /api/people` | Add a person: `{ name }`. Duplicates are rejected | 201 |
| `DELETE /api/people/:id` | Remove a person and their expenses | 200 |
| `GET /api/expenses` | List all expenses, newest first | 200 |
| `POST /api/expenses` | Add an expense: `{ description, amount, paidBy }` | 201 |
| `PUT /api/expenses/:id` | Edit an expense (same body) | 200 |
| `DELETE /api/expenses/:id` | Delete an expense | 200 |

To test every route, keep the server running and run `npm run test:routes` inside `server/` in another terminal.

Bad input returns 400 and an unknown id returns 404, both as `{ "error": "..." }`. `paidBy` is the name of a saved person.

## Mock user flows

- Sign in as one of the seeded users or create a local preview account.
- Open the profile (avatar, top right) and use **Preview as** to view the app as another user.
- Press **Add members** on a group card (My Groups) or in the group page. Enter a name and email; the person is added to the mock data and appears in later expense split forms. No invitation email is sent.
- Add an expense, choose its payer and the members sharing it, and view the resulting personal balances and settlement suggestions.
- Profile edits, groups, members, expenses, and settlements are saved to `mock-server/data/mock-db.json` and can be reset by stopping the server and deleting that generated file. The next server start copies fresh data from `mock-server/data/seed.json`.

## The money workflow (what each screen does)

- **Add an expense** (say Aman pays ₹4,000 among 4): it appears in *All Expenses* for everyone in the group, each person's row says only what it means for them ("You are owed ₹3,000" / "You owe ₹1,000"), and the group's activity log gets an entry.
- **Settle Up** shows two totals, *You owe* and *You are owed*, then a list of people for each. Tap a person to open their page (`#/settle/person/:id`): **Unpaid** and **Paid** tabs, one row per expense.
  - Something you owe: **Pay** opens the pay screen with *Pay in full* or *Pay part*.
  - Something you are owed: **Remind** (ping, once per expense per person per day) or **Close** (they paid outside the app; the payer confirms).
  - *Expenses I paid* shows "1/3 paid" per expense; *Settlement history* lists past payments, filterable by group.
- **Privacy:** each person sees only their own calculation. Payments and reminders are activity entries with `userIds`, so only the two people involved see them; "expense added" and "over budget" entries are for the whole group.
- **Budget alert:** the Add / Edit expense screen warns before saving when the expense would put the group over its budget (it never blocks saving); the group page, group card and Overview show an "Over budget" message; the activity log gets "Goa Trip 2026 is ₹X over its budget". The rule is `shared/budget.js`.

### What stays in the frontend and what moves to the backend

Stays in the frontend (React, `client/src/`): every screen and its layout, wording, the Unpaid / Paid tabs, the totals and people lists (`client/src/features/settlements/settleModel.js`), the personal line on expense rows, the budget warning while typing, the button states (Reminded, disabled while saving) and the rule for who sees which activity entry on screen.

Moves to the backend when MongoDB is added (`server/`, same URLs so the screens do not change): saving everything permanently (the live site currently keeps data in temporary storage), real sign-in with hashed passwords and a session or token (sign-in is a preview selector today), **enforcing privacy on the server** (today `/api/state` sends everything and the screens hide what is not yours), checking who is allowed to do what (only the payer may remind or close, only members of a group may add to it, all from the signed-in user instead of a `from` in the request), saving a payment and its activity entry in one step so two people paying at once stay correct, sending the actual reminder (push or email) and limiting it to one per day, writing the activity entries and the over-budget entry on every change, real timestamps instead of "Today", and paging long lists.

## Current mockup limits

There is no MongoDB connection, real authentication, password verification, email invitation, or multi-server synchronization yet. Sign-in is a local preview selector. The JSON file is shared by users of this running copy of the app, but it is not safe for production.

The REST boundary lives under `/api`. When MongoDB is introduced, replace the file-backed data adapter with MongoDB/Mongoose models for `User`, `Group`, `Expense`, and `Settlement`, while keeping the React screens and their API calls. The main membership relationship is `Group.members` referencing user IDs; expenses store a payer ID and a map of participant IDs to their currency shares.

## Where things live

The UI follows the Figma file (https://www.figma.com/design/BgSabCFfbCnWjIcnoo9tab/SplitEasy). Each feature folder owns its screens, its small components and its own CSS file.

```
client/src/
  main.jsx, App.jsx          Entry point; App picks the page from the current route
  app/
    AppContext.jsx           useApp(): loaded data, signed-in user, run(action) which calls the API and reloads
    routes.js                Hash routes (#/groups/g-goa) and navigate()/goBack()
  shell/                     Header, floating bottom navigation, <Screen> wrapper used by every page
  styles/                    Design tokens (colours, sizes), reset, buttons
  components/                Avatar, Modal, FormActions
  features/
    overview/                Home: balance tiles, your groups, spending donut, recent lists
    groups/                  My Groups, group card, create/edit group form, Group Details page, Add members dialog
    expenses/                All Expenses list, Add/Edit expense page, the four split inputs, delete confirmation
    settlements/             Settle Up (owe / owed people), person page, pay, remind, close, history
    activity/                Activity Log page
    auth/                    Login page, profile drawer, "Preview as"
  services/                  EVERY call to the backend, one file per feature (change these for a new API)
  hooks/, utils/             Theme, money/date formatting, localStorage

shared/                      Business rules used by BOTH server and React (no React or Express code)
  splits.js                  Evenly / Exact / Shares / Percent maths in whole paise, always adds up to the total
  balances.js                Net balance per person and the "who pays whom" list
  payments.js                Payment requests, part payments and outside settlements (shapes explained at the top)

mock-server/                 Express mock API (the real backend will go in server/)
  index.js                   Wires the routers together and serves the built app
  routes/                    auth.js, users.js, groups.js (+ members), expenses.js, settlements.js
  store.js                   JSON-file "database" (replace with MongoDB models later)
  helpers.js                 Id creation, name/email checks, logActivity()
  data/seed.json             Starting data; mock-db.json is the live copy (created on first run, git-ignored)

work/qa/audit-api.mjs        API audit: run `node work/qa/audit-api.mjs`
```

### Which file do I change for...

- A screen's look: that feature's `.css` file. Colours come from `client/src/styles/tokens.css`.
- A split rule or balance rule: `shared/splits.js` or `shared/balances.js` (server and screens both use them).
- A new API call: add a route in `mock-server/routes/<feature>.js` and a function in `client/src/services/<feature>.js`.
- Switching to MongoDB: replace `mock-server/store.js` and the route bodies; the services and screens stay the same.

## Data shapes

```
user        { id, name, email, avatarUrl, role }
group       { id, name, startDate, endDate, budget, members: [userId] }
expense     { id, groupId, title, category, amount, date, paidBy, splitMethod, splits: { userId: amount } }
settlement  { id, groupId, from, to, amount, date }       a payment for one expense also has expenseId (or requestId), method 'app' | 'outside'
reminder    { id, payableId, from, to, amount, at }       "ping" from the person owed to one member
paymentRequest { id, title, amount, date, paidBy, splitMethod, splits }
activity    { id, groupId, text, date, userIds? }         newest first; with userIds only those people see it
```

Balances are never stored. They are calculated from expenses and settlements, so editing or deleting an expense or recording a settlement always leaves them correct. Groups have no maximum size.
