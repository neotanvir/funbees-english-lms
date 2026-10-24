"use server";

import { redirect } from "next/navigation";
import { Role, CourseLevel, CourseStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";

export interface CourseActionResult {
  success: boolean;
  error?: string;
}

export async function createCourseAction(
  prevState: CourseActionResult | null,
  formData: FormData
): Promise<CourseActionResult> {
  const user = await requireUser([Role.INSTRUCTOR, Role.ADMIN]);

  const title = (formData.get("title") as string)?.trim();
  const slug = (formData.get("slug") as string)?.trim().toLowerCase();
  const subtitle = (formData.get("subtitle") as string)?.trim();
  const category = (formData.get("category") as string)?.trim() || "Spoken English";
  const level = (formData.get("level") as CourseLevel) || CourseLevel.ALL_LEVELS;
  const priceInput = formData.get("price") as string;
  const description = (formData.get("description") as string)?.trim();

  if (!title || title.length < 5) {
    return { success: false, error: "Course title must be at least 5 characters long." };
  }

  const slugRegex = /^[a-z0-9-]+$/;
  if (!slug || !slugRegex.test(slug)) {
    return {
      success: false,
      error: "Course URL slug must contain only lowercase letters, numbers, and hyphens.",
    };
  }

  const price = parseFloat(priceInput);
  if (isNaN(price) || price < 0) {
    return { success: false, error: "Please enter a valid price in BDT." };
  }

  try {
    const existingSlug = await prisma.course.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (existingSlug) {
      return { success: false, error: "A course with this URL slug already exists. Please choose a unique slug." };
    }

    await prisma.course.create({
      data: {
        title,
        slug,
        subtitle,
        category,
        level,
        price,
        description,
        isPublished: false,
        status: CourseStatus.DRAFT,
        instructorId: user.id,
      },
    });
  } catch (err: unknown) {
    console.error("Course creation error:", err);
    return {
      success: false,
      error: "Database error occurred while creating course.",
    };
  }

  redirect("/instructor");
}
