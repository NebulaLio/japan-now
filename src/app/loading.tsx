export default function Loading() {
  return (
    <div className="flex min-h-dvh flex-col bg-ink text-paper">
      <header className="border-b border-paper/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center bg-[#e23b2f] font-mincho text-xl text-white">測</span>
          <div>
            <h1 className="font-mincho text-[2rem] leading-none tracking-[0.08em]">測候</h1>
            <p className="mt-1 text-xs text-paper/55">正在讀取氣象廳公開網…</p>
          </div>
        </div>
      </header>
      <div className="grid flex-1 lg:grid-cols-[400px_1fr]">
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-20 animate-pulse rounded-xl bg-paper/6" />
            ))}
          </div>
          <div className="h-40 animate-pulse rounded-xl bg-paper/5" />
        </div>
        <div className="m-3 min-h-[420px] animate-pulse rounded-2xl bg-[#1c1814]" />
      </div>
    </div>
  )
}
