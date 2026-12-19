"use client";

import React, { useState, useEffect } from "react";

const ORBIT_PRESETS = {
  STARLINK: {
    id: "STARLINK",
    name: "LEO-550 (Starlink 6G NTN)",
    altitudeKm: 550,
    velocityKms: 7.59,
    color: "#38bdf8",
    note: "Ultra-low latency (~2-4 ms) direct-to-cell & high-throughput 6G LEO constellation.",
  },
  ONEWEB: {
    id: "ONEWEB",
    name: "LEO-1200 (High-LEO NTN)",
    altitudeKm: 1200,
    velocityKms: 7.25,
    color: "#a78bfa",
    note: "Wider coverage footprint per satellite with moderate Doppler shift.",
  },
  VLEO: {
    id: "VLEO",
    name: "VLEO-300 (6G Sub-THz)",
    altitudeKm: 300,
    velocityKms: 7.73,
    color: "#10b981",
    note: "Very Low Earth Orbit minimizing path loss for 140 GHz Sub-THz 6G links.",
  },
  GEO: {
    id: "GEO",
    name: "GEO-35786 (Legacy Relay)",
    altitudeKm: 35786,
    velocityKms: 3.07,
    color: "#f59e0b",
    note: "Geostationary orbit with zero Doppler shift but severe ~120+ ms propagation delay.",
  },
};

export default function SixGNtnSimulatorPage() {
  const [orbitKey, setOrbitKey] = useState("STARLINK");
  const [freqGhz, setFreqGhz] = useState(28); // 28 GHz Ka-band to 140 GHz Sub-THz
  const [elevationDeg, setElevationDeg] = useState(45);
  const [rainRateMmHr, setRainRateMmHr] = useState(5);
  const [modulation, setModulation] = useState("QPSK");
  const [isOrbiting, setIsOrbiting] = useState(true);
  const [satAngle, setSatAngle] = useState(45);

  useEffect(() => {
    if (!isOrbiting) return;
    const timer = setInterval(() => {
      setSatAngle((prev) => {
        const next = prev + 0.6;
        return next > 165 ? 15 : next;
      });
    }, 60);
    return () => clearInterval(timer);
  }, [isOrbiting]);

  const activeElevation = isOrbiting
    ? Math.round(90 - Math.abs(90 - satAngle))
    : elevationDeg;

  const orbit = ORBIT_PRESETS[orbitKey];
  const Re = 6371; // Earth radius in km
  const h = orbit.altitudeKm;
  const elRad = (Math.max(10, activeElevation) * Math.PI) / 180;

  // Slant Range calculation (km)
  const slantRangeKm =
    Math.sqrt(Math.pow(Re + h, 2) - Math.pow(Re * Math.cos(elRad), 2)) -
    Re * Math.sin(elRad);

  // Free-Space Path Loss (FSPL in dB)
  const fsplDb =
    92.45 + 20 * Math.log10(slantRangeKm) + 20 * Math.log10(freqGhz);

  // Rain & Atmospheric Attenuation (ITU-R simplified model for Ka/Sub-THz)
  const rainLossDb =
    (rainRateMmHr * 0.045 * Math.pow(freqGhz / 20, 1.35)) /
    Math.sin(elRad);

  // Link Budget (EIRP = 58 dBW, Rx Gain = 38 dBi, Noise Floor = -104 dBm)
  const rxPowerDbm = 58 + 30 + 38 - fsplDb - rainLossDb;
  const snrDb = rxPowerDbm - -104;

  // Propagation Latency (ms)
  const latencyMs = (slantRangeKm / 299792.458) * 1000;

  // Doppler Shift (kHz)
  const radialVelKms =
    orbitKey === "GEO"
      ? 0
      : orbit.velocityKms * Math.cos(elRad) * Math.cos((satAngle * Math.PI) / 180);
  const dopplerKhz = ((radialVelKms * 1000) / 299792458) * (freqGhz * 1e6);

  // Spectral Efficiency & Throughput (Mbps for 400 MHz 6G Bandwidth)
  const bitsPerSymbol = modulation === "QPSK" ? 2 : 4;
  const linkHealthy = snrDb > (modulation === "QPSK" ? 6 : 13);
  const throughputMbps = linkHealthy
    ? Math.round(400 * bitsPerSymbol * Math.min(1, Math.max(0.2, snrDb / 22)))
    : 0;

  // Constellation points generator
  const idealSymbols =
    modulation === "QPSK"
      ? [
          { x: -1, y: -1 },
          { x: -1, y: 1 },
          { x: 1, y: -1 },
          { x: 1, y: 1 },
        ]
      : [
          { x: -1.5, y: -1.5 },
          { x: -1.5, y: -0.5 },
          { x: -1.5, y: 0.5 },
          { x: -1.5, y: 1.5 },
          { x: -0.5, y: -1.5 },
          { x: -0.5, y: -0.5 },
          { x: -0.5, y: 0.5 },
          { x: -0.5, y: 1.5 },
          { x: 0.5, y: -1.5 },
          { x: 0.5, y: -0.5 },
          { x: 0.5, y: 0.5 },
          { x: 0.5, y: 1.5 },
          { x: 1.5, y: -1.5 },
          { x: 1.5, y: -0.5 },
          { x: 1.5, y: 0.5 },
          { x: 1.5, y: 1.5 },
        ];

  const noiseSpread = Math.max(0.04, Math.min(0.65, 2.2 / Math.max(2, snrDb)));

  // Orbit SVG coordinates
  const svgW = 520;
  const svgH = 250;
  const earthCx = svgW / 2;
  const earthCy = 310;
  const earthR = 135;
  const orbitR = orbitKey === "GEO" ? 275 : orbitKey === "ONEWEB" ? 245 : 215;

  const angleRad = ((180 - satAngle) * Math.PI) / 180;
  const satX = earthCx + orbitR * Math.cos(angleRad);
  const satY = earthCy - orbitR * Math.sin(angleRad);
  const gsX = earthCx;
  const gsY = earthCy - earthR;

  const cardStyle = {
    backgroundColor: "#0f172a",
    border: "1px solid #1e293b",
    borderRadius: "14px",
    padding: "16px",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#020617",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        padding: "18px",
      }}
    >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        {/* Header */}
        <header
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "18px",
            borderBottom: "1px solid #1e293b",
            paddingBottom: "14px",
          }}
        >
          <div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: "700",
                letterSpacing: "1px",
                color: "#38bdf8",
                backgroundColor: "#0c4a6e",
                padding: "4px 10px",
                borderRadius: "999px",
              }}
            >
              3GPP RELEASE-19 / 6G NON-TERRESTRIAL NETWORKS (NTN)
            </span>
            <h1 style={{ fontSize: "24px", fontWeight: "800", margin: "8px 0 4px" }}>
              6G NTN & LEO Satellite Link Budget & Channel Simulator
            </h1>
            <p style={{ fontSize: "13px", color: "#94a3b8", margin: 0 }}>
              Sub-THz Propagation, Doppler Shift Compensation & Adaptive Modulation — Built by Istiak (ICE, BAUET)
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => setIsOrbiting(!isOrbiting)}
              style={{
                padding: "10px 16px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: isOrbiting ? "#ef4444" : "#10b981",
                color: "#fff",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              {isOrbiting ? "⏸ Pause Orbit Pass" : "▶ Auto Satellite Pass"}
            </button>
          </div>
        </header>

        {/* Main Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))",
            gap: "18px",
          }}
        >
          {/* Left Controls */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <section style={cardStyle}>
              <h2 style={{ fontSize: "15px", fontWeight: "700", marginTop: 0, marginBottom: "12px", color: "#38bdf8" }}>
                🛰 Constellation & Orbit Architecture
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {Object.values(ORBIT_PRESETS).map((item) => {
                  const active = orbitKey === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setOrbitKey(item.id)}
                      style={{
                        textAlign: "left",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: active ? `1px solid ${item.color}` : "1px solid #1e293b",
                        backgroundColor: active ? "#1e293b" : "#090f1d",
                        color: "#f8fafc",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span style={{ fontSize: "13px", fontWeight: active ? "700" : "500" }}>
                        {item.name}
                      </span>
                      <span style={{ fontSize: "11px", fontWeight: "700", color: item.color }}>
                        {item.altitudeKm} km
                      </span>
                    </button>
                  );
                })}
              </div>
              <p style={{ fontSize: "12px", color: "#94a3b8", marginTop: "10px", marginBottom: 0 }}>
                {orbit.note}
              </p>
            </section>

            {/* RF & Atmospheric Parameters */}
            <section style={cardStyle}>
              <h2 style={{ fontSize: "15px", fontWeight: "700", marginTop: 0, marginBottom: "12px", color: "#38bdf8" }}>
                📡 6G RF & Weather Channel Controls
              </h2>

              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                  <span>Carrier Frequency (Ka / Sub-THz)</span>
                  <span style={{ color: "#38bdf8", fontWeight: "700" }}>{freqGhz} GHz</span>
                </div>
                <input
                  type="range"
                  min="12"
                  max="140"
                  step="2"
                  value={freqGhz}
                  onChange={(e) => setFreqGhz(Number(e.target.value))}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                  <span>Manual Elevation Angle (Pause Orbit)</span>
                  <span style={{ color: "#10b981", fontWeight: "700" }}>{activeElevation}°</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="90"
                  step="1"
                  value={activeElevation}
                  onChange={(e) => {
                    setIsOrbiting(false);
                    setElevationDeg(Number(e.target.value));
                    setSatAngle(Number(e.target.value));
                  }}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                  <span>Tropical Rain Rate (ITU-R Fade)</span>
                  <span style={{ color: "#f59e0b", fontWeight: "700" }}>{rainRateMmHr} mm/hr</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="60"
                  step="1"
                  value={rainRateMmHr}
                  onChange={(e) => setRainRateMmHr(Number(e.target.value))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <div style={{ fontSize: "12px", marginBottom: "6px" }}>Digital Modulation Scheme:</div>
                <div style={{ display: "flex", gap: "8px" }}>
                  {["QPSK", "16-QAM"].map((mod) => (
                    <button
                      key={mod}
                      onClick={() => setModulation(mod)}
                      style={{
                        flex: 1,
                        padding: "8px",
                        borderRadius: "8px",
                        border: modulation === mod ? "1px solid #38bdf8" : "1px solid #334155",
                        backgroundColor: modulation === mod ? "#0c4a6e" : "#090f1d",
                        color: "#f8fafc",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      {mod}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Telemetry, Orbit & Constellation */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Top Telemetry Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
                gap: "10px",
              }}
            >
              <div style={cardStyle}>
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>LINK SNR</div>
                <div
                  style={{
                    fontSize: "22px",
                    fontWeight: "800",
                    color: linkHealthy ? "#10b981" : "#ef4444",
                    marginTop: "4px",
                  }}
                >
                  {snrDb.toFixed(1)} <span style={{ fontSize: "12px" }}>dB</span>
                </div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>PROPAGATION DELAY</div>
                <div style={{ fontSize: "22px", fontWeight: "800", color: "#38bdf8", marginTop: "4px" }}>
                  {latencyMs.toFixed(2)} <span style={{ fontSize: "12px" }}>ms</span>
                </div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>DOPPLER SHIFT</div>
                <div style={{ fontSize: "22px", fontWeight: "800", color: "#f59e0b", marginTop: "4px" }}>
                  {dopplerKhz.toFixed(0)} <span style={{ fontSize: "12px" }}>kHz</span>
                </div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>6G DATA RATE</div>
                <div style={{ fontSize: "22px", fontWeight: "800", color: "#a78bfa", marginTop: "4px" }}>
                  {throughputMbps} <span style={{ fontSize: "12px" }}>Mbps</span>
                </div>
              </div>
            </div>

            {/* Orbital Pass Visualizer */}
            <section style={cardStyle}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "10px",
                }}
              >
                <span style={{ fontSize: "14px", fontWeight: "700" }}>
                  🌍 Live Satellite Pass & Slant Range ({Math.round(slantRangeKm)} km)
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "700",
                    padding: "3px 10px",
                    borderRadius: "999px",
                    backgroundColor: "#1e293b",
                    color: linkHealthy ? "#10b981" : "#ef4444",
                  }}
                >
                  {linkHealthy ? "● 6G LINK LOCKED" : "● LINK OUTAGE (HIGH FADE)"}
                </span>
              </div>

              <div
                style={{
                  backgroundColor: "#040812",
                  borderRadius: "10px",
                  border: "1px solid #1e293b",
                  overflow: "hidden",
                }}
              >
                <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: "100%", height: "auto", display: "block" }}>
                  {/* Orbit Arc */}
                  <circle
                    cx={earthCx}
                    cy={earthCy}
                    r={orbitR}
                    fill="none"
                    stroke="#334155"
                    strokeDasharray="4,4"
                    strokeWidth="1.5"
                  />

                  {/* Earth Horizon */}
                  <circle
                    cx={earthCx}
                    cy={earthCy}
                    r={earthR}
                    fill="#0c4a6e"
                    fillOpacity="0.45"
                    stroke="#38bdf8"
                    strokeWidth="2"
                  />

                  {/* RF Beam Line */}
                  <line
                    x1={gsX}
                    y1={gsY}
                    x2={satX}
                    y2={satY}
                    stroke={linkHealthy ? orbit.color : "#ef4444"}
                    strokeWidth="2.5"
                    strokeDasharray={linkHealthy ? "none" : "5,5"}
                  />

                  {/* Ground Station (BAUET) */}
                  <circle cx={gsX} cy={gsY} r="5" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
                  <text x={gsX - 42} y={gsY + 18} fill="#94a3b8" fontSize="11" fontWeight="bold">
                    Ground Station (Natore)
                  </text>

                  {/* Satellite Node */}
                  <circle cx={satX} cy={satY} r="7" fill={orbit.color} stroke="#fff" strokeWidth="1.5" />
                  <text x={satX + 10} y={satY - 6} fill={orbit.color} fontSize="11" fontWeight="bold">
                    6G-SAT ({activeElevation}°)
                  </text>
                </svg>
              </div>
            </section>

            {/* Link Budget Breakdown & IQ Constellation */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <section style={cardStyle}>
                <h3 style={{ fontSize: "13px", fontWeight: "700", marginTop: 0, color: "#38bdf8" }}>
                  📊 Link Budget Summary
                </h3>
                <div style={{ fontSize: "12px", color: "#cbd5e1", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Slant Range:</span>
                    <strong>{Math.round(slantRangeKm)} km</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Free-Space Path Loss:</span>
                    <strong style={{ color: "#f87171" }}>-{fsplDb.toFixed(1)} dB</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Rain Attenuation:</span>
                    <strong style={{ color: "#f59e0b" }}>-{rainLossDb.toFixed(1)} dB</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Received Power (RSSI):</span>
                    <strong style={{ color: "#38bdf8" }}>{rxPowerDbm.toFixed(1)} dBm</strong>
                  </div>
                </div>
              </section>

              <section style={cardStyle}>
                <h3 style={{ fontSize: "13px", fontWeight: "700", marginTop: 0, color: "#38bdf8" }}>
                  💠 {modulation} IQ Constellation
                </h3>
                <svg viewBox="0 0 160 120" style={{ width: "100%", height: "105px", backgroundColor: "#040812", borderRadius: "8px" }}>
                  <line x1="80" y1="5" x2="80" y2="115" stroke="#1e293b" strokeWidth="1" />
                  <line x1="10" y1="60" x2="150" y2="60" stroke="#1e293b" strokeWidth="1" />
                  {idealSymbols.map((sym, i) =>
                    [0, 1, 2].map((jitterIdx) => {
                      const angle = i * 1.9 + jitterIdx * 2.1 + satAngle * 0.2;
                      const dx = Math.cos(angle) * noiseSpread;
                      const dy = Math.sin(angle) * noiseSpread;
                      const cx = 80 + (sym.x + dx) * 26;
                      const cy = 60 - (sym.y + dy) * 26;
                      return (
                        <circle
                          key={`${i}-${jitterIdx}`}
                          cx={cx}
                          cy={cy}
                          r="2.2"
                          fill={linkHealthy ? "#38bdf8" : "#ef4444"}
                          fillOpacity="0.85"
                        />
                      );
                    })
                  )}
                </svg>
              </section>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
