import { cn } from "@/lib/utils"

type PageHeaderProps = {
  title: string
  children?: React.ReactNode
  className?: string
}

export function PageHeader({ title, children, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8", className)}>
      <h1 className="text-3xl lg:text-4xl font-headline font-bold text-foreground">{title}</h1>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  )
}
