import type { MetadataRoute } from "next";
import { getPublishedCourses } from "@/lib/courses";
import { getAllPosts } from "@/lib/blog";
import { resolveRequestOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = await resolveRequestOrigin();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/courses",
    "/blog",
    "/about",
    "/contact",
    "/terms",
    "/privacy",
    "/refund",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "" ? 1.0 : 0.8,
  }));

  let courseRoutes: MetadataRoute.Sitemap = [];
  try {
    const courses = await getPublishedCourses();
    courseRoutes = courses.map((course) => ({
      url: `${baseUrl}/courses/${course.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    }));
  } catch {
    courseRoutes = [];
  }

  const posts = getAllPosts();
  const blogRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.publishedAt),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...courseRoutes, ...blogRoutes];
}
