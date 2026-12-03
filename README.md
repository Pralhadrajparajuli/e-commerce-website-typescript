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

## Tests

Add UI tests beside the relevant component or page using `.test.tsx`. Jest runs
tests in the jsdom environment; React Testing Library helpers and
`@testing-library/jest-dom` matchers are available.
