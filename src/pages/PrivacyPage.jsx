import { siteConfig, contactHref } from '../config/site.js'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";

const PrivacyPage = () => (
  <div className="max-w-4xl mx-auto px-4 py-8 prose prose-lg prose">
    <h1>Integritetspolicy för Utspring Atelier</h1>
    <p className="lead">Senast uppdaterad: 2026-11-22</p>

    <p>
      Din integritet är viktig för oss på Utspring Atelier. Denna integritetspolicy förklarar vilken typ av personuppgifter vi samlar in, varför vi gör det, och hur vi använder och skyddar din information när du besöker och handlar på vår webbplats.
    </p>

    <h2>1. Personuppgiftsansvarig</h2>
    <p>
      {siteConfig.organization}, med adress {siteConfig.address}, är personuppgiftsansvarig för behandlingen av dina personuppgifter.
    </p>

    <h2>2. Vilken information samlar vi in?</h2>
    <p>Vi samlar in information för att kunna tillhandahålla och förbättra våra tjänster. Detta inkluderar:</p>
    <ul>
      <li>
        <strong>Kontakt- och leveransinformation:</strong> Namn, adress, e-postadress och telefonnummer som du anger vid köp eller när du skapar ett konto.
      </li>
      <li>
        <strong>Betalningsinformation:</strong> Information som krävs för att genomföra ett köp. Denna information hanteras säkert av våra tredjepartsleverantörer för betalningar (t.ex. Klarna, Swish, Stripe) och sparas inte direkt av oss.
      </li>
      <li>
        <strong>Orderhistorik:</strong> Detaljer om dina tidigare köp och beställningar.
      </li>
      <li>
        <strong>Kommunikation:</strong> Information du ger oss när du kontaktar vår kundtjänst.
      </li>
      <li>
        <strong>Teknisk data:</strong> IP-adress, webbläsarinformation, enhetstyp och hur du interagerar med vår webbplats (t.ex. vilka sidor du besöker). Detta samlas in via cookies och liknande tekniker.
      </li>
    </ul>

    <h2>3. Hur använder vi din information?</h2>
    <p>Dina personuppgifter används för följande ändamål:</p>
    <ul>
      <li><strong>För att hantera din beställning:</strong> Behandla köp, skicka orderbekräftelse, leverera dina varor och hantera eventuella returer eller reklamationer.</li>
      <li><strong>För att ge kundservice:</strong> Svara på dina frågor och ge support.</li>
      <li><strong>För marknadsföring:</strong> Om du har gett ditt samtycke, skicka nyhetsbrev, erbjudanden och produktrekommendationer via e-post.</li>
      <li><strong>För att förbättra vår webbplats:</strong> Analysera användarbeteende för att förbättra webbplatsens funktionalitet, användarupplevelse och vårt produktutbud.</li>
      <li><strong>För att uppfylla rättsliga skyldigheter:</strong> Exempelvis enligt bokföringslagen.</li>
    </ul>

    <h2>4. Hur länge sparar vi dina uppgifter?</h2>
    <p>
      Vi sparar dina personuppgifter så länge det är nödvändigt för att uppfylla de ändamål som de samlades in för, eller så länge som det krävs enligt lag (t.ex. bokföringslagen). När du har ett konto hos oss sparar vi dina uppgifter så länge kontot är aktivt. Du kan när som helst begära att ditt konto och dina uppgifter raderas.
    </p>

    <h2>5. Delning av information</h2>
    <p>Vi säljer aldrig dina personuppgifter till tredje part. Vi kan dock dela din information med betrodda partners som hjälper oss att driva vår verksamhet, såsom:</p>
    <ul>
      <li><strong>Betalningsleverantörer:</strong> För att hantera betalningar (Klarna, Stripe, etc.).</li>
      <li><strong>Logistik- och transportföretag:</strong> För att kunna leverera dina varor (PostNord, Budbee, etc.).</li>
      <li><strong>IT-leverantörer:</strong> För hosting, drift och underhåll av vår webbplats.</li>
    </ul>
    <p>Vi säkerställer att alla våra partners följer GDPR och hanterar dina uppgifter på ett säkert sätt.</p>

    <h2>6. Cookies</h2>
    <p>
      Vi använder cookies för att förbättra din upplevelse på Utspring Atelier. Cookies är små textfiler som sparas i din webbläsare. Vissa är nödvändiga för att webbplatsen ska fungera (t.ex. varukorgen), medan andra används för analys och marknadsföring. Du kan själv hantera dina cookie-inställningar i din webbläsare.
    </p>

    <h2>7. Dina rättigheter</h2>
    <p>Enligt GDPR har du flera rättigheter gällande dina personuppgifter:</p>
    <ul>
      <li><strong>Rätt till tillgång:</strong> Du kan begära en kopia av de uppgifter vi har om dig.</li>
      <li><strong>Rätt till rättelse:</strong> Du kan begära att felaktig eller ofullständig information korrigeras.</li>
      <li><strong>Rätt till radering:</strong> Du kan begära att dina uppgifter raderas ("rätten att bli bortglömd").</li>
      <li><strong>Rätt att invända:</strong> Du har rätt att invända mot behandling av dina uppgifter för direktmarknadsföring.</li>
      <li><strong>Rätt till dataportabilitet:</strong> Du har rätt att få ut dina uppgifter i ett strukturerat, allmänt använt och maskinläsbart format.</li>
    </ul>
    <p>För att utöva dina rättigheter, vänligen kontakta oss på <a href={contactHref}>{siteConfig.email}</a>.</p>

    <h2>8. Ändringar i policyn</h2>
    <p>
      Vi kan komma att uppdatera denna integritetspolicy. Den senaste versionen finns alltid tillgänglig på vår webbplats. Vid större förändringar kommer vi att meddela dig via e-post.
    </p>

    <h2>9. Kontakta oss</h2>
    <p>
      Om du har frågor om vår integritetspolicy eller hur vi hanterar dina personuppgifter, är du välkommen att kontakta oss på <a href={contactHref}>{siteConfig.email}</a>.
    </p>
  </div>
);

export default PrivacyPage;

