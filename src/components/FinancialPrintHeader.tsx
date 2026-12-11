import React from 'react';
import type { BusinessSettings } from '../types/erp';

export type DateRangePreset = 'all' | 'this_month' | 'last_month' | 'this_quarter' | 'ytd' | 'custom';
export type CurrencyFilter = 'ALL' | 'USD' | 'INR';

export function resolveDateRange(
  preset: DateRangePreset,
  customStart: string,
  customEnd: string
): { start: string | null; end: string | null; label: string } {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = now.getMonth();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  switch (preset) {
    case 'this_month': {
      const start = fmt(new Date(yyyy, mm, 1));
      const end = fmt(new Date(yyyy, mm + 1, 0));
      return { start, end, label: now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) };
    }
    case 'last_month': {
      const startDate = new Date(yyyy, mm - 1, 1);
      const endDate = new Date(yyyy, mm, 0);
      return {
        start: fmt(startDate),
        end: fmt(endDate),
        label: startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      };
    }
    case 'this_quarter': {
      const qStartMonth = Math.floor(mm / 3) * 3;
      const quarterNum = Math.floor(mm / 3) + 1;
      const start = fmt(new Date(yyyy, qStartMonth, 1));
      const end = fmt(new Date(yyyy, qStartMonth + 3, 0));
      return { start, end, label: `Q${quarterNum} ${yyyy} (${start} to ${end})` };
    }
    case 'ytd': {
      const start = `${yyyy}-01-01`;
      const end = fmt(now);
      return { start, end, label: `Year to Date (${start} to ${end})` };
    }
    case 'custom': {
      const start = customStart || null;
      const end = customEnd || null;
      const label =
        start && end
          ? `${start} to ${end}`
          : start
            ? `From ${start}`
            : end
              ? `Through ${end}`
              : 'All Recorded Dates';
      return { start, end, label };
    }
    default:
      return { start: null, end: null, label: 'All Recorded Dates' };
  }
}

export function isDateInRange(dateStr: string | null | undefined, start: string | null, end: string | null): boolean {
  if (!start && !end) return true;
  if (!dateStr) return false;
  const normalized = dateStr.slice(0, 10);
  if (start && normalized < start) return false;
  if (end && normalized > end) return false;
  return true;
}

export function formatMoney(amount: number, currency: 'USD' | 'INR' = 'USD'): string {
  const symbol = currency === 'INR' ? '₹' : '$';
  const absFormatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `(${symbol}${absFormatted})` : `${symbol}${absFormatted}`;
}

export function getSafeLogoUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return trimmed;
  return null;
}

export function triggerPdfPrint(documentFilename: string) {
  const previousTitle = document.title;
  const safeTitle = documentFilename.replace(/[^A-Za-z0-9\-_ ]+/g, '').trim() || 'FHS-Report';
  document.title = safeTitle;

  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    document.title = previousTitle;
    window.removeEventListener('afterprint', restore);
  };

  window.addEventListener('afterprint', restore);
  window.print();
  window.setTimeout(restore, 1500);
}

interface FinancialPrintHeaderProps {
  title: string;
  subtitle: string;
  periodLabel: string;
  currencyLabel: string;
  preparedBy: string;
  settings: BusinessSettings;
  alwaysVisible?: boolean;
}

export const FinancialPrintHeader: React.FC<FinancialPrintHeaderProps> = ({
  title,
  subtitle,
  periodLabel,
  currencyLabel,
  preparedBy,
  settings,
  alwaysVisible = false,
}) => {
  const safeLogo = getSafeLogoUrl(settings.logoUrl);
  const generatedOn = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className={`${alwaysVisible ? 'block' : 'print-only'} border-b-2 border-slate-900 pb-4 mb-6`}>
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-start gap-3">
          {safeLogo ? (
            <img src={safeLogo} alt={settings.businessName || 'Company Logo'} className="h-11 w-11 rounded-md object-contain border border-slate-200" />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-slate-900 text-xs font-bold tracking-tight text-white">
              {(settings.businessName || 'FHS').slice(0, 3).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">
              {settings.businessName || 'FHS'}
            </p>
            <p className="text-xs text-slate-600">
              {[settings.businessAddress, settings.businessEmail, settings.businessPhone]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {(settings.website || settings.gstTaxNumber) && (
              <p className="text-[11px] text-slate-500">
                {[settings.website, settings.gstTaxNumber ? `Tax ID: ${settings.gstTaxNumber}` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
        </div>

        <div className="text-right">
          <h2 className="text-lg font-bold uppercase tracking-wide text-slate-900">{title}</h2>
          <p className="text-xs text-slate-600">{subtitle}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-200 pt-3 text-xs">
        <div>
          <span className="font-semibold uppercase tracking-wider text-slate-500">Reporting Period</span>
          <p className="mt-0.5 font-medium text-slate-900 tabular-nums">{periodLabel}</p>
        </div>
        <div>
          <span className="font-semibold uppercase tracking-wider text-slate-500">Currency Scope</span>
          <p className="mt-0.5 font-medium text-slate-900">{currencyLabel}</p>
        </div>
        <div className="text-right">
          <span className="font-semibold uppercase tracking-wider text-slate-500">Prepared</span>
          <p className="mt-0.5 font-medium text-slate-900 tabular-nums">
            {generatedOn} · {preparedBy}
          </p>
        </div>
      </div>
    </div>
  );
};

interface FinancialPrintFooterProps {
  businessName?: string;
  preparedBy: string;
  alwaysVisible?: boolean;
}

export const FinancialPrintFooter: React.FC<FinancialPrintFooterProps> = ({
  businessName,
  preparedBy,
  alwaysVisible = false,
}) => (
  <div className={`${alwaysVisible ? 'block' : 'print-only'} print-avoid-break mt-8 border-t border-slate-300 pt-4 text-[11px] text-slate-500`}>
    <div className="grid grid-cols-2 gap-8 mb-4">
      <div>
        <div className="h-7 border-b border-slate-300" />
        <p className="mt-1">Prepared by: {preparedBy}</p>
      </div>
      <div>
        <div className="h-7 border-b border-slate-300" />
        <p className="mt-1">Approved by / Finance Lead</p>
      </div>
    </div>
    <div className="flex items-center justify-between">
      <span>{businessName || 'FHS'} — Confidential Financial Statement</span>
      <span className="tabular-nums">Generated on {new Date().toISOString().slice(0, 10)}</span>
    </div>
  </div>
);
