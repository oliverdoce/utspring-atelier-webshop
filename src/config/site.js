export const siteConfig = {
  name: 'Utspring Atelier',
  tagline: 'Studentmössor med din historia i varje detalj.',
  email: import.meta.env.VITE_CONTACT_EMAIL || 'hej@utspringatelier.se',
  phone: import.meta.env.VITE_CONTACT_PHONE || '',
  address: import.meta.env.VITE_BUSINESS_ADDRESS || 'Sverige',
  organization: import.meta.env.VITE_BUSINESS_NAME || 'Utspring Atelier',
  year: new Date().getFullYear(),
  currency: 'SEK',
  shipping: {
    standardPrice: 59,
    standardDays: '2–5 vardagar',
    freeShippingThreshold: 1200,
    personalizedDays: '5–10 vardagar',
  },
}

export const contactHref = `mailto:${siteConfig.email}`
export const phoneHref = siteConfig.phone ? `tel:${siteConfig.phone.replace(/\s+/g, '')}` : null
