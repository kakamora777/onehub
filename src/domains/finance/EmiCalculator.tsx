import { currency } from "../../utils/format";

export function EmiCalculator({
  emiPrincipal,
  emiRate,
  emiYears,
  setEmiPrincipal,
  setEmiRate,
  setEmiYears,
  emi,
  totalPayment,
}: {
  emiPrincipal: string;
  emiRate: string;
  emiYears: string;
  setEmiPrincipal: (value: string) => void;
  setEmiRate: (value: string) => void;
  setEmiYears: (value: string) => void;
  emi: number;
  totalPayment: number;
}) {
  return (
    <section className="section-block" id="emi-tool">
      <div className="section-heading">
        <div>
          <div className="eyebrow">PLAN WITH CLARITY</div>
          <h2>EMI calculator</h2>
        </div>
        <span className="sample-chip">Illustrative estimate</span>
      </div>
      <div className="calculator-card">
        <div className="calculator-fields">
          <label>
            Loan amount
            <div className="input-prefix">
              <span>₹</span>
              <input type="number" min="1" value={emiPrincipal} onChange={(event) => setEmiPrincipal(event.target.value)} />
            </div>
          </label>
          <label>
            Annual interest rate
            <div className="input-suffix">
              <input type="number" min="0" max="60" step="0.1" value={emiRate} onChange={(event) => setEmiRate(event.target.value)} />
              <span>%</span>
            </div>
          </label>
          <label>
            Loan term
            <div className="input-suffix">
              <input type="number" min="1" max="40" value={emiYears} onChange={(event) => setEmiYears(event.target.value)} />
              <span>years</span>
            </div>
          </label>
        </div>
        <div className="emi-result">
          <span>Estimated monthly EMI</span>
          <strong>{currency.format(emi || 0)}</strong>
          <div><span>Total interest</span><b>{currency.format(Math.max(0, totalPayment - Number(emiPrincipal)))}</b></div>
          <div><span>Total repayment</span><b>{currency.format(totalPayment || 0)}</b></div>
        </div>
        <p className="table-note">For learning only; actual lender terms, fees and repayment amounts may differ.</p>
      </div>
    </section>
  );
}
