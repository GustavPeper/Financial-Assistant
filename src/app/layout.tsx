import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sparrum · Min översikt",
  description: "Utforska sex fiktiva vardagsekonomier i Sverige.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="sv"><body>{children}</body></html>;
}
