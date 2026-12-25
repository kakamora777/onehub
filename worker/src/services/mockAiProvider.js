/**
 * Clearly labelled mock AI provider for development and testing
 * when live Gemini API credentials or eligible model access are unavailable.
 *
 * IMPORTANT: Never claim these responses come from a live LLM or verified external data.
 */
export function buildMockAiResponse({ question, domain = "All", language = "English" }) {
  const domainGuides = {
    Education: "Browse OneHub Education to explore sample scholarships, internships, hackathons, PYQ indexes, and official board/university verification notes.",
    Finance: "Use OneHub Finance's Budget Planner and EMI Calculator for illustrative planning, and verify all loan or insurance terms with official RBI/SEBI-regulated institutions.",
    Healthcare: "Use OneHub Healthcare to explore sample listings and the eSanjeevani rural telehealth access guide. This mock response does not diagnose conditions or provide medical advice — dial 112 for emergencies.",
    Agriculture: "Check OneHub Agriculture for sample mandi price tables and scheme finder guides. Always confirm live prices and eligibility on AGMARKNET, eNAM, or PM-KISAN.",
    All: "Explore Education, Finance, Healthcare, Agriculture, or public OneSafe Emergency (112) from the OneHub workspace.",
  };

  const languageNote = language === "English"
    ? ""
    : ` (Language requested: ${language}. Full multilingual RAG responses will be wired in Phase 2.)`;

  const domainTip = domainGuides[domain] ?? domainGuides.All;
  const preview = String(question ?? "").trim().slice(0, 140);

  return {
    answer: `[MOCK AI — DEVELOPMENT MODE] Live Gemini API is not active in this mode. Received your ${domain} query ("${preview}")${languageNote}. ${domainTip} Always verify facts, eligibility, and deadlines on official portals.`,
    saved: false,
    domain,
    language,
    provider: "mock",
    isMock: true,
    model: "mock-aion-dev",
    apiVersion: "local-mock",
    freshness: "mock-dev-response",
  };
}
