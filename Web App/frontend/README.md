# E-Cashier Frontend - React + Vite

## Prerequisites
- Node.js 18+ and npm
- VS Code (recommended)

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Backend API URL
Edit `src/services/api.js` and update the API_BASE_URL if your backend is running on a different port:
```javascript
const API_BASE_URL = 'https://localhost:7263/api';
```

### 3. Run Development Server
```bash
npm run dev
```

The application will be available at: `http://localhost:5173`

### 4. Build for Production
```bash
npm run build
```

The production build will be in the `dist/` folder.

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   └── ProtectedRoute.jsx    # Route protection wrapper
│   ├── pages/
│   │   ├── RegisterPage.jsx      # Student registration
│   │   ├── LoginPage.jsx         # Login page
│   │   ├── DashboardPage.jsx     # Main dashboard
│   │   ├── NewPaymentPage.jsx    # Payment initiation
│   │   └── PaymentHistoryPage.jsx # Payment history
│   ├── services/
│   │   └── api.js                # API service layer
│   ├── App.jsx                   # Main app with routing
│   ├── main.jsx                  # Entry point
│   └── index.css                 # Global styles
├── public/                       # Static assets
├── index.html                    # HTML template
├── package.json                  # Dependencies
└── vite.config.js               # Vite configuration
```

## Features

### Authentication
- Student registration with validation
- Login with JWT token storage
- Protected routes requiring authentication
- Automatic token attachment to API requests

### Payment Management
- Initiate new payments with PayMongo integration
- View payment history with status tracking
- Real-time payment status updates
- Support for multiple payment types

### User Interface
- Responsive design
- Clean and intuitive navigation
- Form validation
- Error handling and user feedback

## API Integration

The frontend communicates with the backend API using Axios:
- Base URL: `https://localhost:7263/api`
- JWT tokens stored in localStorage
- Automatic authorization header injection

### Available API Endpoints
- `POST /auth/register` - Register new student
- `POST /auth/login` - Login and get JWT
- `GET /payments/history` - Get payment history
- `POST /payments/initiate` - Initiate payment

## Development Notes

### HTTPS Certificate Warning
When running the backend with HTTPS in development, you may see a certificate warning in the browser. You can:
1. Accept the certificate in your browser
2. Or configure the backend to use HTTP in development

### CORS Configuration
The backend is configured to allow requests from:
- `http://localhost:5173` (Vite default)
- `http://localhost:3000` (Alternative port)

If you change the frontend port, update the CORS policy in the backend's `Program.cs`.

## Troubleshooting

### Cannot connect to backend
- Ensure the backend is running on `https://localhost:7263`
- Check CORS configuration
- Verify SSL certificate is accepted

### JWT token issues
- Clear localStorage and login again
- Check token expiration (7 days by default)
- Verify JWT configuration matches backend

### PayMongo redirect issues
- Ensure PayMongo API keys are configured in backend
- Check webhook URL configuration
- Verify payment status updates
