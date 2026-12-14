import { Inter } from "next/font/google";
import { LanguageProvider } from "@/context/LanguageContext";
import { AnalysisProvider } from "@/context/AnalysisContext";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "FloodGuard — Urban Flood Risk Platform",
  description: "Smarter Flood Management. A Safer Tomorrow.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.variable} h-full min-h-svh font-sans`}>
        <LanguageProvider>
          <AnalysisProvider>{children}</AnalysisProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
