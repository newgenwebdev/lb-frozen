import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Link-preview card (WhatsApp, Facebook...). Latin text only: the built-in font has no CJK glyphs.
export const alt = "LB Frozen Food Marketing Sdn Bhd — frozen food wholesale & delivery, Klang Valley";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public", "lb-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#1D5EA8",
          color: "#F7FBFF",
          padding: "72px 80px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div style={{ display: "flex", background: "#FFFFFF", borderRadius: 12, padding: "14px 20px" }}>
            <img src={logoSrc} width={150} height={100} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 44, fontWeight: 800 }}>LB Frozen Food</div>
            <div style={{ fontSize: 24, color: "#C3DAF3" }}>LB Frozen Food Marketing Sdn Bhd</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
            Frozen food wholesale & delivery
          </div>
          <div style={{ fontSize: 30, color: "#E8F2FC" }}>
            Klang Valley · Cold chain end to end · HALAL certified goods
          </div>
        </div>

        <div style={{ display: "flex", gap: 16, fontSize: 24 }}>
          <div style={{ display: "flex", background: "#E8453C", padding: "8px 18px", borderRadius: 4 }}>
            Wholesale
          </div>
          <div style={{ display: "flex", background: "#E8453C", padding: "8px 18px", borderRadius: 4 }}>
            Retail
          </div>
          <div style={{ display: "flex", alignItems: "center", color: "#C3DAF3" }}>lbfrozenfood.com</div>
        </div>
      </div>
    ),
    size
  );
}
