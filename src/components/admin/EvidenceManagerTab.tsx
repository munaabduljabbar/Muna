import { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  PlayCircle,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { deleteEvidence, saveEvidence } from '../../services/firestoreService';
import {
  IMPACT_TRACK_ID,
  SCHEMA_LIMITS,
  type EvidenceItem,
  type MediaType,
  type ProgramTrack,
} from '../../types/program';

interface EvidenceManagerTabProps {
  evidences: EvidenceItem[];
  tracks: ProgramTrack[];
  onRefreshEvidences: () => Promise<void>;
  onPreviewEvidence: (item: EvidenceItem) => void;
}

const MEDIA_OPTIONS: { id: MediaType; label: string }[] = [
  { id: 'image', label: 'صورة تنفيذ' },
  { id: 'pdf', label: 'ملف PDF' },
  { id: 'video', label: 'رابط فيديو' },
  { id: 'link', label: 'رابط خارجي' },
];

export function EvidenceManagerTab({
  evidences,
  tracks,
  onRefreshEvidences,
  onPreviewEvidence,
}: EvidenceManagerTabProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [editingItem, setEditingItem] = useState<EvidenceItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [trackId, setTrackId] = useState(tracks[0]?.id || 'protection-shield');
  const [mediaType, setMediaType] = useState<MediaType>('image');
  const [executionDate, setExecutionDate] = useState(today);
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingItem(null);
    setTitle('');
    setDescription('');
    setTrackId(tracks[0]?.id || 'protection-shield');
    setMediaType('image');
    setExecutionDate(today);
    setExternalUrl('');
    setSelectedFile(null);
    setUploadProgress(0);
  };

  const handleStartEdit = (item: EvidenceItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description);
    setTrackId(item.trackId);
    setMediaType(item.mediaType);
    setExecutionDate(item.executionDate || today);
    setExternalUrl(item.externalUrl || '');
    setSelectedFile(null);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'يرجى كتابة عنوان الشاهد.' });
      return;
    }

    if ((mediaType === 'video' || mediaType === 'link') && !externalUrl.trim()) {
      setFeedback({ type: 'error', text: 'يرجى إدخال الرابط الإلكتروني الصحيح.' });
      return;
    }

    if ((mediaType === 'video' || mediaType === 'link') && !/^https?:\/\//i.test(externalUrl.trim())) {
      setFeedback({ type: 'error', text: 'يجب أن يبدأ الرابط بـ https:// أو http://' });
      return;
    }

    if ((mediaType === 'image' || mediaType === 'pdf') && !selectedFile && !editingItem?.fileId) {
      setFeedback({
        type: 'error',
        text: mediaType === 'image' ? 'يرجى اختيار ملف صورة للرفع.' : 'يرجى اختيار ملف PDF للرفع.',
      });
      return;
    }

    if (selectedFile && selectedFile.size > SCHEMA_LIMITS.maxFileBytes) {
      setFeedback({
        type: 'error',
        text: 'حجم الملف يتجاوز 4 ميجابايت. يرجى اختيار ملف أصغر.',
      });
      return;
    }

    setSaving(true);
    setUploadProgress(5);
    try {
      await saveEvidence({
        id: editingItem?.id,
        title,
        description,
        trackId,
        mediaType,
        executionDate: executionDate || today,
        externalUrl,
        file: selectedFile,
        existingEvidence: editingItem,
        onProgress: setUploadProgress,
      });

      await onRefreshEvidences();
      setFeedback({
        type: 'success',
        text: editingItem
          ? 'تم تحديث بيانات الشاهد وحفظها في التخزين السحابي بنجاح.'
          : 'تم رفع الشاهد وحفظه في التخزين السحابي بنجاح.',
      });
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حفظ الشاهد. يرجى المحاولة مجددًا.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: EvidenceItem) => {
    setDeletingId(item.id);
    setFeedback(null);
    try {
      await deleteEvidence(item);
      await onRefreshEvidences();
      setConfirmDeleteId(null);
      if (editingItem?.id === item.id) {
        resetForm();
      }
      setFeedback({ type: 'success', text: 'تم حذف الشاهد وملفه المرفق من التخزين السحابي.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حذف الشاهد.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const trackNameMap: Record<string, string> = {
    general: 'عام للبرنامج',
    [IMPACT_TRACK_ID]: 'قياس أثر البرنامج',
  };
  for (const t of tracks) {
    trackNameMap[t.id] = t.title;
  }

  return (
    <div className="space-y-8">
      {/* Add / Edit Evidence Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {editingItem ? 'تعديل شاهد موثّق' : 'إضافة شاهد جديد إلى المكتبة السحابية'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              يُحفظ الشاهد مباشرة في قاعدة البيانات السحابية ويظهر فورًا في التقرير الإلكتروني.
            </p>
          </div>
          {editingItem && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              إلغاء التعديل
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`px-4 py-3 rounded-lg text-sm flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}
          >
            {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Media Type Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">نوع الشاهد</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MEDIA_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMediaType(opt.id);
                  setSelectedFile(null);
                }}
                className={`px-3 py-2.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                  mediaType === opt.id
                    ? 'bg-[#E6F4F1] border-[#047857] text-[#064E3B]'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              عنوان الشاهد <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.evidenceTitle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: ورشة توعوية عن حماية الخصوصية للصف الخامس"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                تصنيف المسار
              </label>
              <select
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
              >
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
                <option value={IMPACT_TRACK_ID}>قياس أثر البرنامج (المسارات الثلاثة)</option>
                <option value="general">عام للبرنامج</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                تاريخ التنفيذ
              </label>
              <input
                type="date"
                required
                value={executionDate}
                onChange={(e) => setExecutionDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857] tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* File Upload or External URL Input */}
        {mediaType === 'image' || mediaType === 'pdf' ? (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {mediaType === 'image'
                ? 'رفع صورة الشاهد (JPG / PNG / WebP — حتى 4 ميجابايت)'
                : 'رفع ملف PDF (حتى 4 ميجابايت)'}
            </label>
            <label className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border border-dashed border-slate-300 rounded-lg bg-[#F8FAF9] hover:border-[#047857] transition-colors cursor-pointer">
              <div className="flex items-center gap-3 text-sm text-slate-700">
                <Upload className="w-5 h-5 text-[#047857] shrink-0" />
                <span>
                  {selectedFile
                    ? `${selectedFile.name} (${(selectedFile.size / 1024).toFixed(0)} ك.ب)`
                    : editingItem?.fileName
                      ? `الملف الحالي: ${editingItem.fileName} (اضغط للاستبدال)`
                      : mediaType === 'image'
                        ? 'اضغط لاختيار صورة من جهازك'
                        : 'اضغط لاختيار ملف PDF من جهازك'}
                </span>
              </div>
              <input
                type="file"
                accept={mediaType === 'image' ? 'image/*' : 'application/pdf,.pdf'}
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <span className="px-3 py-1.5 text-xs font-semibold text-[#065F46] bg-[#E6F4F1] rounded-md shrink-0">
                استعراض الملفات
              </span>
            </label>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {mediaType === 'video'
                ? 'رابط الفيديو (YouTube أو Vimeo أو Google Drive أو رابط MP4 مباشر)'
                : 'الرابط الخارجي الموثّق'}
            </label>
            <input
              type="url"
              dir="ltr"
              required
              maxLength={SCHEMA_LIMITS.externalUrl}
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            وصف الشاهد وتفاصيل التنفيذ
          </label>
          <textarea
            rows={3}
            maxLength={SCHEMA_LIMITS.evidenceDescription}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="اذكر نبذة مختصرة عن النشاط الموثق والفئة المشاركة والهدف المحقق..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
          />
        </div>

        {saving && uploadProgress > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600 tabular-nums">
              <span>جاري الحفظ في التخزين السحابي...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#047857] transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{editingItem ? 'حفظ التعديلات' : 'رفع وحفظ الشاهد'}</span>
          </button>
        </div>
      </form>

      {/* Existing Evidences Table/List */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          الشواهد المحفوظة حاليًا ({evidences.length.toLocaleString('ar-SA')})
        </h3>

        {evidences.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
            لم يُضف أي شاهد بعد. استخدم النموذج أعلاه لإضافة أول شاهد موثق.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {evidences.map((item) => (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#F1F6F4] text-[#047857] flex items-center justify-center shrink-0 overflow-hidden">
                    {item.mediaType === 'image' && item.thumbnailDataUrl ? (
                      <img
                        src={item.thumbnailDataUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : item.mediaType === 'pdf' ? (
                      <FileText className="w-5 h-5" />
                    ) : item.mediaType === 'video' ? (
                      <PlayCircle className="w-5 h-5" />
                    ) : item.mediaType === 'link' ? (
                      <Link2 className="w-5 h-5" />
                    ) : (
                      <ImageIcon className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {trackNameMap[item.trackId] || 'عام'} · {item.executionDate}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPreviewEvidence(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>معاينة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>تعديل</span>
                  </button>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                      >
                        {deletingId === item.id ? 'جاري الحذف...' : 'تأكيد الحذف'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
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
