export function GameDemo() {
  return (
    <main className="w-full bg-[#101011] flex flex-col items-center justify-center" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <iframe
        src="https://demo.spribe.io/launch/aviator?demo=1&currency=KES"
        className="w-full h-full min-h-[70vh] border-0"
        allowFullScreen
        title="Aviator Game Demo"
      />
    </main>
  );
}
