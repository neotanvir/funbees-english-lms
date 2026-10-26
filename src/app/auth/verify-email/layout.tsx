import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verify Email — FunBees English LMS",
  description: "Verify your email address for FunBees English LMS.",
};

export default function VerifyEmailLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
