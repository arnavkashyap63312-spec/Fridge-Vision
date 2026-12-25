interface BrandMarkProps {
  className?: string
  title?: string
}

export default function BrandMark({ className, title = 'Fridge Vision' }: BrandMarkProps) {
  return <img className={className} src="/brand/fridge-vision.svg" alt={title} draggable={false} />
}
