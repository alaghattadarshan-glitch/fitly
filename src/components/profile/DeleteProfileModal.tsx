"use client";

import React, { useState } from "react";

interface DeleteProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteProfileModal({
  isOpen,
  onClose,
  onConfirm,
}: DeleteProfileModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmedName, setConfirmedName] = useState("");

  if (!isOpen) return null;

  async function handleDelete() {
    if (confirmedName !== "DELETE") return;
    try {
      setIsDeleting(true);
      await onConfirm();
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#141413]/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full border border-[#E8E4DC] shadow-2xl p-6 sm:p-8 text-[#141413] relative animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-full bg-[#FAF0EE] border border-[#F5D8D4] text-[#A04030] flex items-center justify-center mb-4 text-xl">
          ⚠️
        </div>

        <h3 id="delete-profile-title" className="text-xl font-serif font-medium text-[#141413]">
          Delete Body Measurements?
        </h3>

        <p className="mt-2 text-sm text-[#5C574F] leading-relaxed">
          This will permanently delete your active body measurements from FITLY. Your calibrated size matching will be reset until you record new measurements.
        </p>

        <div className="mt-4 p-3 bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl text-xs text-[#5C574F]">
          <p className="mb-2">To prevent accidental deletion, please type <strong className="text-[#141413] font-mono">DELETE</strong> below:</p>
          <input
            type="text"
            value={confirmedName}
            onChange={(e) => setConfirmedName(e.target.value.toUpperCase())}
            placeholder="Type DELETE"
            className="w-full px-3 py-2 bg-white border border-[#DDD6C8] rounded-lg font-mono text-sm uppercase text-[#141413] focus:outline-hidden focus:border-[#A04030]"
          />
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2.5 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={confirmedName !== "DELETE" || isDeleting}
            className="px-5 py-2.5 rounded-full bg-[#A04030] text-white text-xs font-semibold hover:bg-[#883528] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {isDeleting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Deleting...
              </>
            ) : (
              "Confirm Deletion"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
