import { cn } from '../../utils/cn'

const variants = {
  primary: 'bg-primary text-white hover:bg-primary-hover shadow-[0_10px_24px_rgba(196,81,44,0.22)]',
  secondary: 'bg-surface text-ink border border-line hover:bg-white',
  ghost: 'bg-transparent text-ink hover:bg-white/70',
  danger: 'bg-danger text-white hover:bg-red-800',
  navy: 'bg-navy text-white hover:bg-navy-soft',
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
        'inline-flex items-center justify-center gap-2 rounded-2xl font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60',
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
