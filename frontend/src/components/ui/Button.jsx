import { cn } from '../../utils/cn'

const variants = {
  primary: 'key key-primary bg-primary text-white hover:bg-primary-hover',
  secondary: 'key bg-white text-ink border border-line-strong hover:bg-side',
  ghost: 'bg-transparent text-ink transition-colors hover:bg-primary-soft hover:text-primary',
  danger: 'key key-danger bg-danger text-white hover:bg-[#a81835]',
  navy: 'key key-navy bg-navy text-white hover:bg-navy-soft',
}

const sizes = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
  icon: 'h-10 w-10 p-0',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
