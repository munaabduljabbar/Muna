import type { ProgramMetrics } from '../types/program';

interface MetricsSectionProps {
  metrics: ProgramMetrics;
  liveEvidenceCount: number;
}

interface MetricCardDef {
  key: keyof ProgramMetrics;
  index: string;
  label: string;
  unit: string;
  subNote?: string;
}

export function MetricsSection({ metrics, liveEvidenceCount }: MetricsSectionProps) {
  const items: MetricCardDef[] = [
    {
      key: 'initiativesCount',
      index: '01',
      label: 'عدد المبادرات المنفذة',
      unit: 'مبادرة',
    },
    {
      key: 'activitiesCount',
      index: '02',
      label: 'عدد الأنشطة',
      unit: 'نشاط',
    },
    {
      key: 'beneficiariesCount',
      index: '03',
      label: 'عدد الطالبات المستفيدات فعليًا',
      unit: 'طالبة',
    },
    {
      key: 'digitalParticipationsCount',
      index: '04',
      label: 'عدد المشاركات الإلكترونية',
      unit: 'مشاركة',
    },
    {
      key: 'evidencesCount',
      index: '05',
      label: 'عدد الشواهد الموثقة',
      unit: 'شاهد',
      subNote: `المرفوع حاليًا في المكتبة: ${liveEvidenceCount.toLocaleString('ar-SA')}`,
    },
  ];

  const hasAnyEnteredMetric = Object.values(metrics).some((val) => val !== null);

  return (
    <section id="metrics" className="bg-[#F8FAF9] border-b border-slate-200/80 py-14 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
          <div>
            <p className="text-xs font-semibold text-[#0D9488] mb-2">مؤشرات الإنجاز والأداء الفعلي</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">مؤشرات الإنجاز</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md leading-relaxed">
            تُحدّث الأرقام يدويًا عبر لوحة تحكم المسؤولة وفق البيانات الفعلية المعتمدة دون أي أرقام افتراضية.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {items.map((item) => {
            const value = metrics[item.key];
            const isRecorded = value !== null && value !== undefined;

            return (
              <div
                key={item.key}
                className="bg-white border border-slate-200/90 rounded-xl p-5 flex flex-col justify-between print-avoid-break"
              >
                <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
                  <span className="tabular-nums font-medium">{item.index}</span>
                  <span>{isRecorded ? 'معتمد' : 'بانتظار الإدخال'}</span>
                </div>

                <div>
                  <p className="text-3xl sm:text-4xl font-bold tabular-nums text-[#064E3B] tracking-tight">
                    {isRecorded ? value.toLocaleString('ar-SA') : '—'}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-900 leading-snug">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {isRecorded ? item.unit : 'لم يُسجل رقم فعلي بعد'}
                  </p>
                  {item.subNote && (
                    <p className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-[#0D9488] tabular-nums">
                      {item.subNote}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {!hasAnyEnteredMetric && (
          <p className="mt-5 text-xs text-slate-500 text-center sm:text-right">
            ملاحظة رسمية: لم تُسجل إحصائيات رقمية بعد؛ تظهر القيم الفعلية فور اعتمادها وإدخالها من قِبل منفذة البرنامج.
          </p>
        )}
      </div>
    </section>
  );
}
