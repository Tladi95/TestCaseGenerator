# Overview

This is a full-stack web application for creating, managing, and executing automated browser tests using plain English instructions. The system converts natural language test instructions into a structured JSON DSL (Domain Specific Language) and executes them using Playwright for browser automation. It features a modern React frontend with shadcn/ui components and a Node.js/Express backend with PostgreSQL database integration.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for build tooling
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (dark mode support)
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with JSON responses
- **Request Handling**: Express middleware for JSON parsing, CORS, and error handling
- **Development**: Hot module replacement via Vite integration in development mode

## Data Storage Solutions
- **Database**: PostgreSQL with Neon Database serverless driver
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema evolution
- **Session Storage**: PostgreSQL-backed session storage using connect-pg-simple
- **In-Memory Fallback**: Memory storage implementation for development/testing

## Database Schema Design
- **Users Table**: User authentication with username/password
- **Tests Table**: Test definitions with JSON DSL steps, metadata, and timestamps
- **Test Runs Table**: Execution results, status tracking, screenshots, and performance metrics
- **JSON Fields**: Leverages PostgreSQL JSON columns for flexible step definitions and results storage

## Test Execution System
- **Automation Engine**: Playwright for cross-browser testing
- **DSL Parser**: Custom converter from plain English to structured JSON format
- **Locator Strategy**: Multiple locator types (label, text, selector, URL) for flexible element targeting
- **Action Types**: goto, fill, click, and assertion operations
- **Result Capture**: Screenshot generation, execution timing, and detailed result logging

## API Architecture
- **Test Management**: CRUD operations for test creation, retrieval, updating, and deletion
- **Test Execution**: Asynchronous test running with status tracking
- **Results API**: Historical test run data with filtering and pagination
- **Error Handling**: Centralized error middleware with structured error responses
- **Validation**: Zod schema validation for all API endpoints

## Development Tooling
- **Build System**: Vite with TypeScript compilation and hot reloading
- **Code Quality**: TypeScript strict mode with comprehensive type checking
- **Path Mapping**: Absolute imports with @ aliases for cleaner imports
- **Asset Management**: Static asset handling with Vite asset pipeline

## Authentication & Security
- **Session Management**: Server-side sessions with PostgreSQL storage
- **Password Security**: Hashed password storage (implementation pending)
- **CORS Configuration**: Configurable cross-origin resource sharing
- **Input Validation**: Request validation using Zod schemas

# External Dependencies

## Core Framework Dependencies
- **@vitejs/plugin-react**: React plugin for Vite build system
- **express**: Web application framework for Node.js
- **react**: Core React library for UI components
- **typescript**: Static type checking and compilation

## Database & ORM
- **@neondatabase/serverless**: Serverless PostgreSQL driver for Neon Database
- **drizzle-orm**: Type-safe ORM for PostgreSQL operations
- **drizzle-kit**: Schema management and migration tooling
- **connect-pg-simple**: PostgreSQL session store for Express

## UI & Styling
- **@radix-ui/react-***: Headless UI primitives for accessible components
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Component variant utilities
- **clsx**: Conditional className utility

## State Management & HTTP
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight React router
- **react-hook-form**: Performant form library
- **@hookform/resolvers**: Form validation resolvers

## Browser Automation
- **playwright**: Cross-browser automation library
- **chalk**: Terminal string styling for CLI output

## Development & Build Tools
- **vite**: Next-generation build tool and dev server
- **tsx**: TypeScript execution environment
- **esbuild**: Fast JavaScript bundler for production builds
- **@replit/vite-plugin-***: Replit-specific development plugins

## Validation & Utilities
- **zod**: TypeScript-first schema validation
- **date-fns**: Modern JavaScript date utility library
- **nanoid**: URL-safe unique string ID generator
- **cmdk**: Command menu component for search interfaces