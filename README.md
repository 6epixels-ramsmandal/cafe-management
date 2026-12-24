# Subha Shree Cafe Management

A cafe management platform for Subha Shree, built with a React frontend and a dedicated Node.js API.

The application covers point of sale, menu management, inventory, suppliers and purchasing, expenses, staff operations, reporting and business configuration.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 6 |
| Routing | React Router 7 |
| Server state | TanStack Query |
| API | Node.js, Fastify 5, TypeScript |
| Database | PostgreSQL |
| ORM and migrations | Drizzle ORM |
| Validation | Zod |
| Authentication utilities | Argon2, Fastify Cookie |

## Project Structure

- `src/features/admin/` — Administration modules
- `src/features/auth/` — Authentication interface
- `src/features/pos/` — Point of sale
- `src/lib/` — Shared frontend utilities
- `apps/api/` — Fastify API and database layer
- `docs/` — Project documentation
- `scripts/` — Development utilities

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL for API development

## Frontend Setup

Install dependencies:

    npm install

Create the local environment file:

    cp .env.example .env.local

Start the development server:

    npm run dev

## Frontend Commands

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check and build frontend |
| `npm run typecheck` | Run TypeScript checks |
| `npm run preview` | Preview production build |

## API Setup

Install API dependencies:

    npm --prefix apps/api install

Create the API environment file:

    cp apps/api/.env.example apps/api/.env

Configure the PostgreSQL connection and required API environment variables before starting the API.

## API Commands

| Command | Description |
|---|---|
| `npm run dev:api` | Start API in watch mode |
| `npm run typecheck:api` | Type-check API |
| `npm run db:generate` | Generate Drizzle migrations |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:studio` | Open Drizzle Studio |

## Environment Variables

Frontend configuration is documented in `.env.example`.

API configuration is documented in `apps/api/.env.example`.

Never commit actual environment files, credentials, database passwords, private keys or production secrets.

## Development Notes

The frontend and API are maintained as separate application layers.

Mock data may be used during frontend development. Mock data should not be treated as live operational data.

Database changes should be managed through reviewed migrations. Database import and migration scripts must be reviewed before execution, especially when operating against production data.

## Project Status

This is an actively developed application. Features, API contracts, authentication flows and database behavior must be verified before production deployment.
