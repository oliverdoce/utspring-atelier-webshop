import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion.jsx'

const faqs = [
  ['Hur hittar jag rätt storlek?', 'Mät huvudets omkrets med ett mjukt måttband, ungefär en centimeter ovanför ögonbrynen. Jämför sedan med storleksguiden. Är du mellan två storlekar hjälper vi dig gärna.'],
  ['Kan jag göra mössan personlig?', 'Ja. Du kan lägga till namn, klass, program och årtal. För personlig brodyr skickar vi en digital korrektur innan vi producerar din mössa.'],
  ['När levereras min studentmössa?', 'Standardleverans tar normalt 2–5 vardagar. Under studentperioden visar vi alltid aktuell deadline och leveransinformation i kassan.'],
  ['Vad gäller om jag behöver byta storlek?', 'Kontakta oss så snart som möjligt. Vi hjälper till med storleksbyten, men personligt broderade produkter kan ha särskilda villkor eftersom de är tillverkade för dig.'],
  ['Kan jag beställa till hela klassen?', 'Absolut. Hör av dig så hjälper vi er med samlad beställning, storlekslista och personlig offert.'],
]

const FAQPage = () => <div className="page-frame prose-page"><span className="eyebrow">Hjälp på vägen</span><h1>Vanliga frågor</h1><p className="lead">Allt du behöver veta innan du beställer din mössa.</p><Accordion type="single" collapsible className="faq-list">{faqs.map(([question, answer], index) => <AccordionItem key={question} value={`item-${index}`}><AccordionTrigger>{question}</AccordionTrigger><AccordionContent>{answer}</AccordionContent></AccordionItem>)}</Accordion></div>
export default FAQPage
