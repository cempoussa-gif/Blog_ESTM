import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../../styles/design-system/main.css";

export const metadata: Metadata = {
  title: "Design system ESTM | Blog",
  description: "Galerie isolée des tokens et composants visuels ESTM.",
};

export default function DesignSystemLayout({ children }: { children: ReactNode }) {
  return <div className="estm-design-system">{children}</div>;
}
