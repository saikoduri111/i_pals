"use client";

import { useTransactions } from "@/hooks/useTransactions";
import { TransactionCard } from "./TransactionCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ListCollapse } from "lucide-react";

export function TransactionList() {
  const { transactions, isLoading, error } = useTransactions();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error Loading Transactions</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-10 border-2 border-dashed border-muted-foreground/30 rounded-lg">
        <ListCollapse className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <AlertTitle className="text-xl font-semibold">No Transactions Yet</AlertTitle>
        <AlertDescription className="text-muted-foreground mt-2">
          Your buy and sell activities will appear here.
        </AlertDescription>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {transactions.map(tx => (
        <TransactionCard key={tx.id} transaction={tx} />
      ))}
    </div>
  );
}
