import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Link } from "react-router-dom";
import { RotateCcw, ShieldCheck, Mail, HelpCircle } from "lucide-react";

const ReturnsPage = () => (
  <div className="max-w-4xl mx-auto px-4 py-8">
    <h1 className="text-3xl font-bold mb-6">Returer & Reklamationer</h1>
    <p className="text-lg text-gray-600 mb-8">
      Vi vill att du ska vara helt nöjd med ditt köp. Om du av någon anledning inte är det, har vi en enkel och smidig process för returer och reklamationer.
    </p>

    <div className="space-y-8">
      {/* 30 Dagars Öppet Köp */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#c83b3b]" />
            <span>30 Dagars Öppet Köp</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 mb-4">
            Hos oss har du alltid 30 dagars öppet köp från den dag du mottog din beställning. Det innebär att du i lugn och ro kan bestämma dig för om produkten är rätt för dig.
          </p>
          <p className="font-semibold">För att en retur ska godkännas måste följande villkor vara uppfyllda:</p>
          <ul className="list-disc list-inside text-gray-700 mt-2 space-y-1">
            <li>Produkten måste vara i oanvänd och oskadad originalförpackning.</li>
            <li>Produkten får inte vara använd eller på annat sätt ha fått sitt värde minskat.</li>
            <li>Gäller ej för produkter med kort datum om detta tydligt angivits på produktsidan.</li>
          </ul>
        </CardContent>
      </Card>

      {/* Så här gör du en retur */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RotateCcw className="w-6 h-6 text-[#c83b3b]" />
            <span>Så Här Gör Du En Retur</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold">1. Kontakta oss</h3>
            <p className="text-gray-700">Skicka ett mail till <a href="mailto:hej@utspringatelier.se" className="text-[#c83b3b] hover:underline">hej@utspringatelier.se</a> och ange ditt ordernummer samt vilken/vilka produkter du önskar returnera. Vi återkommer inom 24 timmar (vardagar) med en retursedel och vidare instruktioner.</p>
          </div>
          <div>
            <h3 className="font-semibold">2. Packa varan</h3>
            <p className="text-gray-700">Packa produkten säkert i ett lämpligt emballage, gärna samma som du mottog den i. Klistra på retursedeln du fått från oss.</p>
          </div>
          <div>
            <h3 className="font-semibold">3. Lämna in paketet</h3>
            <p className="text-gray-700">Lämna in paketet hos närmaste PostNord-ombud. Spara kvittot du får vid inlämningen.</p>
          </div>
          <div>
            <h3 className="font-semibold">4. Återbetalning</h3>
            <p className="text-gray-700">När vi har mottagit och godkänt din retur, genomför vi en återbetalning till samma betalningsmetod du använde vid köpet. En returfraktkostnad på 59 kr dras av från återbetalningsbeloppet. Hela processen tar normalt 5-10 arbetsdagar.</p>
          </div>
        </CardContent>
      </Card>

      {/* Reklamation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-[#c83b3b]" />
            <span>Reklamation</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 mb-4">
            Om du har mottagit en defekt, skadad eller felaktig vara, ber vi dig att omgående kontakta oss. Enligt konsumentköplagen har du rätt att reklamera en vara inom 3 år, förutsatt att felet upptäcks inom skälig tid (normalt 2 månader).
          </p>
          <p className="text-gray-700">Vid en reklamation, maila oss på <a href="mailto:hej@utspringatelier.se" className="text-[#c83b3b] hover:underline">hej@utspringatelier.se</a> med ditt ordernummer, en beskrivning av felet och bilder som tydligt visar skadan/defekten. Vi står självklart för returfrakten vid en godkänd reklamation och ersätter dig med en ny vara eller full återbetalning.</p>
        </CardContent>
      </Card>

      {/* Kontakta oss */}
      <div className="text-center mt-12">
          <h2 className="text-xl font-semibold mb-2">Har du fler frågor?</h2>
          <p className="text-gray-600 mb-4">Vår kundtjänst är redo att hjälpa dig.</p>
          <Link to="/contact">
            <Button className="bg-[#14233b] hover:bg-[#c83b3b]">
              <Mail className="w-4 h-4 mr-2" /> Kontakta Kundtjänst
            </Button>
          </Link>
        </div>
    </div>
  </div>
);

export default ReturnsPage;

