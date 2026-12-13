# Student-cap marketplace redesign

## Product direction

Remake the existing Swedish storefront into a marketplace for Swedish student caps and graduation accessories. Preserve Firebase auth, Firestore product loading, cart, favorites, checkout, reviews, and admin routes. Rework public-facing copy, visual identity, navigation, homepage merchandising, filters, and product terminology.

## Design

### Candidate styles

- Scandinavian atelier / yearbook editorial — 0.06
- Festive school-pennant pop — 0.18
- Minimal monochrome graduation studio — 0.76

### Chosen direction: Scandinavian atelier / yearbook editorial

- **Design movement:** Nordic editorial commerce meets a small-batch cap atelier: generous paper-like space, strong serif headlines, precise sans-serif labels, and tactile details.
- **Core principles:** personal, considered, celebratory, easy to customize.
- **Color philosophy:** warm cream and paper white create a keepsake feel; ink navy provides trust and legibility; Swedish red is reserved for action and school-spirit accents.
- **Layout paradigm:** editorial split-hero, horizontal story rails, and asymmetric feature blocks instead of a generic centered e-commerce grid.
- **Signature elements:** stitched-label eyebrow text, ticket/pennant chips, and a recurring red graduation-star mark.
- **Interaction philosophy:** browsing should feel like selecting a keepsake: clear choices, calm hover states, visible customization cues, and no visual clutter.
- **Animation:** subtle lift and image zoom on cards; quick fade/slide for hero content; no bouncing or aggressive motion.
- **Typography system:** Georgia/serif display headlines with Inter/system sans for navigation, metadata, prices, and controls.
- **Brand essence:** Swedish student caps made personal, from first sketch to utspring; warm, proud, precise.
- **Brand voice:** direct and sentimental without being cheesy. Example: “Din studentmössa börjar här.” and “Gör den till din.”
- **Wordmark & logo:** a simple navy cap silhouette inside a red stitched star/seal, paired with the wordmark “Utspring Atelier”.
- **Signature brand color:** Swedish graduation red `#C83B3B`.

## Implementation shape

- Replace `Layout` with a navy utility strip, editorial wordmark, desktop category navigation, compact search/cart controls, and a calmer footer.
- Replace `HomePage` fallback merchandising with student-cap products and a split hero, category rail, product grid, customization story, and reassurance band.
- Update `MobileMenu` labels and visual language.
- Update global colors, background, typography helpers, buttons, scrollbar, and metadata.
- Add `public/manus-routes.json` for the current public route set.
- Keep Firestore product data compatible; local fallback products use the same fields plus cap-specific metadata.

## Validation

Use npm. Validate with `npm install`, `npm run lint`, and `npm run build`.
