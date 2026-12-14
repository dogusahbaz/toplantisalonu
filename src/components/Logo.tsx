import { cn } from "@/lib/utils";

export function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-700 to-brand-950 shadow-lg shadow-brand-900/20">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden>
          <path d="M8 24V9.5A2.5 2.5 0 0 1 10.5 7H21a3 3 0 0 1 0 6h-7" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8 16h9.5a3.5 3.5 0 0 1 0 7H8" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="9" r="2" fill="#f59e0b" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={cn("text-[15px] font-extrabold tracking-[0.18em]", light ? "text-white" : "text-brand-900")}>
            BATIÇİM
          </div>
          <div className={cn("text-[10.5px] font-medium tracking-wide", light ? "text-brand-100/80" : "text-slate-500")}>
            Toplantı Yönetimi
          </div>
        </div>
      )}
    </div>
  );
}
