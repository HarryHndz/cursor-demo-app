interface SpinnerProps {
  size?: 'sm' | 'lg'
}

export function Spinner({ size = 'sm' }: SpinnerProps) {
  return (
    <div
      className={`spinner${size === 'lg' ? ' spinner-lg' : ''}`}
      role="status"
      aria-label="Cargando"
    />
  )
}
