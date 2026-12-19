import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  PlayCircle,
  Shield,
} from 'lucide-react';
import { TRACK_IMAGE_MAP } from '../data/defaultProgramData';
import type { EvidenceItem, ProgramTrack } from '../types/program';

interface TracksSectionProps {
  tracks: ProgramTrack[];
  evidences: EvidenceItem[];
  onPreviewEvidence: (item: EvidenceItem) => void;
  onFilterLibraryByTrack: (trackId: string) => void;
}

const MEDIA_LABEL: Record<EvidenceItem['mediaType'], string> = {
  image: 'صورة',
  pdf: 'ملف PDF',
  video: 'فيديو',
  link: 'رابط خارجي',
};

export function TracksSection({
  tracks,
  evidences,
  onPreviewEvidence,
  onFilterLibraryByTrack,
}: TracksSectionProps) {
  const [selectedTrackId, setSelectedTrackId] = useState<string>(tracks[0]?.id || 'protection-shield');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeTrack = tracks.find((t) => t.id === selectedTrackId) || tracks[0];

  return (
    <section id="tracks" className="bg-white border-b border-slate-200/80 py-14 lg:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#0D9488] mb-2">هيكل التنفيذ التربوي</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">مسارات البرنامج</h2>
          </div>
          <p className="text-sm text-slate-600 max-w-lg leading-relaxed">
            يرتكز برنامج السلامة الرقمية على ثلاثة مسارات متكاملة تجمع بين التوعية الوقائية، وبناء المواطنة الرقمية الإيجابية، والتطبيق العملي عبر المنصة التفاعلية.
          </p>
        </div>

        {/* 3 Independent Track Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
          {tracks.map((track, idx) => {
            const trackEvidences = evidences.filter((ev) => ev.trackId === track.id);
            const isSelected = activeTrack?.id === track.id;
            const imgSrc = TRACK_IMAGE_MAP[track.slug] || TRACK_IMAGE_MAP[track.id];
            const showFallback = !imgSrc || failedImages[track.id];

            return (
              <article
                key={track.id}
                className={`rounded-xl border transition-colors flex flex-col justify-between overflow-hidden bg-white print-avoid-break ${
                  isSelected
                    ? 'border-[#047857] ring-1 ring-[#047857]/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  {/* Track Editorial Illustration */}
                  <div className="aspect-[4/3] w-full bg-[#F8FAF9] border-b border-slate-100 overflow-hidden">
                    {!showFallback ? (
                      <img
                        src={imgSrc}
                        alt={`رسم توضيحي لمسار ${track.title}`}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [track.id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-emerald-50 to-teal-50 flex flex-col items-center justify-center p-6 text-center">
                        <Shield className="w-10 h-10 text-[#047857] mb-2" />
                        <span className="text-sm font-bold text-[#064E3B]">{track.title}</span>
                      </div>
                    )}
                  </div>

                  {/* Track Summary Body */}
                  <div className="p-6">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                      <span className="font-semibold text-[#0D9488] tabular-nums">
                        المسار {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="tabular-nums">
                        الشواهد الموثقة: {trackEvidences.length.toLocaleString('ar-SA')}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-slate-900">{track.title}</h3>
                    {track.subtitle && (
                      <p className="text-xs font-medium text-[#047857] mt-1">{track.subtitle}</p>
                    )}

                    <p className="mt-3 text-sm text-slate-600 leading-[1.75]">{track.description}</p>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="no-print px-6 pb-6 pt-3 border-t border-slate-100 flex flex-col gap-2.5">
                  {track.platformUrl && (
                    <a
                      href={track.platformUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>فتح منصة رحلتي الرقمية الآمنة</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedTrackId(track.id)}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-[#E6F4F1] text-[#065F46]'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{isSelected ? 'التفاصيل معروضة أدناه' : 'استعراض تفاصيل المسار والشواهد'}</span>
                    {isSelected ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Interactive Detailed View (On Screen: active track; In Print: ALL tracks sequentially) */}
        <div className="space-y-8">
          {tracks.map((track, idx) => {
            const isSelected = activeTrack?.id === track.id;
            const trackEvidences = evidences.filter((ev) => ev.trackId === track.id);

            return (
              <div
                key={`detail-${track.id}`}
                className={`${isSelected ? 'block' : 'hidden print:block'} bg-[#F8FAF9] border border-slate-200 rounded-xl p-6 sm:p-8 print-avoid-break`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-semibold text-[#0D9488] tabular-nums">
                      تفاصيل المسار {String(idx + 1).padStart(2, '0')}
                    </p>
                    <h3 className="text-2xl font-bold text-slate-900 mt-1">{track.title}</h3>
                    {track.subtitle && (
                      <p className="text-sm text-slate-600 mt-1">{track.subtitle}</p>
                    )}
                  </div>

                  {track.platformUrl && (
                    <a
                      href={track.platformUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors whitespace-nowrap self-start sm:self-center"
                    >
                      <span>زيارة المنصة التفاعلية (Lovable)</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Structured Details Grid */}
                <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Objectives */}
                  {track.objectives.length > 0 && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 mb-3">الأهداف التفصيلية</h4>
                      <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                        {track.objectives.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="text-[#047857] font-bold mt-0.5">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Topics */}
                  {track.topics.length > 0 && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 mb-3">الموضوعات التوعوية</h4>
                      <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                        {track.topics.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="text-[#0D9488] font-bold mt-0.5">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Implementation Mechanism */}
                  {track.implementationMechanism && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 mb-3">آلية التنفيذ</h4>
                      <p className="text-sm text-slate-700 leading-[1.8]">
                        {track.implementationMechanism}
                      </p>
                    </div>
                  )}

                  {/* Activities */}
                  {track.activities.length > 0 && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 mb-3">الأنشطة المنفذة والمخططة</h4>
                      <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                        {track.activities.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="text-[#047857] font-bold mt-0.5">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Interactive Platform Stations (Track 3 / Platforms) */}
                  {track.platformStations.length > 0 && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 mb-3">المحطات التعليمية للمنصة</h4>
                      <ol className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                        {track.platformStations.map((station, i) => (
                          <li key={i} className="flex items-start gap-3">
                            <span className="shrink-0 w-6 h-6 rounded bg-white border border-slate-200 text-xs font-bold text-[#0D9488] flex items-center justify-center tabular-nums">
                              {i + 1}
                            </span>
                            <span>{station}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* Student Participation Method */}
                  {track.participationMethod && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 mb-3">طريقة مشاركة الطالبات</h4>
                      <p className="text-sm text-slate-700 leading-[1.8]">{track.participationMethod}</p>
                      {track.platformUrl && (
                        <p className="mt-3 text-xs text-slate-500 break-all" dir="ltr">
                          {track.platformUrl}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Participation Results Summary (Track 3 or any track with results) */}
                {(track.platformUrl || track.participationResultsSummary) && (
                  <div className="mt-7 pt-6 border-t border-slate-200/90">
                    <h4 className="text-sm font-bold text-slate-900 mb-2">
                      نتائج المشاركات الفعلية
                    </h4>
                    {track.participationResultsSummary ? (
                      <p className="text-sm text-slate-700 leading-[1.8]">
                        {track.participationResultsSummary}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">
                        لم تُسجل نتائج مشاركات فعلية بعد؛ تُوثّق النتائج هنا فور رصدها من لوحة تحكم المسؤولة.
                      </p>
                    )}
                  </div>
                )}

                {/* Track Evidence Showcase */}
                <div className="mt-7 pt-6 border-t border-slate-200/90">
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <h4 className="text-sm font-bold text-slate-900">
                      صور التنفيذ والشواهد الموثقة ({trackEvidences.length.toLocaleString('ar-SA')})
                    </h4>
                    {trackEvidences.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onFilterLibraryByTrack(track.id)}
                        className="no-print text-xs font-semibold text-[#047857] hover:text-[#065F46] cursor-pointer"
                      >
                        عرض الكل في مكتبة الشواهد
                      </button>
                    )}
                  </div>

                  {trackEvidences.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {trackEvidences.slice(0, 6).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onPreviewEvidence(ev)}
                          className="text-right bg-white border border-slate-200 hover:border-[#047857]/60 rounded-lg overflow-hidden transition-colors cursor-pointer group"
                        >
                          {ev.mediaType === 'image' && ev.thumbnailDataUrl ? (
                            <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                              <img
                                src={ev.thumbnailDataUrl}
                                alt={ev.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                              />
                            </div>
                          ) : (
                            <div className="aspect-[16/10] bg-[#F8FAF9] border-b border-slate-100 flex items-center justify-center text-[#0D9488]">
                              {ev.mediaType === 'pdf' && <FileText className="w-8 h-8" />}
                              {ev.mediaType === 'video' && <PlayCircle className="w-8 h-8" />}
                              {ev.mediaType === 'link' && <Link2 className="w-8 h-8" />}
                              {ev.mediaType === 'image' && <ImageIcon className="w-8 h-8" />}
                            </div>
                          )}
                          <div className="p-3.5">
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {MEDIA_LABEL[ev.mediaType]} · {ev.executionDate}
                            </p>
                            <p className="text-sm font-semibold text-slate-900 mt-1 line-clamp-1">
                              {ev.title}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white border border-dashed border-slate-300 rounded-lg p-5 text-sm text-slate-500">
                      لا توجد شواهد أو صور تنفيذ مرفوعة لهذا المسار حتى الآن. تُعرض الشواهد تلقائيًا هنا فور رفعها وتصنيفها من لوحة تحكم المسؤولة.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
