"use client";

import React, { useState } from "react";
import {
  Building2,
  Users,
  UserPlus,
  CheckCircle2,
} from "lucide-react";
import { BrandAccount, BrandMemberRole } from "@/types";

interface BrandSettingsViewProps {
  account: BrandAccount;
  brandName: string;
  userRole: BrandMemberRole;
}

const ROLES_INFO: Array<{ role: BrandMemberRole; label: string; desc: string }> = [
  { role: "owner", label: "Owner", desc: "Full administrative authority, billing, team member management, and exports." },
  { role: "admin", label: "Admin", desc: "Can manage team members, access all analytics dashboards, and export reports." },
  { role: "analyst", label: "Analyst", desc: "Full read-only access to all product, category, and returns analytics and CSV exports." },
  { role: "viewer", label: "Viewer", desc: "Read-only access to high-level overview KPIs and category trends." },
];

export function BrandSettingsView({
  account,
  brandName,
  userRole,
}: BrandSettingsViewProps) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<BrandMemberRole>("analyst");
  const [inviteSuccess, setInviteSuccess] = useState(false);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteSuccess(true);
    setInviteEmail("");
    setTimeout(() => setInviteSuccess(false), 4000);
  };

  const isOwnerOrAdmin = userRole === "owner" || userRole === "admin";

  return (
    <div className="space-y-8">
      {/* Account Overview Card */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 md:p-8 space-y-6 shadow-xs">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold font-serif text-[#141413] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#967046]" />
              Enterprise Account Profile
            </h2>
            <p className="text-xs text-[#66615A]">
              Organization and tenant configuration for {brandName}.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            Status: {account.accountStatus.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl space-y-1">
            <p className="text-[10px] font-semibold uppercase text-[#8C857B]">Account Name</p>
            <p className="text-sm font-bold text-[#141413]">{account.accountName}</p>
          </div>
          <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl space-y-1">
            <p className="text-[10px] font-semibold uppercase text-[#8C857B]">Subscription Tier</p>
            <p className="text-sm font-bold text-[#967046] capitalize">{account.subscriptionTier}</p>
          </div>
          <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl space-y-1">
            <p className="text-[10px] font-semibold uppercase text-[#8C857B]">Your Role</p>
            <p className="text-sm font-bold text-[#141413] capitalize">{userRole}</p>
          </div>
          <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl space-y-1">
            <p className="text-[10px] font-semibold uppercase text-[#8C857B]">Brand Account ID</p>
            <p className="text-xs font-mono text-[#66615A] truncate">{account.id}</p>
          </div>
        </div>
      </div>

      {/* Team Roster & Invite Section */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 md:p-8 space-y-6 shadow-xs">
        <div className="space-y-1">
          <h2 className="text-lg font-bold font-serif text-[#141413] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#967046]" />
            Enterprise Team Management
          </h2>
          <p className="text-xs text-[#66615A]">
            Authorized technical design personnel and apparel directors with access to {brandName} intelligence.
          </p>
        </div>

        {isOwnerOrAdmin ? (
          <form onSubmit={handleInvite} className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413] flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-[#967046]" />
              Invite Team Member
            </h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                placeholder="colleague@brand.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
                className="flex-1 px-3 py-2 bg-white border border-[#E8E3D9] rounded-lg text-xs text-[#141413]"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as BrandMemberRole)}
                className="px-3 py-2 bg-white border border-[#E8E3D9] rounded-lg text-xs text-[#141413]"
              >
                <option value="analyst">Analyst</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-colors shrink-0"
              >
                Send Enterprise Invite
              </button>
            </div>
            {inviteSuccess && (
              <p className="text-xs text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Invitation sent. Member will receive an enterprise verification link.
              </p>
            )}
          </form>
        ) : (
          <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-4 text-xs text-[#66615A]">
            Team invitations require Owner or Admin permissions.
          </div>
        )}

        {/* Roles Breakdown */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">
            Enterprise Role Permissions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ROLES_INFO.map((r) => (
              <div key={r.role} className="p-3 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg space-y-1">
                <span className="text-xs font-bold text-[#141413] capitalize">{r.label}</span>
                <p className="text-[11px] text-[#66615A] leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
