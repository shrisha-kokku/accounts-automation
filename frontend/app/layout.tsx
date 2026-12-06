import type { Metadata } from "next";
import type { ReactNode } from "react";
import Sidebar from "./sidebar";
import "./styles.css";

export const metadata: Metadata = {
  title: "Amaavigo Finance",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="workspace">
          <Sidebar />
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
