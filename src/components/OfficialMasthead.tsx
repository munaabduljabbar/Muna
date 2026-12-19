import { Building2, Shield } from 'lucide-react';
import type { ProgramConfig, SiteAsset } from '../types/program';

interface OfficialMastheadProps {
  config: ProgramConfig;
  moeLogo: SiteAsset | null;
  schoolLogo: SiteAsset | null;
}

export function OfficialMasthead({ config, moeLogo, schoolLogo }: OfficialMastheadProps) {
  return (
    <div className="bg-white border-b border-slate-200/90">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-5">
          {/* Right Zone (RTL start): Ministry of Education Designated Official Logo Slot */}
          <div className="flex items-center justify-center md:justify-start gap-4">
            <div
              className="w-24 h-16 shrink-0 rounded-lg border border-dashed border-emerald-800/30 bg-[#F8FAF9] flex flex-col items-center justify-center p-2 text-center overflow-hidden"
              aria-label="مكان مخصص لشعار وزارة التعليم"
            >
              {moeLogo?.dataUrl ? (
                <img
                  src={moeLogo.dataUrl}
                  alt="شعار وزارة التعليم"
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <>
                  <Building2 className="w-4 h-4 text-emerald-800/50 mb-1" aria-hidden="true" />
                  <span className="text-[10px] leading-tight font-medium text-slate-500">
                    شعار وزارة التعليم
                  </span>
                </>
              )}
            </div>
            <div className="text-right leading-snug">
              <p className="text-xs font-semibold text-slate-900">المملكة العربية السعودية</p>
              <p className="text-xs text-slate-600">وزارة التعليم</p>
              {config.educationRegion && (
                <p className="text-[11px] text-slate-500">{config.educationRegion}</p>
              )}
            </div>
          </div>

          {/* Center Zone: Official Report Identity */}
          <div className="text-center border-y md:border-y-0 md:border-x border-slate-200/80 py-3 md:py-0 px-4">
            <p className="text-xs font-semibold text-[#047857]">تقرير إلكتروني رسمي</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">{config.schoolName}</p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              العام الدراسي {config.academicYear}
            </p>
          </div>

          {/* Left Zone (RTL end): School Designated Official Logo Slot */}
          <div className="flex items-center justify-center md:justify-end gap-4">
            <div className="text-left md:text-left leading-snug order-2 md:order-1">
              <p className="text-xs font-semibold text-slate-900">{config.schoolName}</p>
              <p className="text-[11px] text-slate-500">منفذة البرنامج: {config.coordinatorName}</p>
              {config.principalName && (
                <p className="text-[11px] text-slate-500">مديرة المدرسة: {config.principalName}</p>
              )}
            </div>
            <div
              className="w-24 h-16 shrink-0 rounded-lg border border-dashed border-teal-700/30 bg-[#F8FAF9] flex flex-col items-center justify-center p-2 text-center overflow-hidden order-1 md:order-2"
              aria-label="مكان مخصص لشعار المدرسة"
            >
              {schoolLogo?.dataUrl ? (
                <img
                  src={schoolLogo.dataUrl}
                  alt={`شعار ${config.schoolName}`}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <>
                  <Shield className="w-4 h-4 text-teal-700/50 mb-1" aria-hidden="true" />
                  <span className="text-[10px] leading-tight font-medium text-slate-500">
                    شعار المدرسة
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
