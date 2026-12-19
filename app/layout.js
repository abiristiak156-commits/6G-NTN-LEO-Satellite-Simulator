export const metadata = {
  title: "6G NTN & LEO Satellite Link Simulator",
  description: "Sub-THz Propagation, Doppler Shift & 6G Link Budget Simulator",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, backgroundColor: "#020617" }}>{children}</body>
    </html>
  );
}
