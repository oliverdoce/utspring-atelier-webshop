import { siteConfig, contactHref } from '../config/site.js'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";

const TermsPage = () => (
  <div className="max-w-4xl mx-auto px-4 py-8 prose prose-lg prose">
    <h1>Användarvillkor för Utspring Atelier</h1>
    <p className="lead">Senast uppdaterad: 2026-11-22</p>

    <p>
      Välkommen till Utspring Atelier! Dessa användarvillkor ("Villkoren") reglerar din användning av och dina köp på vår webbplats, Utspring Atelier. Genom att besöka eller göra ett köp på Webbplatsen accepterar du och binder dig till att följa dessa Villkor.
    </p>

    <h2>1. Allmänt</h2>
    <p>
      För att handla på Utspring Atelier måste du vara minst 18 år gammal eller ha målsmans godkännande. Vi förbehåller oss rätten att neka en beställning. Alla priser på Webbplatsen anges i svenska kronor (SEK) och inkluderar 25% moms för kläder och tillbehör.
    </p>

    <h2>2. Beställning och Köp</h2>
    <p>
      Ett köpeavtal ingås först när vi har bekräftat din beställning via en orderbekräftelse till den e-postadress du angivit. Vi reserverar oss för eventuella slutförsäljningar och lagerdifferenser. Om en vara är slut i lager kommer vi att kontakta dig för att hitta en lösning, t.ex. ersättningsvara eller återbetalning.
    </p>
    <p>
      Vi förbehåller oss rätten att korrigera uppenbart felaktiga priser i efterhand. Om du inte accepterar korrigeringen har du rätt att avboka din beställning.
    </p>

    <h2>3. Betalning</h2>
    <p>
      Vi erbjuder säkra betalningsalternativ i samarbete med våra betalningsleverantörer (t.ex. Klarna, Swish, Stripe). De fullständiga betalningsvillkoren för respektive betalningsmetod framgår i kassan när du slutför ditt köp.
    </p>

    <h2>4. Leverans</h2>
    <p>
      Vi levererar för närvarande endast inom Sverige. Normal leveranstid är 1-3 arbetsdagar. Vi ansvarar inte för förseningar orsakade av transportföretaget. Mer information om våra fraktalternativ och kostnader finns på vår sida för <Link to="/shipping">Leveransinformation</Link>.
    </p>

    <h2>5. Ångerrätt och Returer</h2>
    <p>
      Som konsument har du 14 dagars lagstadgad ångerrätt. Vi på Utspring Atelier erbjuder utöver det totalt <strong>30 dagars öppet köp</strong> från den dag du mottog din beställning. Ångerrätten gäller endast förutsatt att produkten och dess originalförpackning är i oförändrat skick, dvs. oanvänd och oskadad.
    </p>
    <p>
      Vid utnyttjande av ångerrätten står du som kund för returfrakten (för närvarande 59 kr). För mer information om hur du gör en retur, se vår sida för <Link to="/returns">Returer & Reklamationer</Link>.
    </p>

    <h2>6. Reklamation</h2>
    <p>
      Om en vara är defekt, skadad eller felaktig har du rätt att reklamera den. Kontakta vår kundtjänst så snart som möjligt efter att felet upptäckts. Vi följer Allmänna Reklamationsnämndens (ARN) rekommendationer vid en eventuell tvist.
    </p>

    <h2>7. Personuppgifter</h2>
    <p>
      Vi behandlar dina personuppgifter i enlighet med gällande lagstiftning (GDPR). Genom att handla hos oss godkänner du vår hantering av personuppgifter. För fullständig information, se vår <Link to="/privacy">Integritetspolicy</Link>.
    </p>

    <h2>8. Immateriella Rättigheter</h2>
    <p>
      Allt innehåll på denna Webbplats, inklusive men inte begränsat till texter, bilder, logotyper, och design, tillhör Utspring Atelier eller våra licensgivare och skyddas av upphovsrättslig lag. All användning av material från Webbplatsen utan vårt skriftliga tillstånd är förbjuden.
    </p>

    <h2>9. Ansvarsbegränsning</h2>
    <p>
      Vi strävar efter att all information på Webbplatsen ska vara korrekt, men vi reserverar oss för eventuella tryckfel, produktförändringar och prisjusteringar. Vi kan inte garantera att färgerna på bilderna exakt återger produkternas verkliga färger, då färgåtergivning kan variera beroende på bildskärm.
    </p>
    <p>
      Vårt ansvar för fel på varor är begränsat till de villkor som anges ovan samt enligt konsumentköplagen.
    </p>

    <h2>10. Force Majeure</h2>
    <p>
      Vi är befriade från påföljd för underlåtenhet att fullgöra viss förpliktelse enligt detta avtal, om underlåtenheten har sin grund i befriande omständighet som krig, naturkatastrof, strejk, myndighetsbeslut, eller annan händelse utanför vår kontroll som vi skäligen inte kunnat förutse.
    </p>

    <h2>11. Ändring av Villkor</h2>
    <p>
      Vi förbehåller oss rätten att när som helst göra ändringar i dessa Villkor. Den senaste versionen finns alltid publicerad på denna sida. Ändringar gäller från det att du accepterat villkoren genom ett nytt besök eller köp.
    </p>

    <h2>12. Tvist</h2>
    <p>
      Eventuell tvist ska i första hand lösas i samförstånd med vår kundtjänst. Om vi inte kan komma överens, rekommenderar vi att du vänder dig till Allmänna Reklamationsnämnden (ARN). Vi följer alltid deras utslag. Tvist kan även prövas av allmän domstol.
    </p>

    <h2>13. Kontaktinformation</h2>
    <p>
      {siteConfig.organization}<br />
      Adress: {siteConfig.address}<br />
      E-post: <a href={contactHref}>{siteConfig.email}</a>
    </p>
  </div>
);

export default TermsPage;

