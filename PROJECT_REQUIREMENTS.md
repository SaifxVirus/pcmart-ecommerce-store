# PCMart Project Requirements

## 1. Core Application Features

- User authentication:
  - Register new account
  - Login existing users
  - Logout
  - Password reset flow
  - Persist user session

- User profile management:
  - View profile details
  - Update name/email/password
  - Select theme preference (`dark` / `light`)
  - Delete own account

- Product browsing and discovery:
  - Product listing page
  - Search products
  - Filter and sort products
  - Product detail page
  - Add product to cart

- Shopping cart:
  - View cart contents
  - Update item quantity
  - Remove items
  - Proceed to checkout

- Order management:
  - Create an order from cart
  - View order history
  - Show shipping details

- Reviews:
  - Write a review for a product
  - View product reviews

## 2. Admin Features

- Admin dashboard:
  - View recent activity logs
  - View order statistics
  - View secure accounts data

- User management:
  - List users
  - Delete customer accounts
  - Change user roles
  - Purge non-admin users

- Product management:
  - Create products
  - Update products
  - Delete products

## 3. Backend Requirements

- Express backend with modular route structure
- JWT-based authentication
- Role-based access control
- Password hashing with bcrypt
- User `theme` must be persisted and returned by auth endpoints
- Sync `secure_accounts.json` after user updates and deletions
- Use MongoDB for product/order/activity data
- Use Prisma/PostgreSQL where configured
- Email notifications via Nodemailer
- Health and root endpoint available

## 4. Frontend Requirements

- React + TypeScript + Vite application
- React Router for navigation
- React Query for data fetching and cache
- Auth context to manage user state and theme
- Cart context to manage shopping cart state
- Persist and apply theme via `document.documentElement.dataset.theme`
- Profile theme selection and immediate theme refresh after save
- Profile delete account button with confirmation and logout flow
- Theme-aware styling with reusable UI classes

## 5. Styling and UX Requirements

- Dark/light theme support
- Theme-aware color variables for:
  - backgrounds
  - surface cards
  - inputs
  - buttons
  - navigation bars
- Light theme must use readable dark text and subtle borders/shadows
- Shared UI classes for `.surface`, `.formInput`, `.formSelect`, and `.dangerBtn`
- Responsive layout for desktop and mobile

## 6. Infrastructure Requirements

- Docker Compose environment for local development
- Services include:
  - Frontend app
  - Backend app
  - MongoDB
  - PostgreSQL
  - MailHog for email testing
- Frontend API base URL configurable via environment variables
- Local email testing through MailHog

## 7. Testing Requirements

- Backend tests using Jest
- Frontend tests using Vitest and Testing Library
- Use MSW for frontend API mocks
- Protect tests from overwriting production data files
- Use temporary secure account file path in test environment
- Cover registration, login, profile update, and account deletion flows

## 8. Documentation Requirements

- Provide README with setup, architecture, and usage instructions
- Include environment variable documentation
- Document default admin account and email testing setup
- Provide quick start commands for Docker and local development
