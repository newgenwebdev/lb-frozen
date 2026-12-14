import { Noto_Sans_SC } from "next/font/google";

// Site-wide font (exposed as --font-noto-sc, used via `font-home`; set on <body> in app/layout.tsx)
export const notoSansSC = Noto_Sans_SC({
  variable: "--font-noto-sc",
  weight: ["400", "500", "700", "900"],
  display: "swap",
  preload: false,
});
