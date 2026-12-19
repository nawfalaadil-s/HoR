// Developer: Nawfal Aadil S (Co-Founder)
import { ReactNode } from "react";

/**
 * Page wrapper kept for call-site compatibility.
 *
 * App screens do not perform an entrance: content is present at first paint so
 * rows and numbers stay in place. Motion in this product is feedback only
 * (hover, focus, press, loading), which the surrounding components own.
 */
export function MotionWrapper({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}
