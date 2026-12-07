import { ImageResponse } from "next/og";

export const alt =
  "M-Chrome UI — Quiet, milled React 19 UI primitives you actually own.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0C0A09",
          padding: 56,
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#191818",
            borderRadius: 28,
            padding: 56,
            border: "1px solid rgba(255, 255, 255, 0.07)",
            boxShadow: "inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
          }}
        >
          {/* Top Copy */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <span
                style={{
                  fontSize: 14,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "rgba(255, 255, 255, 0.56)",
                }}
              >
                OPEN-CODE REACT 19 PRIMITIVES
              </span>
              <span
                style={{
                  fontSize: 15,
                  color: "rgba(255, 255, 255, 0.48)",
                }}
              >
                v4.0
              </span>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 64,
                fontWeight: 500,
                letterSpacing: "-0.02em",
                color: "#FFFFFF",
                lineHeight: 1.1,
                marginTop: 8,
              }}
            >
              M-Chrome UI
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 26,
                fontWeight: 400,
                color: "rgba(255, 255, 255, 0.66)",
                lineHeight: 1.4,
                maxWidth: 760,
              }}
            >
              Quiet, milled React 19 UI primitives you actually own.
            </div>
          </div>

          {/* Minimal Monochrome Visual Slider / Pill Stage */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 32,
              backgroundColor: "#252525",
              borderRadius: 20,
              padding: "28px 32px",
              boxShadow: "inset 0 1px 0 0 rgba(255, 255, 255, 0.07)",
            }}
          >
            {/* Monochrome Range Slider Track */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                position: "relative",
                flex: 1,
                height: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: "100%",
                  height: 6,
                  borderRadius: 9999,
                  backgroundColor: "rgba(255, 255, 255, 0.10)",
                }}
              />
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  left: "18%",
                  width: "54%",
                  height: 6,
                  borderRadius: 9999,
                  backgroundColor: "#FFFFFF",
                }}
              />
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  left: "18%",
                  marginLeft: -11,
                  width: 22,
                  height: 22,
                  borderRadius: 9999,
                  backgroundColor: "#FFFFFF",
                  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.55)",
                }}
              />
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  left: "72%",
                  marginLeft: -11,
                  width: 22,
                  height: 22,
                  borderRadius: 9999,
                  backgroundColor: "#FFFFFF",
                  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.55)",
                }}
              />
            </div>

            {/* Minimal Monochrome Pill */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                backgroundColor: "#1C1917",
                borderRadius: 100,
                padding: "10px 18px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: 8,
                  height: 8,
                  borderRadius: 9999,
                  backgroundColor: "#3B82F6",
                }}
              />
              <span
                style={{
                  fontSize: 16,
                  color: "rgba(255, 255, 255, 0.84)",
                }}
              >
                npx shadcn@latest add
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
