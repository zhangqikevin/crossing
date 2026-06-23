// Bare, chrome-free layout for print views (each page guards itself).
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-white">{children}</div>;
}
