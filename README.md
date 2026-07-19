# PCMart E-Commerce Project

## Summary
PCMart is a full-stack e-commerce application built with React, TypeScript, Vite, Express, MongoDB, Prisma/PostgreSQL, and Docker Compose. It supports customer shopping flows, admin management, user theming, account deletion, and local email testing with MailHog.

## Architecture Overview

### Frontend (React + TypeScript + Vite)
- User authentication (login/register/profile)
- Product browsing and search
- Shopping cart management
- Checkout and order history
- Product reviews
- Admin product and account management
- Theme persistence and light/dark mode support

### Backend (Express + MongoDB + Prisma)
- JWT authentication with role-based access
- User profile CRUD and account deletion
- Product catalog, search, and admin product management
- Cart and order processing
- Review submission and retrieval
- Admin activity logging and order statistics
- Email notifications via Nodemailer
- Secure account sync to `secure_accounts.json`

### Infrastructure (Docker Compose)
- MongoDB for app data
- PostgreSQL for Prisma/relational storage
- MailHog for local email testing
- Separate backend and frontend containers

## Quick Start (Docker)

1.  Open a terminal and run:
    Remove-Item -Force -Recurse 'backend\secure_accounts.json'
    New-Item -Path 'backend\secure_accounts.json' -ItemType File -Value '{}' -Force

2. Open a terminal and run:
   ```bash
   cd "Your File Location"
   docker compose -f infra/docker-compose.yml up -d --build
   ```
3. Open the frontend in your browser:
   - `http://localhost:5173`
4. Backend API base URL:
   - `http://localhost:5000`
5. MailHog local inbox:
   - `http://localhost:8025`

> Note: This app does not expose a `/health` endpoint by default. Use `http://localhost:5000/api` to verify the backend.

## Local Development

### Backend
```bash
cd backend
npm install
npm run prisma:generate
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Testing
- Backend: `cd backend && npm test`
- Frontend: `cd frontend && npm test`

## Environment Variables
Required for backend and local development:
- `MONGODB_URI=mongodb://mongo:27017/pcmart`
- `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/pcmart?schema=public`
- `JWT_ACCESS_SECRET=dev_access_secret_change_me`
- `VITE_API_BASE_URL=http://localhost:5000`

## Default Test/Admin Account
- Email: `admin@pcmart.com`
- Password: `Admin123!`

## API Documentation

### Core Routes
- `POST /api/auth/register` — Register a new account
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current authenticated user
- `PUT /api/auth/me` — Update profile and theme
- `DELETE /api/auth/me` — Delete own account
- `GET /api/products` — List products
- `GET /api/products/:id` — Get product details
- `POST /api/cart` — Add item to cart
- `GET /api/cart` — Retrieve cart contents
- `PUT /api/cart/:itemId` — Update cart item quantity
- `DELETE /api/cart/:itemId` — Remove item from cart
- `POST /api/orders` — Create a new order
- `GET /api/orders` — Get user orders
- `GET /api/orders/most-bought` — Get top-selling product
- `POST /api/reviews/product/:id` — Add a product review
- `GET /api/reviews/product/:id` — Get product reviews

### Admin Routes
- `GET /api/admin/activity` — Recent activity feed
- `GET /api/orders/stats` — Order statistics
- `GET /api/auth/secure-accounts` — List secure account data
- `DELETE /api/auth/users/:id` — Delete a user (admin only)
- `PATCH /api/auth/users/:id/role` — Change user role
- `POST /api/admin/purge-users` — Purge non-admin users

## Project Structure
```text
backend/
  Dockerfile
  package.json
  prisma/
    schema.prisma
    migrations/
  src/
    app.js
    index.js
    prismaClient.js
    config/
    middlewares/
    models/
    routes/
    utils/
    tests/
frontend/
  Dockerfile
  package.json
  vite.config.ts
  src/
    App.tsx
    main.tsx
    api/
    components/
    routes/
    screens/
    styles/
    tests/
infra/
  docker-compose.yml
`

## Notes
- MailHog captures outbound emails locally at `http://localhost:8025`.
- The frontend uses React Query for server state caching.
- The backend keeps `secure_accounts.json` synchronized with user state.
- Docker Compose provides a complete local dev environment.
