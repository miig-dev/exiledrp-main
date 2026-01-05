"use client";

import { trpc } from "@/lib/trpcClient";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { useState } from "react";

type TRPCProviderProps = {
  children: React.ReactNode;
};

export const TRPCProvider = ({ children }: TRPCProviderProps) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Ne pas retry sur les erreurs d'authentification
            retry: (failureCount, error) => {
              // Ne pas retry si c'est une erreur UNAUTHORIZED ou FORBIDDEN
              const trpcError = error as { data?: { code?: string } };
              if (
                trpcError?.data?.code === "UNAUTHORIZED" ||
                trpcError?.data?.code === "FORBIDDEN"
              ) {
                return false;
              }
              // Retry max 2 fois pour les autres erreurs
              return failureCount < 2;
            },
            // Désactiver le refetch automatique pour éviter le spam
            refetchOnWindowFocus: false,
            // Garder les données en cache 5 minutes
            staleTime: 5 * 60 * 1000,
          },
          mutations: {
            // Ne pas retry les mutations
            retry: false,
          },
        },
      })
  );

  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: "/api/trpc",
        }),
      ],
    })
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
};
