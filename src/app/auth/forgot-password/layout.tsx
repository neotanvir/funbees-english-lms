import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot Password — FunBees English LMS",
  description: "Request a password reset link for your FunBees English LMS account.",
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
