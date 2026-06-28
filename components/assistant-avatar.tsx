import { GovGuideLogo } from "@/components/govguide-logo"
import { cn } from "@/lib/utils"

interface AssistantAvatarProps {
  size?: number
  className?: string
  isTyping?: boolean
}

export function AssistantAvatar({ size = 34, className, isTyping = false }: AssistantAvatarProps) {
  return (
    <div 
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-background shadow-sm ring-1 ring-border/40 overflow-hidden",
        isTyping && "animate-avatar-pulse",
        className
      )}
      style={{ width: size + 6, height: size + 6 }}
    >
      <GovGuideLogo size={size} />
    </div>
  )
}
