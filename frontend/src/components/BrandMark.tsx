import { useSettings } from '../context/useSettings'

interface BrandMarkProps {
  className?: string
  title?: string
}

export default function BrandMark({ className, title = 'Fridge Vision' }: BrandMarkProps) {
  const { darkMode } = useSettings()
  const src = darkMode ? '/brand/fridge-vision-mark-dark.png' : '/brand/fridge-vision-mark.png'

  return <img className={className} src={src} alt={title} draggable={false} />
}
