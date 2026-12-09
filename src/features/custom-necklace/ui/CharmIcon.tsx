import type { CharmSpec } from "../types";

// Flat icons of the charms for the pickers (the 3D preview shows the real thing)
export default function CharmIcon({ charm, className = "h-6 w-6" }: { charm: CharmSpec; className?: string }) {
  if (charm.type === "letter") {
    return (
      <span className={`inline-flex items-center justify-center font-serif text-lg font-bold leading-none ${className}`} dir="auto">
        {charm.letter}
      </span>
    );
  }
  const common = { className, viewBox: "0 0 24 24", "aria-hidden": true } as const;
  switch (charm.type) {
    case "heart":
      return (
        <svg {...common} fill="currentColor">
          <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.6.7-1.4 2.2-2.6 4.3-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" />
        </svg>
      );
    case "star":
      return (
        <svg {...common} fill="currentColor">
          <path d="M12 2.5l2.9 6.2 6.8.7-5.1 4.6 1.5 6.7L12 17.3l-6.1 3.4 1.5-6.7-5.1-4.6 6.8-.7z" />
        </svg>
      );
    case "moon":
      return (
        <svg {...common} fill="currentColor">
          <path d="M15.5 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 0 1 15.5 3.2z" />
        </svg>
      );
    case "evil-eye":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" fill="currentColor" />
          <circle cx="12" cy="12" r="8" fill="#1F4FA8" />
          <circle cx="12" cy="12" r="5.4" fill="#F7F7F2" />
          <circle cx="12" cy="12" r="3.6" fill="#4EA3E0" />
          <circle cx="12" cy="12" r="1.8" fill="#14161A" />
        </svg>
      );
    case "clover":
      return (
        <svg {...common} fill="currentColor">
          <circle cx="12" cy="7" r="4.2" />
          <circle cx="12" cy="15" r="4.2" />
          <circle cx="8" cy="11" r="4.2" />
          <circle cx="16" cy="11" r="4.2" />
          <path d="M12.6 15.5c.6 2.6 1.6 4.4 3.4 5.5l-.9 1c-2-1.4-3-3.4-3.6-6.3z" />
        </svg>
      );
    case "flower":
      return (
        <svg {...common} fill="currentColor">
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx={12 + 5.6 * Math.cos(((a - 90) * Math.PI) / 180)} cy={12 + 5.6 * Math.sin(((a - 90) * Math.PI) / 180)} r="4.2" />
          ))}
          <circle cx="12" cy="12" r="3.4" fill="#F8F5F2" />
        </svg>
      );
  }
}
