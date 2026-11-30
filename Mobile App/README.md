# ACLC ePay — Mobile App

Expo (React Native) client for the existing `Web App/backend` API.

## Features

- Login with email or USN (same JWT as the web app)
- Balance summary and fee list
- Select unpaid periods and pay through PayMongo checkout
- Payment history
- Session persisted on the device

## Run

1. Start the backend so it listens on your LAN (required for a physical phone):

   ```bash
   cd "Web App/backend"
   dotnet run
   ```

   `launchSettings.json` binds `http://0.0.0.0:5000`. Allow the port through
   Windows Firewall if prompted.

2. Start the mobile app:

   ```bash
   cd "Mobile App"
   npm install
   npm start
   ```

3. Scan the QR code with Expo Go (Android/iOS).

The API URL is derived from the Expo dev-server host automatically
(`http://<your-PC-LAN-IP>:5000/api`). To point elsewhere, set `OVERRIDE` in
`src/api.js`.

## Notes

- Payments open the PayMongo `checkoutUrl` in the device browser.
- USN is the `StudentNumber` value used by the web/back end.
- HTTP is allowed for local development (cleartext / ATS exceptions in
  `app.json`). Use HTTPS before shipping.
