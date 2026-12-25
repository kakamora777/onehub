import type { BudgetPlan } from "../../types";
import { currency } from "../../utils/format";

export function BudgetPlanner({
  budget,
  setBudget,
}: {
  budget: BudgetPlan;
  setBudget: (value: BudgetPlan | ((current: BudgetPlan) => BudgetPlan)) => void;
}) {
  const categories: Array<{ key: keyof BudgetPlan["categories"]; label: string }> = [
    { key: "housing", label: "Housing" },
    { key: "food", label: "Food & groceries" },
    { key: "transport", label: "Transport" },
    { key: "education", label: "Education" },
    { key: "other", label: "Other spending" },
  ];

  const income = Math.max(0, Number(budget.income) || 0);
  const planned = Object.values(budget.categories).reduce((total, amount) => total + Math.max(0, Number(amount) || 0), 0);
  const balance = income - planned;

  return (
    <section className="section-block" id="budget-tool">
      <div className="section-heading">
        <div>
          <div className="eyebrow">PLAN YOUR MONTH</div>
          <h2>Budget planner</h2>
        </div>
        <span className="sample-chip">Saved on this device</span>
      </div>
      <div className="calculator-card">
        <div className="calculator-fields budget-fields">
          <label>
            Monthly take-home income
            <div className="input-prefix">
              <span>₹</span>
              <input
                type="number"
                min="0"
                value={budget.income}
                onChange={(event) => setBudget((current) => ({ ...current, income: event.target.value }))}
              />
            </div>
          </label>
          {categories.map(({ key, label }) => (
            <label key={key}>
              {label}
              <div className="input-prefix">
                <span>₹</span>
                <input
                  type="number"
                  min="0"
                  value={budget.categories[key]}
                  onChange={(event) =>
                    setBudget((current) => ({
                      ...current,
                      categories: { ...current.categories, [key]: event.target.value },
                    }))
                  }
                />
              </div>
            </label>
          ))}
        </div>
        <div className={`budget-result ${balance < 0 ? "budget-result-over" : ""}`}>
          <div><span>Estimated remaining</span><strong>{currency.format(balance)}</strong></div>
          <div><span>Planned expenses</span><strong>{currency.format(planned)}</strong></div>
          <p>
            {balance < 0
              ? `Your planned expenses exceed income by ${currency.format(Math.abs(balance))}.`
              : `${currency.format(balance)} remains after your planned expenses.`}{" "}
            For personal planning only, not financial advice.
          </p>
        </div>
      </div>
    </section>
  );
}
