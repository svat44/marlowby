type P = { className?: string }

export const ArrowRight = ({ className }: P) => (
  <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
  </svg>
)

export const ArrowDown = ({ className }: P) => (
  <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 2v11M3.5 9 8 13.5 12.5 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
  </svg>
)

export const Pause = ({ className }: P) => (
  <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
    <rect x="3.5" y="2.5" width="3" height="11" fill="currentColor" />
    <rect x="9.5" y="2.5" width="3" height="11" fill="currentColor" />
  </svg>
)

export const Play = ({ className }: P) => (
  <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 2.5v11L13.5 8z" fill="currentColor" />
  </svg>
)

/* Line icons for the app dashboard: 24px grid, 1.8 stroke, square caps to match the square-corner brand. */
const Line = ({ className, children }: P & { children: React.ReactNode }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
    {children}
  </svg>
)

export const IconHome = ({ className }: P) => (
  <Line className={className}><path d="M3.5 11 12 3.5 20.5 11M5.5 9.5V20.5h13V9.5M10 20.5v-6h4v6" /></Line>
)
export const IconBox = ({ className }: P) => (
  <Line className={className}><path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4zM3.5 7.5 12 11.5l8.5-4M12 11.5v9" /></Line>
)
export const IconPassport = ({ className }: P) => (
  <Line className={className}><path d="M5.5 3.5h13v17h-13z" /><circle cx="12" cy="10.5" r="3" /><path d="M9 16.5h6" /></Line>
)
export const IconMap = ({ className }: P) => (
  <Line className={className}><path d="M3.5 6 9 3.5l6 2.5 5.5-2.5v14.5L15 20.5 9 18l-5.5 2.5zM9 3.5V18M15 6v14.5" /></Line>
)
export const IconFlag = ({ className }: P) => (
  <Line className={className}><path d="M5.5 21V3.5M5.5 4.5h12l-2.5 4 2.5 4h-12" /></Line>
)
export const IconGift = ({ className }: P) => (
  <Line className={className}><path d="M3.5 8.5h17v4h-17zM5 12.5v8h14v-8M12 8.5v12M12 8.5c-1-4-5.5-4-5.5-1.7 0 1.2 1.4 1.7 3 1.7M12 8.5c1-4 5.5-4 5.5-1.7 0 1.2-1.4 1.7-3 1.7" /></Line>
)
export const IconSettings = ({ className }: P) => (
  <Line className={className}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></Line>
)
export const IconFlame = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M12.8 2.2c.4 3-1 4.6-2.6 6.3C8.6 10.2 7 12 7 14.8 7 18 9.2 21 12 21s5-2.2 5-5.2c0-1.8-.8-3.3-1.7-4.4-.3 1-.9 1.7-1.7 2 .5-3.3-.2-7.600-2.800-11.200z" />
    <path fill="#fff" opacity=".55" d="M12 21c-1.600 0-2.800-1.300-2.800-3 0-1.700 1.200-2.700 2.200-3.800.4 1 1.200 1.300 1.800 2.200.5.800.2 1.800-.2 2.400-.2.600-.6 1.200-1 2.200z" />
  </svg>
)
export const IconChevronLeft = ({ className }: P) => (
  <Line className={className}><path d="M14.5 5.5 8 12l6.500 6.500" /></Line>
)
export const IconChevronRight = ({ className }: P) => (
  <Line className={className}><path d="M9.500 5.500 16 12l-6.500 6.500" /></Line>
)
export const IconMenu = ({ className }: P) => (
  <Line className={className}><path d="M4 7h16M4 12h16M4 17h16" /></Line>
)
export const IconClose = ({ className }: P) => (
  <Line className={className}><path d="m5.500 5.500 13 13M18.500 5.500l-13 13" /></Line>
)
export const IconSidebar = ({ className }: P) => (
  <Line className={className}><path d="M3.500 4.500h17v15h-17zM9.500 4.500v15" /></Line>
)
export const IconClock = ({ className }: P) => (
  <Line className={className}><circle cx="12" cy="12" r="8.500" /><path d="M12 7.500V12l3 2" /></Line>
)
export const IconCheck = ({ className }: P) => (
  <Line className={`marlowby-check ${className ?? ''}`}><path d="m5 12.500 4.500 4.500L19 7.500" /></Line>
)
export const IconBolt = ({ className }: P) => (
  <Line className={className}><path d="M13 3 5 13.500h6L10 21l8-10.500h-6z" /></Line>
)
export const IconSignOut = ({ className }: P) => (
  <Line className={className}><path d="M10 4.500H4.500v15H10M15 8l4 4-4 4M19 12H9" /></Line>
)
