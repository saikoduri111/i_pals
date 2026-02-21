
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useState } from "react";
import { CheckCircle } from "lucide-react"; // Removed TrendingDown as it's not used

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { PortfolioItem } from "@/types";
import { formatCurrency } from "@/lib/formatters";
import { useFirebase } from "@/lib/providers/FirebaseProvider";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";
import { doc, runTransaction, serverTimestamp, collection, writeBatch } from "firebase/firestore";
import { useWallet } from "@/hooks/useWallet";

interface SellStockDialogProps {
  item: PortfolioItem; // PortfolioItem already includes name
  currentPrice: number;
  children: React.ReactNode; // The trigger button
}

const formSchema = z.object({
  quantity: z.coerce.number().int().positive({ message: "Quantity must be a positive number." }),
});

type SellFormValues = z.infer<typeof formSchema>;

export function SellStockDialog({ item, currentPrice, children }: SellStockDialogProps) {
  const { toast } = useToast();
  const { db, user } = useFirebase();
  // const { walletBalance } = useWallet(); // Not directly needed for sell logic checks
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // item.name is directly available from the PortfolioItem prop
  const companyName = item.name || item.symbol;

  const form = useForm<SellFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      quantity: item.quantity, // Default to max quantity
    },
  });

  const quantityToSell = form.watch("quantity");
  const totalSellValue = currentPrice * (quantityToSell || 0);
  const profitOrLossPerShare = currentPrice - item.avgBuyPrice;
  const totalProfitOrLoss = profitOrLossPerShare * (quantityToSell || 0);

  const handleSellStock = async (values: SellFormValues) => {
    if (!user || !db) {
      toast({ variant: "destructive", title: "Error", description: "User not authenticated." });
      return;
    }
    if (values.quantity <= 0 || values.quantity > item.quantity) {
       toast({ variant: "destructive", title: "Invalid Quantity", description: `You can sell between 1 and ${item.quantity} shares.` });
      return;
    }

    setIsProcessing(true);
    const sellAmount = values.quantity * currentPrice;
    const pnl = (currentPrice - item.avgBuyPrice) * values.quantity;

    try {
      const batch = writeBatch(db);
      const userRef = doc(db, FIRESTORE_COLLECTIONS.USERS, user.uid);
      const portfolioColRef = collection(db, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.PORTFOLIOS);
      const stockPortfolioRef = doc(portfolioColRef, item.symbol);
      const transactionColRef = collection(db, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.TRANSACTIONS);
      const newTransactionRef = doc(transactionColRef);

      let newQuantityInPortfolio = 0;
      await runTransaction(db, async (transaction) => {
        const userDoc = await transaction.get(userRef);
        const stockDoc = await transaction.get(stockPortfolioRef);

        if (!userDoc.exists()) throw new Error("User document does not exist.");
        if (!stockDoc.exists()) throw new Error("Stock not found in portfolio.");

        const currentWallet = userDoc.data()?.walletBalance || 0;
        const portfolioData = stockDoc.data() as PortfolioItem;

        if (portfolioData.quantity < values.quantity) {
          throw new Error("Not enough shares to sell.");
        }
        
        transaction.update(userRef, { walletBalance: currentWallet + sellAmount });
        
        newQuantityInPortfolio = portfolioData.quantity - values.quantity;
        if (newQuantityInPortfolio > 0) {
          transaction.update(stockPortfolioRef, { quantity: newQuantityInPortfolio });
        } else {
          transaction.delete(stockPortfolioRef);
        }
      });

      batch.set(newTransactionRef, {
        type: "SELL",
        symbol: item.symbol,
        name: companyName, // Use name from item prop
        quantity: values.quantity,
        price: currentPrice,
        totalAmount: sellAmount,
        profitOrLoss: pnl,
        timestamp: serverTimestamp(),
      });
      await batch.commit();

      toast({ title: "Sale Successful!", description: `Sold ${values.quantity} shares of ${companyName}. Profit/Loss: ${formatCurrency(pnl)}` });
      form.reset({ quantity: newQuantityInPortfolio > 0 ? newQuantityInPortfolio : 0 }); 
      setIsOpen(false);
    } catch (error: any) {
      console.error("Sell stock error:", error);
      toast({ variant: "destructive", title: "Sale Failed", description: error.message || "Could not complete the sale." });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) form.reset({ quantity: item.quantity });
    }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Sell {companyName} ({item.symbol})</DialogTitle>
          <DialogDescription>
            Current Price: {formatCurrency(currentPrice)} | Avg. Buy Price: {formatCurrency(item.avgBuyPrice)}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSellStock)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantity to Sell (Max: {item.quantity})</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="Enter quantity" {...field} min="1" max={item.quantity.toString()} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="text-sm space-y-1">
              <p>Est. Sell Value: <span className="font-semibold">{formatCurrency(totalSellValue)}</span></p>
              <p>Est. Profit/Loss: 
                <span className={`font-semibold ${totalProfitOrLoss >= 0 ? 'text-accent-foreground' : 'text-destructive'}`}>
                  {formatCurrency(totalProfitOrLoss)}
                </span>
              </p>
            </div>
            <DialogFooter>
               <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isProcessing}>Cancel</Button>
              <Button type="submit" disabled={isProcessing || quantityToSell <= 0 || quantityToSell > item.quantity}>
                {isProcessing ? "Processing..." : "Sell Shares"}
                {!isProcessing && <CheckCircle className="ml-2 h-4 w-4" />}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
