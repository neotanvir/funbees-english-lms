import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset Password — FunBees English LMS",
  description: "Set a new secure password for your FunBees English LMS account.",
};

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
