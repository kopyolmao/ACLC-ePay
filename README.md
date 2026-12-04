# ACLC ePay

## Structure

- `Web App/` — Web application (frontend + backend).
- `Mobile App/` — Expo (React Native) client for the same backend.

## One-click Windows setup

Double-click **`Start-ECashier.bat`** at the repository root. It:

- checks for Node.js 18+, the .NET 8 SDK, and SQL Server Express;
- offers to install missing prerequisites automatically with `winget` (UAC prompt);
- installs the frontend and backend packages on first run;
- starts the API and web app in separate windows and opens `http://localhost:5173`.

Admin login after the first run: `admin@ecashier.com` / `admin123`.

Internet access is needed the first time so `winget` can download missing prerequisites and `npm` can install packages.

## Run Web App

From `Web App/`:

```bash
npm install --prefix frontend
npm run dev
```

Open http://localhost:5173

## `.env` policy (intentional)

**Do not add `.env` / `.env.*` back to `.gitignore`.** because is a school project in a **private** repository; i intentionally track `.env` files even if they contain credentials/config. Future contributors: do not "secure" the repo by gitignoring `.env` that would undo the project’s chosen setup. If you need to change this, confirm with the repo owner first.
