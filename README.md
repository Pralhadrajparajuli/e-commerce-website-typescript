# E-commerce Store

The React/Vite frontend and Express/Mongoose backend are written in TypeScript.
The frontend uses React Hook Form with Zod for login, registration, and admin
product form validation, and Jest with React Testing Library for UI tests.

## Frontend

```sh
npm install
npm run dev
npm run build
npm test
npm run lint
```

## Backend

```sh
npm --prefix backend install
npm --prefix backend run dev
npm --prefix backend run build
npm --prefix backend test
npm --prefix backend start
```

Set the backend environment variables required by the server before starting
it. The frontend expects the API at `http://localhost:5001`.

### eSewa and Khalti sandbox payments

Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`,
`JWT_SECRET`, and the sandbox credentials from your eSewa and Khalti merchant
accounts. Keep `ESEWA_PRODUCT_CODE=EPAYTEST` for eSewa UAT. Never commit
`backend/.env`.

Catalog prices are treated as NPR. The backend recalculates the total from
database prices, initiates payments with the selected provider, and creates an
order only after its server-side payment verification succeeds. eSewa UAT and
Khalti sandbox credentials/accounts are required; a successful local build does
not verify a live provider transaction.

## Tests

Add UI tests beside the relevant component or page using `.test.tsx`. Jest runs
tests in the jsdom environment; React Testing Library helpers and
`@testing-library/jest-dom` matchers are available.
