export function Header() {
  return (
    <header className="relative text-center py-10 scanlines">
      <div className="relative z-10">
        <div className="flex items-center justify-center gap-3 mb-2">
          <span className="text-terminal-green font-mono text-2xl select-none">▓▒░</span>
          <h1 className="text-3xl md:text-4xl font-mono font-bold text-white tracking-tight">
            ASCII Art Generator
          </h1>
          <span className="text-terminal-green font-mono text-2xl select-none">░▒▓</span>
        </div>
        <p className="text-slate-400 font-mono text-sm md:text-base">
          Transform images into{' '}
          <span className="text-terminal-cyan">colored ASCII art</span>
          {' '}— right in your browser
        </p>
      </div>
    </header>
  )
}
