import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { FAQ } from "@/types/scheme"
import { HelpCircle } from "lucide-react"

interface SchemeFAQProps {
  faqs: FAQ[]
}

export function SchemeFAQ({ faqs }: SchemeFAQProps) {
  if (!faqs || faqs.length === 0) return null

  return (
    <div className="space-y-6 mt-8">
      <div className="flex items-center gap-2 border-b border-border pb-4">
        <HelpCircle className="h-5 w-5 text-primary" />
        <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
      </div>
      
      <Accordion type="single" collapsible className="w-full">
        {faqs.map((faq, index) => (
          <AccordionItem key={index} value={`item-${index}`} className="border-border px-1">
            <AccordionTrigger className="text-left font-medium hover:text-primary transition-colors py-4">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent className="text-muted-foreground leading-relaxed pb-4">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
