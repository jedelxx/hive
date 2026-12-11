// Reusable page title block used at the top of app pages.
export default function PageHeader({
  title,
  subtitle,
  icon,
  actions,
  variant = "inline",
  className = "",
  containerClassName = "",
}) {
  const isBand = variant === "band";

  return (
    <header
      className={
        isBand
          ? `hive-hex-header-band w-full shrink-0 border-b border-[#3A2510]/12 py-4 ${
              containerClassName ? "" : "px-4 sm:px-6"
            } ${className}`
          : `mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`
      }
    >
      <div
        className={
          isBand
            ? `flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${containerClassName}`
            : "contents"
        }
      >
        <div className="flex min-w-0 items-center gap-3">
          {icon && <span className="shrink-0">{icon}</span>}
          <div className="min-w-0">
            <h1 className="font-barlow text-2xl font-extrabold leading-tight text-[#1A141A] sm:text-3xl">
              {title}
            </h1>

            {subtitle && (
              <p className="mt-0.5 font-manrope text-sm text-[#5A5248]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
        )}
      </div>
    </header>
  );
}
