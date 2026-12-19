import { useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileDown,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import {
  IMPACT_TRACK_ID,
  type EvidenceItem,
  type ImpactMeasurement,
  type ProgramConfig,
  type ProgramTrack,
  type SiteAsset,
} from '../types/program';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ProgramConfig;
  tracks: ProgramTrack[];
  evidences: EvidenceItem[];
  impact: ImpactMeasurement;
  moeLogo: SiteAsset | null;
  schoolLogo: SiteAsset | null;
  shareUrl: string;
  onBrowserPrint: () => void;
}

const MEDIA_LABELS: Record<EvidenceItem['mediaType'], string> = {
  image: 'صورة',
  pdf: 'ملف PDF',
  video: 'رابط فيديو',
  link: 'رابط خارجي',
};

export function PrintReportModal({
  isOpen,
  onClose,
  config,
  tracks,
  evidences,
  impact,
  moeLogo,
  schoolLogo,
  shareUrl,
  onBrowserPrint,
}: PrintReportModalProps) {
  const reportContainerRef = useRef<HTMLDivElement | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  if (!isOpen) return null;

  const isInIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const trackTitleMap: Record<string, string> = {
    general: 'عام للبرنامج',
    [IMPACT_TRACK_ID]: 'قياس أثر البرنامج',
  };
  for (const t of tracks) {
    trackTitleMap[t.id] = t.title;
  }
  const impactEvidences = evidences.filter((e) => e.trackId === IMPACT_TRACK_ID);

  const standalonePrintUrl = shareUrl.includes('?')
    ? `${shareUrl}&print=1`
    : `${shareUrl}?print=1`;

  const handleDownloadPdf = async () => {
    const container = reportContainerRef.current;
    if (!container) return;

    setExportingPdf(true);
    setStatusMessage(null);

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const sectionEls = Array.from(
        container.querySelectorAll<HTMLElement>('[data-pdf-section]')
      );

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const pageWidthMm = 210;
      const pageHeightMm = 297;
      const marginMm = 10;
      const printableWidthMm = pageWidthMm - marginMm * 2;
      const printableHeightMm = pageHeightMm - marginMm * 2;

      let cursorY = marginMm;
      let isFirstPage = true;

      for (const el of sectionEls) {
        let dataUrl: string;
        try {
          dataUrl = await toJpeg(el, {
            quality: 0.92,
            pixelRatio: 2,
            backgroundColor: '#ffffff',
            cacheBust: true,
          });
        } catch {
          // Fallback without external stylesheet font embedding if browser blocks CORS CSS rules
          dataUrl = await toJpeg(el, {
            quality: 0.92,
            pixelRatio: 2,
            backgroundColor: '#ffffff',
            skipFonts: true,
          });
        }

        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('تعذّر قراءة صورة الصفحة المولّدة.'));
          img.src = dataUrl;
        });

        const imgHeightMm = (img.height * printableWidthMm) / img.width;

        // If section fits on a single page but not in remaining space, start a fresh page
        if (imgHeightMm <= printableHeightMm) {
          if (!isFirstPage && cursorY + imgHeightMm > pageHeightMm - marginMm) {
            pdf.addPage();
            cursorY = marginMm;
          }
          pdf.addImage(dataUrl, 'JPEG', marginMm, cursorY, printableWidthMm, imgHeightMm);
          cursorY += imgHeightMm + 4;
          isFirstPage = false;
        } else {
          // Tall section: start on a fresh page if needed and slice cleanly
          if (!isFirstPage && cursorY > marginMm + 5) {
            pdf.addPage();
            cursorY = marginMm;
          }
          let remainingHeightMm = imgHeightMm;
          let offsetY = 0;
          while (remainingHeightMm > 0) {
            pdf.addImage(
              dataUrl,
              'JPEG',
              marginMm,
              marginMm - offsetY,
              printableWidthMm,
              imgHeightMm
            );
            remainingHeightMm -= printableHeightMm;
            offsetY += printableHeightMm;
            isFirstPage = false;
            if (remainingHeightMm > 2) {
              pdf.addPage();
            }
          }
          cursorY = pageHeightMm; // Next section starts cleanly on a new page
        }
      }

      pdf.save(`تقرير-برنامج-السلامة-الرقمية-${config.academicYear}.pdf`);
      setStatusMessage({
        type: 'success',
        text: 'تم إنشاء وتنزيل ملف التقرير الرسمي بصيغة PDF بنجاح.',
      });
    } catch (err) {
      console.error('PDF export failed:', err);
      setStatusMessage({
        type: 'error',
        text: 'تعذّر إنشاء ملف PDF تلقائيًا في هذا المتصفح. يمكنك استخدام «فتح نسخة الطباعة في تبويب مستقل» للطباعة أو الحفظ كـ PDF.',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDirectPrint = () => {
    setStatusMessage(null);
    if (isInIframe) {
      // Attempt print, and inform user clearly in case preview iframe blocks print dialogs
      try {
        window.print();
      } catch {
        // Ignored when sandboxed
      }
      setStatusMessage({
        type: 'info',
        text: 'إذا لم تفتح نافذة الطباعة بسبب قيود نافذة المعاينة، اضغط «تحميل ملف PDF رسمي» أو «فتح في تبويب مستقل للطباعة».',
      });
      return;
    }

    onClose();
    setTimeout(() => {
      onBrowserPrint();
    }, 180);
  };

  const metricRows = [
    { label: 'عدد المبادرات المنفذة', value: config.metrics.initiativesCount },
    { label: 'عدد الأنشطة', value: config.metrics.activitiesCount },
    { label: 'عدد الطالبات المستفيدات فعليًا', value: config.metrics.beneficiariesCount },
    { label: 'عدد المشاركات الإلكترونية', value: config.metrics.digitalParticipationsCount },
    { label: 'عدد الشواهد الموثقة', value: config.metrics.evidencesCount },
  ];

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Printer className="w-5 h-5 text-[#047857]" />
            <div>
              <h3 id="print-modal-title" className="text-base sm:text-lg font-bold text-slate-900">
                طباعة التقرير الرسمي وحفظه بصيغة PDF
              </h3>
              <p className="text-xs text-slate-500">
                تنسيق رسمي متكامل بمقاس A4 جاهز للطباعة والرفع لإدارة المدرسة
              </p>
            </div>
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

        {/* Action Toolbar */}
        <div className="px-6 py-4 bg-[#F8FAF9] border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {exportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              <span>{exportingPdf ? 'جاري تجهيز ملف PDF...' : 'تحميل ملف PDF رسمي'}</span>
            </button>

            <button
              type="button"
              onClick={handleDirectPrint}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة مباشرة</span>
            </button>

            {isInIframe && (
              <a
                href={standalonePrintUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4" />
                <span>فتح في تبويب مستقل للطباعة</span>
              </a>
            )}
          </div>

          {statusMessage && (
            <div
              className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm flex items-center gap-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : statusMessage.type === 'error'
                    ? 'bg-rose-50 text-rose-900 border border-rose-200'
                    : 'bg-teal-50 text-teal-900 border border-teal-200'
              }`}
            >
              {statusMessage.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
              )}
              {statusMessage.type === 'info' && (
                <Download className="w-4 h-4 shrink-0 text-teal-700" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}
        </div>

        {/* Live Scrollable A4 Preview & Capture Source */}
        <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6">
          <div
            ref={reportContainerRef}
            dir="rtl"
            className="mx-auto bg-white shadow-sm border border-slate-200 w-full max-w-[794px] text-slate-900"
          >
            {/* SECTION 1: Official Cover Header, Identity, Vision, Mission, Objectives */}
            <div data-pdf-section className="p-7 bg-white border-b border-slate-200">
              {/* Official Masthead */}
              <div className="grid grid-cols-3 items-center gap-4 pb-5 border-b-2 border-[#047857]">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-12 rounded border border-dashed border-emerald-800/40 bg-[#F8FAF9] flex items-center justify-center p-1 text-center shrink-0">
                    {moeLogo?.dataUrl ? (
                      <img
                        src={moeLogo.dataUrl}
                        alt="شعار وزارة التعليم"
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <span className="text-[9px] text-slate-500 leading-tight">شعار وزارة التعليم</span>
                    )}
                  </div>
                  <div className="text-[11px] leading-snug">
                    <p className="font-bold text-slate-900">المملكة العربية السعودية</p>
                    <p className="text-slate-600">وزارة التعليم</p>
                    {config.educationRegion && (
                      <p className="text-[10px] text-slate-500">{config.educationRegion}</p>
                    )}
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-xs font-bold text-[#047857]">تقرير رسمي موثّق</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{config.schoolName}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    العام الدراسي {config.academicYear}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <div className="text-left text-[11px] leading-snug">
                    <p className="font-bold text-slate-900">{config.schoolName}</p>
                    <p className="text-slate-600">{config.coordinatorName}</p>
                  </div>
                  <div className="w-16 h-12 rounded border border-dashed border-teal-700/40 bg-[#F8FAF9] flex items-center justify-center p-1 text-center shrink-0">
                    {schoolLogo?.dataUrl ? (
                      <img
                        src={schoolLogo.dataUrl}
                        alt="شعار المدرسة"
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <span className="text-[9px] text-slate-500 leading-tight">شعار المدرسة</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Title & Slogan */}
              <div className="py-6 text-center border-b border-slate-200">
                <p className="text-xs font-semibold text-[#0D9488] mb-1">
                  «{config.programSlogan}»
                </p>
                <h1 className="text-2xl font-bold text-[#064E3B]">{config.programTitle}</h1>
                <p className="text-xs text-slate-600 mt-3 max-w-2xl mx-auto leading-relaxed">
                  {config.overview}
                </p>
              </div>

              {/* Official Metadata Strip */}
              <div className="grid grid-cols-4 gap-3 py-4 border-b border-slate-200 text-xs">
                <div>
                  <span className="block text-slate-500">المدرسة</span>
                  <strong className="text-slate-900">{config.schoolName}</strong>
                </div>
                <div>
                  <span className="block text-slate-500">العام الدراسي</span>
                  <strong className="text-slate-900 tabular-nums">{config.academicYear}</strong>
                </div>
                <div>
                  <span className="block text-slate-500">منفذة البرنامج</span>
                  <strong className="text-slate-900">{config.coordinatorName}</strong>
                </div>
                <div>
                  <span className="block text-slate-500">الفئة المستهدفة</span>
                  <strong className="text-slate-900">{config.targetAudience}</strong>
                </div>
              </div>

              {/* Vision, Mission, General Objectives */}
              <div className="grid grid-cols-2 gap-5 py-5 border-b border-slate-200 text-xs leading-relaxed">
                <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-4">
                  <h2 className="text-sm font-bold text-[#047857] mb-1.5">الرؤية</h2>
                  <p className="text-slate-700">{config.vision}</p>
                </div>
                <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-4">
                  <h2 className="text-sm font-bold text-[#0D9488] mb-1.5">الرسالة</h2>
                  <p className="text-slate-700">{config.mission}</p>
                </div>
              </div>

              <div className="pt-5">
                <h2 className="text-sm font-bold text-slate-900 mb-2.5">الأهداف العامة للبرنامج</h2>
                <ol className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-decimal list-inside">
                  {config.generalObjectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ol>
              </div>
            </div>

            {/* SECTION 2: Metrics */}
            <div data-pdf-section className="p-7 bg-white border-b border-slate-200">
              <h2 className="text-base font-bold text-[#064E3B] mb-1">مؤشرات الإنجاز</h2>
              <p className="text-[11px] text-slate-500 mb-4">
                أرقام فعلية مدخلة يدويًا من لوحة تحكم المسؤولة (بدون أرقام افتراضية)
              </p>
              <div className="grid grid-cols-5 gap-3">
                {metricRows.map((m, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-lg p-3 text-center bg-[#F8FAF9]"
                  >
                    <p className="text-xl font-bold text-[#064E3B] tabular-nums">
                      {m.value !== null && m.value !== undefined
                        ? m.value.toLocaleString('ar-SA')
                        : '—'}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-800 mt-1 leading-snug">
                      {m.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 3+: Each Track */}
            {tracks.map((track, idx) => {
              const trackEvs = evidences.filter((e) => e.trackId === track.id);
              return (
                <div
                  key={track.id}
                  data-pdf-section
                  className="p-7 bg-white border-b border-slate-200"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                    <div>
                      <p className="text-[11px] font-semibold text-[#0D9488]">
                        المسار {String(idx + 1).padStart(2, '0')}
                      </p>
                      <h2 className="text-lg font-bold text-[#064E3B]">{track.title}</h2>
                      {track.subtitle && (
                        <p className="text-xs text-slate-600">{track.subtitle}</p>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      الشواهد الموثقة: {trackEvs.length.toLocaleString('ar-SA')}
                    </p>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed mb-4">{track.description}</p>

                  <div className="grid grid-cols-2 gap-4 text-xs leading-relaxed">
                    {track.objectives.length > 0 && (
                      <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                        <h3 className="font-bold text-slate-900 mb-1.5">الأهداف</h3>
                        <ul className="space-y-1 text-slate-700 list-disc list-inside">
                          {track.objectives.map((o, i) => (
                            <li key={i}>{o}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {track.topics.length > 0 && (
                      <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                        <h3 className="font-bold text-slate-900 mb-1.5">الموضوعات التوعوية</h3>
                        <ul className="space-y-1 text-slate-700 list-disc list-inside">
                          {track.topics.map((t, i) => (
                            <li key={i}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {track.implementationMechanism && (
                      <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                        <h3 className="font-bold text-slate-900 mb-1.5">آلية التنفيذ</h3>
                        <p className="text-slate-700">{track.implementationMechanism}</p>
                      </div>
                    )}

                    {track.activities.length > 0 && (
                      <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                        <h3 className="font-bold text-slate-900 mb-1.5">الأنشطة</h3>
                        <ul className="space-y-1 text-slate-700 list-disc list-inside">
                          {track.activities.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {track.platformStations.length > 0 && (
                      <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                        <h3 className="font-bold text-slate-900 mb-1.5">المحطات التعليمية للمنصة</h3>
                        <ol className="space-y-1 text-slate-700 list-decimal list-inside">
                          {track.platformStations.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {track.participationMethod && (
                      <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                        <h3 className="font-bold text-slate-900 mb-1.5">طريقة مشاركة الطالبات</h3>
                        <p className="text-slate-700">{track.participationMethod}</p>
                        {track.platformUrl && (
                          <p dir="ltr" className="text-[10px] text-[#047857] mt-1.5 break-all">
                            {track.platformUrl}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {track.participationResultsSummary && (
                    <div className="mt-3 p-3.5 border border-slate-200 rounded-lg text-xs">
                      <h3 className="font-bold text-slate-900 mb-1">نتائج المشاركات الفعلية</h3>
                      <p className="text-slate-700 leading-relaxed">
                        {track.participationResultsSummary}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}

            {/* SECTION: Evidence Catalog */}
            <div data-pdf-section className="p-7 bg-white border-b border-slate-200">
              <h2 className="text-base font-bold text-[#064E3B] mb-3">
                فهرس الشواهد الإلكترونية الموثقة ({evidences.length.toLocaleString('ar-SA')})
              </h2>
              {evidences.length === 0 ? (
                <p className="text-xs text-slate-500 border border-dashed border-slate-300 rounded-lg p-4">
                  لا توجد شواهد مرفوعة حتى تاريخ طباعة هذا التقرير.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {evidences.map((ev) => (
                    <div
                      key={ev.id}
                      className="border border-slate-200 rounded-lg p-3 flex items-start gap-3"
                    >
                      {ev.mediaType === 'image' && ev.thumbnailDataUrl && (
                        <img
                          src={ev.thumbnailDataUrl}
                          alt={ev.title}
                          className="w-16 h-12 object-cover rounded shrink-0 border border-slate-200"
                        />
                      )}
                      <div className="min-w-0 text-xs">
                        <p className="font-bold text-slate-900">{ev.title}</p>
                        <p className="text-[10px] text-[#0D9488] mt-0.5 tabular-nums">
                          {trackTitleMap[ev.trackId] || 'عام للبرنامج'} · {MEDIA_LABELS[ev.mediaType]} ·{' '}
                          {ev.executionDate}
                        </p>
                        {ev.description && (
                          <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SECTION: Impact Measurement (Combined 3 Tracks) */}
            <div data-pdf-section className="p-7 bg-white border-b border-slate-200">
              <div className="border-b border-slate-200 pb-3 mb-4">
                <p className="text-[11px] font-semibold text-[#0D9488]">
                  التقويم الشامل للمسارات الثلاثة مجتمعة
                </p>
                <h2 className="text-base font-bold text-[#064E3B]">
                  قياس أثر برنامج السلامة الرقمية
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="border border-slate-200 rounded-lg p-3 bg-[#F8FAF9]">
                  <p className="text-[10px] text-slate-500">مستوى الوعي قبل البرنامج</p>
                  <p className="text-lg font-bold text-slate-800 tabular-nums mt-0.5">
                    {impact.beforeAwarenessPercent !== null &&
                    impact.beforeAwarenessPercent !== undefined
                      ? `${impact.beforeAwarenessPercent}%`
                      : '—'}
                  </p>
                  {impact.beforeAwarenessLevel && (
                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                      {impact.beforeAwarenessLevel}
                    </p>
                  )}
                </div>

                <div className="border border-slate-200 rounded-lg p-3 bg-[#F8FAF9]">
                  <p className="text-[10px] text-[#0D9488]">مستوى الوعي بعد البرنامج</p>
                  <p className="text-lg font-bold text-[#047857] tabular-nums mt-0.5">
                    {impact.afterAwarenessPercent !== null &&
                    impact.afterAwarenessPercent !== undefined
                      ? `${impact.afterAwarenessPercent}%`
                      : '—'}
                  </p>
                  {impact.afterAwarenessLevel && (
                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                      {impact.afterAwarenessLevel}
                    </p>
                  )}
                </div>

                <div className="border border-[#047857]/40 rounded-lg p-3 bg-white">
                  <p className="text-[10px] text-[#047857] font-semibold">نسبة التحسن</p>
                  <p className="text-lg font-bold text-[#064E3B] tabular-nums mt-0.5">
                    {impact.improvementPercent !== null && impact.improvementPercent !== undefined
                      ? `${impact.improvementPercent > 0 ? '+' : ''}${impact.improvementPercent}%`
                      : '—'}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-1">للمسارات الثلاثة مجتمعة</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs leading-relaxed mb-4">
                <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">نتائج قياس الأثر ونسبة التحسن</h3>
                  <p className="text-slate-700 whitespace-pre-line">
                    {impact.impactResultsSummary || 'لم تُدوّن نتائج قياس الأثر بعد.'}
                  </p>
                </div>
                <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">الأثر المتحقق فعليًا</h3>
                  <p className="text-slate-700 whitespace-pre-line">
                    {impact.actualImpact || 'لم يُدوّن الأثر المتحقق فعليًا بعد.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs leading-relaxed mb-4">
                <div className="border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">أبرز المهارات المكتسبة</h3>
                  {impact.acquiredSkills.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-slate-700">
                      {impact.acquiredSkills.map((skill, i) => (
                        <li key={i}>{skill}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">لم تُضف المهارات المكتسبة بعد.</p>
                  )}
                </div>

                <div className="border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">التوصيات</h3>
                  {impact.recommendations.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-slate-700">
                      {impact.recommendations.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">لم تُضف توصيات بعد.</p>
                  )}
                </div>
              </div>

              {impactEvidences.length > 0 && (
                <div className="border-t border-slate-200 pt-3">
                  <h3 className="text-xs font-bold text-slate-900 mb-2">
                    الشواهد والروابط المرفقة لقياس الأثر ({impactEvidences.length.toLocaleString('ar-SA')})
                  </h3>
                  <ul className="space-y-1 text-[11px] text-slate-700">
                    {impactEvidences.map((ev) => (
                      <li key={ev.id}>
                        • <strong>{ev.title}</strong> ({MEDIA_LABELS[ev.mediaType]} · {ev.executionDate})
                        {ev.externalUrl ? ` — ${ev.externalUrl}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* SECTION: Closing Report & Official Sign-Off with QR */}
            <div data-pdf-section className="p-7 bg-white">
              <h2 className="text-base font-bold text-[#064E3B] mb-4">التقرير الختامي والاعتماد</h2>

              <div className="grid grid-cols-2 gap-4 text-xs leading-relaxed mb-4">
                <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">الأثر التعليمي المتوقع</h3>
                  <p className="text-slate-700">
                    {config.closingReport.expectedImpact || 'لم يُدوّن بعد.'}
                  </p>
                </div>
                <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">الأثر المتحقق بحسب الشواهد</h3>
                  <p className="text-slate-700">
                    {config.closingReport.achievedImpact ||
                      'يُستكمل بناءً على الشواهد والنتائج الفعلية الموثقة.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs leading-relaxed mb-6">
                <div className="border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">أبرز الإنجازات الفعلية</h3>
                  {config.closingReport.keyAchievements.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-slate-700">
                      {config.closingReport.keyAchievements.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">لم تُسجل إنجازات فعلية بعد.</p>
                  )}
                </div>

                <div className="border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">التحديات</h3>
                  {config.closingReport.challenges.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-slate-700">
                      {config.closingReport.challenges.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">لم تُسجل تحديات بعد.</p>
                  )}
                </div>

                <div className="border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">التوصيات</h3>
                  {config.closingReport.recommendations.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-slate-700">
                      {config.closingReport.recommendations.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">لم تُضف توصيات بعد.</p>
                  )}
                </div>

                <div className="border border-slate-200 rounded-lg p-3.5">
                  <h3 className="font-bold text-slate-900 mb-1">فرص التطوير والتوسع</h3>
                  {config.closingReport.developmentOpportunities.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-slate-700">
                      {config.closingReport.developmentOpportunities.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">لم تُضف فرص تطوير بعد.</p>
                  )}
                </div>
              </div>

              {/* Official Sign-Off & QR */}
              <div className="pt-5 border-t-2 border-[#047857]/30 grid grid-cols-3 items-center gap-4 text-xs">
                <div>
                  <p className="text-slate-500">منفذة البرنامج</p>
                  <p className="font-bold text-slate-900 mt-1">{config.coordinatorName}</p>
                </div>
                <div>
                  <p className="text-slate-500">اعتماد إدارة المدرسة</p>
                  <p className="font-bold text-slate-900 mt-1">
                    {config.principalName || `مديرة ${config.schoolName}`}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-3">
                  <div className="text-left">
                    <p className="font-bold text-[#047857]">النسخة التفاعلية</p>
                    <p className="text-[10px] text-slate-500">امسح للوصول للشواهد</p>
                  </div>
                  <div className="p-1.5 border border-slate-200 rounded bg-white">
                    <QRCodeSVG
                      value={shareUrl}
                      size={64}
                      bgColor="#ffffff"
                      fgColor="#064E3B"
                      level="M"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
