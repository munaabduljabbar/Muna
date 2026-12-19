import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2, Lock, Printer, QrCode, RotateCcw } from 'lucide-react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ClosingReportSection } from './components/ClosingReportSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EvidenceLibrarySection } from './components/EvidenceLibrarySection';
import { EvidencePreviewModal } from './components/EvidencePreviewModal';
import { HeroSection } from './components/HeroSection';
import { ImpactMeasurementSection } from './components/ImpactMeasurementSection';
import { MetricsSection } from './components/MetricsSection';
import { Navbar } from './components/Navbar';
import { OfficialMasthead } from './components/OfficialMasthead';
import { PrintReportModal } from './components/PrintReportModal';
import { ShareQrModal } from './components/ShareQrModal';
import { TracksSection } from './components/TracksSection';
import {
  DEFAULT_IMPACT_MEASUREMENT,
  DEFAULT_PROGRAM_CONFIG,
  DEFAULT_TRACKS,
} from './data/defaultProgramData';
import { auth } from './firebase';
import {
  checkIsUserAdmin,
  fetchEvidences,
  fetchImpactMeasurement,
  fetchProgramConfig,
  fetchSiteAssets,
  fetchTracks,
} from './services/firestoreService';
import {
  IMPACT_TRACK_ID,
  type EvidenceItem,
  type ImpactMeasurement,
  type ProgramConfig,
  type ProgramTrack,
  type SiteAsset,
} from './types/program';

function DigitalSafetyApp() {
  const [isAdminView, setIsAdminView] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  );
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [config, setConfig] = useState<ProgramConfig>(DEFAULT_PROGRAM_CONFIG);
  const [tracks, setTracks] = useState<ProgramTrack[]>(DEFAULT_TRACKS);
  const [tracksExistInDb, setTracksExistInDb] = useState(false);
  const [evidences, setEvidences] = useState<EvidenceItem[]>([]);
  const [impact, setImpact] = useState<ImpactMeasurement>(DEFAULT_IMPACT_MEASUREMENT);
  const [siteAssets, setSiteAssets] = useState<Record<'moe-logo' | 'school-logo', SiteAsset | null>>({
    'moe-logo': null,
    'school-logo': null,
  });

  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [selectedLibraryTrack, setSelectedLibraryTrack] = useState<string>('all');
  const [previewEvidence, setPreviewEvidence] = useState<EvidenceItem | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';

  // Hash listener for discreet #admin navigation
  useEffect(() => {
    const syncHash = () => {
      setIsAdminView(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const adminOk = await checkIsUserAdmin(
          currentUser.uid,
          currentUser.email,
          currentUser.emailVerified
        );
        setIsAdmin(adminOk);
      } else {
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const loadAllData = useCallback(async () => {
    setDataError(null);
    try {
      const [configRes, tracksRes, evidencesRes, assetsRes, impactRes] = await Promise.all([
        fetchProgramConfig(),
        fetchTracks(),
        fetchEvidences(),
        fetchSiteAssets(),
        fetchImpactMeasurement(),
      ]);
      setConfig(configRes.data);
      setTracks(tracksRes.data);
      setTracksExistInDb(tracksRes.existsInDb);
      setEvidences(evidencesRes);
      setSiteAssets(assetsRes);
      setImpact(impactRes);
    } catch (err) {
      console.error('Failed loading report data:', err);
      setDataError('تعذّر تحميل أحدث البيانات من السحابة. يرجى إعادة المحاولة.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  const refreshEvidencesOnly = useCallback(async () => {
    const latest = await fetchEvidences();
    setEvidences(latest);
  }, []);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  // Support opening standalone print tab via ?print=1
  useEffect(() => {
    if (loadingData || isAdminView) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('print') === '1') {
      const timer = setTimeout(() => {
        window.print();
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [loadingData, isAdminView]);

  const handleOpenPrintModal = () => {
    setPrintModalOpen(true);
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  const openAdminView = () => {
    window.location.hash = 'admin';
    setIsAdminView(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const exitAdminView = () => {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setIsAdminView(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleFilterLibraryByTrack = (trackId: string) => {
    setSelectedLibraryTrack(trackId);
    const el = document.getElementById('evidence-library');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (loadingData) {
    return (
      <div className="min-h-screen bg-[#F8FAF9] flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#047857] mb-3" />
        <p className="text-sm font-semibold text-slate-800">
          جاري تحميل التقرير الإلكتروني لبرنامج السلامة الرقمية...
        </p>
        <p className="text-xs text-slate-500 mt-1">الابتدائية 396 بالرياض · 1448هـ</p>
      </div>
    );
  }

  const exitAdminViewToImpact = () => {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setIsAdminView(false);
    setTimeout(() => {
      document.getElementById('impact-measurement')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  if (isAdminView) {
    return (
      <>
        <AdminDashboard
          user={user}
          isAdmin={isAdmin}
          authLoading={authLoading}
          config={config}
          tracks={tracks}
          tracksExistInDb={tracksExistInDb}
          evidences={evidences}
          impact={impact}
          siteAssets={siteAssets}
          onRefreshAll={loadAllData}
          onRefreshEvidences={refreshEvidencesOnly}
          onExitAdmin={exitAdminView}
          onExitAdminToImpact={exitAdminViewToImpact}
          onOpenPrintModal={handleOpenPrintModal}
          onPreviewEvidence={setPreviewEvidence}
        />
        <EvidencePreviewModal
          evidence={previewEvidence}
          tracks={tracks}
          onClose={() => setPreviewEvidence(null)}
        />
        <PrintReportModal
          isOpen={printModalOpen}
          onClose={() => setPrintModalOpen(false)}
          config={config}
          tracks={tracks}
          evidences={evidences}
          impact={impact}
          moeLogo={siteAssets['moe-logo']}
          schoolLogo={siteAssets['school-logo']}
          shareUrl={shareUrl}
          onBrowserPrint={handleBrowserPrint}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF9] text-slate-900">
      {/* Top Bar (Strict 3-Zone Contract) */}
      <Navbar onPrint={handleOpenPrintModal} />

      {/* Official Institutional Masthead (Ministry of Education & School 396 Logo Slots) */}
      <OfficialMasthead
        config={config}
        moeLogo={siteAssets['moe-logo']}
        schoolLogo={siteAssets['school-logo']}
      />

      {dataError && (
        <div className="no-print bg-amber-50 border-b border-amber-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm text-amber-900">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => void loadAllData()}
              className="inline-flex items-center gap-1.5 font-semibold text-amber-950 hover:underline cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Public Report Content (Read-Only for School Principal & Visitors) */}
      <main className="flex-1">
        <HeroSection config={config} onOpenShare={() => setShareModalOpen(true)} />

        <MetricsSection metrics={config.metrics} liveEvidenceCount={evidences.length} />

        <TracksSection
          tracks={tracks}
          evidences={evidences}
          onPreviewEvidence={setPreviewEvidence}
          onFilterLibraryByTrack={handleFilterLibraryByTrack}
        />

        <EvidenceLibrarySection
          evidences={evidences}
          tracks={tracks}
          selectedTrackFilter={selectedLibraryTrack}
          onSelectTrackFilter={setSelectedLibraryTrack}
          onPreviewEvidence={setPreviewEvidence}
        />

        <ImpactMeasurementSection
          impact={impact}
          tracks={tracks}
          evidences={evidences}
          onPreviewEvidence={setPreviewEvidence}
          onFilterLibraryToImpact={() => handleFilterLibraryByTrack(IMPACT_TRACK_ID)}
        />

        <ClosingReportSection
          config={config}
          evidenceCount={evidences.length}
          shareUrl={shareUrl}
        />
      </main>

      {/* Clean Institutional Footer */}
      <footer className="no-print bg-[#064E3B] text-emerald-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-emerald-800/80">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">{config.programTitle}</h2>
              <p className="text-xs sm:text-sm text-emerald-200 mt-1">
                {config.schoolName} · العام الدراسي {config.academicYear} · منفذة البرنامج:{' '}
                {config.coordinatorName}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span>مشاركة ورمز QR</span>
              </button>
              <button
                type="button"
                onClick={handleOpenPrintModal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium bg-white text-[#064E3B] hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة / حفظ PDF</span>
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-emerald-200/80">
            <p>
              تقرير إلكتروني رسمي موجّه لإدارة {config.schoolName} — {config.programSlogan}
            </p>
            <button
              type="button"
              onClick={openAdminView}
              className="inline-flex items-center gap-1.5 text-emerald-200/70 hover:text-white transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>دخول المسؤولة</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <EvidencePreviewModal
        evidence={previewEvidence}
        tracks={tracks}
        onClose={() => setPreviewEvidence(null)}
      />

      <ShareQrModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        shareUrl={shareUrl}
        config={config}
        onPrint={handleOpenPrintModal}
      />

      <PrintReportModal
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        config={config}
        tracks={tracks}
        evidences={evidences}
        impact={impact}
        moeLogo={siteAssets['moe-logo']}
        schoolLogo={siteAssets['school-logo']}
        shareUrl={shareUrl}
        onBrowserPrint={handleBrowserPrint}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DigitalSafetyApp />
    </ErrorBoundary>
  );
}
