import { cn } from "@/lib/utils"

interface GovGuideLogoProps {
  size?: number
  className?: string
}

export function GovGuideLogo({ size = 42, className }: GovGuideLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id="gg-book-grad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0B4B8C" />
          <stop offset="1" stopColor="#00A884" />
        </linearGradient>
      </defs>
      
      {/* Light Mode - Gradient */}
      <g fill="url(#gg-book-grad)" className="dark:hidden">
        {/* Left Page Outer */}
        <path d="M 48 85 L 10 70 V 15 L 48 30 V 42 H 38 V 33 L 22 27 V 62 L 48 72 V 85 Z" />
        {/* Left Page Inner G */}
        <path d="M 28 55 H 48 V 72 L 40 68 V 62 H 28 V 55 Z" />
        
        {/* Right Page Outer */}
        <path d="M 52 85 L 90 70 V 15 L 52 30 V 42 H 62 V 33 L 78 27 V 62 L 52 72 V 85 Z" />
        {/* Right Page Inner G */}
        <path d="M 72 55 H 52 V 72 L 60 68 V 62 H 72 V 55 Z" />
      </g>

      {/* Dark Mode - Solid White */}
      <g fill="#FFFFFF" className="hidden dark:block">
        {/* Left Page Outer */}
        <path d="M 48 85 L 10 70 V 15 L 48 30 V 42 H 38 V 33 L 22 27 V 62 L 48 72 V 85 Z" />
        {/* Left Page Inner G */}
        <path d="M 28 55 H 48 V 72 L 40 68 V 62 H 28 V 55 Z" />
        
        {/* Right Page Outer */}
        <path d="M 52 85 L 90 70 V 15 L 52 30 V 42 H 62 V 33 L 78 27 V 62 L 52 72 V 85 Z" />
        {/* Right Page Inner G */}
        <path d="M 72 55 H 52 V 72 L 60 68 V 62 H 72 V 55 Z" />
      </g>
    </svg>
  )
}
