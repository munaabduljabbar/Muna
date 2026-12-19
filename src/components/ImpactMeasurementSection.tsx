import {
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  PlayCircle,
  TrendingUp,
} from 'lucide-react';
import {
  IMPACT_TRACK_ID,
  type EvidenceItem,
  type ImpactMeasurement,
  type ProgramTrack,
} from '../types/program';

interface ImpactMeasurementSectionProps {
  impact: ImpactMeasurement;
  tracks: ProgramTrack[];
  evidences: EvidenceItem[];
  onPreviewEvidence: (item: EvidenceItem) => void;
  onFilterLibraryToImpact: () => void;
}

const MEDIA_LABELS: Record<EvidenceItem['mediaType'], string> = {
  image: 'صورة موثقة',
  pdf: 'ملف PDF',
  video: 'رابط فيديو',
  link: 'رابط خارجي',
};

export function ImpactMeasurementSection({
  impact,
  tracks,
  evidences,
  onPreviewEvidence,
  onFilterLibraryToImpact,
}: ImpactMeasurementSectionProps) {
  const impactEvidences = evidences.filter((ev) => ev.trackId === IMPACT_TRACK_ID);

  const hasBeforePercent =
    impact.beforeAwarenessPercent !== null && impact.beforeAwarenessPercent !== undefined;
  const hasAfterPercent =
    impact.afterAwarenessPercent !== null && impact.afterAwarenessPercent !== undefined;
  const hasImprovementPercent =
    impact.improvementPercent !== null && impact.improvementPercent !== undefined;

  const trackNamesSummary = tracks.map((t) => t.title).join(' · ');

  return (
    <section
      id="impact-measurement"
      className="bg-white border-b border-slate-200/80 py-14 lg:py-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#0D9488] mb-2">
              التقويم الشامل للمسارات الثلاثة مجتمعة
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              قياس أثر برنامج السلامة الرقمية
            </h2>
            {trackNamesSummary && (
              <p className="mt-2 text-xs text-slate-500">
                يشمل المسارات: {trackNamesSummary}
              </p>
            )}
          </div>
          <p className="text-sm text-slate-600 max-w-lg leading-relaxed">
            توثيق نتائج قياس الأثر القبلي والبعدي لمسارات البرنامج مجتمعة، ورصد نسبة التحسن والمهارات المكتسبة والشواهد الداعمة وفق الإدخال اليدوي المعتمد.
          </p>
        </div>

        {/* 3-Card Quantitative Comparison Strip (Before / After / Improvement) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {/* Before Program */}
          <div className="bg-[#F8FAF9] border border-slate-200/90 rounded-xl p-6 print-avoid-break">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
              <span className="font-semibold text-slate-600">01 · القياس القبلي</span>
              <span>{hasBeforePercent ? 'معتمد' : 'بانتظار الإدخال'}</span>
            </div>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums text-slate-800">
              {hasBeforePercent ? `${impact.beforeAwarenessPercent}%` : '—'}
            </p>
            <p className="mt-2 text-sm font-bold text-slate-900">مستوى الوعي قبل البرنامج</p>
            {hasBeforePercent && (
              <div className="mt-4 w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-slate-500 rounded-full"
                  style={{ width: `${Math.min(100, Math.max(0, impact.beforeAwarenessPercent!))}%` }}
                />
              </div>
            )}
            <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {impact.beforeAwarenessLevel ||
                'لم يُسجل وصف مستوى الوعي قبل البرنامج بعد.'}
            </p>
          </div>

          {/* After Program */}
          <div className="bg-[#F8FAF9] border border-slate-200/90 rounded-xl p-6 print-avoid-break">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
              <span className="font-semibold text-[#0D9488]">02 · القياس البعدي</span>
              <span>{hasAfterPercent ? 'معتمد' : 'بانتظار الإدخال'}</span>
            </div>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums text-[#047857]">
              {hasAfterPercent ? `${impact.afterAwarenessPercent}%` : '—'}
            </p>
            <p className="mt-2 text-sm font-bold text-slate-900">مستوى الوعي بعد البرنامج</p>
            {hasAfterPercent && (
              <div className="mt-4 w-full h-2 bg-emerald-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#047857] rounded-full"
                  style={{ width: `${Math.min(100, Math.max(0, impact.afterAwarenessPercent!))}%` }}
                />
              </div>
            )}
            <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {impact.afterAwarenessLevel ||
                'لم يُسجل وصف مستوى الوعي بعد البرنامج بعد.'}
            </p>
          </div>

          {/* Improvement Rate */}
          <div className="bg-white border border-[#047857]/35 rounded-xl p-6 print-avoid-break">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
              <span className="font-semibold text-[#047857]">03 · نسبة التحسن</span>
              <TrendingUp className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            </div>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums text-[#064E3B]">
              {hasImprovementPercent
                ? `${impact.improvementPercent! > 0 ? '+' : ''}${impact.improvementPercent}%`
                : '—'}
            </p>
            <p className="mt-2 text-sm font-bold text-slate-900">
              نتائج قياس الأثر ونسبة التحسن
            </p>
            <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {hasImprovementPercent
                ? 'نسبة التحسن المسجلة بعد تطبيق المسارات الثلاثة مجتمعة.'
                : 'تُحسب وتُعتمد نسبة التحسن يدويًا من لوحة تحكم المسؤولة.'}
            </p>
          </div>
        </div>

        {/* Impact Results Summary & Actual Impact */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 print-avoid-break">
            <p className="text-xs font-semibold text-[#0D9488] mb-1.5">تحليل القياس</p>
            <h3 className="text-lg font-bold text-slate-900 mb-3">
              نتائج قياس الأثر ونسبة التحسن
            </h3>
            {impact.impactResultsSummary ? (
              <p className="text-sm sm:text-[15px] text-slate-700 leading-[1.85] whitespace-pre-line">
                {impact.impactResultsSummary}
              </p>
            ) : (
              <p className="text-sm text-slate-500 leading-[1.8]">
                لم تُدوّن نتائج قياس الأثر التفصيلية بعد. تُعبّأ يدويًا من لوحة تحكم المسؤولة بناءً على أدوات القياس المطبّقة.
              </p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 print-avoid-break">
            <p className="text-xs font-semibold text-[#047857] mb-1.5">المخرجات الميدانية</p>
            <h3 className="text-lg font-bold text-slate-900 mb-3">الأثر المتحقق فعليًا</h3>
            {impact.actualImpact ? (
              <p className="text-sm sm:text-[15px] text-slate-700 leading-[1.85] whitespace-pre-line">
                {impact.actualImpact}
              </p>
            ) : (
              <p className="text-sm text-slate-500 leading-[1.8]">
                لم يُدوّن الأثر المتحقق فعليًا بعد. يُوثّق هنا السلوك الرقمي والتحسّن الملموس لدى الطالبات بعد التنفيذ.
              </p>
            )}
          </div>
        </div>

        {/* Acquired Skills & Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-[#F8FAF9] border border-slate-200/90 rounded-xl p-6 print-avoid-break">
            <p className="text-xs font-semibold text-[#0D9488] mb-1.5">المكتسبات التربوية</p>
            <h3 className="text-lg font-bold text-slate-900 mb-4">أبرز المهارات المكتسبة</h3>
            {impact.acquiredSkills.length > 0 ? (
              <ul className="space-y-3 text-sm text-slate-700 leading-relaxed">
                {impact.acquiredSkills.map((skill, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="shrink-0 w-5 h-5 rounded bg-white border border-slate-200 text-[11px] font-bold text-[#047857] flex items-center justify-center tabular-nums mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500 leading-relaxed">
                لم تُضف المهارات المكتسبة بعد. تُسجّل أبرز مهارات السلامة الرقمية التي اكتسبتها الطالبات عبر لوحة التحكم.
              </p>
            )}
          </div>

          <div className="bg-[#F8FAF9] border border-slate-200/90 rounded-xl p-6 print-avoid-break">
            <p className="text-xs font-semibold text-[#047857] mb-1.5">المقترحات التطويرية</p>
            <h3 className="text-lg font-bold text-slate-900 mb-4">التوصيات</h3>
            {impact.recommendations.length > 0 ? (
              <ul className="space-y-3 text-sm text-slate-700 leading-relaxed">
                {impact.recommendations.map((rec, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="shrink-0 w-5 h-5 rounded bg-white border border-slate-200 text-[11px] font-bold text-[#0D9488] flex items-center justify-center tabular-nums mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500 leading-relaxed">
                لم تُضف توصيات قياس الأثر بعد. يمكن إدراج التوصيات المستخلصة من نتائج القياس عبر لوحة التحكم.
              </p>
            )}
          </div>
        </div>

        {/* Attached Evidences & Links for Impact Measurement */}
        <div className="bg-[#F8FAF9] border border-slate-200/90 rounded-xl p-6 sm:p-7 print-avoid-break">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <p className="text-xs font-semibold text-[#0D9488] mb-1">التوثيق المساند</p>
              <h3 className="text-lg font-bold text-slate-900">
                الشواهد والروابط المرفقة لقياس الأثر ({impactEvidences.length.toLocaleString('ar-SA')})
              </h3>
            </div>
            {impactEvidences.length > 0 && (
              <button
                type="button"
                onClick={onFilterLibraryToImpact}
                className="no-print text-xs font-semibold text-[#047857] hover:text-[#065F46] cursor-pointer"
              >
                استعراضها في مكتبة الشواهد
              </button>
            )}
          </div>

          {impactEvidences.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {impactEvidences.map((ev) => (
                <article
                  key={ev.id}
                  className="bg-white border border-slate-200 hover:border-[#047857]/60 rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onPreviewEvidence(ev)}
                      className="w-full block text-right cursor-pointer group"
                    >
                      {ev.mediaType === 'image' && ev.thumbnailDataUrl ? (
                        <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-100">
                          <img
                            src={ev.thumbnailDataUrl}
                            alt={ev.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                          />
                        </div>
                      ) : (
                        <div className="aspect-[16/10] bg-[#F1F6F4] border-b border-slate-100 flex flex-col items-center justify-center p-4 text-[#047857]">
                          {ev.mediaType === 'pdf' && <FileText className="w-7 h-7 mb-1.5" />}
                          {ev.mediaType === 'video' && <PlayCircle className="w-7 h-7 mb-1.5" />}
                          {ev.mediaType === 'link' && <Link2 className="w-7 h-7 mb-1.5" />}
                          {ev.mediaType === 'image' && <ImageIcon className="w-7 h-7 mb-1.5" />}
                          <span className="text-xs text-slate-600">{MEDIA_LABELS[ev.mediaType]}</span>
                        </div>
                      )}
                    </button>
                    <div className="p-4">
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {MEDIA_LABELS[ev.mediaType]} · {ev.executionDate}
                      </p>
                      <h4 className="text-sm font-bold text-slate-900 mt-1 line-clamp-2">
                        {ev.title}
                      </h4>
                      {ev.description && (
                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="no-print px-4 pb-4 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onPreviewEvidence(ev)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>فتح ومعاينة</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-dashed border-slate-300 rounded-lg p-5 text-sm text-slate-500">
              لم تُرفق شواهد أو روابط لقياس الأثر بعد (مثل نماذج الاستبانات القبلية والبعدية، رسوم النتائج، ملفات PDF، أو الروابط). تُعرض هنا فور إرفاقها من تبويب «قياس الأثر» في لوحة تحكم المسؤولة.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
