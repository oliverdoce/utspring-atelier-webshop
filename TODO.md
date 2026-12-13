# Utspring Atelier completion outcomes

- [x] The public storefront is branded as Utspring Atelier and uses Swedish student-cap copy, descriptions, navigation, product labels, and the cream/navy/Swedish-red design system.
- [x] The homepage, collection page, product detail page, quick-view modal, favorites, cart, and product fallback catalog use one shared source of product names, prices, descriptions, specifications, categories, and production-ready public image URLs.
- [x] The public route set includes home, search, products, cart, checkout, account, login, registration, password reset, order confirmation, about, contact, shipping, returns, privacy, terms, FAQ, and admin routes; `public/manus-routes.json` is synchronized.
- [x] The missing `/forgot-password` route provides Firebase password-reset handling with success, validation, error, and unconfigured-project states.
- [x] The admin product form no longer asks for unrelated food or spice data. It supports student-cap categories, image upload, materials, fit/size, personalization, delivery, origin, pricing, inventory, activity, and merchandising flags.
- [x] Internal legal links use React Router, public contact/legal details are centralized through environment-backed site configuration, and legacy marketplace terminology has been removed from the storefront and API branding.
- [x] Checkout now reports missing Stripe configuration clearly instead of waiting indefinitely or exposing an SDK error.
- [x] `npm run lint` and `npm run build` pass after the webshop completion changes.
- [ ] The owner still needs to supply the real Firebase project, Firestore/Auth rules, Stripe keys/webhook, email credentials, domain/API deployment, registered business identity, and legally reviewed Swedish policies before launch.
