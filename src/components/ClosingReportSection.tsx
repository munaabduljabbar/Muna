import { QRCodeSVG } from 'qrcode.react';
import type { ProgramConfig } from '../types/program';

interface ClosingReportSectionProps {
  config: ProgramConfig;
  evidenceCount: number;
  shareUrl: string;
}

function ReportListBlock({
  index,
  title,
  items,
  emptyHint,
}: {
  index: string;
  title: string;
  items: string[];
  emptyHint: string;
}) {
  return (
    <div className="bg-[#F8FAF9] border border-slate-200/90 rounded-xl p-6 print-avoid-break">
      <p className="text-xs font-semibold text-[#0D9488] tabular-nums mb-1.5">{index}</p>
      <h3 className="text-lg font-bold text-slate-900 mb-4">{title}</h3>
      {items.length > 0 ? (
        <ul className="space-y-3 text-sm text-slate-700 leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span className="shrink-0 w-5 h-5 rounded bg-white border border-slate-200 text-[11px] font-bold text-[#047857] flex items-center justify-center tabular-nums mt-0.5">
                {idx + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500 leading-relaxed">{emptyHint}</p>
      )}
    </div>
  );
}

export function ClosingReportSection({
  config,
  evidenceCount,
  shareUrl,
}: ClosingReportSectionProps) {
  const { closingReport } = config;

  return (
    <section
      id="closing-report"
      className="bg-white border-b border-slate-200/80 py-14 lg:py-20 print-break-before"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#0D9488] mb-2">الخلاصة والتقويم الختامي</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">التقرير الختامي</h2>
          </div>
          <p className="text-sm text-slate-600 max-w-lg leading-relaxed">
            ملخص رسمي لأبرز الإنجازات الموثقة، والأثر التعليمي المتوقع والمتحقق بحسب الشواهد، والتحديات المرصودة والتوصيات التطويرية للعام الدراسي {config.academicYear}.
          </p>
        </div>

        {/* Educational Impact Comparison (Expected vs Achieved based on Evidences) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 print-avoid-break">
            <p className="text-xs font-semibold text-[#0D9488] mb-1.5">الأثر التعليمي المتوقع</p>
            <h3 className="text-lg font-bold text-slate-900 mb-3">
              الأثر التربوي المستهدف من البرنامج
            </h3>
            <p className="text-sm sm:text-[15px] text-slate-700 leading-[1.85]">
              {closingReport.expectedImpact || 'لم يُدوّن وصف للأثر التعليمي المتوقع بعد.'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 print-avoid-break">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <p className="text-xs font-semibold text-[#047857]">الأثر المتحقق بحسب الشواهد</p>
              <span className="text-xs text-slate-500 tabular-nums">
                عدد الشواهد الموثقة: {evidenceCount.toLocaleString('ar-SA')}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-3">
              الأثر الفعلي المرصود في الميدان
            </h3>
            {closingReport.achievedImpact ? (
              <p className="text-sm sm:text-[15px] text-slate-700 leading-[1.85] whitespace-pre-line">
                {closingReport.achievedImpact}
              </p>
            ) : (
              <p className="text-sm text-slate-500 leading-[1.8]">
                يُستكمل هذا الجزء من لوحة تحكم المسؤولة بناءً على نتائج التقييم الفعلي والشواهد الموثقة في المكتبة الإلكترونية دون افتراض نتائج مسبقة.
              </p>
            )}
          </div>
        </div>

        {/* 4 Closing Report Blocks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ReportListBlock
            index="01 · الإنجازات"
            title="أبرز الإنجازات الفعلية"
            items={closingReport.keyAchievements}
            emptyHint="لم تُسجل إنجازات فعلية بعد. تُضاف الإنجازات المعتمدة من لوحة تحكم المسؤولة فور توثيقها."
          />
          <ReportListBlock
            index="02 · التحديات"
            title="التحديات المرصودة أثناء التنفيذ"
            items={closingReport.challenges}
            emptyHint="لم تُسجل تحديات بعد. يمكن للمسؤولة توثيق أبرز التحديات وسبل معالجتها من لوحة التحكم."
          />
          <ReportListBlock
            index="03 · التوصيات"
            title="التوصيات التربوية والإدارية"
            items={closingReport.recommendations}
            emptyHint="لم تُضف توصيات بعد. تُحرّر التوصيات الموجهة لإدارة المدرسة والأسرة عبر لوحة تحكم المسؤولة."
          />
          <ReportListBlock
            index="04 · الاستدامة"
            title="فرص التطوير والتوسع المستقبلي"
            items={closingReport.developmentOpportunities}
            emptyHint="لم تُضف فرص تطوير بعد. يمكن توثيق مقترحات التوسع والاستدامة للعام القادم عبر لوحة التحكم."
          />
        </div>

        {/* Official Sign-Off & Scannable Verification Block (Great for Print/PDF) */}
        <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-6 items-center print-avoid-break">
          <div>
            <p className="text-xs text-slate-500 mb-1">إعداد وتنفيذ البرنامج</p>
            <p className="text-base font-bold text-slate-900">{config.coordinatorName}</p>
            <p className="text-xs text-slate-500 mt-1">{config.schoolName}</p>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">يُرفع لإدارة المدرسة</p>
            <p className="text-base font-bold text-slate-900">
              {config.principalName || 'مديرة المدرسة الابتدائية 396 بالرياض'}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              العام الدراسي {config.academicYear}
            </p>
          </div>

          <div className="flex items-center md:justify-end gap-4">
            <div className="text-right">
              <p className="text-xs font-semibold text-[#047857]">النسخة الإلكترونية التفاعلية</p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                امسح الرمز لفتح الموقع واستعراض الشواهد المرفقة
              </p>
            </div>
            <div className="p-2 bg-white border border-slate-200 rounded-lg shrink-0">
              <QRCodeSVG
                value={shareUrl}
                size={72}
                bgColor="#ffffff"
                fgColor="#064E3B"
                level="M"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
