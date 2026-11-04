import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Central de Autoridades",
  description: "Encontre autoridades e órgãos públicos em um só lugar."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}