# Airbnb 🏨 | Hotel Price Comparison & Vacation Booking Platform

> **Enhanced from full-stack Airbnb Clone**  
> **Original GitHub Repository URL:** [https://github.com/SashenJayathilaka/Airbnb-Build](https://github.com/SashenJayathilaka/Airbnb-Build)

---

## 🌟 Overview

**Airbnb** is an enhanced hotel booking and accommodation price comparison platform built on Next.js 13 (App Router), React, Tailwind CSS, Prisma, and NextAuth.

While retaining 100% of the original Airbnb clone capabilities (multi-step listing creation, user authentication, reservation calendars, favorites/wishlists, host property management, and category browsing), Airbnb introduces a new core system: **Hotel Price Comparison & Smart Cost Calculator**.

---

## 🚀 Key Features

### 1. Hotel Price Comparison & Smart Cost Calculator (`/compare`)
* **Multi-Parameter Search:**
  * Destination / City input with instant quick-destination filter pills (Goa, Mumbai, Jaipur, Paris, Bali, New York, Tokyo, Dubai).
  * Interactive Check-in & Check-out calendar date selectors with automatic stay duration calculation.
  * Guest count selector with increment/decrement controls.
  * Room count selector with real-time linear cost scaling.
  * Multi-currency switcher (₹ INR, $ USD, € EUR) with real-time conversion.
* **Smart Cost Breakdown Engine:**
  * **Base Accommodation Cost:** $\text{Price Per Night} \times \text{Nights} \times \text{Rooms}$
  * **Transparent Discounts:** Automatic length-of-stay discounts (10% off for 5+ nights, 15% off for 7+ nights).
  * **Taxes & Local Fees:** Explicit 12% standard hospitality tax/GST calculation.
  * **Platform Service Fee:** Transparent 5% platform fee.
  * **Cleaning & Facility Fee:** Proportional per-room stay fee.
  * **Total Estimated Stay Cost:** Complete transparent total so guests never face hidden fees.
* **Smart Comparison Analytics:**
  * 🏆 **Cheapest Hotel Highlight:** Automatically flags the lowest total stay cost option with price savings vs. other properties.
  * ⭐ **Top Rated Hotel Highlight:** Pinpoints the highest guest-rated property.
  * 💎 **Best Value Hotel Highlight:** Proprietary algorithm balancing guest review ratings with cost-effectiveness.
  * 📊 **Market Price Range & Spread:** Displays minimum, maximum, and potential savings.
  * 🔄 **Sorting Modes:** Sort by Lowest Total Price, Highest Rating, Best Value, or Lowest Price Per Night.
* **Interactive Views:**
  * **Side-by-Side Cards View:** Rich cards with property photos, star rating, room/guest capacities, amenities, cancellation policy, difference vs. cheapest, expandable cost breakdown, and direct booking links.
  * **Comparison Matrix Table View:** Clear table comparing all hotels side-by-side across price/night, total stay, value score, guest rating, capacity, taxes, amenities, and cancellation policy.
  * **Head-to-Head Pairwise Calculator:** Pick any two hotels (Hotel A vs Hotel B) to directly inspect the exact monetary difference (e.g., *"Hotel A is ₹1,680 cheaper than Hotel B for your stay (17% savings)"*).
  * **Selection Filter:** Toggle inclusion/exclusion of specific hotels in the active comparison.
  * **Seamless Booking Handoff:** "Book Stay" button automatically transfers selected dates, rooms, and guest counts to the reservation flow.

### 2. Preserved Original Airbnb Application Features
* **User Authentication:** Credential-based registration & login, bcrypt password hashing, and NextAuth session management (with optional Google & Facebook OAuth).
* **Property Listings & Exploration:** Interactive grid displaying listing cards with image galleries, nightly rates, location badges, and favorite heart buttons.
* **Category Filtering:** 16+ categories including Hotels, Luxury, Beach, Pools, Islands, Castles, Countryside, Skiing, and more.
* **Global Search Modal:** Search modal filtering properties by destination country, date range interval, guest capacity, room count, and bathroom count.
* **Property Details Page (`/listings/[listingId]`):** High-resolution property image, host details, category amenities, interactive Leaflet world map with coordinates, and booking calendar.
* **Booking & Reservations (`/trips` & `/reservations`):**
  * Date range picker (`react-date-range`) with disabled dates for already reserved periods.
  * Real-time total price calculation.
  * Reservation creation and cancellation.
  * Guest trip management (`/trips`) and host reservation management (`/reservations`).
* **Favorites / Wishlist (`/favorites`):** One-click heart toggle with persistent user favorites.
* **Host Dashboard (`/properties`):** View and manage owned listings, with property deletion capability.
* **Listing Creation Modal ("Rent Modal"):** Multi-step modal to create new properties with category selection, country map picker, room counters, Cloudinary image upload, title, description, and nightly price.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Framework** | [Next.js 13](https://nextjs.org/) (App Router + Server & Client Components) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/), Tailwind Scrollbar, CSS Animations |
| **Icons & UI** | [React Icons](https://react-icons.github.io/react-icons/), Framer Motion |
| **Database & ORM** | [Prisma ORM](https://www.prisma.io/) with MongoDB (and resilient offline/demo fallback) |
| **Authentication** | [NextAuth.js](https://next-auth.js.org/) with Prisma Adapter |
| **Date Management**| [date-fns](https://date-fns.org/), [react-date-range](https://github.com/hypeserver/react-date-range) |
| **Maps** | [Leaflet](https://leafletjs.com/), [react-leaflet](https://react-leaflet.js.org/) |
| **Testing** | Node test runner for Smart Price Calculator logic (`npm test`) |

---

## 📁 Project Architecture

```
airbnb/
├── app/
│   ├── actions/                  # Server-side data access actions
│   │   ├── getCurrentUser.ts     # NextAuth current session & user loader
│   │   ├── getFavoriteListings.ts# User favorite properties loader
│   │   ├── getListingById.ts     # Property detail loader with fallback
│   │   ├── getListings.ts        # Database & sample listing query handler
│   │   └── getReservations.ts    # User & host reservation query handler
│   ├── api/                      # Next.js Route Handlers
│   │   ├── compare/route.ts      # [NEW] GET & POST hotel comparison API
│   │   ├── favorites/[listingId]/# Favorite add/remove API
│   │   ├── listings/             # Listing create & delete API
│   │   ├── register/             # User registration API
│   │   └── reservations/         # Booking create & cancel API
│   ├── compare/                  # [NEW] Compare Hotels Section
│   │   ├── CompareClient.tsx     # Interactive comparison UI, tables & calculators
│   │   └── page.tsx              # Server page fetching initial data
│   ├── favorites/page.tsx        # Saved wishlist page
│   ├── listings/[listingId]/     # Property detail & booking page
│   ├── properties/page.tsx       # Host properties page
│   ├── reservations/page.tsx     # Host incoming reservations page
│   ├── trips/page.tsx            # Guest booked trips page
│   ├── layout.tsx                # Root layout with Airbnb branding & nav
│   └── page.tsx                  # Home listing grid page
├── components/                   # Reusable UI components
│   ├── inputs/                   # Calendar, Counter, CategoryInput, etc.
│   ├── listing/                  # ListingCard, ListingInfo, ListingHead, etc.
│   ├── models/                   # Modals (Login, Register, Rent, Search)
│   ├── navbar/                   # Navbar, Airbnb Logo, Search, UserMenu
│   └── Footer.tsx                # Footer component
├── lib/
│   ├── hotelService.ts           # [NEW] Hotel data fetching, filtering & normalization
│   ├── priceCalculator.ts        # [NEW] Core Smart Price & Comparison Calculation Engine
│   ├── prismadb.ts               # Prisma MongoDB client singleton
│   └── sampleData.ts             # [NEW] Authentic sample hotel dataset across top cities
├── prisma/
│   ├── schema.prisma             # Prisma database schema (User, Listing, Reservation)
│   └── seed.ts                   # [NEW] Database seeder for sample hotels & demo host
├── scripts/
│   ├── test-calculator.js        # [NEW] Comprehensive unit test suite
│   └── test-server.js            # [NEW] Runtime integration server test script
├── public/                       # Static brand assets & images
├── types.ts                      # Shared TypeScript data models
└── package.json                  # Dependencies & scripts
```

---

## ⚙️ Installation & Setup

### Prerequisites
* **Node.js**: v18.0.0 or higher (v20+ and v24+ supported)
* **npm**: v9.0.0 or higher
* **MongoDB**: (Optional) MongoDB Atlas database URI (the project includes rich built-in sample data and fallback for instant testing without a database)

### 1. Clone or Open Project
```bash
cd airbnb
```

### 2. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Ensure your `.env` contains:
```env
DATABASE_URL="mongodb+srv://<username>:<password>@cluster0.mongodb.net/airbnb?retryWrites=true&w=majority"
NEXTAUTH_SECRET="airbnb_development_secret_token_382910"
NEXTAUTH_URL="http://localhost:3000"
```
*(Note: If `DATABASE_URL` is omitted or unconfigured, the application automatically uses the rich demonstration hotel dataset so you can browse, test, and compare immediately without database setup).*

### 4. Generate Prisma Client
```bash
npx prisma generate
```

### 5. (Optional) Seed the Database
If you configured a MongoDB instance:
```bash
npm run seed
```

---

## 🏃 Running the Application

### Development Mode
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build & Start
```bash
npm run build
npm start
```

### Running Unit Tests
Execute the unit test suite covering stay night calculations, base accommodation formulas, multi-room scaling, tax/fee additions, length-of-stay discounts, pairwise differences, and value score rankings:
```bash
npm test
```

---

## 🔍 How to Use the Hotel Comparison Feature

1. **Accessing Comparison:**
   * Click the **"Compare Hotels"** button in the top navigation bar, or select **"Compare Hotels"** from the user dropdown menu, or navigate directly to `/compare`.
2. **Customizing Stay Parameters:**
   * **Destination:** Enter a city name (e.g. *Goa*, *Paris*, *Mumbai*, *Jaipur*, *Bali*) or click one of the quick destination tags.
   * **Dates:** Pick your check-in and check-out dates.
   * **Rooms & Guests:** Adjust room count and guest count using the `+` and `-` controls.
   * **Currency:** Switch between `₹` (INR), `$` (USD), and `€` (EUR) at the top-right of the control bar.
3. **Reviewing Smart Highlights:**
   * Inspect the summary cards for the **Cheapest Stay**, **Top Rated**, and **Best Value** hotel.
   * Check the **Market Price Range** to see your potential savings.
4. **Exploring Comparison Views:**
   * Toggle between **Cards View** and **Matrix Table View**.
   * Click **"View Smart Cost Breakdown"** on any card to see itemized accommodation cost, discounts, 12% tax, 5% service fee, and cleaning fee.
5. **Head-to-Head Calculator:**
   * Scroll down to the pairwise comparison widget. Select any two hotels in dropdowns A and B to see the exact price difference and percentage savings.
6. **Booking:**
   * Click **"Book Stay"** on any compared hotel to proceed directly into the booking flow with your selected dates and room counts pre-populated.

---

## 📊 Summary of Implemented Features

| Feature Area | Description | Status |
|---|---|:---:|
| **Hotel Price Comparison** | Side-by-side comparison across destination, dates, rooms, and guests | ✅ Complete |
| **Smart Cost Calculator** | $\text{Rate} \times \text{Nights} \times \text{Rooms} + \text{Taxes} + \text{Fees} - \text{Discounts}$ | ✅ Complete |
| **Transparent Breakdown** | Detailed itemization of accommodation, 12% tax, 5% fee, cleaning fee | ✅ Complete |
| **Cheapest Option Highlight** | Distinct visual badges & calculated savings vs. alternatives | ✅ Complete |
| **Top Rated & Best Value** | Intelligent value score factoring ratings vs. nightly cost | ✅ Complete |
| **Head-to-Head Pairwise Tool**| Direct 1-on-1 cost difference comparison between any 2 hotels | ✅ Complete |
| **Sorting & Filtering** | Sort by Lowest Total, Rating, Best Value, Nightly Rate; filter by hotel | ✅ Complete |
| **Comparison Matrix Table** | Comprehensive spreadsheet-style table comparing all amenities & policies | ✅ Complete |
| **Interactive Selection** | Dynamically add/remove hotels to and from the comparison | ✅ Complete |
| **Pre-populated Booking** | Booking CTA links directly to listing with dates pre-filled | ✅ Complete |
| **Original Features Preserved**| Auth, Rent modal, Favorites, Reservations, Trips, Categories, Leaflet Map | ✅ Complete |
| **Resilient Architecture** | Works out-of-the-box with sample hotels or with MongoDB Atlas | ✅ Complete |
| **Unit Test Suite** | 10 unit tests verifying mathematical and business logic | ✅ Complete |

---

## 📄 Data Accuracy & Transparency Note
As specified, Airbnb uses actual stored property rates, standard hospitality taxes (12%), platform fees (5%), and length-of-stay discounts. It does not fabricate live scraper feeds from third-party travel agencies. All calculations are clearly labeled as transparent demonstration estimates.
