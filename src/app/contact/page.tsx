"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Mail, Building2, Check, ArrowRight } from "lucide-react";
import { SITE_CONFIG } from "@/lib/constants";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "general",
    brandName: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-[#FAF8F5]">
      {/* Header */}
      <section className="pt-16 pb-20 sm:pt-24 sm:pb-28 border-b border-[#E8E3D9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge variant="subtle" size="md">
            Concierge & Support
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-[#141413] tracking-tight">
            Get in Touch With Our Sizing Team
          </h1>
          <p className="text-lg sm:text-xl text-[#66615A] leading-relaxed max-w-2xl mx-auto">
            Whether you&apos;re a shopper needing help with measurements or a fashion brand exploring pilot integration, we&apos;re here to assist.
          </p>
        </div>
      </section>

      {/* Main Grid */}
      <section className="py-20 sm:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Contact Details Column */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#967046]">
                Direct Inquiries
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
                Dedicated Support Channels
              </h2>
              <p className="text-sm text-[#66615A] leading-relaxed">
                Our sizing specialists and retail architects review every inquiry within 24 business hours.
              </p>
            </div>

            <div className="space-y-6">
              <div className="bg-white p-6 rounded-xl border border-[#E8E3D9] flex items-start gap-4 shadow-2xs">
                <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413] shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#141413]">
                    Shopper Concierge
                  </h3>
                  <p className="text-xs text-[#78716C] mt-0.5">
                    For profile calibration, measurement help, or account support.
                  </p>
                  <a
                    href={`mailto:${SITE_CONFIG.supportEmail}`}
                    className="text-xs font-semibold text-[#141413] mt-2 inline-block underline hover:text-[#967046]"
                  >
                    {SITE_CONFIG.supportEmail}
                  </a>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl border border-[#E8E3D9] flex items-start gap-4 shadow-2xs">
                <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413] shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#141413]">
                    Fashion Brand Partnerships
                  </h3>
                  <p className="text-xs text-[#78716C] mt-0.5">
                    For retail pilot access, API documentation, or SDK inquiries.
                  </p>
                  <a
                    href={`mailto:${SITE_CONFIG.brandPartnershipEmail}`}
                    className="text-xs font-semibold text-[#141413] mt-2 inline-block underline hover:text-[#967046]"
                  >
                    {SITE_CONFIG.brandPartnershipEmail}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Form Column */}
          <div className="lg:col-span-7 bg-white p-8 sm:p-12 rounded-2xl border border-[#E8E3D9] shadow-xs">
            {submitted ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center mx-auto">
                  <Check className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-serif font-bold text-[#141413]">
                  Message Dispatched
                </h3>
                <p className="text-sm text-[#66615A] max-w-md mx-auto leading-relaxed">
                  Thank you for reaching out. A FITLY sizing specialist will respond to {formData.email} within 24 hours.
                </p>
                <Button
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({
                      name: "",
                      email: "",
                      subject: "general",
                      brandName: "",
                      message: "",
                    });
                  }}
                  variant="outline"
                  size="sm"
                  className="mt-4"
                >
                  Send Another Inquiry
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <h3 className="text-xl font-serif font-bold text-[#141413]">
                    Send a Message
                  </h3>
                  <p className="text-xs text-[#78716C] mt-1">
                    Fill out the fields below and our team will get back to you promptly.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#48443F]">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="e.g. Sarah Jenkins"
                      className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#48443F]">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="name@domain.com"
                      className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#48443F]">
                      Inquiry Type *
                    </label>
                    <select
                      value={formData.subject}
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
                    >
                      <option value="general">General Question</option>
                      <option value="brand">Brand / Retail Partnership</option>
                      <option value="sizing">Measurement Assistance</option>
                      <option value="privacy">Privacy & Biometrics Request</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#48443F]">
                      Company / Brand (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.brandName}
                      onChange={(e) =>
                        setFormData({ ...formData, brandName: e.target.value })
                      }
                      placeholder="e.g. Acme Apparel"
                      className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#48443F]">
                    Your Message *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    placeholder="Tell us about your sizing needs, technical inquiry, or brand partnership requirements..."
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                  />
                </div>

                <Button type="submit" variant="primary" className="w-full py-3">
                  <span>Send Inquiry</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
