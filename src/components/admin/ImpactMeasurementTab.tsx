import { useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  PlayCircle,
  Plus,
  Printer,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteEvidence,
  saveEvidence,
  saveImpactMeasurement,
} from '../../services/firestoreService';
import {
  IMPACT_TRACK_ID,
  SCHEMA_LIMITS,
  type EvidenceItem,
  type ImpactMeasurement,
  type MediaType,
} from '../../types/program';

interface ImpactMeasurementTabProps {
  impact: ImpactMeasurement;
  evidences: EvidenceItem[];
  onRefreshAll: () => Promise<void>;
  onRefreshEvidences: () => Promise<void>;
  onPreviewEvidence: (item: EvidenceItem) => void;
  onOpenPrintModal: () => void;
  onExitAdminToImpact: () => void;
}

const MEDIA_OPTIONS: { id: MediaType; label: string }[] = [
  { id: 'image', label: 'صورة شاهد' },
  { id: 'pdf', label: 'ملف PDF' },
  { id: 'video', label: 'رابط فيديو' },
  { id: 'link', label: 'رابط خارجي' },
];

function linesToList(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function ImpactMeasurementTab({
  impact,
  evidences,
  onRefreshAll,
  onRefreshEvidences,
  onPreviewEvidence,
  onOpenPrintModal,
  onExitAdminToImpact,
}: ImpactMeasurementTabProps) {
  const today = new Date().toISOString().slice(0, 10);

  // Main Impact Form State
  const [beforePercent, setBeforePercent] = useState(
    impact.beforeAwarenessPercent === null ? '' : String(impact.beforeAwarenessPercent)
  );
  const [afterPercent, setAfterPercent] = useState(
    impact.afterAwarenessPercent === null ? '' : String(impact.afterAwarenessPercent)
  );
  const [beforeLevel, setBeforeLevel] = useState(impact.beforeAwarenessLevel);
  const [afterLevel, setAfterLevel] = useState(impact.afterAwarenessLevel);
  const [improvementPercent, setImprovementPercent] = useState(
    impact.improvementPercent === null ? '' : String(impact.improvementPercent)
  );
  const [impactResultsSummary, setImpactResultsSummary] = useState(impact.impactResultsSummary);
  const [actualImpact, setActualImpact] = useState(impact.actualImpact);
  const [acquiredSkillsText, setAcquiredSkillsText] = useState(
    (impact.acquiredSkills || []).join('\n')
  );
  const [recommendationsText, setRecommendationsText] = useState(
    (impact.recommendations || []).join('\n')
  );

  const [savingImpact, setSavingImpact] = useState(false);
  const [impactFeedback, setImpactFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Quick Evidence / Link Attachment State for Impact Measurement
  const [evTitle, setEvTitle] = useState('');
  const [evDescription, setEvDescription] = useState('');
  const [evMediaType, setEvMediaType] = useState<MediaType>('link');
  const [evDate, setEvDate] = useState(today);
  const [evUrl, setEvUrl] = useState('');
  const [evFile, setEvFile] = useState<File | null>(null);
  const [savingEvidence, setSavingEvidence] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [evFeedback, setEvFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const impactEvidences = evidences.filter((e) => e.trackId === IMPACT_TRACK_ID);

  const parseNullableNumber = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  };

  const handleAutoCalculateImprovement = () => {
    const b = parseNullableNumber(beforePercent);
    const a = parseNullableNumber(afterPercent);
    if (b === null || a === null) return;
    const diff = Math.round((a - b) * 10) / 10;
    setImprovementPercent(String(diff));
  };

  const handleSaveImpact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingImpact(true);
    setImpactFeedback(null);

    try {
      await saveImpactMeasurement({
        isPublic: true,
        beforeAwarenessPercent: parseNullableNumber(beforePercent),
        afterAwarenessPercent: parseNullableNumber(afterPercent),
        beforeAwarenessLevel: beforeLevel,
        afterAwarenessLevel: afterLevel,
        improvementPercent: parseNullableNumber(improvementPercent),
        impactResultsSummary,
        actualImpact,
        acquiredSkills: linesToList(acquiredSkillsText),
        recommendations: linesToList(recommendationsText),
      });
      await onRefreshAll();
      setImpactFeedback({
        type: 'success',
        text: 'تم حفظ بيانات قسم «قياس أثر برنامج السلامة الرقمية» في التخزين السحابي بنجاح.',
      });
    } catch (err) {
      setImpactFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حفظ بيانات قياس الأثر.',
      });
    } finally {
      setSavingImpact(false);
    }
  };

  const handleAttachEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    setEvFeedback(null);

    if (!evTitle.trim()) {
      setEvFeedback({ type: 'error', text: 'يرجى كتابة عنوان الشاهد أو الرابط.' });
      return;
    }

    if ((evMediaType === 'link' || evMediaType === 'video') && !/^https?:\/\//i.test(evUrl.trim())) {
      setEvFeedback({ type: 'error', text: 'يرجى إدخال رابط صحيح يبدأ بـ https:// أو http://' });
      return;
    }

    if ((evMediaType === 'image' || evMediaType === 'pdf') && !evFile) {
      setEvFeedback({ type: 'error', text: 'يرجى اختيار الملف المراد إرفاقه.' });
      return;
    }

    if (evFile && evFile.size > SCHEMA_LIMITS.maxFileBytes) {
      setEvFeedback({ type: 'error', text: 'حجم الملف يتجاوز 4 ميجابايت.' });
      return;
    }

    setSavingEvidence(true);
    setUploadProgress(10);
    try {
      await saveEvidence({
        title: evTitle,
        description: evDescription,
        trackId: IMPACT_TRACK_ID,
        mediaType: evMediaType,
        executionDate: evDate || today,
        externalUrl: evUrl,
        file: evFile,
        onProgress: setUploadProgress,
      });
      await onRefreshEvidences();
      setEvTitle('');
      setEvDescription('');
      setEvUrl('');
      setEvFile(null);
      setUploadProgress(0);
      setEvFeedback({
        type: 'success',
        text: 'تم إرفاق الشاهد وحفظه في قسم قياس الأثر بنجاح.',
      });
    } catch (err) {
      setEvFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر إرفاق الشاهد.',
      });
    } finally {
      setSavingEvidence(false);
    }
  };

  const handleDeleteImpactEvidence = async (item: EvidenceItem) => {
    setDeletingId(item.id);
    setEvFeedback(null);
    try {
      await deleteEvidence(item);
      await onRefreshEvidences();
      setConfirmDeleteId(null);
      setEvFeedback({ type: 'success', text: 'تم حذف الشاهد بنجاح.' });
    } catch (err) {
      setEvFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حذف الشاهد.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Main Impact Form */}
      <form
        onSubmit={handleSaveImpact}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              قياس أثر برنامج السلامة الرقمية (المسارات الثلاثة مجتمعة)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              تُعبّأ جميع الحقول يدويًا وتُحفظ سحابيًا لتظهر مباشرة في التقرير الإلكتروني ونسخة الطباعة PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExitAdminToImpact}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>معاينة القسم</span>
            </button>
            <button
              type="button"
              onClick={onOpenPrintModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / PDF</span>
            </button>
          </div>
        </div>

        {impactFeedback && (
          <div
            className={`px-4 py-3 rounded-lg text-sm flex items-center gap-2 ${
              impactFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}
          >
            {impactFeedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{impactFeedback.text}</span>
          </div>
        )}

        {/* Quantitative Pre / Post / Improvement */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              نسبة الوعي قبل البرنامج (%) — اختياري
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={100}
              value={beforePercent}
              onChange={(e) => setBeforePercent(e.target.value)}
              placeholder="مثال: 45"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              نسبة الوعي بعد البرنامج (%) — اختياري
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={100}
              value={afterPercent}
              onChange={(e) => setAfterPercent(e.target.value)}
              placeholder="مثال: 92"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]/30"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">نسبة التحسن (%)</label>
              {beforePercent.trim() !== '' && afterPercent.trim() !== '' && (
                <button
                  type="button"
                  onClick={handleAutoCalculateImprovement}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#047857] hover:underline cursor-pointer"
                >
                  <Calculator className="w-3 h-3" />
                  <span>حساب الفرق</span>
                </button>
              )}
            </div>
            <input
              type="number"
              step="0.1"
              min={-100}
              max={1000}
              value={improvementPercent}
              onChange={(e) => setImprovementPercent(e.target.value)}
              placeholder="تُدخل يدويًا"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]/30"
            />
          </div>
        </div>

        {/* Descriptive Pre & Post Awareness Levels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              وصف مستوى الوعي قبل البرنامج
            </label>
            <textarea
              rows={3}
              maxLength={SCHEMA_LIMITS.awarenessLevel}
              value={beforeLevel}
              onChange={(e) => setBeforeLevel(e.target.value)}
              placeholder="صف مستوى وعي الطالبات قبل تطبيق مسارات البرنامج..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              وصف مستوى الوعي بعد البرنامج
            </label>
            <textarea
              rows={3}
              maxLength={SCHEMA_LIMITS.awarenessLevel}
              value={afterLevel}
              onChange={(e) => setAfterLevel(e.target.value)}
              placeholder="صف مستوى وعي الطالبات بعد تطبيق مسارات البرنامج الثلاثة..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {/* Impact Results Summary & Actual Impact */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              نتائج قياس الأثر ونسبة التحسن (تفصيل النتائج)
            </label>
            <textarea
              rows={4}
              maxLength={SCHEMA_LIMITS.impactText}
              value={impactResultsSummary}
              onChange={(e) => setImpactResultsSummary(e.target.value)}
              placeholder="دوّن خلاصة نتائج الاستبانات أو الاختبارات القبلية والبعدية ومؤشرات التحسن..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              الأثر المتحقق فعليًا
            </label>
            <textarea
              rows={4}
              maxLength={SCHEMA_LIMITS.impactText}
              value={actualImpact}
              onChange={(e) => setActualImpact(e.target.value)}
              placeholder="اذكر الأثر التربوي والسلوكي الفعلي المرصود لدى الطالبات في البيئة المدرسية والرقمية..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {/* Acquired Skills & Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              أبرز المهارات المكتسبة (سطر لكل مهارة)
            </label>
            <textarea
              rows={4}
              value={acquiredSkillsText}
              onChange={(e) => setAcquiredSkillsText(e.target.value)}
              placeholder="اكتب كل مهارة في سطر مستقل..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              التوصيات (سطر لكل توصية)
            </label>
            <textarea
              rows={4}
              value={recommendationsText}
              onChange={(e) => setRecommendationsText(e.target.value)}
              placeholder="اكتب كل توصية في سطر مستقل..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={savingImpact}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {savingImpact ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>حفظ بيانات قياس الأثر</span>
          </button>
        </div>
      </form>

      {/* Attach Evidences & Links Specifically to Impact Measurement */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="pb-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            إرفاق الشواهد والروابط لقسم قياس الأثر ({impactEvidences.length.toLocaleString('ar-SA')})
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            يمكنك رفع صور نتائج القياس أو ملفات PDF أو إضافة روابط الاستبانات والتقارير لتظهر مباشرة داخل قسم قياس الأثر وفي مكتبة الشواهد.
          </p>
        </div>

        {evFeedback && (
          <div
            className={`px-4 py-3 rounded-lg text-sm flex items-center gap-2 ${
              evFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}
          >
            {evFeedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{evFeedback.text}</span>
          </div>
        )}

        <form onSubmit={handleAttachEvidence} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MEDIA_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setEvMediaType(opt.id);
                  setEvFile(null);
                }}
                className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                  evMediaType === opt.id
                    ? 'bg-[#E6F4F1] border-[#047857] text-[#064E3B]'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                عنوان الشاهد أو الرابط
              </label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.evidenceTitle}
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="مثال: نتائج الاستبانة القبلية والبعدية للطالبات"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">التاريخ</label>
              <input
                type="date"
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
          </div>

          {evMediaType === 'image' || evMediaType === 'pdf' ? (
            <label className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border border-dashed border-slate-300 rounded-lg bg-[#F8FAF9] hover:border-[#047857] transition-colors cursor-pointer">
              <div className="flex items-center gap-3 text-sm text-slate-700">
                <Upload className="w-5 h-5 text-[#047857] shrink-0" />
                <span>
                  {evFile
                    ? `${evFile.name} (${(evFile.size / 1024).toFixed(0)} ك.ب)`
                    : evMediaType === 'image'
                      ? 'اضغط لاختيار صورة (حتى 4 ميجابايت)'
                      : 'اضغط لاختيار ملف PDF (حتى 4 ميجابايت)'}
                </span>
              </div>
              <input
                type="file"
                accept={evMediaType === 'image' ? 'image/*' : 'application/pdf,.pdf'}
                onChange={(e) => setEvFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <span className="px-3 py-1.5 text-xs font-semibold text-[#065F46] bg-[#E6F4F1] rounded-md shrink-0">
                استعراض
              </span>
            </label>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                الرابط الإلكتروني
              </label>
              <input
                type="url"
                dir="ltr"
                required
                maxLength={SCHEMA_LIMITS.externalUrl}
                value={evUrl}
                onChange={(e) => setEvUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              وصف مختصر (اختياري)
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.evidenceDescription}
              value={evDescription}
              onChange={(e) => setEvDescription(e.target.value)}
              placeholder="ملاحظة مختصرة حول هذا الشاهد..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          {savingEvidence && uploadProgress > 0 && (
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#047857] transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={savingEvidence}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {savingEvidence ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>إرفاق الشاهد لقسم قياس الأثر</span>
          </button>
        </form>

        {/* Attached Impact Evidences List */}
        {impactEvidences.length > 0 && (
          <div className="pt-4 border-t border-slate-100 divide-y divide-slate-100">
            {impactEvidences.map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#F1F6F4] text-[#047857] flex items-center justify-center shrink-0 overflow-hidden">
                    {item.mediaType === 'image' && item.thumbnailDataUrl ? (
                      <img
                        src={item.thumbnailDataUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : item.mediaType === 'pdf' ? (
                      <FileText className="w-4 h-4" />
                    ) : item.mediaType === 'video' ? (
                      <PlayCircle className="w-4 h-4" />
                    ) : item.mediaType === 'link' ? (
                      <Link2 className="w-4 h-4" />
                    ) : (
                      <ImageIcon className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 tabular-nums">{item.executionDate}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPreviewEvidence(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>معاينة</span>
                  </button>
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDeleteImpactEvidence(item)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                      >
                        {deletingId === item.id ? 'جاري الحذف...' : 'تأكيد'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs text-slate-600 cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
