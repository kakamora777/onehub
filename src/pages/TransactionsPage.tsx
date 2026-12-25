import { Wallet } from "lucide-react";
import { PageHeading } from "../components/PageHeading";

export function TransactionsPage() {
  return (
    <>
      <PageHeading
        eyebrow="YOUR ONEHUB"
        title="My transactions"
        description="Payment records will appear here when a trusted sandbox payment integration is configured."
      />
      <div className="content-card transaction-empty">
        <div className="empty-illustration"><Wallet size={27} /></div>
        <h3>No transactions recorded</h3>
        <p>OneHub Phase 1 does not initiate or process payments. No payment has been made.</p>
        <div className="transaction-states">
          <span>Initiated</span>
          <span>Pending</span>
          <span>Successful</span>
          <span>Failed</span>
          <span>Refunded</span>
        </div>
      </div>
    </>
  );
}
