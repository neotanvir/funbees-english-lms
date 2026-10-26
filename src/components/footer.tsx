import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t bg-white">
      <div className="container mx-auto px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 font-bold text-white shadow-sm">
                FB
              </div>
              <span className="font-bold text-slate-900">FunBees English</span>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Interactive spoken English, IELTS preparation, and professional communication LMS tailored for learners in Bangladesh.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Programs</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/courses?category=Spoken" className="hover:text-amber-600">
                  Spoken English Mastery
                </Link>
              </li>
              <li>
                <Link href="/courses?category=IELTS" className="hover:text-amber-600">
                  IELTS Academic & General
                </Link>
              </li>
              <li>
                <Link href="/courses?category=Grammar" className="hover:text-amber-600">
                  Grammar Foundations
                </Link>
              </li>
              <li>
                <Link href="/courses?category=Business" className="hover:text-amber-600">
                  Business English
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Company</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/about" className="hover:text-amber-600">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-amber-600">
                  Blog
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-amber-600">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/auth/register?role=INSTRUCTOR" className="hover:text-amber-600">
                  Teach on FunBees
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Legal & Policies</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/privacy" className="hover:text-amber-600">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-amber-600">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/refund" className="hover:text-amber-600">
                  Refund & Cancellation Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t pt-6 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} FunBees English. All rights reserved. Bangladesh payment verification enabled.
        </div>
      </div>
    </footer>
  );
}

export default Footer;

