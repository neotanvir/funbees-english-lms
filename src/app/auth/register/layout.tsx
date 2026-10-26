import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account — FunBees English LMS",
  description: "Create an account to enroll in spoken English, IELTS, and grammar mastery courses.",
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

