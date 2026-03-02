import logo from "./logo.png"; // change to logo.png if needed

export default function AppLogo({ size = 34, showText = true }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <img
        src={logo}
        alt="KittyCatQuant"
        style={{ width: size, height: size, objectFit: "contain" }}
      />
      {showText && (
        <div style={{ fontWeight: 900, letterSpacing: ".2px" }}>
          KittyCatQuant
        </div>
      )}
    </div>
  );
}