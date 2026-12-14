import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "BATIÇİM · Toplantı Yönetimi",
  description: "Salon rezervasyon ve toplantı yönetimi",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var s=localStorage.getItem('baticim-theme');if(s==='dark'||(!s&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`,
          }}
        />
      </head>
      <body className="font-sans">
        {children}
      </body>
    </html>
  );
}
