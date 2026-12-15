import React from "react";

export function BrandLogo({
  compact = false,
  darkText = false,
}: {
  compact?: boolean;
  darkText?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm ring-1 ring-white/15">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L4.5 5.8V11.8C4.5 16.6 7.7 20.8 12 22C16.3 20.8 19.5 16.6 19.5 11.8V5.8L12 2.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.8 12.2L11 14.4L15.6 9.6"
            stroke="#F59E0B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-crimson-600 ring-2 ring-white dark:ring-slate-900" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={`text-base font-extrabold tracking-tight ${
              darkText
                ? "text-white"
                : "text-navy-900 dark:text-slate-100"
            }`}
          >
            Nusa<span className="text-crimson-600 dark:text-red-400">CAT</span>
          </span>
          <span
            className={`text-[10px] font-semibold uppercase tracking-[0.14em] mt-0.5 ${
              darkText
                ? "text-slate-300"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            SKD CPNS 2026
          </span>
        </span>
      )}
    </span>
  );
}
