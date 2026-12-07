export default function GameLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#0D0C0A] text-cream">
      {children}
    </div>
  );
}
