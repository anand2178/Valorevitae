import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Printer } from 'lucide-react';
import { BRAND_LOGO_URL, formatDisplayDate, formatMemberNumber } from '../data/seed';
import { Membership } from '../types';

interface MembershipCardProps {
  membership?: Omit<Partial<Membership>, 'status'> & {
    customerName: string;
    membershipId: string;
    memberNumber?: number;
    status: string;
    activatedAt?: string;
    expiresAt?: string;
  };
  showActions?: boolean;
  onVerifyClick?: () => void;
}

export function MembershipCard({
  membership,
  showActions = false,
  onVerifyClick,
}: MembershipCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const name = membership?.customerName || 'PRIVILEGE MEMBER';
  const id = membership?.membershipId || 'VV-PRIV-PREVIEW';
  const memberNumberLabel = formatMemberNumber(membership?.memberNumber);
  const status = membership?.status || 'preview';
  const activated = membership?.activatedAt
    ? formatDisplayDate(membership.activatedAt)
    : 'ON ACTIVATION';
  const expires = membership?.expiresAt
    ? formatDisplayDate(membership.expiresAt)
    : '1 YEAR TERM';

  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/#membership-verify?id=${encodeURIComponent(id)}`
      : `https://valorevitae.vercel.app/#membership-verify?id=${encodeURIComponent(id)}`;

  const handleDownloadJson = () => {
    const summary = [
      'VALOREVITAE PRIVILEGE MEMBERSHIP CARD',
      `Member Name: ${name}`,
      ...(memberNumberLabel ? [memberNumberLabel] : []),
      `Membership ID: ${id}`,
      `Status: ${status.toUpperCase()}`,
      `Activated: ${activated}`,
      `Valid Thru: ${expires}`,
      `Verify: ${verifyUrl}`,
    ].join('\n');
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VALOREVITAE-${id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-[460px] shrink-0">
      <div
        id="vv-printable-card"
        ref={cardRef}
        className="relative min-h-[215px] sm:aspect-[1.6/1] w-full overflow-hidden bg-[#111111] border border-[#C5A46D] p-5 sm:p-7 flex flex-col justify-between shadow-2xl"
      >
        {/* Subtle interior gold hairline frame */}
        <div className="pointer-events-none absolute inset-2.5 border border-[#C5A46D]/30" />

        {/* Top row */}
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_LOGO_URL}
              alt="VALOREVITAE Crest"
              width={192}
              height={164}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-10 w-10 object-contain rounded-sm bg-black"
            />
            <div>
              <p className="font-editorial text-lg sm:text-xl tracking-[0.22em] text-[#D4B77E] leading-none">
                VALOREVITAE
              </p>
              <p className="mt-1 text-xs tracking-[0.22em] uppercase text-[#F6F2EA]/80">
                Privilege Member
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="block text-xs uppercase tracking-[0.2em] text-[#D4B77E] font-medium">
              {status === 'active'
                ? 'Active'
                : status === 'pending'
                ? 'Pending'
                : status === 'expired'
                ? 'Expired'
                : 'Private Club'}
            </span>
            {memberNumberLabel && (
              <span className="mt-0.5 block text-xs tracking-[0.14em] text-[#F6F2EA]/85 tabular-nums">
                {memberNumberLabel}
              </span>
            )}
          </div>
        </div>

        {/* Bottom row */}
        <div className="relative z-10 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.18em] text-[#F6F2EA]/80">
              Member
            </p>
            <p className="font-editorial text-lg sm:text-2xl text-[#F6F2EA] tracking-wide truncate max-w-[230px]">
              {name}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#F6F2EA]/80 tabular-nums">
              <div>
                <span className="block text-xs uppercase tracking-[0.15em] text-[#D4B77E]">
                  Member ID
                </span>
                <span className="font-medium tracking-wider">{id}</span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-[0.15em] text-[#D4B77E]">
                  Activated
                </span>
                <span>{activated}</span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-[0.15em] text-[#D4B77E]">
                  Valid Thru
                </span>
                <span>{expires}</span>
              </div>
            </div>
          </div>

          <div
            onClick={onVerifyClick}
            className={`bg-[#F6F2EA] vv-keep-light p-1.5 shrink-0 ${onVerifyClick ? 'cursor-pointer' : ''}`}
            title="Scan or click to verify membership"
          >
            <QRCodeSVG
              value={verifyUrl}
              size={58}
              bgColor="#F6F2EA"
              fgColor="#111111"
              level="M"
            />
          </div>
        </div>
      </div>

      {showActions && (
        <div className="mt-3 flex items-center gap-4 text-xs">
          <button
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 text-[#111111] hover:text-[#6E5221] uppercase tracking-[0.14em] cursor-pointer luxury-transition"
          >
            <Download className="h-3.5 w-3.5" />
            Save Card Details
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-[#111111] hover:text-[#6E5221] uppercase tracking-[0.14em] cursor-pointer luxury-transition"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Card
          </button>
        </div>
      )}
    </div>
  );
}
