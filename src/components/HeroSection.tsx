import { useState } from 'react';
import { ArrowDownLeft, QrCode, ShieldCheck } from 'lucide-react';
import { ASSET_IMAGES } from '../data/defaultProgramData';
import type { ProgramConfig } from '../types/program';

interface HeroSectionProps {
  config: ProgramConfig;
  onOpenShare: () => void;
}

export function HeroSection({ config, onOpenShare }: HeroSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section id="overview" className="bg-white border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        {/* Top 2-Column Editorial Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Primary Text Column */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#0D9488] mb-4">
                <span>{config.schoolName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">العام الدراسي {config.academicYear}</span>
                <span aria-hidden="true">·</span>
                <span>{config.programSlogan}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-slate-900 leading-[1.3] tracking-tight max-w-2xl">
                {config.programTitle}
              </h1>

              <p className="mt-4 text-base sm:text-lg font-medium text-[#047857]">
                «{config.programSlogan}»
              </p>

              <p className="mt-5 text-base text-slate-600 leading-[1.8] max-w-prose">
                {config.overview}
              </p>
            </div>

            {/* Official Program Metadata Grid */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-y-4 gap-x-6 text-sm">
                <div>
                  <dt className="text-xs text-slate-500 mb-1">المدرسة</dt>
                  <dd className="font-semibold text-slate-900">{config.schoolName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 mb-1">العام الدراسي</dt>
                  <dd className="font-semibold text-slate-900 tabular-nums">{config.academicYear}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 mb-1">منفذة البرنامج</dt>
                  <dd className="font-semibold text-slate-900">{config.coordinatorName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 mb-1">الفئة المستهدفة</dt>
                  <dd className="font-semibold text-slate-900">{config.targetAudience}</dd>
                </div>
              </dl>

              {/* Primary CTA + Secondary Share Link */}
              <div className="no-print mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="#tracks"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>استعراض مسارات البرنامج</span>
                  <ArrowDownLeft className="w-4 h-4" />
                </a>

                <button
                  type="button"
                  onClick={onOpenShare}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>مشاركة الرابط ورمز QR</span>
                </button>
              </div>
            </div>
          </div>

          {/* Editorial Architectural Illustration Column */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="relative w-full h-full min-h-[260px] lg:min-h-0 rounded-xl overflow-hidden border border-slate-200 bg-[#F8FAF9]">
              {!heroImgFailed ? (
                <img
                  src={ASSET_IMAGES.hero}
                  alt="رسم توضيحي رمزي لبرنامج السلامة الرقمية — درع حماية رقمي باللون الأخضر الزمردي والتركواز"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex flex-col items-center justify-center p-8 text-center">
                  <ShieldCheck className="w-16 h-16 text-[#047857] mb-3" />
                  <p className="text-base font-bold text-[#064E3B]">{config.programSlogan}</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent px-5 py-4 text-white">
                <p className="text-xs font-medium text-emerald-200">الهوية التوعوية للبرنامج</p>
                <p className="text-sm font-semibold mt-0.5">{config.programSlogan}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Vision, Mission & General Objectives — Clean Institutional Editorial Grid */}
        <div className="mt-14 pt-12 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Vision & Mission Column */}
          <div className="lg:col-span-5 space-y-8">
            <div className="print-avoid-break">
              <p className="text-xs font-semibold text-[#0D9488] mb-2">01 · الرؤية</p>
              <h2 className="text-xl font-bold text-slate-900 mb-3">رؤية البرنامج</h2>
              <p className="text-sm sm:text-base text-slate-600 leading-[1.85]">{config.vision}</p>
            </div>

            <div className="pt-6 border-t border-slate-200/80 print-avoid-break">
              <p className="text-xs font-semibold text-[#0D9488] mb-2">02 · الرسالة</p>
              <h2 className="text-xl font-bold text-slate-900 mb-3">رسالة البرنامج</h2>
              <p className="text-sm sm:text-base text-slate-600 leading-[1.85]">{config.mission}</p>
            </div>
          </div>

          {/* General Objectives Column */}
          <div className="lg:col-span-7 bg-[#F8FAF9] border border-slate-200/90 rounded-xl p-6 sm:p-8 print-avoid-break">
            <p className="text-xs font-semibold text-[#047857] mb-2">03 · الأهداف العامة</p>
            <h2 className="text-xl font-bold text-slate-900 mb-5">الأهداف العامة للبرنامج</h2>

            {config.generalObjectives.length > 0 ? (
              <ol className="space-y-4">
                {config.generalObjectives.map((objective, idx) => (
                  <li
                    key={`${idx}-${objective.slice(0, 16)}`}
                    className="flex items-start gap-4 text-sm sm:text-[15px] text-slate-700 leading-relaxed"
                  >
                    <span className="shrink-0 w-7 h-7 rounded-md bg-white border border-slate-200 text-xs font-bold text-[#047857] flex items-center justify-center tabular-nums mt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{objective}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-slate-500">لم تُضف أهداف عامة بعد.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
