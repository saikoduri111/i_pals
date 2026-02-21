import { PageTitle } from "@/components/common/PageTitle";
import { TransactionList } from "@/components/transactions/TransactionList";
import { ListCollapse } from "lucide-react";

export default function TransactionsPage() {
  return (
    <div className="space-y-8">
      <PageTitle 
        title="Transaction History"
        icon={ListCollapse}
        description="Review all your past buy and sell orders."
      />
      <TransactionList />
    </div>
  );
}
