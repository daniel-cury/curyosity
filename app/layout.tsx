import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Domínio usado nas imagens de compartilhamento (definido no deploy).
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Curyosity",
    template: "%s · Curyosity",
  },
  description: "Diário de viagens de Daniel Cury.",
  other: {
    // O site já é escuro: pede ao Dark Reader (e extensões parecidas) para
    // não inverter/filtrar as cores, o que deixava o globo invisível.
    "darkreader-lock": "true",
  },
};

// Tema único escuro: impede o "escurecimento automático" do navegador
// (Chrome/Android/Samsung) de reprocessar as cores da página e do canvas.
export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Travelpayouts (Drive): transforma links de viagem em links de afiliado. */}
        <script
          data-cmp-ab="2"
          dangerouslySetInnerHTML={{
            __html: `(function () {
  var script = document.createElement("script");
  script.async = 1;
  script.setAttribute("data-cmp-ab", "2");
  script.src = "https://emrldco.com/NjEyNzQy.js?t=612742";
  document.head.appendChild(script);
})();`,
          }}
        />
      </head>
      <body className="bg-background text-foreground flex min-h-full flex-col">
        {children}
      </body>
    </html>
  );
}
