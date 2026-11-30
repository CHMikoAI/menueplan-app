import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

function Svg({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

export function CalendarIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
      <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
    </Svg>
  )
}

export function BasketIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 9h16l-1.6 9.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8L4 9Z" />
      <path d="M8.5 9 11 3.5M15.5 9 13 3.5M9.5 13v3.5M14.5 13v3.5" />
    </Svg>
  )
}

export function BookIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" />
      <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5ZM9 7.5h7" />
    </Svg>
  )
}

export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2.2" />
      <circle cx="9" cy="17" r="2.2" />
    </Svg>
  )
}

export function ClockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Svg>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  )
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}

export function MinusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12h14" />
    </Svg>
  )
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m15 5-7 7 7 7" />
    </Svg>
  )
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  )
}

export function AlertIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" />
      <path d="M12 10v4.5M12 17.2v.3" />
    </Svg>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />
    </Svg>
  )
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  )
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m9 5 7 7-7 7" />
    </Svg>
  )
}

export function PotIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 10h18M5 10v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7M9 6.5c0-1 .8-1.5 1.5-2.5M13 6.5c0-1 .8-1.5 1.5-2.5" />
    </Svg>
  )
}

/* Step action icons (same stroke style as the UI icons). */

export function OvenIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="3.5" width="18" height="17" rx="3" />
      <path d="M3 8.5h18M7 6h.01M10 6h.01" />
      <rect x="6.5" y="11.5" width="11" height="6" rx="1.5" />
    </Svg>
  )
}

export function KnifeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M18.4 3.6 8 14l3 3L21.4 6.6a2.1 2.1 0 0 0-3-3Z" />
      <path d="m8 14-5 5h8v-2" />
    </Svg>
  )
}

export function PanIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2.5 12h14v1a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5v-1Z" />
      <path d="M16.5 13h5M7 3.5c-.9 1.1.9 2.3 0 3.8M11.5 3.5c-.9 1.1.9 2.3 0 3.8" />
    </Svg>
  )
}

export function WhiskIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 12h18c0 4.4-4 8-9 8s-9-3.6-9-8Z" />
      <path d="M13 12 19 3.5M10.5 12 15 5" />
    </Svg>
  )
}

export function ShakerIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 10h8l-1 10H9L8 10Z" />
      <path d="M8.5 10 9.5 6h5l1 4M10.5 2.5h.01M13.5 2.5h.01M12 4h.01" />
    </Svg>
  )
}

export function SnowflakeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6" />
      <path d="M9.5 4 12 5.5 14.5 4M9.5 20 12 18.5l2.5 1.5" />
    </Svg>
  )
}

export function ClocheIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2.5 18h19M4.5 18a7.5 7.5 0 0 1 15 0M12 10.5V8M10 8h4" />
    </Svg>
  )
}

export function ChefHatIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 14.5V20h10v-5.5" />
      <path d="M7 14.5a4 4 0 0 1-.8-7.9A5 5 0 0 1 12 3a5 5 0 0 1 5.8 3.6A4 4 0 0 1 17 14.5H7ZM7 17h10" />
    </Svg>
  )
}

export function PersonIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </Svg>
  )
}
