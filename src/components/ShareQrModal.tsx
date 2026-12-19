import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, Download, Printer, Share2, X } from 'lucide-react';
import type { ProgramConfig } from '../types/program';

interface ShareQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  shareUrl: string;
  config: ProgramConfig;
  onPrint: () => void;
}

export function ShareQrModal({
  isOpen,
  onClose,
  shareUrl,
  config,
  onPrint,
}: ShareQrModalProps) {
  const [copied, setCopied] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy if clipboard API blocked
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrContainerRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `qr-digital-safety-school-396.png`;
    a.click();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-5 h-5 text-[#047857]" />
            <h3 id="share-modal-title" className="text-lg font-bold text-slate-900">
              مشاركة التقرير مع إدارة المدرسة
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-sm text-slate-600 leading-relaxed">
            يمكن لمديرة المدرسة استعراض التقرير بالكامل ومعاينة جميع الشواهد مباشرة بوضع القراءة والتصفح فقط عبر الرابط المباشر أو بمسح رمز الاستجابة السريعة (QR Code):
          </p>

          {/* Real Scannable QR Code */}
          <div className="bg-[#F8FAF9] border border-slate-200 rounded-xl p-6 flex flex-col items-center text-center">
            <div
              ref={qrContainerRef}
              className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs"
            >
              <QRCodeCanvas
                value={shareUrl}
                size={200}
                bgColor="#ffffff"
                fgColor="#064E3B"
                level="H"
                includeMargin={false}
              />
            </div>
            <p className="mt-4 text-sm font-bold text-slate-900">{config.programTitle}</p>
            <p className="text-xs text-slate-500 mt-1">
              {config.schoolName} · {config.academicYear}
            </p>
            <button
              type="button"
              onClick={handleDownloadQr}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تحميل رمز QR كصورة PNG</span>
            </button>
          </div>

          {/* Direct Link Copy Box */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              الرابط المباشر للتقرير الإلكتروني
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={shareUrl}
                className="flex-1 px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'تم النسخ' : 'نسخ الرابط'}</span>
              </button>
            </div>
          </div>

          {/* Print / PDF Action */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                setTimeout(() => onPrint(), 150);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة التقرير / حفظ PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
