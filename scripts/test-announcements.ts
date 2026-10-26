import { prisma } from "../src/lib/prisma";
import {
  createCourseAnnouncement,
  getAnnouncementsForStudent,
  getCourseAnnouncements,
  getStudentNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
} from "../src/lib/announcements";

async function run() {
  console.log("=======================================================");
  console.log("  FUNBEES LMS — ANNOUNCEMENTS & NOTIFICATIONS SUITE");
  console.log("=======================================================\n");

  // 1. Fetch seed student and instructors
  const student = await prisma.user.findUnique({
    where: { email: "student@funbees.test" },
    select: { id: true, email: true },
  });
  const instructor = await prisma.user.findUnique({
    where: { email: "tanvir.instructor@funbees.test" },
    select: { id: true, email: true },
  });
  const otherInstructor = await prisma.user.findUnique({
    where: { email: "sharmin.instructor@funbees.test" },
    select: { id: true, email: true },
  });

  if (!student || !instructor || !otherInstructor) {
    throw new Error("Seed accounts missing! Please seed the database first.");
  }

  // 2. Fetch course owned by instructor
  const spokenCourse = await prisma.course.findUnique({
    where: { slug: "spoken-english-fluency-accelerator" },
    select: { id: true, title: true, instructorId: true },
  });
  if (!spokenCourse) {
    throw new Error("Course spoken-english-fluency-accelerator not found!");
  }

  // 3. Ensure student is actively enrolled in spokenCourse
  await prisma.enrollment.upsert({
    where: {
      userId_courseId: {
        userId: student.id,
        courseId: spokenCourse.id,
      },
    },
    update: { status: "ACTIVE" },
    create: {
      userId: student.id,
      courseId: spokenCourse.id,
      status: "ACTIVE",
    },
  });

  // TEST 1: Non-authorized user cannot post announcement
  console.log("1. Testing Authorization Guard on Announcement Creation...");
  const studentAttempt = await createCourseAnnouncement({
    instructorId: student.id,
    courseId: spokenCourse.id,
    title: "Unauthorized Student Post",
    content: "This should fail closed immediately.",
  });
  if (studentAttempt.success) {
    throw new Error("SECURITY FAILURE: Student was able to post a course announcement!");
  }
  console.log("  [PASS] Student rejected from posting announcement");

  const wrongInstructorAttempt = await createCourseAnnouncement({
    instructorId: otherInstructor.id,
    courseId: spokenCourse.id,
    title: "Wrong Instructor Post",
    content: "This should fail because otherInstructor does not own spokenCourse.",
  });
  if (wrongInstructorAttempt.success) {
    throw new Error("SECURITY FAILURE: Non-owner instructor was able to post an announcement!");
  }
  console.log("  [PASS] Non-owner instructor rejected from posting announcement on another instructor's course");

  // TEST 2: Authorized instructor posts announcement
  console.log("\n2. Testing Authorized Announcement Creation & Notification Fanout...");
  const initialUnreadCount = await getUnreadNotificationCount(student.id);

  const testTitle = `Interactive Drill Notice ${Date.now()}`;
  const testContent = "Please review the phonetics IPA articulation chart prior to our scheduled live class tonight.";

  const createRes = await createCourseAnnouncement({
    instructorId: instructor.id,
    courseId: spokenCourse.id,
    title: testTitle,
    content: testContent,
  });

  if (!createRes.success || !createRes.announcementId) {
    throw new Error(`Failed to create announcement: ${createRes.error}`);
  }
  console.log("  [PASS] Course announcement successfully created by course instructor");

  // TEST 3: Enrolled student receives announcement and notification
  console.log("\n3. Testing Student Retrieval & Notification Delivery...");
  const studentAnnouncements = await getAnnouncementsForStudent(student.id);
  const matchedAnnouncement = studentAnnouncements.find((a) => a.id === createRes.announcementId);

  if (!matchedAnnouncement) {
    throw new Error("Created announcement did not appear in enrolled student's feed!");
  }
  console.log("  [PASS] Announcement returned in enrolled student's announcement feed");
  if (matchedAnnouncement.title !== testTitle || matchedAnnouncement.content !== testContent) {
    throw new Error("Announcement content mismatch!");
  }
  console.log("  [PASS] Announcement title and message accurately match submitted payload");

  // Verify notification was fanned out to student
  const studentNotifications = await getStudentNotifications(student.id, 10);
  const matchedNotification = studentNotifications.find((n) => n.title.includes(testTitle));
  if (!matchedNotification) {
    throw new Error("Notification was not delivered to enrolled student!");
  }
  console.log("  [PASS] Student notification record created and delivered");
  if (matchedNotification.isRead) {
    throw new Error("New notification should be unread (isRead=false)!");
  }
  console.log("  [PASS] Delivered notification is initially marked unread");

  const newUnreadCount = await getUnreadNotificationCount(student.id);
  if (newUnreadCount <= initialUnreadCount) {
    throw new Error("Unread notification count did not increase!");
  }
  console.log(`  [PASS] Unread notification count incremented (${initialUnreadCount} -> ${newUnreadCount})`);

  // TEST 4: Marking notification as read
  console.log("\n4. Testing Mark Notification as Read...");
  const markRes = await markNotificationAsRead(student.id, matchedNotification.id);
  if (!markRes) {
    throw new Error("Failed to mark notification as read!");
  }
  const postReadCount = await getUnreadNotificationCount(student.id);
  if (postReadCount !== newUnreadCount - 1) {
    throw new Error("Unread notification count did not decrement after markNotificationAsRead!");
  }
  console.log("  [PASS] Notification successfully marked as read");

  // TEST 5: Unenrolled student does not receive announcement
  console.log("\n5. Testing Isolation: Unenrolled student isolation...");
  const tempUnenrolledStudent = await prisma.user.create({
    data: {
      email: `temp.unenrolled.${Date.now()}@funbees.test`,
      name: "Temporary Unenrolled Student",
      role: "STUDENT",
      passwordHash: "dummyHash123",
      isActive: true,
    },
  });

  try {
    const unenrolledFeed = await getAnnouncementsForStudent(tempUnenrolledStudent.id);
    const foundInUnenrolled = unenrolledFeed.some((a) => a.id === createRes.announcementId);
    if (foundInUnenrolled) {
      throw new Error("SECURITY FAILURE: Unenrolled student received course announcement!");
    }
    console.log("  [PASS] Unenrolled student cannot access course announcements");

    const unenrolledNotifications = await getStudentNotifications(tempUnenrolledStudent.id);
    if (unenrolledNotifications.length > 0) {
      throw new Error("SECURITY FAILURE: Notifications were fanned out to unenrolled user!");
    }
    console.log("  [PASS] Zero notifications delivered to unenrolled student");
  } finally {
    // Cleanup temporary user
    await prisma.user.delete({ where: { id: tempUnenrolledStudent.id } });
  }

  // TEST 6: Course announcements lookup
  console.log("\n6. Testing Direct Course Announcements Query...");
  const courseAnnouncements = await getCourseAnnouncements(spokenCourse.id);
  if (!courseAnnouncements.some((a) => a.id === createRes.announcementId)) {
    throw new Error("getCourseAnnouncements did not return the created announcement!");
  }
  console.log("  [PASS] getCourseAnnouncements returned course announcements");

  console.log("\n=======================================================");
  console.log("  ANNOUNCEMENTS & NOTIFICATIONS SUITE: 10/10 PASS");
  console.log("=======================================================");
}

run()
  .catch((err) => {
    console.error("test:announcements FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
