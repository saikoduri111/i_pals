
"use client";

import type { PropsWithChildren } from 'react';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FirebaseProvider } from '@/lib/providers/FirebaseProvider';
import { Toaster } from "@/components/ui/toaster";

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <FirebaseProvider>
        {children}
        <Toaster />
      </FirebaseProvider>
    </QueryClientProvider>
  );
}
