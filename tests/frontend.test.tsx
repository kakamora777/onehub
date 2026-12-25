import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BudgetPlanner } from "../src/domains/finance/BudgetPlanner";
import { AssistantPage } from "../src/features/aion/AssistantPage";
import { EmergencyPage } from "../src/features/onesafe/EmergencyPage";
import { AuthPage } from "../src/pages/AuthPage";
import { services } from "../src/data/catalog";

describe("OneSafe public EmergencyPage", () => {
  it("renders India 112 and no-dispatch notice without authentication", () => {
    const onBack = vi.fn();
    render(<EmergencyPage isAuthenticated={false} onBack={onBack} />);

    expect(screen.getByRole("link", { name: /Call India emergency number 112/i })).toHaveAttribute("href", "tel:112");
    expect(screen.getByText(/does not contact or dispatch emergency services/i)).toBeInTheDocument();
    expect(screen.getByText(/Cyber Crime Financial Fraud Helpline/i)).toBeInTheDocument();
  });

  it("filters emergency helplines by category", async () => {
    const user = userEvent.setup();
    render(<EmergencyPage isAuthenticated onBack={() => {}} />);

    await user.click(screen.getByRole("button", { name: "Medical" }));
    expect(screen.getByText(/Ambulance & Medical Emergency/i)).toBeInTheDocument();
    expect(screen.queryByText(/Fire & Rescue Services/i)).not.toBeInTheDocument();
  });
});

describe("OneFin BudgetPlanner", () => {
  it("computes remaining balance and over-budget warning", () => {
    const setBudget = vi.fn();
    const { rerender } = render(
      <BudgetPlanner
        budget={{
          income: "50000",
          categories: { housing: "15000", food: "10000", transport: "5000", education: "5000", other: "5000" },
        }}
        setBudget={setBudget}
      />,
    );
    expect(screen.getByText("₹10,000")).toBeInTheDocument();
    expect(screen.getByText("₹40,000")).toBeInTheDocument();

    rerender(
      <BudgetPlanner
        budget={{
          income: "20000",
          categories: { housing: "15000", food: "10000", transport: "0", education: "0", other: "0" },
        }}
        setBudget={setBudget}
      />,
    );
    expect(screen.getByText(/exceed income by ₹5,000/i)).toBeInTheDocument();
  });
});

describe("AION AssistantPage", () => {
  it("shows sanitized Gemini diagnostics when request fails and does not inject fake default prompt", () => {
    render(
      <AssistantPage
        profileName="Jay"
        prompt=""
        setPrompt={() => {}}
        submittedPrompt="What scholarships exist?"
        language="English"
        setLanguage={() => {}}
        asked
        answer=""
        serviceIds={[]}
        loading={false}
        error="Gemini request failed (HTTP 404)"
        errorDetails={{
          model: "gemini-2.5-flash",
          apiVersion: "v1beta",
          upstreamStatus: "NOT_FOUND",
          hint: "Run scripts/check-gemini-models.mjs --probe locally.",
        }}
        mode="gemini"
        geminiConfigured
        onAsk={() => {}}
        items={services}
        onService={() => {}}
      />,
    );

    expect(screen.getByText("What scholarships exist?")).toBeInTheDocument();
    expect(screen.getByText("Gemini request failed (HTTP 404)")).toBeInTheDocument();
    expect(screen.getByText(/gemini-2.5-flash/i)).toBeInTheDocument();
    expect(screen.getByText(/NOT_FOUND/i)).toBeInTheDocument();
  });

  it("clearly labels Mock AI development mode and AION branding", () => {
    render(
      <AssistantPage
        profileName="Jay"
        prompt=""
        setPrompt={() => {}}
        submittedPrompt="Test query"
        language="English"
        setLanguage={() => {}}
        asked
        answer="[MOCK AI — DEVELOPMENT MODE] Not live Gemini."
        serviceIds={[]}
        loading={false}
        error=""
        errorDetails={null}
        mode="mock"
        geminiConfigured
        onAsk={() => {}}
        items={services}
        onService={() => {}}
      />,
    );

    expect(screen.getByText(/AION · MULTI-DOMAIN AGENTIC RAG SYSTEM/i)).toBeInTheDocument();
    expect(screen.getByText(/MOCK AI \(Development\/Testing only\) · NOT live Gemini/i)).toBeInTheDocument();
  });
});

describe("AuthPage", () => {
  it("provides direct public OneSafe access and password reset mode", async () => {
    const user = userEvent.setup();
    const onOpenEmergency = vi.fn();

    render(
      <AuthPage
        auth={null}
        user={null}
        role="member"
        ready
        statusError=""
        onAuthenticated={() => {}}
        onGoogleSignIn={async () => {}}
        onPasswordReset={async () => {}}
        onOpenEmergency={onOpenEmergency}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Emergency help \(112\)/i }));
    expect(onOpenEmergency).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /Forgot password\?/i }));
    expect(screen.getByRole("heading", { name: /Reset your password/i })).toBeInTheDocument();
  });
});
