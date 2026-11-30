# ACLC ePay

## Structure

- `Web App/` — Web application (frontend + backend).
- `Mobile App/` — Expo (React Native) client for the same backend.

## Run Web App

From `Web App/`:

```bash
npm install --prefix frontend
npm run dev
```

Open http://localhost:5173

## `.env` policy (intentional)

**Do not add `.env` / `.env.*` back to `.gitignore`.** because is a school project in a **private** repository; i intentionally track `.env` files even if they contain credentials/config. Future contributors: do not "secure" the repo by gitignoring `.env` that would undo the project’s chosen setup. If you need to change this, confirm with the repo owner first.
