import type { ReactNode } from "react";

export const metadata = {
  title: "Real Estate Leads API",
  description: "White & Gold AI Solutions — Real Estate Leads REST API",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
