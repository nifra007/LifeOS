"use client";
import { ThemeProvider } from "next-themes";
import { SWRConfig } from "swr";
import { Toaster } from "sonner";
import { fetcher } from "@/lib/client";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <SWRConfig value={{ fetcher, revalidateOnFocus: true, keepPreviousData: true, dedupingInterval: 1500 }}>
        {children}
        <Toaster position="bottom-right" richColors closeButton toastOptions={{ className: "!rounded-lg" }} />
      </SWRConfig>
    </ThemeProvider>
  );
}
