import { Search } from "lucide-react";
import { EmptyState } from "../../components/EmptyState";
import { marketPrices } from "../../data/catalog";
import { currency } from "../../utils/format";

export function MandiSnapshot({
  marketFilter,
  setMarketFilter,
}: {
  marketFilter: string;
  setMarketFilter: (value: string) => void;
}) {
  const filtered = marketPrices.filter(
    (row) =>
      !marketFilter
      || row.crop.toLowerCase().includes(marketFilter.toLowerCase())
      || row.market.toLowerCase().includes(marketFilter.toLowerCase()),
  );

  return (
    <section className="section-block market-section" id="market-snapshot">
      <div className="section-heading">
        <div>
          <div className="eyebrow">MARKET SNAPSHOT</div>
          <h2>Mandi prices</h2>
        </div>
        <span className="sample-chip">Sample data · not live</span>
      </div>
      <label className="market-filter">
        <Search size={16} />
        <input
          value={marketFilter}
          onChange={(event) => setMarketFilter(event.target.value)}
          placeholder="Filter by crop or market"
          aria-label="Filter mandi prices by crop or market"
        />
      </label>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Crop</th>
              <th>Market</th>
              <th>Min price / qtl</th>
              <th>Max price / qtl</th>
              <th>Modal price / qtl</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.crop}>
                <td><strong>{row.crop}</strong></td>
                <td>{row.market}</td>
                <td>{currency.format(row.minimum)}</td>
                <td>{currency.format(row.maximum)}</td>
                <td><strong>{currency.format(row.modal)}</strong></td>
                <td>{row.updated}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && <EmptyState title="No market rows match" body="Try another crop or market name." />}
      <p className="table-note">
        Illustrative values only. Check your local mandi or official market source (AGMARKNET / eNAM) before making decisions.
      </p>
    </section>
  );
}
