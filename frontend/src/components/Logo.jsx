const Logo = ({ className = '' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-full bg-[var(--accent)] p-5 shadow-lg shadow-emerald-500/30 ${className}`}
      aria-label="ContaPlus logo"
    >
      <img
        src="/logo.png"
        alt="ContaPlus"
        className="h-12 w-12 object-contain"
      />
    </div>
  );
};

export default Logo;
