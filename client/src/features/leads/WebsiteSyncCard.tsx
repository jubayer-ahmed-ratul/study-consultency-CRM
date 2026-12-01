import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { ApiError } from '../../lib/api';
import { fetchWebhookInfo, simulateWebsiteInquiry } from './leadsApi';

interface WebsiteSyncCardProps {
  onSimulated: (deduplicated: boolean) => void;
}

export function WebsiteSyncCard({ onSimulated }: WebsiteSyncCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [webhookSecret, setWebhookSecret] = useState<string | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingInfo(true);

    fetchWebhookInfo()
      .then((data) => {
        if (active) {
          setWebhookSecret(data.webhookSecret);
        }
      })
      .catch(() => {
        if (active) {
          setError('Unable to load website sync key.');
        }
      })
      .finally(() => {
        if (active) {
          setLoadingInfo(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async () => {
    if (!webhookSecret) return;
    try {
      await navigator.clipboard.writeText(webhookSecret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Clipboard access was blocked by the browser.');
    }
  };

  const handleSimulate = async () => {
    if (!webhookSecret) return;
    setError(null);
    setSimulating(true);
    try {
      const result = await simulateWebsiteInquiry(webhookSecret);
      onSimulated(result.deduplicated);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to simulate website inquiry.');
      }
    } finally {
      setSimulating(false);
    }
  };

  const maskedSecret = webhookSecret
    ? `${webhookSecret.slice(0, 10)}••••••••${webhookSecret.slice(-4)}`
    : '••••••••••••';

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D9488]/10 text-[#0D9488] dark:text-teal-400">
            <Globe className="h-4 w-4" />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              Website Sync &amp; Webhook Bridge
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Active
            </span>
          </div>
        </div>
        <span className="text-slate-400">
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-slate-200 px-4 py-3.5 dark:border-slate-800">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                New inquiries submitted on the StudySphere public website automatically
                arrive here with duplicate phone/email detection.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sync Key:
                </span>
                <code className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {loadingInfo ? 'Loading...' : maskedSecret}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!webhookSecret}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Secret
                    </>
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSimulate}
              disabled={!webhookSecret || simulating}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[#0D9488]/30 bg-[#0D9488]/10 px-3.5 py-2 text-xs font-semibold text-[#0F766E] transition hover:bg-[#0D9488]/20 disabled:opacity-50 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300 dark:hover:bg-teal-500/20"
            >
              {simulating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {simulating ? 'Sending Test...' : 'Simulate Website Inquiry'}
            </button>
          </div>

          {error && (
            <p className="mt-2.5 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
