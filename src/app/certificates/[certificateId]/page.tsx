import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/server";
import { getCertificateById } from "@/lib/certificates";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";

interface CertificatePageProps {
  params: Promise<{
    certificateId: string;
  }>;
}

export async function generateMetadata({ params }: CertificatePageProps) {
  const { certificateId } = await params;
  const cert = await getCertificateById(certificateId);
  if (!cert || !cert.isVerified) {
    return {
      title: "Certificate Verification — FunBees English LMS",
      description: "Verify authentic student course completion certificates issued by FunBees English LMS.",
    };
  }
  return {
    title: `Verified Certificate: ${cert.studentName} — FunBees English LMS`,
    description: `Official verified certificate of completion for ${cert.courseTitle} awarded to ${cert.studentName}.`,
  };
}

export default async function CertificateVerificationPage({ params }: CertificatePageProps) {
  const { certificateId } = await params;
  const user = await getCurrentUser();

  const cert = await getCertificateById(certificateId);
  if (!cert) {
    notFound();
  }

  if (!cert.isVerified) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between">
        <div className="print:hidden">
          <Navbar user={user} />
        </div>
        <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shadow-lg">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white">Unverified Certificate</h1>
            <p className="text-slate-400 text-sm">
              The cryptographic checksum for credential <span className="font-mono text-rose-300">{cert.id}</span> could not be validated. This credential may be forged, corrupted, or revoked.
            </p>
          </div>
          <div>
            <Link
              href="/courses"
              className="inline-block px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition"
            >
              Browse Valid Courses
            </Link>
          </div>
        </main>
        <div className="print:hidden">
          <Footer />
        </div>
      </div>
    );
  }

  const formattedDate = new Date(cert.issuedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between">
      <div className="print:hidden">
        <Navbar user={user} />
      </div>

      <main className="max-w-4xl mx-auto px-4 py-10 w-full space-y-6">
        {/* Verification Status Bar */}
        <div className="print:hidden p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="font-semibold">
              Official Verified Credential &bull; Authenticity Confirmed by FunBees English LMS
            </span>
          </div>

          <button
            onClick={undefined}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold transition"
          >
            Credential ID: {cert.id}
          </button>
        </div>

        {/* Certificate Card Frame */}
        <div className="relative rounded-3xl bg-gradient-to-br from-amber-50 via-white to-amber-50 text-slate-900 p-8 sm:p-14 border-8 border-amber-600/30 shadow-2xl space-y-8 text-center print:border-none print:shadow-none print:p-0">
          {/* Ornate Inner Border */}
          <div className="border-2 border-amber-500/40 p-6 sm:p-10 rounded-2xl relative">
            {/* Top Header & Crest */}
            <div className="flex flex-col items-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-extrabold text-2xl shadow-lg border-2 border-amber-600">
                FB
              </div>
              <h2 className="text-xs uppercase tracking-widest font-extrabold text-amber-800">
                FunBees English Learning Management System
              </h2>
              <h1 className="text-3xl sm:text-4xl font-serif font-extrabold tracking-tight text-slate-900 uppercase">
                Certificate of Achievement
              </h1>
              <p className="text-xs text-slate-500 font-serif italic max-w-md">
                This document certifies that the candidate has successfully satisfied all rigorous curriculum milestones, interactive spoken speaking drills, and assessment criteria.
              </p>
            </div>

            {/* Recipient Details */}
            <div className="my-8 space-y-2">
              <span className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
                Proudly Presented To
              </span>
              <div className="text-3xl sm:text-4xl font-serif font-bold text-amber-900 border-b border-amber-300 max-w-md mx-auto pb-2">
                {cert.studentName}
              </div>
              <p className="text-xs text-slate-600 pt-2 max-w-lg mx-auto">
                for demonstrating superior fluency, pronunciation mastery, and communicative competence in:
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 font-serif">
                {cert.courseTitle}
              </h3>
            </div>

            {/* Signatures & Verification Seal */}
            <div className="mt-12 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end">
              <div className="text-center space-y-1">
                <div className="font-serif italic text-base text-slate-800 font-bold border-b border-slate-300 pb-1 max-w-[160px] mx-auto">
                  {cert.instructorName.split(" ")[0]} Ahmad
                </div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">
                  Lead Instructor
                </span>
              </div>

              {/* Gold Verification Seal */}
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-amber-200 text-slate-950 p-1 shadow-lg flex items-center justify-center font-bold text-[10px] text-center uppercase tracking-tighter">
                  <div className="w-full h-full rounded-full border-2 border-dashed border-amber-900/40 flex flex-col items-center justify-center">
                    <span className="font-extrabold text-amber-950">VERIFIED</span>
                    <span className="text-[8px] font-semibold text-amber-900">HONORS</span>
                  </div>
                </div>
              </div>

              <div className="text-center space-y-1">
                <div className="font-serif italic text-base text-slate-800 font-bold border-b border-slate-300 pb-1 max-w-[160px] mx-auto">
                  {formattedDate}
                </div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">
                  Date of Certification
                </span>
              </div>
            </div>

            {/* Verification Footer Meta */}
            <div className="mt-8 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
              <span>Certificate ID: <strong className="text-slate-600 font-mono">{cert.id}</strong></span>
              <span>Cryptographic Checksum: <strong className="text-slate-600 font-mono">{cert.credentialCode}</strong></span>
              <span>Verification Host: <strong className="text-slate-600">funbeesenglish.com</strong></span>
            </div>
          </div>
        </div>

        {/* Back Link */}
        <div className="print:hidden text-center pt-4">
          <Link
            href="/courses"
            className="text-xs text-slate-400 hover:text-slate-200 underline"
          >
            &larr; Return to Course Catalog
          </Link>
        </div>
      </main>

      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}
