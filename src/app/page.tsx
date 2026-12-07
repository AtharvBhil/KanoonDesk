import LegalAssistantApp from "@/components/LegalAssistantApp";
import {
  CITIZEN_SCENARIOS,
  LEGAL_DISCLAIMER_TEXT,
  LEGAL_JARGON_DICT,
  SUPPORTED_LANGUAGES,
} from "@/lib/legal_knowledge";
import { GEMINI_MODELS, resolveApiKey } from "@/lib/gemini_engine";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <LegalAssistantApp
      scenarios={CITIZEN_SCENARIOS}
      jargon={LEGAL_JARGON_DICT}
      models={GEMINI_MODELS}
      languages={SUPPORTED_LANGUAGES}
      disclaimer={LEGAL_DISCLAIMER_TEXT}
      hasServerKey={Boolean(resolveApiKey(null))}
    />
  );
}
