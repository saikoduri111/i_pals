
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useState } from "react";
import { ShoppingCart } from "lucide-react";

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
import type { Stock } from "@/types";
import { formatCurrency } from "@/lib/formatters";
import { useFirebase } from "@/lib/providers/FirebaseProvider";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";
import { doc, runTransaction, serverTimestamp, collection, writeBatch } from "firebase/firestore";
import { useWallet } from "@/hooks/useWallet";


interface BuyStockDialogProps {
  stock: Stock; // Includes symbol, name, and current price
  children: React.ReactNode; // The trigger button
}

const formSchema = z.object({
  quantity: z.coerce.number().int().positive({ message: "Quantity must be a positive number." }),
});

type BuyFormValues = z.infer<typeof formSchema>;

export function BuyStockDialog({ stock, children }: BuyStockDialogProps) {
  const { toast } = useToast();
  const { db, user } = useFirebase();
  const { walletBalance, isLoading: isLoadingWallet } = useWallet();
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const form = useForm<BuyFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      quantity: 1,
    },
  });

  const currentPrice = stock.price || 0;
  const quantity = form.watch("quantity");
  const totalCost = currentPrice * (quantity || 0);
  // The 'stock' prop already contains the name and symbol directly.

  const handleBuyStock = async (values: BuyFormValues) => {
    if (!user || !db || stock.price === undefined) {
      toast({ variant: "destructive", title: "Error", description: "User not authenticated or stock price unavailable." });
      return;
    }
    if (values.quantity <= 0) {
       toast({ variant: "destructive", title: "Invalid Quantity", description: "Quantity must be greater than zero." });
      return;
    }

    setIsProcessing(true);
    const cost = values.quantity * stock.price;

    if (walletBalance < cost) {
      toast({ variant: "destructive", title: "Insufficient Funds", description: "You do not have enough balance to make this purchase." });
      setIsProcessing(false);
      return;
    }

    try {
      const batch = writeBatch(db);
      const userRef = doc(db, FIRESTORE_COLLECTIONS.USERS, user.uid);
      const portfolioColRef = collection(db, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.PORTFOLIOS);
      const stockPortfolioRef = doc(portfolioColRef, stock.symbol);
      const transactionColRef = collection(db, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.TRANSACTIONS);
      const newTransactionRef = doc(transactionColRef);

      await runTransaction(db, async (transaction) => {
        const userDoc = await transaction.get(userRef);
        const stockDoc = await transaction.get(stockPortfolioRef);

        if (!userDoc.exists()) throw new Error("User document does not exist.");
        
        const currentWallet = userDoc.data()?.walletBalance || 0;
        if (currentWallet < cost) throw new Error("Insufficient funds.");

        transaction.update(userRef, { walletBalance: currentWallet - cost });
        
        if (stockDoc.exists()) {
          const existingData = stockDoc.data();
          const existingQuantity = existingData.quantity || 0;
          const existingAvgBuyPrice = existingData.avgBuyPrice || 0;
          const newQuantity = existingQuantity + values.quantity;
          const newAvgBuyPrice = ((existingAvgBuyPrice * existingQuantity) + (stock.price! * values.quantity)) / newQuantity;
          transaction.update(stockPortfolioRef, {
            quantity: newQuantity,
            avgBuyPrice: newAvgBuyPrice,
            symbol: stock.symbol,
            name: stock.name, // Use name directly from stock prop
          });
        } else {
          transaction.set(stockPortfolioRef, {
            symbol: stock.symbol,
            name: stock.name, // Use name directly from stock prop
            quantity: values.quantity,
            avgBuyPrice: stock.price,
          });
        }
      });
      
       batch.set(newTransactionRef, {
        type: "BUY",
        symbol: stock.symbol,
        name: stock.name, // Use name directly from stock prop
        quantity: values.quantity,
        price: stock.price,
        totalAmount: cost,
        timestamp: serverTimestamp(),
      });
      await batch.commit();

      toast({ title: "Purchase Successful!", description: `Bought ${values.quantity} shares of ${stock.name}.` });
      form.reset();
      setIsOpen(false);
    } catch (error: any) {
      console.error("Buy stock error:", error);
      toast({ variant: "destructive", title: "Purchase Failed", description: error.message || "Could not complete the purchase." });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Buy {stock.name} ({stock.symbol})</DialogTitle>
          <DialogDescription>
            Current Price: {formatCurrency(currentPrice)}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleBuyStock)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantity</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="Enter quantity" {...field} min="1" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="text-sm space-y-1">
              <p>Total Cost: <span className="font-semibold">{formatCurrency(totalCost)}</span></p>
              <p>Available Funds: <span className="font-semibold">{formatCurrency(walletBalance)}</span></p>
            </div>
             {totalCost > walletBalance && (
              <p className="text-sm text-destructive">You don't have enough funds for this quantity.</p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isProcessing}>Cancel</Button>
              <Button type="submit" disabled={isProcessing || isLoadingWallet || totalCost <= 0 || totalCost > walletBalance}>
                {isProcessing ? "Processing..." : "Buy Shares"}
                {!isProcessing && <ShoppingCart className="ml-2 h-4 w-4" />}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
