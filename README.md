<p align="center">
  <a href="https://react.dev/" target="_blank">
    <img src="https://raw.githubusercontent.com/facebook/react/main/fixtures/dom/public/react-logo.svg" width="100" alt="React Logo" />
  </a>
</p>

<h1 align="center">DATN - Travel Stay & Hospitality Reservation Web Client</h1>

<p align="center">
  A modern, high-performance, and feature-rich Single Page Application (SPA) providing an intuitive travel accommodation, homestay booking, and hospitality discovery experience.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-8.0-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/TypeScript-5.x%20%2F%206.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Ant_Design-6.4-0170FE?style=for-the-badge&logo=antdesign&logoColor=white" alt="Ant Design" />
  <img src="https://img.shields.io/badge/TanStack_Query-5.100-FF4154?style=for-the-badge&logo=reactquery&logoColor=white" alt="TanStack Query" />
  <img src="https://img.shields.io/badge/Zustand-5.0-4338CA?style=for-the-badge" alt="Zustand" />
  <img src="https://img.shields.io/badge/React_Router-7.15-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white" alt="React Router" />
  <img src="https://img.shields.io/badge/Leaflet-1.9-199900?style=for-the-badge&logo=leaflet&logoColor=white" alt="Leaflet" />
  <img src="https://img.shields.io/badge/payOS-Payment%20Gateway-0052CC?style=for-the-badge" alt="payOS" />
</p>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [System Architecture & Data Flow](#-system-architecture--data-flow)
- [Core Modules & Features](#-core-modules--features)
  - [1. Authentication & Security](#1-authentication--security)
  - [2. Stay Discovery & Geospatial Maps](#2-stay-discovery--geospatial-maps)
  - [3. Accommodation Details & Amenities](#3-accommodation-details--amenities)
  - [4. Seamless Booking Engine](#4-seamless-booking-engine)
  - [5. payOS VietQR Payment Checkout](#5-payos-vietqr-payment-checkout)
  - [6. User Dashboard & Reservation History](#6-user-dashboard--reservation-history)
- [Tech Stack & Key Libraries](#-tech-stack--key-libraries)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Clone Repository](#1-clone-repository)
  - [2. Install Dependencies](#2-install-dependencies)
  - [3. Environment Configuration](#3-environment-configuration)
  - [4. Running the Development Server](#4-running-the-development-server)
  - [5. Build for Production](#5-build-for-production)
- [Environment Variables](#-environment-variables)
- [Available Scripts](#-available-scripts)
- [Counterpart Repositories](#-counterpart-repositories)
- [Graduation Thesis & Author Credits](#-graduation-thesis--author-credits)
- [License](#-license)

---

## 🌟 Overview

**DATN - Travel Stay & Hospitality Reservation Web Client** is the frontend client for a comprehensive graduation thesis (Đồ Án Tốt Nghiệp). Designed with modern UI/UX principles inspired by industry-leading hospitality platforms like Airbnb and Booking.com, the application offers an end-to-end booking journey:

- **Lightning-fast discovery**: Search, filter, and inspect accommodation offerings across Vietnam with real-time geospatial mapping.
- **Interactive Booking Flow**: Select dates, calculate guest capacity, preview transparent pricing, and place bookings.
- **Seamless VietQR Payments**: Direct integration with **payOS** enabling instant bank transfer payments via VietQR with dynamic QR rendering and real-time status feedback.
- **Modular Frontend Architecture**: Scalable, maintainable codebase structured using the **Feature-based Modular pattern** (`app`, `modules`, `shared`) adhering strictly to SOLID and domain-driven frontend guidelines.

---

## 🏗 System Architecture & Data Flow

The client is built using a decoupled, modular architecture where features are encapsulated into independent domain modules. Server state is handled by **TanStack Query** (caching, deduplication, invalidations), while client-side UI states (booking form drafts, filters) are managed via lightweight **Zustand** stores.

```mermaid
flowchart TB
    subgraph Browser["Client Browser (React 19 + Vite 8)"]
        subgraph AppLayer["App Core Layer"]
            Router["React Router v7 (WebRouter)"]
            Guards["Route Guards (ProtectedRoute)"]
            Layouts["Layouts (WebLayout)"]
        end

        subgraph ModulesLayer["Feature Modules Layer"]
            AuthModule["Auth Module<br/>SignIn, SignUp, OTP"]
            HomeModule["Home Module<br/>Banners, Recommendations"]
            LocationModule["Location Module<br/>List, Detail, Map, Booking"]
            PaymentModule["Payment Module<br/>payOS QR, Status"]
            UserModule["User Module<br/>Profile, Bookings, Favorites"]
        end

        subgraph StateLayer["State Management Layer"]
            RQ["TanStack Query Cache<br/>Server State"]
            Zustand["Zustand Stores<br/>Local UI & Booking Drafts"]
        end

        subgraph SharedLayer["Shared Layer"]
            Components["Shared UI<br/>Ant Design v6 + SCSS"]
            Services["HTTP Client<br/>Axios Interceptors"]
            Utils["Utilities & Formatters"]
        end
    end

    subgraph ExternalServices["External Services & APIs"]
        BackendAPI["NestJS Backend REST API<br/>be-datn"]
        payOS["payOS Payment Gateway<br/>VietQR Checkout"]
        GoongMap["Goong Maps / LocationIQ<br/>Geocoding & Autocomplete"]
        Cloudinary["Cloudinary CDN<br/>Image & Media Assets"]
    end

    Router --> Guards
    Guards --> Layouts
    Layouts --> ModulesLayer
    ModulesLayer --> StateLayer
    StateLayer --> SharedLayer
    Services -->|"HTTP REST API (JWT)"| BackendAPI
    PaymentModule -->|"Redirect / Webhook sync"| payOS
    LocationModule -->|"Map Tiles / Geocoding"| GoongMap
    Components -->|"Media Assets"| Cloudinary
```

---

## 🚀 Core Modules & Features

### 1. Authentication & Security
- **JWT-based Authentication**: Automatic bearer token injection into outgoing requests using Axios request interceptors.
- **Session Protection**: Route-level security with `<ProtectedRoute />` guarding private workflows (Bookings, Checkout, User Dashboard, Saved Favorites).
- **Password Recovery Flow**: Dedicated forgot-password mechanism integrated with email OTP verification.
- **Form Validation**: Strict client-side validation using Ant Design form rules for password strength, email formatting, and required fields.

### 2. Stay Discovery & Geospatial Maps
- **Comprehensive Filtering**: Dynamic filter bar supporting accommodation type, price range, required services, and amenities.
- **Interactive Leaflet Map (`react-leaflet`)**: Visual discovery with location pinpoints, custom marker icons, and interactive popup cards.
- **Geocoding Integrations**: Support for **Goong Maps** and **LocationIQ** API keys for Vietnamese address searching, reverse geocoding, and map coordinates.

### 3. Accommodation Details & Amenities
- **Cloudinary Media Gallery**: Responsive image showcases and grid displays.
- **Property Specifications**: Guest capacity, bedroom/bathroom configurations, house rules, and check-in/check-out policies.
- **Amenity Tags**: Visual chips and icons for WiFi, swimming pools, air conditioning, parking, BBQ, and kitchen equipment.
- **Host Information**: Direct host contact and profile visibility.

### 4. Seamless Booking Engine
- **Calendar Date Picker**: Interactive range selection preventing invalid past dates and double-booking conflicts.
- **Guest Counter**: Adult and child counters with auto-validation against property capacity.
- **Dynamic Price Breakdown**: Real-time computation of nightly rates, number of nights, service fees, and total quotation before checkout.
- **State Preservation**: Booking draft data safely managed across steps using Zustand (`useBookingStore`).

### 5. payOS VietQR Payment Checkout
- **Instant VietQR Display**: Dynamic QR code rendering (`qrcode.react`) customized for banking apps with amount and transaction code pre-filled.
- **Status Reconciliation**: Automatic status tracking and feedback once payment is confirmed via backend webhook integration.
- **Payment Outcomes**: Dedicated cancellation (`/payment/cancelled`) and payment result screens (`/checkout/:token`).

### 6. User Dashboard & Reservation History
- **Profile Management**: Update personal info, phone numbers, and profile avatars.
- **My Bookings (`/user/bookings`)**: Categorized list of past, active, and upcoming bookings with status badges (*Pending, Confirmed, Completed, Cancelled*).
- **Refund & Cancellation**: Integrated modal flow allowing guests to submit cancellation requests according to property policy.
- **Wishlist & Favorites (`/user/favorites`)**: One-click bookmarking of favorite homestays with instant state synchronization.

---

## 🛠 Tech Stack & Key Libraries

| Category | Technology / Library | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | [React](https://react.dev/) | `^19.2.6` | Modern UI library utilizing React 19 concurrent features |
| **Build Tool** | [Vite](https://vitejs.dev/) | `^8.0.12` | Next-generation frontend tooling with lightning-fast HMR |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | `~6.0.2` | Type-safety, automated code completion, and refactoring |
| **UI Components** | [Ant Design (antd)](https://ant.design/) | `^6.4.3` | Enterprise-grade component system for forms, tables, modals |
| **Icons** | [@ant-design/icons](https://ant.design/components/icon) | `^6.2.3` | Comprehensive icon toolkit matching AntD design system |
| **Styling** | [Sass (SCSS)](https://sass-lang.com/) | `^1.99.0` | Modular, scoped styling with reusable variables and mixins |
| **Server State** | [TanStack React Query](https://tanstack.com/query/latest) | `^5.100.11` | Asynchronous state management, caching, and auto-refetching |
| **Global State** | [Zustand](https://zustand-demo.pmnd.rs/) | `^5.0.14` | Minimalist, unopinionated client store for booking drafts |
| **Routing** | [React Router](https://reactrouter.com/) | `^7.15.1` | Declarative client-side routing, layouts, and route guards |
| **Maps** | [Leaflet](https://leafletjs.com/) & [React-Leaflet](https://react-leaflet.js.org/) | `^1.9.4` / `^5.0.0` | Mobile-friendly interactive maps for homestay exploration |
| **HTTP Client** | [Axios](https://axios-http.com/) | `^1.16.1` | Promise-based HTTP client with request/response interceptors |
| **QR Generation** | [qrcode.react](https://github.com/zpao/qrcode.react) | `^4.2.0` | SVG and Canvas QR rendering for banking VietQR checkout |
| **Animations** | [lottie-react](https://github.com/Gamote/lottie-react) | `^2.4.1` | Lightweight vector animations for loading, empty, and success states |

---

## 📁 Project Structure

The project strictly follows the **Feature-Based / Modular Architecture** established in [`Agents.md`](./Agents.md), ensuring clear boundary separation, high cohesion, and low coupling:

```txt
fe-datn/
├── .agents/                    # Agentic AI assistant skills & custom rules
├── .env                        # Local environment configuration
├── Agents.md                   # Project engineering guidelines & architectural rules
├── index.html                  # Main HTML entry point
├── package.json                # Project dependencies and script declarations
├── tsconfig.json               # TypeScript compiler options
├── vite.config.ts              # Vite configuration and path aliases
│
└── src/
    ├── main.tsx                # Application mounting & React root
    ├── App.tsx                 # Root component with Providers wrapper
    ├── index.css               # Global baseline stylesheet
    ├── _variables.scss         # SCSS tokens (colors, breakpoints, typography)
    │
    ├── app/                    # Global application shell layer
    │   ├── layouts/            # Persistent layouts (WebLayout, Header, Footer)
    │   ├── providers/          # App-wide providers (QueryClientProvider, AntdConfig)
    │   └── router/             # React Router definitions & ProtectedRoute guard
    │       ├── routes.ts       # Centralized route name and path constants
    │       ├── Route.tsx       # Route tree orchestration
    │       └── ProtectedRoute.tsx
    │
    ├── modules/                # Self-contained feature modules
    │   ├── auth/               # Sign In, Sign Up, Forgot Password flows
    │   │   ├── api/            # Authentication endpoints
    │   │   ├── components/     # Auth-specific UI forms
    │   │   ├── hooks/          # useAuth mutations & queries
    │   │   ├── pages/          # SignIn, SignUp, ForgotPassword screens
    │   │   └── index.ts        # Module public barrel export
    │   ├── home/               # Landing page, hero search, recommendations
    │   ├── location/           # Accommodation search, detail, map & booking engine
    │   │   ├── api/            # Location & availability endpoints
    │   │   ├── components/     # Cards, FilterBar, DatePicker, PriceSummary
    │   │   ├── pages/          # LocationList, LocationDetail, LocationBooking, Map
    │   │   └── store/          # useBookingStore (Zustand)
    │   ├── payment/            # Checkout result, VietQR modal, cancelled page
    │   ├── support/            # Help center, FAQs, customer care
    │   └── user/               # User profile, my bookings, refund requests, favorites
    │
    └── shared/                 # Reusable code across modules (never imports from modules)
        ├── assets/             # Global static images, brand logos, icons
        ├── components/         # Common UI elements (Navbar, Footer, Modals, Loaders)
        ├── constants/          # Global constants, regex, error codes
        ├── contexts/           # Lightweight shared contexts
        ├── hooks/              # Generic hooks (useDebounce, useNotification)
        ├── services/           # Axios HTTP client configuration & interceptors
        ├── stores/             # Global cross-module stores
        ├── types/              # Common TypeScript models, DTOs & pagination types
        └── utils/              # Helper functions (currency formatters, date helpers)
```

---

## 🏁 Getting Started

### Prerequisites

Ensure the following tools are installed on your machine:
- **Node.js**: `v18.0.0` or higher (`v20.x` or `v22.x` recommended)
- **Package Manager**: `npm` (comes with Node.js) or `pnpm` / `yarn`
- **Backend API**: The [be-datn](../be-datn) service running locally or reachable via network.

---

### 1. Clone Repository

```bash
git clone https://github.com/your-username/fe-datn.git
cd fe-datn
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

Create a `.env` file in the root directory (or copy from existing environment):

```bash
cp .env.example .env
```

Configure your environment variables:

```ini
# Backend API Base URL (choose local or deployed instance)
VITE_API_BASE_URL=http://localhost:8080

# Goong Maps API Key (Free 30k requests/month at https://account.goong.io/)
VITE_GOONG_API_KEY=your_goong_api_key_here

# LocationIQ API Key (Free 150k requests/month at https://locationiq.com/)
VITE_LOCATIONIQ_API_KEY=your_locationiq_api_key_here
```

### 4. Running the Development Server

Start Vite development server with Hot Module Replacement (HMR):

```bash
npm run dev
```

Open your browser and navigate to:
```text
http://localhost:5173
```

### 5. Build for Production

Compile TypeScript and generate an optimized production bundle:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

---

## 🔑 Environment Variables

| Variable | Required | Description | Example Value |
| :--- | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | **Yes** | Root endpoint of the backend REST API (`be-datn`) | `http://localhost:8080` or `https://api.yourdomain.com` |
| `VITE_GOONG_API_KEY` | **Optional** | API key for Goong Maps (Vietnamese address search & tiles) | `8ctJYMriXfkreM2Swz1i8p...` |
| `VITE_LOCATIONIQ_API_KEY` | **Optional** | API key for LocationIQ (Reverse geocoding & coordinates) | `pk.0ce45038cd97ff40...` |

---

## 📜 Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts the Vite local development server on port `5173` |
| `npm run build` | Runs TypeScript compilation (`tsc -b`) and bundles static assets with Vite |
| `npm run preview` | Spins up a local web server to preview the generated `dist/` production build |
| `npm run lint` | Runs ESLint across all `.ts` and `.tsx` source files |
| `npm run prebuild` | Cleans up deprecated files (`node clean-deprecated.js`) before building |

---

## 🔗 Counterpart Repositories

This frontend application connects directly with the backend service. For backend setup, database migrations, and REST API documentation:

- **Backend REST API Repository**: [DATN - Travel Stay & Hospitality Reservation API (`be-datn`)](../be-datn)
- **API Documentation**: Available at `http://localhost:8080/api` (Swagger / OpenAPI 3.0) when the backend is running.

---

## 🎓 Graduation Thesis & Author Credits

This project is developed as part of the **Graduation Thesis (Đồ Án Tốt Nghiệp)** for the Degree of Engineer / Bachelor in Information Technology.

### Student Information
- **Student Name**: Cao Manh Tan
- **Student ID**: *20225227*
- **Major / Faculty**: Software Engineering / Information Technology
- **University**: *Ha Noi University of Science & Technology (HUST)*
- **GitHub**: [@cmtan04](https://github.com/cmtan04)
- **Email**: *tan.cm225227@sis.hust.edu.vn*

---

## 📄 License

This project is proprietary software developed for academic and graduation defense purposes. All rights reserved.
