// Developer: Nawfal Aadil S (Co-Founder)
import { Toaster as Sonner } from "sonner"
import type { ComponentProps } from "react"

type ToasterProps = ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => (
  <Sonner
    theme="dark"
    className="toaster group"
    toastOptions={{
      classNames: {
        toast:
          "group toast group-[.toaster]:bg-[#1a1b1e] group-[.toaster]:text-[#F7F4EF] group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]: group-[.toaster]:",
        description: "group-[.toast]:text-[#F7F4EF]/70",
        actionButton: "group-[.toast]:bg-cosmic-gold group-[.toast]:text-[#0B0C10]",
        cancelButton: "group-[.toast]:bg-card group-[.toast]:text-[#F7F4EF]/60",
      },
    }}
    {...props}
  />
)

export { Toaster }
