import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], weight: ["500", "600", "700"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Mycelium · Finanzas de Andina Alimentos",
  description: "Prototipo de hackathon: Reishi investiga y recomienda, Amanita protege y audita. Datos simulados.",
};

export const viewport: Viewport = { themeColor: "#0B0A07" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${interTight.variable} ${jetbrains.variable} dark h-full`}>
      <body className="min-h-full">
        <StoreProvider>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster
            theme="dark"
            position="bottom-right"
            toastOptions={{
              style: { background: "#15140F", border: "1px solid #3E3B34", color: "#FBF9F6" },
              classNames: { description: "!text-[#B5AD9C]" },
            }}
          />
        </StoreProvider>
      </body>
    </html>
  );
}
