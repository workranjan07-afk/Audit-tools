interface BrandMarkProps {
  className?: string;
  compact?: boolean;
}

export function BrandMark({ className = '', compact = false }: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}>
      <svg
        width={compact ? 22 : 24}
        height={compact ? 22 : 24}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="5" fill="#FFD600" />
        <path
          d="M7 17L11.4 7H14.2L17 17H14.3L13.7 14.6H10.2L9.6 17H7ZM10.8 12.4H13.1L12.1 8.8H11.8L10.8 12.4Z"
          fill="#080808"
        />
      </svg>
      <span className="font-display font-extrabold tracking-tight text-white text-[17px]">
        AD RUSH
      </span>
    </span>
  );
}
