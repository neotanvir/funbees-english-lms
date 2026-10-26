import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In — FunBees English LMS",
  description: "Sign in to access your courses, live classes, and earned certificates.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

