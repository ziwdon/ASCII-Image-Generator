export function Footer() {
  return (
    <footer className="text-center py-8 border-t border-slate-900">
      <p className="text-xs text-slate-600 font-mono">
        Built with React + Canvas API · No image libraries ·{' '}
        <a
          href="https://github.com/ziwdon/ascii-image-generator"
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-500 hover:text-terminal-cyan transition-colors"
        >
          GitHub
        </a>
      </p>
    </footer>
  )
}
