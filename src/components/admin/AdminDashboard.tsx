import { useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileStack,
  FolderKanban,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Save,
  Settings,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import {
  deleteSiteLogo,
  deleteTrack,
  generateSafeId,
  initializeTracksInCloud,
  saveProgramConfig,
  saveSiteLogo,
  saveTrack,
} from '../../services/firestoreService';
import {
  SCHEMA_LIMITS,
  type EvidenceItem,
  type ImpactMeasurement,
  type ProgramConfig,
  type ProgramTrack,
  type SiteAsset,
} from '../../types/program';
import { EvidenceManagerTab } from './EvidenceManagerTab';
import { ImpactMeasurementTab } from './ImpactMeasurementTab';

interface AdminDashboardProps {
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  config: ProgramConfig;
  tracks: ProgramTrack[];
  tracksExistInDb: boolean;
  evidences: EvidenceItem[];
  impact: ImpactMeasurement;
  siteAssets: Record<'moe-logo' | 'school-logo', SiteAsset | null>;
  onRefreshAll: () => Promise<void>;
  onRefreshEvidences: () => Promise<void>;
  onExitAdmin: () => void;
  onExitAdminToImpact: () => void;
  onOpenPrintModal: () => void;
  onPreviewEvidence: (item: EvidenceItem) => void;
}

type AdminTab = 'program' | 'tracks' | 'evidences' | 'metrics' | 'impact' | 'closing';

function linesToList(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function listToLines(items: string[]): string {
  return (items || []).join('\n');
}

export function AdminDashboard({
  user,
  isAdmin,
  authLoading,
  config,
  tracks,
  tracksExistInDb,
  evidences,
  impact,
  siteAssets,
  onRefreshAll,
  onRefreshEvidences,
  onExitAdmin,
  onExitAdminToImpact,
  onOpenPrintModal,
  onPreviewEvidence,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('evidences');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Program & Logos Draft State
  const [programDraft, setProgramDraft] = useState<ProgramConfig>(config);
  const [objectivesText, setObjectivesText] = useState(listToLines(config.generalObjectives));
  const [savingProgram, setSavingProgram] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState<'moe-logo' | 'school-logo' | null>(null);

  // Metrics Draft State
  const [metricsDraft, setMetricsDraft] = useState({
    initiativesCount: config.metrics.initiativesCount === null ? '' : String(config.metrics.initiativesCount),
    activitiesCount: config.metrics.activitiesCount === null ? '' : String(config.metrics.activitiesCount),
    beneficiariesCount: config.metrics.beneficiariesCount === null ? '' : String(config.metrics.beneficiariesCount),
    digitalParticipationsCount:
      config.metrics.digitalParticipationsCount === null
        ? ''
        : String(config.metrics.digitalParticipationsCount),
    evidencesCount: config.metrics.evidencesCount === null ? '' : String(config.metrics.evidencesCount),
  });
  const [savingMetrics, setSavingMetrics] = useState(false);

  // Closing Report Draft State
  const [expectedImpact, setExpectedImpact] = useState(config.closingReport.expectedImpact);
  const [achievedImpact, setAchievedImpact] = useState(config.closingReport.achievedImpact);
  const [achievementsText, setAchievementsText] = useState(listToLines(config.closingReport.keyAchievements));
  const [challengesText, setChallengesText] = useState(listToLines(config.closingReport.challenges));
  const [recommendationsText, setRecommendationsText] = useState(listToLines(config.closingReport.recommendations));
  const [opportunitiesText, setOpportunitiesText] = useState(
    listToLines(config.closingReport.developmentOpportunities)
  );
  const [savingClosing, setSavingClosing] = useState(false);

  // Track Editor State
  const [editingTrackId, setEditingTrackId] = useState<string>(tracks[0]?.id || 'protection-shield');
  const currentTrackObj = tracks.find((t) => t.id === editingTrackId) || tracks[0];
  const [trackDraft, setTrackDraft] = useState<ProgramTrack>(currentTrackObj);
  const [trackObjectivesText, setTrackObjectivesText] = useState(listToLines(currentTrackObj?.objectives || []));
  const [trackTopicsText, setTrackTopicsText] = useState(listToLines(currentTrackObj?.topics || []));
  const [trackActivitiesText, setTrackActivitiesText] = useState(listToLines(currentTrackObj?.activities || []));
  const [trackStationsText, setTrackStationsText] = useState(listToLines(currentTrackObj?.platformStations || []));
  const [savingTrack, setSavingTrack] = useState(false);
  const [confirmDeleteTrack, setConfirmDeleteTrack] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const selectTrackForEdit = (track: ProgramTrack) => {
    setEditingTrackId(track.id);
    setTrackDraft(track);
    setTrackObjectivesText(listToLines(track.objectives));
    setTrackTopicsText(listToLines(track.topics));
    setTrackActivitiesText(listToLines(track.activities));
    setTrackStationsText(listToLines(track.platformStations));
    setConfirmDeleteTrack(false);
    setToast(null);
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.'
          : 'تعذّر تسجيل الدخول بحساب Google. يرجى المحاولة مجددًا.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    onExitAdmin();
  };

  // --- Login / Authorization Gate ---
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-slate-600 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#047857]" />
          <span>جاري التحقق من صلاحية الدخول...</span>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-[#E6F4F1] text-[#047857] flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">لوحة تحكم مسؤولة البرنامج</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            هذه اللوحة مخصصة لمنفذة برنامج السلامة الرقمية لإدارة البيانات والمسارات والشواهد والمؤشرات. واجهة مديرة المدرسة والزوار مخصصة للقراءة والتصفح فقط.
          </p>

          {user && !isAdmin && (
            <div className="mt-5 p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed text-right">
              الحساب المسجّل حاليًا (<strong>{user.email}</strong>) لا يملك صلاحية إدارة البرنامج. يرجى تسجيل الدخول بحساب المسؤولة المعتمد أو العودة لعرض التقرير.
            </div>
          )}

          {authError && (
            <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
              {authError}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3">
            {!user ? (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                <span>تسجيل الدخول بحساب Google المعتمد</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>تسجيل الخروج وتبديل الحساب</span>
              </button>
            )}

            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى التقرير الإلكتروني</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Save Handlers ---
  const handleSaveProgramInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProgram(true);
    setToast(null);
    try {
      await saveProgramConfig({
        ...config,
        ...programDraft,
        generalObjectives: linesToList(objectivesText),
        metrics: config.metrics,
        closingReport: config.closingReport,
      });
      await onRefreshAll();
      setToast({ type: 'success', text: 'تم حفظ بيانات البرنامج الأساسية في التخزين السحابي بنجاح.' });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حفظ بيانات البرنامج.',
      });
    } finally {
      setSavingProgram(false);
    }
  };

  const handleUploadLogo = async (assetId: 'moe-logo' | 'school-logo', file: File | undefined) => {
    if (!file) return;
    setUploadingLogo(assetId);
    setToast(null);
    try {
      await saveSiteLogo(
        assetId,
        file,
        assetId === 'moe-logo' ? 'شعار وزارة التعليم' : `شعار ${config.schoolName}`
      );
      await onRefreshAll();
      setToast({
        type: 'success',
        text: assetId === 'moe-logo' ? 'تم رفع وحفظ شعار وزارة التعليم بنجاح.' : 'تم رفع وحفظ شعار المدرسة بنجاح.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر رفع الشعار.',
      });
    } finally {
      setUploadingLogo(null);
    }
  };

  const handleRemoveLogo = async (assetId: 'moe-logo' | 'school-logo') => {
    setUploadingLogo(assetId);
    setToast(null);
    try {
      await deleteSiteLogo(assetId);
      await onRefreshAll();
      setToast({ type: 'success', text: 'تمت إزالة الشعار بنجاح.' });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّرت إزالة الشعار.',
      });
    } finally {
      setUploadingLogo(null);
    }
  };

  const handleSaveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMetrics(true);
    setToast(null);

    const parseNullable = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (trimmed === '') return null;
      const n = Number(trimmed);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
    };

    try {
      await saveProgramConfig({
        ...config,
        metrics: {
          initiativesCount: parseNullable(metricsDraft.initiativesCount),
          activitiesCount: parseNullable(metricsDraft.activitiesCount),
          beneficiariesCount: parseNullable(metricsDraft.beneficiariesCount),
          digitalParticipationsCount: parseNullable(metricsDraft.digitalParticipationsCount),
          evidencesCount: parseNullable(metricsDraft.evidencesCount),
        },
      });
      await onRefreshAll();
      setToast({ type: 'success', text: 'تم تحديث مؤشرات الإنجاز الفعلية وحفظها بنجاح.' });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حفظ المؤشرات.',
      });
    } finally {
      setSavingMetrics(false);
    }
  };

  const handleSaveClosingReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingClosing(true);
    setToast(null);
    try {
      await saveProgramConfig({
        ...config,
        closingReport: {
          expectedImpact,
          achievedImpact,
          keyAchievements: linesToList(achievementsText),
          challenges: linesToList(challengesText),
          recommendations: linesToList(recommendationsText),
          developmentOpportunities: linesToList(opportunitiesText),
        },
      });
      await onRefreshAll();
      setToast({ type: 'success', text: 'تم حفظ التقرير الختامي والتوصيات بنجاح.' });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حفظ التقرير الختامي.',
      });
    } finally {
      setSavingClosing(false);
    }
  };

  const handleSaveTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackDraft.title.trim()) {
      setToast({ type: 'error', text: 'يرجى إدخال عنوان المسار.' });
      return;
    }
    setSavingTrack(true);
    setToast(null);
    try {
      // Ensure default sibling tracks are also persisted on first save so none vanish
      if (!tracksExistInDb) {
        await initializeTracksInCloud(tracks);
      }
      await saveTrack({
        ...trackDraft,
        objectives: linesToList(trackObjectivesText),
        topics: linesToList(trackTopicsText),
        activities: linesToList(trackActivitiesText),
        platformStations: linesToList(trackStationsText),
      });
      await onRefreshAll();
      setToast({ type: 'success', text: `تم حفظ بيانات مسار «${trackDraft.title}» في السحابة بنجاح.` });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حفظ المسار.',
      });
    } finally {
      setSavingTrack(false);
    }
  };

  const handleCreateNewTrack = () => {
    const newId = generateSafeId('track');
    const blankTrack: ProgramTrack = {
      id: newId,
      isPublic: true,
      order: tracks.length + 1,
      slug: newId,
      title: 'مسار جديد',
      subtitle: '',
      description: '',
      objectives: [],
      topics: [],
      implementationMechanism: '',
      activities: [],
      platformUrl: '',
      platformStations: [],
      participationMethod: '',
      participationResultsSummary: '',
    };
    selectTrackForEdit(blankTrack);
  };

  const handleDeleteCurrentTrack = async () => {
    if (tracks.length <= 1) {
      setToast({ type: 'error', text: 'يجب الإبقاء على مسار واحد على الأقل في البرنامج.' });
      return;
    }
    setSavingTrack(true);
    setToast(null);
    try {
      if (!tracksExistInDb) {
        await initializeTracksInCloud(tracks);
      }
      await deleteTrack(trackDraft.id);
      await onRefreshAll();
      const remaining = tracks.filter((t) => t.id !== trackDraft.id);
      if (remaining[0]) {
        selectTrackForEdit(remaining[0]);
      }
      setConfirmDeleteTrack(false);
      setToast({ type: 'success', text: 'تم حذف المسار بنجاح.' });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذّر حذف المسار.',
      });
    } finally {
      setSavingTrack(false);
    }
  };

  const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'evidences', label: 'مكتبة الشواهد', icon: <FileStack className="w-4 h-4" /> },
    { id: 'metrics', label: 'مؤشرات الإنجاز', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'tracks', label: 'المسارات والأنشطة', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'impact', label: 'قياس الأثر', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'closing', label: 'التقرير الختامي', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'program', label: 'بيانات البرنامج والشعارات', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAF9]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 bg-[#064E3B] text-white border-b border-emerald-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold truncate">
              لوحة تحكم المسؤولة — برنامج السلامة الرقمية
            </h1>
            <p className="text-[11px] text-emerald-200 truncate">
              {user.email} · {config.schoolName}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>معاينة التقرير</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-[#064E3B] hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl mb-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setToast(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#047857] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Global Status Toast */}
        {toast && (
          <div
            className={`mb-6 px-4 py-3 rounded-lg text-sm flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{toast.text}</span>
          </div>
        )}

        {/* TAB 1: EVIDENCES */}
        {activeTab === 'evidences' && (
          <EvidenceManagerTab
            evidences={evidences}
            tracks={tracks}
            onRefreshEvidences={onRefreshEvidences}
            onPreviewEvidence={onPreviewEvidence}
          />
        )}

        {/* TAB: IMPACT MEASUREMENT */}
        {activeTab === 'impact' && (
          <ImpactMeasurementTab
            impact={impact}
            evidences={evidences}
            onRefreshAll={onRefreshAll}
            onRefreshEvidences={onRefreshEvidences}
            onPreviewEvidence={onPreviewEvidence}
            onOpenPrintModal={onOpenPrintModal}
            onExitAdminToImpact={onExitAdminToImpact}
          />
        )}

        {/* TAB 2: METRICS */}
        {activeTab === 'metrics' && (
          <form
            onSubmit={handleSaveMetrics}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
          >
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">تحديث مؤشرات الإنجاز الفعلية</h2>
              <p className="text-xs text-slate-500 mt-1">
                أدخل الأرقام الفعلية المعتمدة فقط. ترك الحقل فارغًا يُظهره في التقرير كـ «بانتظار الإدخال» دون أرقام افتراضية.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  عدد المبادرات المنفذة
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={metricsDraft.initiativesCount}
                  onChange={(e) =>
                    setMetricsDraft((prev) => ({ ...prev, initiativesCount: e.target.value }))
                  }
                  placeholder="غير مدخل بعد"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  عدد الأنشطة
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={metricsDraft.activitiesCount}
                  onChange={(e) =>
                    setMetricsDraft((prev) => ({ ...prev, activitiesCount: e.target.value }))
                  }
                  placeholder="غير مدخل بعد"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  عدد الطالبات المستفيدات فعليًا
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={metricsDraft.beneficiariesCount}
                  onChange={(e) =>
                    setMetricsDraft((prev) => ({ ...prev, beneficiariesCount: e.target.value }))
                  }
                  placeholder="غير مدخل بعد"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  عدد المشاركات الإلكترونية
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={metricsDraft.digitalParticipationsCount}
                  onChange={(e) =>
                    setMetricsDraft((prev) => ({
                      ...prev,
                      digitalParticipationsCount: e.target.value,
                    }))
                  }
                  placeholder="غير مدخل بعد"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    عدد الشواهد الموثقة
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setMetricsDraft((prev) => ({
                        ...prev,
                        evidencesCount: String(evidences.length),
                      }))
                    }
                    className="text-[11px] font-medium text-[#047857] hover:underline cursor-pointer"
                  >
                    مطابقة مع المكتبة ({evidences.length})
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={metricsDraft.evidencesCount}
                  onChange={(e) =>
                    setMetricsDraft((prev) => ({ ...prev, evidencesCount: e.target.value }))
                  }
                  placeholder="غير مدخل بعد"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]/30 focus:border-[#047857]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingMetrics}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {savingMetrics ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>حفظ مؤشرات الإنجاز</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: TRACKS & ACTIVITIES */}
        {activeTab === 'tracks' && (
          <div className="space-y-6">
            {/* Track Selector Strip */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {tracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectTrackForEdit(t)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      trackDraft.id === t.id
                        ? 'bg-[#E6F4F1] text-[#064E3B] border border-[#047857]/40'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCreateNewTrack}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#047857] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة مسار جديد</span>
              </button>
            </div>

            {/* Track Edit Form */}
            <form
              onSubmit={handleSaveTrack}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    عنوان المسار
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.trackTitle}
                    value={trackDraft.title}
                    onChange={(e) => setTrackDraft((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    العنوان الفرعي
                  </label>
                  <input
                    type="text"
                    maxLength={SCHEMA_LIMITS.trackSubtitle}
                    value={trackDraft.subtitle}
                    onChange={(e) => setTrackDraft((p) => ({ ...p, subtitle: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#047857]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ترتيب العرض
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={trackDraft.order}
                    onChange={(e) =>
                      setTrackDraft((p) => ({ ...p, order: Number(e.target.value) || 1 }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  وصف المسار
                </label>
                <textarea
                  rows={3}
                  maxLength={SCHEMA_LIMITS.trackDescription}
                  value={trackDraft.description}
                  onChange={(e) => setTrackDraft((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الأهداف (سطر لكل هدف)
                  </label>
                  <textarea
                    rows={4}
                    value={trackObjectivesText}
                    onChange={(e) => setTrackObjectivesText(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الموضوعات التوعوية (سطر لكل موضوع)
                  </label>
                  <textarea
                    rows={4}
                    value={trackTopicsText}
                    onChange={(e) => setTrackTopicsText(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    آلية التنفيذ
                  </label>
                  <textarea
                    rows={4}
                    maxLength={SCHEMA_LIMITS.implementationMechanism}
                    value={trackDraft.implementationMechanism}
                    onChange={(e) =>
                      setTrackDraft((p) => ({ ...p, implementationMechanism: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الأنشطة (سطر لكل نشاط)
                  </label>
                  <textarea
                    rows={4}
                    value={trackActivitiesText}
                    onChange={(e) => setTrackActivitiesText(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              {/* Platform-Specific Fields (e.g. Track 3: Safe Digital Journey) */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <p className="text-xs font-bold text-[#0D9488]">
                  بيانات المنصة التفاعلية (خاصة بمسار رحلتي الرقمية الآمنة أو أي مسار إلكتروني)
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    رابط المنصة التفاعلية (اختياري)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    maxLength={SCHEMA_LIMITS.platformUrl}
                    value={trackDraft.platformUrl}
                    onChange={(e) => setTrackDraft((p) => ({ ...p, platformUrl: e.target.value }))}
                    placeholder="https://amanah-digital-adventures.lovable.app"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      المحطات التعليمية للمنصة (سطر لكل محطة)
                    </label>
                    <textarea
                      rows={4}
                      value={trackStationsText}
                      onChange={(e) => setTrackStationsText(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      طريقة مشاركة الطالبات
                    </label>
                    <textarea
                      rows={4}
                      maxLength={SCHEMA_LIMITS.participationMethod}
                      value={trackDraft.participationMethod}
                      onChange={(e) =>
                        setTrackDraft((p) => ({ ...p, participationMethod: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ملخص نتائج المشاركات الفعلية (يُكتب بعد التنفيذ الفعلي)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={SCHEMA_LIMITS.participationResultsSummary}
                    value={trackDraft.participationResultsSummary}
                    onChange={(e) =>
                      setTrackDraft((p) => ({
                        ...p,
                        participationResultsSummary: e.target.value,
                      }))
                    }
                    placeholder="تُدوّن هنا نتائج مشاركات الطالبات الفعلية وملاحظات التفاعل..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={savingTrack}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {savingTrack ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>حفظ بيانات المسار</span>
                </button>

                {tracks.some((t) => t.id === trackDraft.id) && (
                  <div>
                    {confirmDeleteTrack ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDeleteCurrentTrack}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                        >
                          تأكيد حذف المسار
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTrack(false)}
                          className="px-3 py-2 text-xs text-slate-600 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTrack(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف هذا المسار</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </form>
          </div>
        )}

        {/* TAB 4: CLOSING REPORT */}
        {activeTab === 'closing' && (
          <form
            onSubmit={handleSaveClosingReport}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">تحرير التقرير الختامي والتوصيات</h2>
              <p className="text-xs text-slate-500 mt-1">
                اكتب كل بند في سطر مستقل للقوائم (أبرز الإنجازات، التحديات، التوصيات، فرص التطوير).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  الأثر التعليمي المتوقع
                </label>
                <textarea
                  rows={4}
                  value={expectedImpact}
                  onChange={(e) => setExpectedImpact(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  الأثر المتحقق فعليًا بحسب الشواهد
                </label>
                <textarea
                  rows={4}
                  value={achievedImpact}
                  onChange={(e) => setAchievedImpact(e.target.value)}
                  placeholder="يُكتب الأثر المتحقق فعليًا بناءً على الشواهد والنتائج المرصودة..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  أبرز الإنجازات الفعلية (سطر لكل إنجاز)
                </label>
                <textarea
                  rows={4}
                  value={achievementsText}
                  onChange={(e) => setAchievementsText(e.target.value)}
                  placeholder="أضف الإنجازات الموثقة فعليًا فقط..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  التحديات (سطر لكل تحدٍ)
                </label>
                <textarea
                  rows={4}
                  value={challengesText}
                  onChange={(e) => setChallengesText(e.target.value)}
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
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  فرص التطوير والتوسع (سطر لكل مقترح)
                </label>
                <textarea
                  rows={4}
                  value={opportunitiesText}
                  onChange={(e) => setOpportunitiesText(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingClosing}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {savingClosing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>حفظ التقرير الختامي</span>
            </button>
          </form>
        )}

        {/* TAB 5: PROGRAM DETAILS & OFFICIAL LOGOS */}
        {activeTab === 'program' && (
          <div className="space-y-6">
            {/* Official Logos Upload Box */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-1">الشعارات الرسمية</h2>
              <p className="text-xs text-slate-500 mb-5">
                ارفع الشعارات الرسمية المعتمدة لوزارة التعليم والمدرسة الابتدائية 396 بالرياض لتظهر في ترويسة الموقع والنسخة المطبوعة PDF.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {(['moe-logo', 'school-logo'] as const).map((assetKey) => {
                  const asset = siteAssets[assetKey];
                  const isMoe = assetKey === 'moe-logo';
                  return (
                    <div
                      key={assetKey}
                      className="border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-14 rounded-lg border border-dashed border-slate-300 bg-[#F8FAF9] flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                          {asset?.dataUrl ? (
                            <img
                              src={asset.dataUrl}
                              alt={asset.label}
                              referrerPolicy="no-referrer"
                              className="max-w-full max-h-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] text-slate-400 text-center">غير مرفوع</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900">
                            {isMoe ? 'شعار وزارة التعليم' : 'شعار المدرسة'}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">PNG أو JPG بخلفية شفافة أو بيضاء</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#065F46] bg-[#E6F4F1] hover:bg-[#d2ece6] rounded-lg cursor-pointer">
                          {uploadingLogo === assetKey ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{asset ? 'تغيير' : 'رفع'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleUploadLogo(assetKey, e.target.files?.[0])}
                            className="hidden"
                          />
                        </label>
                        {asset && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLogo(assetKey)}
                            className="p-2 text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                            aria-label="حذف الشعار"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Program General Info Form */}
            <form
              onSubmit={handleSaveProgramInfo}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <h2 className="text-lg font-bold text-slate-900 pb-3 border-b border-slate-100">
                البيانات الأساسية للبرنامج
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    عنوان البرنامج
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.programTitle}
                    value={programDraft.programTitle}
                    onChange={(e) =>
                      setProgramDraft((p) => ({ ...p, programTitle: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الشعار اللفظي للبرنامج
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.programSlogan}
                    value={programDraft.programSlogan}
                    onChange={(e) =>
                      setProgramDraft((p) => ({ ...p, programSlogan: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    اسم المدرسة
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.schoolName}
                    value={programDraft.schoolName}
                    onChange={(e) =>
                      setProgramDraft((p) => ({ ...p, schoolName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    إدارة التعليم
                  </label>
                  <input
                    type="text"
                    maxLength={SCHEMA_LIMITS.educationRegion}
                    value={programDraft.educationRegion}
                    onChange={(e) =>
                      setProgramDraft((p) => ({ ...p, educationRegion: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    العام الدراسي
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.academicYear}
                    value={programDraft.academicYear}
                    onChange={(e) =>
                      setProgramDraft((p) => ({ ...p, academicYear: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    منفذة البرنامج
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.coordinatorName}
                    value={programDraft.coordinatorName}
                    onChange={(e) =>
                      setProgramDraft((p) => ({ ...p, coordinatorName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    اسم مديرة المدرسة (اختياري — يظهر في الترويسة والتقرير الختامي)
                  </label>
                  <input
                    type="text"
                    maxLength={SCHEMA_LIMITS.principalName}
                    value={programDraft.principalName}
                    onChange={(e) =>
                      setProgramDraft((p) => ({ ...p, principalName: e.target.value }))
                    }
                    placeholder="أ/ ..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الفئة المستهدفة
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.targetAudience}
                    value={programDraft.targetAudience}
                    onChange={(e) =>
                      setProgramDraft((p) => ({ ...p, targetAudience: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  النبذة التعريفية
                </label>
                <textarea
                  rows={3}
                  value={programDraft.overview}
                  onChange={(e) => setProgramDraft((p) => ({ ...p, overview: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">الرؤية</label>
                  <textarea
                    rows={3}
                    value={programDraft.vision}
                    onChange={(e) => setProgramDraft((p) => ({ ...p, vision: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">الرسالة</label>
                  <textarea
                    rows={3}
                    value={programDraft.mission}
                    onChange={(e) => setProgramDraft((p) => ({ ...p, mission: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  الأهداف العامة للبرنامج (سطر لكل هدف)
                </label>
                <textarea
                  rows={5}
                  value={objectivesText}
                  onChange={(e) => setObjectivesText(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={savingProgram}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {savingProgram ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>حفظ بيانات البرنامج</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
