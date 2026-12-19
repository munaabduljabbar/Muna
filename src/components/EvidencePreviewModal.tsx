import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Loader2,
  PlayCircle,
  X,
} from 'lucide-react';
import { dataUrlToBlobUrl, fetchEvidenceFileDataUrl } from '../services/firestoreService';
import { IMPACT_TRACK_ID, type EvidenceItem, type ProgramTrack } from '../types/program';

interface EvidencePreviewModalProps {
  evidence: EvidenceItem | null;
  tracks: ProgramTrack[];
  onClose: () => void;
}

function getVideoEmbedUrl(rawUrl: string): { type: 'iframe' | 'video' | 'external'; src: string } {
  const url = rawUrl.trim();
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');

    // YouTube
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v) return { type: 'iframe', src: `https://www.youtube.com/embed/${v}` };
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2];
        if (id) return { type: 'iframe', src: `https://www.youtube.com/embed/${id}` };
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return { type: 'iframe', src: url };
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      if (id) return { type: 'iframe', src: `https://www.youtube.com/embed/${id}` };
    }

    // Vimeo
    if (host === 'vimeo.com') {
      const id = parsed.pathname.replace(/\//g, '');
      if (/^\d+$/.test(id)) {
        return { type: 'iframe', src: `https://player.vimeo.com/video/${id}` };
      }
    }

    // Google Drive preview
    if (host === 'drive.google.com') {
      const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (match?.[1]) {
        return { type: 'iframe', src: `https://drive.google.com/file/d/${match[1]}/preview` };
      }
    }

    // Direct video file
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { type: 'video', src: url };
    }
  } catch {
    return { type: 'external', src: url };
  }
  return { type: 'external', src: url };
}

export function EvidencePreviewModal({ evidence, tracks, onClose }: EvidencePreviewModalProps) {
  const [loadingFile, setLoadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [resolvedDataUrl, setResolvedDataUrl] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!evidence) return;
    let active = true;
    let createdBlobUrl: string | null = null;

    setResolvedDataUrl(null);
    setBlobUrl(null);
    setFileError(null);
    setCopied(false);

    if ((evidence.mediaType === 'image' || evidence.mediaType === 'pdf') && evidence.fileId) {
      setLoadingFile(true);
      fetchEvidenceFileDataUrl(evidence.fileId)
        .then((res) => {
          if (!active) return;
          setResolvedDataUrl(res.dataUrl);
          if (evidence.mediaType === 'pdf') {
            createdBlobUrl = dataUrlToBlobUrl(res.dataUrl);
            setBlobUrl(createdBlobUrl);
          }
        })
        .catch((err) => {
          if (!active) return;
          setFileError(err instanceof Error ? err.message : 'تعذّر تحميل الملف من التخزين السحابي.');
        })
        .finally(() => {
          if (active) setLoadingFile(false);
        });
    }

    return () => {
      active = false;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [evidence]);

  useEffect(() => {
    if (!evidence) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [evidence, onClose]);

  if (!evidence) return null;

  const trackTitle =
    evidence.trackId === IMPACT_TRACK_ID
      ? 'قياس أثر البرنامج'
      : tracks.find((t) => t.id === evidence.trackId)?.title || 'عام للبرنامج';

  const videoInfo =
    evidence.mediaType === 'video' && evidence.externalUrl
      ? getVideoEmbedUrl(evidence.externalUrl)
      : null;

  const handleCopyUrl = async () => {
    if (!evidence.externalUrl) return;
    try {
      await navigator.clipboard.writeText(evidence.externalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const downloadHref = blobUrl || resolvedDataUrl || evidence.thumbnailDataUrl || '';

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              <span className="font-semibold text-[#0D9488]">{trackTitle}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">تاريخ التنفيذ: {evidence.executionDate}</span>
            </p>
            <h3 id="evidence-modal-title" className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
              {evidence.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المعاينة"
            className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview Stage */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F8FAF9]">
          {/* IMAGE PREVIEW */}
          {evidence.mediaType === 'image' && (
            <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col items-center justify-center min-h-[260px]">
              {resolvedDataUrl || evidence.thumbnailDataUrl ? (
                <img
                  src={resolvedDataUrl || evidence.thumbnailDataUrl}
                  alt={evidence.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[58vh] w-auto object-contain rounded-lg"
                />
              ) : loadingFile ? (
                <div className="py-12 flex flex-col items-center text-slate-500 gap-2">
                  <Loader2 className="w-7 h-7 animate-spin text-[#047857]" />
                  <span className="text-sm">جاري تحميل الصورة بالدقة الكاملة...</span>
                </div>
              ) : null}

              {loadingFile && evidence.thumbnailDataUrl && (
                <p className="mt-2 text-xs text-slate-500 flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#047857]" />
                  <span>جاري تحميل النسخة الكاملة...</span>
                </p>
              )}

              {fileError && <p className="text-sm text-rose-700 mt-3">{fileError}</p>}
            </div>
          )}

          {/* PDF PREVIEW */}
          {evidence.mediaType === 'pdf' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {loadingFile ? (
                <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-2">
                  <Loader2 className="w-7 h-7 animate-spin text-[#047857]" />
                  <span className="text-sm">جاري استرجاع ملف PDF من التخزين السحابي...</span>
                </div>
              ) : fileError ? (
                <div className="p-8 text-center text-sm text-rose-700">{fileError}</div>
              ) : blobUrl ? (
                <iframe
                  src={blobUrl}
                  title={evidence.title}
                  className="w-full h-[58vh] border-0"
                />
              ) : (
                <div className="p-10 text-center text-slate-500">
                  <FileText className="w-10 h-10 mx-auto mb-2 text-[#047857]" />
                  <p className="text-sm">لا تتوفر معاينة مدمجة لهذا الملف.</p>
                </div>
              )}
            </div>
          )}

          {/* VIDEO LINK PREVIEW */}
          {evidence.mediaType === 'video' && videoInfo && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {videoInfo.type === 'iframe' ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={videoInfo.src}
                    title={evidence.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              ) : videoInfo.type === 'video' ? (
                <video controls className="w-full max-h-[58vh] bg-black">
                  <source src={videoInfo.src} />
                </video>
              ) : (
                <div className="p-8 text-center">
                  <PlayCircle className="w-12 h-12 mx-auto text-[#047857] mb-3" />
                  <p className="text-sm font-medium text-slate-700 mb-4">
                    يمكنك تشغيل مقطع الفيديو مباشرة عبر الرابط الخارجي الموثّق:
                  </p>
                  <a
                    href={evidence.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors"
                  >
                    <span>فتح رابط الفيديو</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* EXTERNAL LINK PREVIEW */}
          {evidence.mediaType === 'link' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-[#E6F4F1] text-[#047857] flex items-center justify-center">
                <Link2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-900 mb-1">رابط شاهد خارجي موثّق</p>
              <p
                dir="ltr"
                className="text-xs text-slate-500 break-all bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 my-3 max-w-xl mx-auto"
              >
                {evidence.externalUrl}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
                <a
                  href={evidence.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors"
                >
                  <span>فتح الرابط في نافذة جديدة</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#047857]" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'تم نسخ الرابط' : 'نسخ الرابط'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Description & Metadata */}
          {evidence.description && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h4 className="text-xs font-semibold text-[#0D9488] mb-2">وصف الشاهد</h4>
              <p className="text-sm text-slate-700 leading-[1.85] whitespace-pre-line">
                {evidence.description}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {evidence.fileName && (
              <span>
                اسم الملف: <strong className="text-slate-700">{evidence.fileName}</strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {downloadHref && (evidence.mediaType === 'image' || evidence.mediaType === 'pdf') && (
              <a
                href={downloadHref}
                download={evidence.fileName || `${evidence.id}.${evidence.mediaType === 'pdf' ? 'pdf' : 'jpg'}`}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل الملف</span>
              </a>
            )}

            {evidence.externalUrl && (evidence.mediaType === 'video' || evidence.mediaType === 'link') && (
              <a
                href={evidence.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>فتح الرابط الأصلي</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
