import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Mail, Phone, MapPin, Send } from "lucide-react";

export const metadata = {
  title: "Contact Support — FunBees English LMS",
  description: "Get in touch with the FunBees English student support and instructor relations team.",
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        <section className="container mx-auto px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-4xl">
            <div className="text-center">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                Help & Inquiries
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                We&apos;re Here to Support Your Learning Journey
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Have questions regarding course access, payments, or instructor partnerships? Reach out to our team.
              </p>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <Mail className="h-5 w-5 text-amber-500" aria-hidden="true" />
                  <h2 className="mt-2 text-xs font-bold uppercase text-slate-600">Email Us</h2>
                  <p className="mt-1 text-sm font-semibold text-slate-800">support@funbeesenglish.com</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <Phone className="h-5 w-5 text-emerald-500" aria-hidden="true" />
                  <h2 className="mt-2 text-xs font-bold uppercase text-slate-600">Phone Support</h2>
                  <p className="mt-1 text-sm font-semibold text-slate-800">+880 1700-000000</p>
                  <p className="text-[11px] text-slate-500">10:00 AM – 8:00 PM (Dhaka Time)</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <MapPin className="h-5 w-5 text-blue-500" aria-hidden="true" />
                  <h2 className="mt-2 text-xs font-bold uppercase text-slate-600">Office</h2>
                  <p className="mt-1 text-xs text-slate-700">Dhaka, Bangladesh</p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2">
                <h2 className="text-base font-bold text-slate-900">Send an Inquiry</h2>
                <form className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      placeholder="e.g. Tanvir Ahmad"
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      placeholder="learner@example.com"
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-xs font-semibold text-slate-700">
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      placeholder="e.g. Payment inquiry / Course curriculum question"
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      placeholder="How can we help you?"
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Send Inquiry
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
