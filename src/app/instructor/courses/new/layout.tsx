import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create New Course — FunBees English LMS",
  description: "Draft and submit a new English language curriculum course for moderation review.",
};

export default function NewCourseLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

