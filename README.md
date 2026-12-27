# TagRight UK — Charity Shop Pricer & Barcode PWA

A fast, mobile-first Progressive Web App (PWA) designed for UK charity shop volunteers (tailored for a **Sue Ryder** retail workflow) to photograph donated items, get AI-powered UK RRP & charity shop price estimates using **Gemini 2.5 Flash**, and generate printable, scannable price tag barcodes.

---

## Key Features

- **Instant Camera Capture & Dual-Photo Support**: Large, accessible **"Snap Item"** button opens the phone's rear camera directly (`capture="environment"`), plus gallery upload and a second optional photo slot for **brand / care labels or maker's marks**.
- **Quick Condition Selector**: One-tap condition buttons (`New with Tags (NWT)`, `Excellent / Like New`, `Good (Standard)`, `Fair / Worn`) that directly calibrate the UK charity price recommendation.
- **AI UK Pricing Engine (`gemini-3.8-flash`)**:
  - Multimodal image analysis with strict JSON schema output.
  - Optional toggleable **Google Search grounding** for live UK RRP and eBay UK market checks.
  - Returns Item Title, Category, Brand Detected, Estimated UK RRP (`£`), Recommended Charity Shop Price (`£`, rounded to clean UK charity price points), eBay UK Sold Guide, high-value **e-Commerce alert flag**, and volunteer-friendly pricing rationale.
- **Price Review & Gift Aid**:
  - Large `- 50p` / `+ 50p` stepper buttons and direct `£` input for manual override.
  - Editable title & department dropdown.
  - **Retail Gift Aid** toggle (`Yes / No`) with optional **Donor ID** field.
- **Scannable Barcode Generator & Thermal Label Printing**:
  - Client-side `jsbarcode` rendering supporting **Code 128** (customizable prefix & template such as `SR-WMN-0450`) and **EAN-13** (valid 13-digit in-store EPOS barcodes).
  - **Download Label PNG** (high-resolution print-ready tag image) and **Print Tag** (`window.print()` with `@media print` layouts for `50mm × 25mm` thermal rolls, `57mm × 32mm` wide thermal rolls, and `A4` sheets).
- **Shift History Log (`localStorage`)**:
  - Live shift summary showing **Today's Shop Value (`£`)**, **Items Priced**, and **Gift Aid Count**.
  - Re-open, edit, or re-print any previous barcode tag from the shift.

---

## Setup Instructions

### 1. Prerequisites
- **Node.js 18+** (Node 20+ or 22+ recommended)
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 2. Install Dependencies
```bash
cd charity-shop-pricer
npm install
```

### 3. Configure `GEMINI_API_KEY`
Create a `.env.local` file in the `charity-shop-pricer/` directory (you can copy `.env.example`):

```bash
cp .env.example .env.local
```

Then open `.env.local` and set your API key:

```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

> **Note:** `GEMINI_API_KEY` is read exclusively on the server inside `src/app/api/price-item/route.ts` and is never exposed to the browser. You can also test the complete UI, barcode studio, PNG export, and shift history immediately without an API key using the built-in **Volunteer Training / Quick Demo** buttons on the home screen.

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser (or open it from your smartphone on the same Wi-Fi network using your computer's local IP address).

### 5. Production Build
```bash
npm run build
npm run start
```

---

## Installing as a PWA on a Shop Smartphone

1. Deploy the app over **HTTPS** (e.g., Vercel, Cloud Run, or Firebase App Hosting) and add `GEMINI_API_KEY` to your hosting environment variables.
2. **Android (Chrome)**: Open the URL → tap the menu (`⋮`) → **Add to Home screen** / **Install app**.
3. **iPhone / iPad (Safari)**: Open the URL → tap the **Share** button → **Add to Home Screen**.

---

## Configuring Barcode Format & Thermal Printers

Tap the **Settings (gear)** icon in the top-right corner to configure:
- **Tag Header Text** (default: `Sue Ryder • Charity Retail`)
- **Barcode Standard**: `Code 128` (e.g. `SR-WMN-0450`) or `EAN-13` (13-digit in-store EPOS code starting with `20`)
- **Shop Prefix & Template**: `{PREFIX}-{CAT}-{PENCE}`, `{PREFIX}-{CAT}-{PENCE}-{DONOR}`, or `{PREFIX}-{PENCE}`
- **Default Print Label Size**: `50×25mm`, `57×32mm`, or `A4 Sheet`
