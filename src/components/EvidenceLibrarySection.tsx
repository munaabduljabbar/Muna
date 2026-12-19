import { useMemo, useState } from 'react';
import {
  Eye,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  PlayCircle,
  Search,
} from 'lucide-react';
import {
  IMPACT_TRACK_ID,
  type EvidenceItem,
  type MediaType,
  type ProgramTrack,
} from '../types/program';

interface EvidenceLibrarySectionProps {
  evidences: EvidenceItem[];
  tracks: ProgramTrack[];
  selectedTrackFilter: string;
  onSelectTrackFilter: (trackId: string) => void;
  onPreviewEvidence: (item: EvidenceItem) => void;
}

const MEDIA_FILTERS: { id: 'all' | MediaType; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'image', label: 'صور' },
  { id: 'pdf', label: 'ملفات PDF' },
  { id: 'video', label: 'فيديو' },
  { id: 'link', label: 'روابط' },
];

const MEDIA_LABELS: Record<MediaType, string> = {
  image: 'صورة موثقة',
  pdf: 'ملف PDF',
  video: 'رابط فيديو',
  link: 'رابط خارجي',
};

export function EvidenceLibrarySection({
  evidences,
  tracks,
  selectedTrackFilter,
  onSelectTrackFilter,
  onPreviewEvidence,
}: EvidenceLibrarySectionProps) {
  const [mediaFilter, setMediaFilter] = useState<'all' | MediaType>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const trackTitleMap = useMemo(() => {
    const map: Record<string, string> = {
      general: 'عام للبرنامج',
      [IMPACT_TRACK_ID]: 'قياس أثر البرنامج',
    };
    for (const t of tracks) {
      map[t.id] = t.title;
    }
    return map;
  }, [tracks]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return evidences.filter((item) => {
      if (selectedTrackFilter !== 'all' && item.trackId !== selectedTrackFilter) return false;
      if (mediaFilter !== 'all' && item.mediaType !== mediaFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${item.executionDate}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evidences, selectedTrackFilter, mediaFilter, searchTerm]);

  return (
    <section
      id="evidence-library"
      className="bg-[#F8FAF9] border-b border-slate-200/80 py-14 lg:py-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#0D9488] mb-2">التوثيق والأرشفة السحابية</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              مكتبة الشواهد الإلكترونية
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md leading-relaxed">
            أرشيف تفاعلي موثّق للصور وملفات PDF ومقاطع الفيديو والروابط الداعمة لتنفيذ مسارات البرنامج، محفوظة سحابيًا وقابلة للمعاينة المباشرة.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="no-print bg-white border border-slate-200/90 rounded-xl p-4 mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Track Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onSelectTrackFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedTrackFilter === 'all'
                    ? 'bg-white text-[#064E3B] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                جميع المسارات ({evidences.length.toLocaleString('ar-SA')})
              </button>
              {tracks.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrackFilter(track.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    selectedTrackFilter === track.id
                      ? 'bg-white text-[#064E3B] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {track.title}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onSelectTrackFilter(IMPACT_TRACK_ID)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedTrackFilter === IMPACT_TRACK_ID
                    ? 'bg-white text-[#064E3B] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                قياس الأثر
              </button>
              <button
                type="button"
                onClick={() => onSelectTrackFilter('general')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedTrackFilter === 'general'
                    ? 'bg-white text-[#064E3B] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                عام للبرنامج
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث في عنوان أو وصف الشاهد..."
                className="w-full pr-9 pl-3 py-2 text-sm bg-[#F8FAF9] border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
              />
            </div>
          </div>

          {/* Media Type Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {MEDIA_FILTERS.map((mf) => (
                <button
                  key={mf.id}
                  type="button"
                  onClick={() => setMediaFilter(mf.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mediaFilter === mf.id
                      ? 'bg-[#E6F4F1] text-[#065F46]'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {mf.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              النتائج المعروضة: {filtered.length.toLocaleString('ar-SA')} من{' '}
              {evidences.length.toLocaleString('ar-SA')}
            </p>
          </div>
        </div>

        {/* Evidence Grid or Honest Empty State */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200/90 hover:border-[#047857]/50 rounded-xl overflow-hidden flex flex-col justify-between transition-colors print-avoid-break"
              >
                <div>
                  {/* Media Thumbnail / Type Preview */}
                  <button
                    type="button"
                    onClick={() => onPreviewEvidence(item)}
                    className="w-full block text-right cursor-pointer group"
                    aria-label={`معاينة الشاهد: ${item.title}`}
                  >
                    {item.mediaType === 'image' && item.thumbnailDataUrl ? (
                      <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                        <img
                          src={item.thumbnailDataUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[16/10] w-full bg-[#F1F6F4] border-b border-slate-100 flex flex-col items-center justify-center p-6 text-center">
                        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200/80 text-[#047857] flex items-center justify-center mb-2.5">
                          {item.mediaType === 'pdf' && <FileText className="w-6 h-6" />}
                          {item.mediaType === 'video' && <PlayCircle className="w-6 h-6" />}
                          {item.mediaType === 'link' && <Link2 className="w-6 h-6" />}
                          {item.mediaType === 'image' && <ImageIcon className="w-6 h-6" />}
                        </div>
                        <span className="text-xs font-medium text-slate-600">
                          {MEDIA_LABELS[item.mediaType]}
                        </span>
                        {item.fileName && (
                          <span className="text-[11px] text-slate-400 mt-1 truncate max-w-[220px]">
                            {item.fileName}
                          </span>
                        )}
                      </div>
                    )}
                  </button>

                  {/* Card Details (Zero-Pill Unboxed Metadata) */}
                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-2">
                      <span className="font-medium text-[#0D9488]">
                        {trackTitleMap[item.trackId] || 'عام للبرنامج'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{MEDIA_LABELS[item.mediaType]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.executionDate}</span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {item.title}
                    </h3>

                    {item.description && (
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Open Preview Footer */}
                <div className="no-print px-5 pb-5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onPreviewEvidence(item)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>فتح ومعاينة الشاهد</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-[#F1F6F4] text-[#047857] flex items-center justify-center">
              <FolderOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              {evidences.length === 0
                ? 'لا توجد شواهد موثقة مرفوعة بعد'
                : 'لا توجد شواهد مطابقة للتصفية الحالية'}
            </h3>
            <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              {evidences.length === 0
                ? 'تُحفظ الشواهد الفعلية (الصور، ملفات PDF، روابط الفيديو، والروابط الخارجية) مباشرة في التخزين السحابي عند إضافتها من لوحة تحكم المسؤولة.'
                : 'جرّب اختيار «جميع المسارات» أو مسح نص البحث لعرض باقي الشواهد المتاحة.'}
            </p>
            {evidences.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onSelectTrackFilter('all');
                  setMediaFilter('all');
                  setSearchTerm('');
                }}
                className="no-print mt-4 px-4 py-2 text-xs font-semibold text-[#047857] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg transition-colors cursor-pointer"
              >
                إعادة ضبط التصفية
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
