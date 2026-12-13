import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Truck, Box, Clock, Globe, PackageSearch } from "lucide-react";

const ShippingPage = () => (
  <div className="max-w-4xl mx-auto px-4 py-8">
    <h1 className="text-3xl font-bold mb-6">Leveransinformation</h1>
    <p className="text-lg text-gray-600 mb-8">
      Vi strävar efter att leverera dina studentmössor så snabbt och smidigt som möjligt. Här hittar du all information du behöver om våra leveransalternativ, kostnader och tider.
    </p>

    <div className="space-y-8">
      {/* Fraktkostnader */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="w-6 h-6 text-[#c83b3b]" />
            <span>Fraktkostnader & Tider</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b">
                  <th className="py-2 font-semibold">Leveransmetod</th>
                  <th className="py-2 font-semibold">Kostnad</th>
                  <th className="py-2 font-semibold">Leveranstid</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-4">PostNord Mypack Collect (Ombud)</td>
                  <td className="py-4">49 kr</td>
                  <td className="py-4">1-3 arbetsdagar</td>
                </tr>
                <tr className="border-b">
                  <td className="py-4">Instabox (Paketskåp)</td>
                  <td className="py-4">59 kr</td>
                  <td className="py-4">1-2 arbetsdagar</td>
                </tr>
                <tr>
                  <td className="py-4">Budbee (Hemleverans)</td>
                  <td className="py-4">69 kr</td>
                  <td className="py-4">1-2 arbetsdagar (kvällstid)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-6 bg-[#f7f3ec] border border-[#e9e2d4] text-[#14233b] p-4 rounded-lg flex items-center gap-4">
            <Truck className="w-8 h-8" />
            <div>
              <h3 className="font-bold">Fri frakt över 499 kr!</h3>
              <p>När du handlar för 499 kr eller mer bjuder vi på frakten med PostNord.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Behandlingstid */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-6 h-6 text-[#c83b3b]" />
            <span>Orderbehandling</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700">
            Vi packar och skickar din order med omsorg! Alla beställningar som görs före <strong>kl. 14:00 på en vardag</strong> skickas normalt samma dag. Beställningar som görs efter kl. 14:00, på helger eller helgdagar, skickas nästkommande arbetsdag.
          </p>
        </CardContent>
      </Card>

      {/* Spåra din order */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackageSearch className="w-6 h-6 text-[#c83b3b]" />
            <span>Spåra Din Order</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 mb-4">
            När din order har skickats från vårt lager får du en leveransbekräftelse via e-post. I detta mail finns en spårningslänk där du kan följa ditt paket hela vägen hem till dig eller ditt ombud.
          </p>
          <p className="text-gray-700">
            Om du inte har mottagit din leveransbekräftelse inom 2 arbetsdagar, vänligen kontrollera din skräppost eller kontakta vår kundtjänst så hjälper vi dig.
          </p>
        </CardContent>
      </Card>

      {/* Internationell frakt */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-6 h-6 text-[#c83b3b]" />
            <span>Internationell Frakt</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700">
            För närvarande levererar vi endast inom Sverige. Vi arbetar på att kunna erbjuda våra produkter till fler länder i framtiden. Håll utkik på vår hemsida för uppdateringar!
          </p>
        </CardContent>
      </Card>
    </div>
  </div>
);

export default ShippingPage;

