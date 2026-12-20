import type { ReactNode } from "react";

export function AdminPanelState({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "error";
}) {
  return (
    <div
      className={`p-8 text-center text-sm ${
        tone === "error" ? "text-destructive" : "text-muted-foreground"
      }`}
      role={tone === "error" ? "alert" : undefined}
    >
      {children}
    </div>
  );
}
