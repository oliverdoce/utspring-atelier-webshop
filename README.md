# Utspring Atelier

Utspring Atelier is a Swedish React/Vite webshop for student caps, personalized embroidery, duo packages, and graduation accessories. The storefront uses a cream, navy, and Swedish-red visual system and includes catalog browsing, product details, favorites, cart, guest checkout, account flows, reviews, order confirmation, and an admin product/order area.

## Run locally with npm

```bash
npm install
cp .env.example .env
npm run dev
```

The storefront can be browsed with the local fallback catalog. Firestore, authentication, and persistent guest sessions become active after the Firebase values are added to `.env`.

Run the payment/email API in a second terminal when those flows are configured:

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

The API health check is available at `http://localhost:3001/api/health`.

## Required configuration before accepting orders

1. Create or select the real Firebase project and enable Email/Password, Google (optional), Anonymous Auth, and Firestore. Copy the Web App values into the `VITE_FIREBASE_*` entries in `.env`. Configure Firestore rules for users, guest carts/favorites, products, orders, and reviews.
2. Add a Stripe test publishable key to `VITE_STRIPE_PUBLISHABLE_KEY` and the API origin to `VITE_API_URL`. Add the matching `STRIPE_TEST_SECRET_KEY` to `server/.env` for test checkout. Use live keys only after the business, tax, shipping, refund, and webhook setup has been verified.
3. Configure `EMAIL_USER`, `EMAIL_PASS`, and `EMAIL_RECIPIENT` if contact and order-confirmation email should be sent through the Express API.
4. Replace the default public identity values (`Utspring Atelier`, `Sverige`, and `hej@utspringatelier.se`) with the registered legal business name, business address, support email, and phone number in `.env`. Review the Swedish terms, privacy, shipping, and return policies with the responsible business/legal advisor before launch.

## Catalog and images

The fallback merchandising source is `src/data/catalog.js`. The supplied cap images are served from `public/images/`, so they remain available after `npm run build`. Firestore products can override the fallback catalog when active products exist.

## Checks and delivery

```bash
npm run lint
npm run build
```

The archive intentionally does not include `.env`, Firebase service-account files, `node_modules`, or `dist`. The root `package-lock.json` is omitted from the source handoff to avoid cross-platform Rollup optional-dependency issues; Windows users should run `npm install` in the project root. The server lockfile may be retained and regenerated with `npm install` if the server dependencies change.
