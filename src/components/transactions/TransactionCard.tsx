
import { Card, CardContent } from "@/components/ui/card"; // Removed CardHeader, CardTitle as they are not used
import { formatCurrency, formatDate } from "@/lib/formatters";
import type { Transaction } from "@/types";
import { ArrowDownLeft, ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface TransactionCardProps {
  transaction: Transaction; // Transaction type already includes name
}

export function TransactionCard({ transaction }: TransactionCardProps) {
  const isBuy = transaction.type === "BUY";
  const companyName = transaction.name || transaction.symbol; // Use name directly from transaction prop
  
  const profitLossColor = transaction.profitOrLoss !== undefined && transaction.profitOrLoss >= 0 ? "text-accent-foreground" : "text-destructive";

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 rounded-lg">
      <CardContent className="p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2 rounded-full",
            isBuy ? "bg-accent/20 text-accent-foreground" : "bg-destructive/20 text-destructive"
          )}>
            {isBuy ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
          </div>
          <div>
            <p className="font-semibold text-foreground">
              {isBuy ? "Bought" : "Sold"} {transaction.symbol}
            </p>
            <p className="text-xs text-muted-foreground">{companyName}</p>
            <p className="text-xs text-muted-foreground">
              {transaction.quantity} shares @ {formatCurrency(transaction.price)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className={`font-semibold text-lg ${isBuy ? 'text-destructive' : 'text-accent-foreground'}`}>
            {isBuy ? "-" : "+"} {formatCurrency(transaction.totalAmount)}
          </p>
          {!isBuy && transaction.profitOrLoss !== undefined && (
            <p className={`text-xs flex items-center justify-end ${profitLossColor}`}>
              {transaction.profitOrLoss >= 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
              {formatCurrency(transaction.profitOrLoss)} P/L
            </p>
          )}
           <p className="text-xs text-muted-foreground">{formatDate(transaction.timestamp, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
        </div>
      </CardContent>
    </Card>
  );
}
