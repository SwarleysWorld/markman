import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/session";
import { TopNav } from "@/components/layout/TopNav";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Markman",
  description: "AI-assisted technical triage for patent litigators — plain-language patent explanations, never legal conclusions.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const themeCookie = (await cookies()).get("theme")?.value;
  const isDark = themeCookie === "dark";

  return (
    <html lang="en" className={`${inter.variable} h-full antialiased${isDark ? " dark" : ""}`}>
      <body className="flex h-full min-h-screen flex-col">
        <TopNav user={user} />
        <div className="flex flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
