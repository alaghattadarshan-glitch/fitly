"use client";

import React, { useState, useTransition } from "react";
import {
  PartnerApiKey,
  PartnerApiKeyEnvironment,
  PartnerApiKeyScope,
  CreatedPartnerApiKeyResult,
} from "@/types";
import {
  generatePartnerApiKeyAction,
  revokePartnerApiKeyAction,
} from "@/app/actions/integrationActions";
import {
  Key,
  Plus,
  Copy,
  Check,
  AlertTriangle,
  Trash2,
} from "lucide-react";

interface ApiKeyManagerProps {
  initialKeys: PartnerApiKey[];
  brandAccountId: string;
}

const AVAILABLE_SCOPES: Array<{ scope: PartnerApiKeyScope; label: string; desc: string }> = [
  {
    scope: "recommend:read",
    label: "Recommendations (Read)",
    desc: "Query consent-gated size recommendations for verified products",
  },
  {
    scope: "catalog:read",
    label: "Catalog (Read)",
    desc: "Read products and sizing tables from brand catalog",
  },
  {
    scope: "catalog:write",
    label: "Catalog (Write)",
    desc: "Ingest external products and sync draft items (unverified status)",
  },
  {
    scope: "events:write",
    label: "Events (Write)",
    desc: "Ingest purchase, fulfillment, return, and exchange webhook events",
  },
  {
    scope: "analytics:read",
    label: "Analytics (Read)",
    desc: "Access aggregated fit satisfaction and returns reduction KPIs",
  },
];

export function ApiKeyManager({ initialKeys, brandAccountId }: ApiKeyManagerProps) {
  const [keys, setKeys] = useState<PartnerApiKey[]>(initialKeys);
  const [isCreating, setIsCreating] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Form state
  const [name, setName] = useState("");
  const [environment, setEnvironment] = useState<PartnerApiKeyEnvironment>("production");
  const [selectedScopes, setSelectedScopes] = useState<PartnerApiKeyScope[]>([
    "recommend:read",
    "catalog:read",
    "events:write",
  ]);
  const [rateLimitRpm, setRateLimitRpm] = useState(600);

  // Secret display modal state
  const [createdResult, setCreatedResult] = useState<CreatedPartnerApiKeyResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleScope = (scope: PartnerApiKeyScope) => {
    if (selectedScopes.includes(scope)) {
      setSelectedScopes(selectedScopes.filter((s) => s !== scope));
    } else {
      setSelectedScopes([...selectedScopes, scope]);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setErrorMessage(null);
    startTransition(async () => {
      const res = await generatePartnerApiKeyAction({
        brandAccountId,
        name: name.trim(),
        environment,
        scopes: selectedScopes,
        rateLimitRpm,
      });

      if (res.success && res.result) {
        setCreatedResult(res.result);
        setKeys((prev) => [res.result!.apiKey, ...prev]);
        setIsCreating(false);
        setName("");
      } else {
        setErrorMessage(res.error || "Failed to generate API key.");
      }
    });
  };

  const handleRevoke = (keyId: string) => {
    if (!confirm("Are you sure you want to revoke this API key? This action is irreversible.")) return;

    startTransition(async () => {
      const res = await revokePartnerApiKeyAction(keyId, brandAccountId);
      if (res.success) {
        setKeys((prev) =>
          prev.map((k) => (k.id === keyId ? { ...k, isActive: false, revokedAt: new Date().toISOString() } : k))
        );
      }
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Newly Created Secret Modal */}
      {createdResult && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-5 space-y-3 shadow-md">
          <div className="flex items-center gap-2 text-amber-900 font-bold">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>Store Your Partner API Key Secret Securely</span>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            This secret key is cryptographically hashed with SHA-256 before storage. For security, <strong className="font-semibold">it will never be displayed again</strong>. Copy it immediately to your secure secrets manager.
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={createdResult.secretKey}
              className="flex-1 px-3 py-2 bg-white border border-amber-300 rounded-lg font-mono text-xs text-[#141413] select-all"
            />
            <button
              onClick={() => copyToClipboard(createdResult.secretKey)}
              className="px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Copied" : "Copy Secret"}</span>
            </button>
          </div>
          <div className="flex justify-end pt-1">
            <button
              onClick={() => setCreatedResult(null)}
              className="text-xs text-amber-800 underline hover:text-amber-950 font-medium"
            >
              I have safely copied this secret
            </button>
          </div>
        </div>
      )}

      {/* Header & New Key Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold font-serif text-[#141413]">Provisioned Partner API Keys</h2>
          <p className="text-xs text-[#66615A] mt-0.5">
            Cryptographically signed tokens used by external storefronts and services to query sizing intelligence.
          </p>
        </div>

        {!isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Generate New API Key</span>
          </button>
        )}
      </div>

      {/* Creation Drawer/Form */}
      {isCreating && (
        <form onSubmit={handleCreate} className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#E8E3D9] pb-3">
            <h3 className="text-sm font-bold font-serif text-[#141413]">Generate New Partner API Key</h3>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="text-xs text-[#78716C] hover:text-[#141413]"
            >
              Cancel
            </button>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">Key Name / Identifier</label>
              <input
                type="text"
                required
                placeholder="e.g. Production Shopify Storefront"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">Target Environment</label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as PartnerApiKeyEnvironment)}
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
              >
                <option value="production">Production (fitly_live_...)</option>
                <option value="test">Test / Staging (fitly_test_...)</option>
                <option value="sandbox">Sandbox (fitly_sandbox_...)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-2">Granted Permission Scopes</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {AVAILABLE_SCOPES.map(({ scope, label, desc }) => {
                const checked = selectedScopes.includes(scope);
                return (
                  <label
                    key={scope}
                    className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-all ${
                      checked
                        ? "bg-[#FAF8F5] border-[#141413] text-[#141413]"
                        : "bg-white border-[#E8E3D9] text-[#78716C] hover:border-[#CDC7BC]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleScope(scope)}
                      className="mt-0.5 rounded text-[#141413] focus:ring-0"
                    />
                    <div>
                      <span className="block text-xs font-semibold">{label}</span>
                      <span className="block text-[11px] text-[#66615A] leading-tight">{desc}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">Rate Limit (Requests per minute)</label>
              <input
                type="number"
                min="60"
                max="6000"
                step="60"
                value={rateLimitRpm}
                onChange={(e) => setRateLimitRpm(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs text-[#141413]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E3D9]">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-4 py-2 border border-[#E8E3D9] text-xs font-semibold rounded-lg text-[#141413] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] disabled:opacity-50"
            >
              {isPending ? "Generating..." : "Generate Key & Hash"}
            </button>
          </div>
        </form>
      )}

      {/* Keys Table */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#78716C] font-mono border-b border-[#E8E3D9]">
              <tr>
                <th className="py-3 px-4">Key Name &amp; Prefix</th>
                <th className="py-3 px-4">Environment</th>
                <th className="py-3 px-4">Granted Scopes</th>
                <th className="py-3 px-4">Rate Limit</th>
                <th className="py-3 px-4">Last Used</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3D9]">
              {keys.map((k) => (
                <tr key={k.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#141413] flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-[#967046]" />
                      <span>{k.name}</span>
                    </div>
                    <div className="font-mono text-[11px] text-[#78716C] mt-0.5">
                      {k.keyPrefix}...
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${
                        k.environment === "production"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-blue-50 text-blue-800 border border-blue-200"
                      }`}
                    >
                      {k.environment}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {k.scopes.map((s) => (
                        <span
                          key={s}
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-stone-100 text-stone-700"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#78716C]">
                    {k.rateLimitRpm} rpm
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#78716C]">
                    {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleDateString() : "Never"}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {k.isActive ? (
                      <button
                        onClick={() => handleRevoke(k.id)}
                        disabled={isPending}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-rose-700 bg-rose-50 border border-rose-200 rounded-md hover:bg-rose-100 text-[11px] font-semibold transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Revoke</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-rose-600 font-semibold">
                        Revoked
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
