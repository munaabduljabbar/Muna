import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_IMPACT_MEASUREMENT,
  DEFAULT_PROGRAM_CONFIG,
  DEFAULT_TRACKS,
} from '../data/defaultProgramData';
import {
  SCHEMA_LIMITS,
  VALID_ID_REGEX,
  type EvidenceItem,
  type ImpactMeasurement,
  type MediaType,
  type ProgramConfig,
  type ProgramTrack,
  type SiteAsset,
} from '../types/program';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function sanitizeStringList(items: string[], maxItems: number): string[] {
  return items
    .map((s) => s.trim().slice(0, SCHEMA_LIMITS.listItemMaxChars))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeMetric(val: number | null): number | null {
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  const n = Math.floor(Number(val));
  if (n < 0) return 0;
  if (n > 1000000) return 1000000;
  return n;
}

function sanitizePercent(val: number | null, min = 0, max = 100): number | null {
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  const n = Math.round(Number(val) * 10) / 10;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// --- Image & PDF Processing Utilities ---

export async function compressImageToDataUrl(
  file: File,
  maxDimension: number,
  quality: number,
  preferPng = false
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number }> {
  const imageBitmap = await createImageBitmap(file);
  let { width, height } = imageBitmap;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    imageBitmap.close();
    throw new Error('تعذّر تجهيز الصورة للرفع.');
  }

  if (!preferPng) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(imageBitmap, 0, 0, width, height);
  imageBitmap.close();

  const targetMime = preferPng && file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  let dataUrl = canvas.toDataURL(targetMime, quality);

  if (targetMime === 'image/png' && dataUrl.length > SCHEMA_LIMITS.logoMaxChars) {
    dataUrl = canvas.toDataURL('image/webp', 0.85);
  }

  const base64Part = dataUrl.split(',')[1] || '';
  const sizeBytes = Math.ceil((base64Part.length * 3) / 4);
  return { dataUrl, mimeType: dataUrl.startsWith('data:image/webp') ? 'image/webp' : targetMime, sizeBytes };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذّر قراءة الملف المحدد.'));
    reader.readAsDataURL(file);
  });
}

export function dataUrlToBlobUrl(dataUrl: string): string {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

// --- Read Operations (Public Report) ---

export async function fetchProgramConfig(): Promise<{ data: ProgramConfig; existsInDb: boolean }> {
  const path = 'programConfig/main';
  try {
    const snap = await getDoc(doc(db, 'programConfig', 'main'));
    if (!snap.exists()) {
      return { data: DEFAULT_PROGRAM_CONFIG, existsInDb: false };
    }
    const raw = snap.data() as Partial<ProgramConfig>;
    return {
      existsInDb: true,
      data: {
        ...DEFAULT_PROGRAM_CONFIG,
        ...raw,
        metrics: {
          ...DEFAULT_PROGRAM_CONFIG.metrics,
          ...(raw.metrics || {}),
        },
        closingReport: {
          ...DEFAULT_PROGRAM_CONFIG.closingReport,
          ...(raw.closingReport || {}),
        },
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchTracks(): Promise<{ data: ProgramTrack[]; existsInDb: boolean }> {
  const path = 'tracks';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { data: DEFAULT_TRACKS, existsInDb: false };
    }
    const tracks = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ProgramTrack, 'id'>) }))
      .sort((a, b) => a.order - b.order);
    return { data: tracks, existsInDb: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchEvidences(): Promise<EvidenceItem[]> {
  const path = 'evidences';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<EvidenceItem, 'id'>) }))
      .sort((a, b) => (b.executionDate || '').localeCompare(a.executionDate || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSiteAssets(): Promise<Record<'moe-logo' | 'school-logo', SiteAsset | null>> {
  const path = 'siteAssets';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(10));
    const snap = await getDocs(q);
    const result: Record<'moe-logo' | 'school-logo', SiteAsset | null> = {
      'moe-logo': null,
      'school-logo': null,
    };
    for (const d of snap.docs) {
      if (d.id === 'moe-logo' || d.id === 'school-logo') {
        result[d.id] = { id: d.id, ...(d.data() as Omit<SiteAsset, 'id'>) };
      }
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchEvidenceFileDataUrl(fileId: string): Promise<{ dataUrl: string; mimeType: string; fileName: string }> {
  const manifestPath = `evidenceFiles/${fileId}`;
  try {
    const manifestSnap = await getDoc(doc(db, 'evidenceFiles', fileId));
    if (!manifestSnap.exists()) {
      throw new Error('الملف المرفق غير موجود في التخزين السحابي.');
    }
    const manifest = manifestSnap.data() as {
      mimeType: string;
      fileName: string;
      chunkCount: number;
    };

    const chunksPath = `evidenceFiles/${fileId}/chunks`;
    const chunksQuery = query(
      collection(db, 'evidenceFiles', fileId, 'chunks'),
      where('isPublic', '==', true),
      limit(25)
    );
    const chunksSnap = await getDocs(chunksQuery);
    const ordered = chunksSnap.docs
      .map((d) => d.data() as { index: number; data: string })
      .sort((a, b) => a.index - b.index);

    const combinedBase64 = ordered.map((c) => c.data).join('');
    const dataUrl = combinedBase64.startsWith('data:')
      ? combinedBase64
      : `data:${manifest.mimeType};base64,${combinedBase64}`;

    return {
      dataUrl,
      mimeType: manifest.mimeType,
      fileName: manifest.fileName,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, manifestPath);
  }
}

export async function checkIsUserAdmin(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email === 't9713962@rg.moe.gov.sa') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// --- Admin Write Operations ---

export async function saveProgramConfig(config: ProgramConfig): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل دخول المسؤولة لحفظ التعديلات.');

  const path = 'programConfig/main';
  const payload = {
    isPublic: true,
    programTitle: sanitizeString(config.programTitle || DEFAULT_PROGRAM_CONFIG.programTitle, SCHEMA_LIMITS.programTitle),
    programSlogan: sanitizeString(config.programSlogan || DEFAULT_PROGRAM_CONFIG.programSlogan, SCHEMA_LIMITS.programSlogan),
    schoolName: sanitizeString(config.schoolName || DEFAULT_PROGRAM_CONFIG.schoolName, SCHEMA_LIMITS.schoolName),
    educationRegion: sanitizeString(config.educationRegion || '', SCHEMA_LIMITS.educationRegion),
    academicYear: sanitizeString(config.academicYear || DEFAULT_PROGRAM_CONFIG.academicYear, SCHEMA_LIMITS.academicYear),
    coordinatorName: sanitizeString(config.coordinatorName || DEFAULT_PROGRAM_CONFIG.coordinatorName, SCHEMA_LIMITS.coordinatorName),
    principalName: sanitizeString(config.principalName || '', SCHEMA_LIMITS.principalName),
    targetAudience: sanitizeString(config.targetAudience || DEFAULT_PROGRAM_CONFIG.targetAudience, SCHEMA_LIMITS.targetAudience),
    overview: sanitizeString(config.overview || '', SCHEMA_LIMITS.overview),
    vision: sanitizeString(config.vision || '', SCHEMA_LIMITS.vision),
    mission: sanitizeString(config.mission || '', SCHEMA_LIMITS.mission),
    generalObjectives: sanitizeStringList(config.generalObjectives || [], SCHEMA_LIMITS.listMaxItems),
    metrics: {
      initiativesCount: sanitizeMetric(config.metrics.initiativesCount),
      activitiesCount: sanitizeMetric(config.metrics.activitiesCount),
      beneficiariesCount: sanitizeMetric(config.metrics.beneficiariesCount),
      digitalParticipationsCount: sanitizeMetric(config.metrics.digitalParticipationsCount),
      evidencesCount: sanitizeMetric(config.metrics.evidencesCount),
    },
    closingReport: {
      keyAchievements: sanitizeStringList(config.closingReport.keyAchievements || [], SCHEMA_LIMITS.listMaxItems),
      expectedImpact: sanitizeString(config.closingReport.expectedImpact || '', SCHEMA_LIMITS.overview),
      achievedImpact: sanitizeString(config.closingReport.achievedImpact || '', SCHEMA_LIMITS.overview),
      challenges: sanitizeStringList(config.closingReport.challenges || [], SCHEMA_LIMITS.listMaxItems),
      recommendations: sanitizeStringList(config.closingReport.recommendations || [], SCHEMA_LIMITS.listMaxItems),
      developmentOpportunities: sanitizeStringList(config.closingReport.developmentOpportunities || [], SCHEMA_LIMITS.listMaxItems),
    },
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    await setDoc(doc(db, 'programConfig', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTrack(track: ProgramTrack): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل دخول المسؤولة لحفظ المسار.');

  const safeId = VALID_ID_REGEX.test(track.id) ? track.id : generateSafeId('track');
  const safeSlug = VALID_ID_REGEX.test(track.slug) ? track.slug : safeId;
  const path = `tracks/${safeId}`;

  const payload = {
    isPublic: true,
    order: Math.max(1, Math.min(50, Math.floor(track.order || 1))),
    slug: sanitizeString(safeSlug, 64),
    title: sanitizeString(track.title, SCHEMA_LIMITS.trackTitle),
    subtitle: sanitizeString(track.subtitle || '', SCHEMA_LIMITS.trackSubtitle),
    description: sanitizeString(track.description || '', SCHEMA_LIMITS.trackDescription),
    objectives: sanitizeStringList(track.objectives || [], SCHEMA_LIMITS.listMaxItems),
    topics: sanitizeStringList(track.topics || [], SCHEMA_LIMITS.listMaxItems),
    implementationMechanism: sanitizeString(track.implementationMechanism || '', SCHEMA_LIMITS.implementationMechanism),
    activities: sanitizeStringList(track.activities || [], SCHEMA_LIMITS.activitiesMaxItems),
    platformUrl: sanitizeString(track.platformUrl || '', SCHEMA_LIMITS.platformUrl),
    platformStations: sanitizeStringList(track.platformStations || [], SCHEMA_LIMITS.stationsMaxItems),
    participationMethod: sanitizeString(track.participationMethod || '', SCHEMA_LIMITS.participationMethod),
    participationResultsSummary: sanitizeString(track.participationResultsSummary || '', SCHEMA_LIMITS.participationResultsSummary),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    await setDoc(doc(db, 'tracks', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTrack(trackId: string): Promise<void> {
  const path = `tracks/${trackId}`;
  try {
    await deleteDoc(doc(db, 'tracks', trackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SaveEvidenceInput {
  id?: string;
  title: string;
  description: string;
  trackId: string;
  mediaType: MediaType;
  executionDate: string;
  externalUrl: string;
  file?: File | null;
  existingEvidence?: EvidenceItem | null;
  onProgress?: (percent: number) => void;
}

export async function saveEvidence(input: SaveEvidenceInput): Promise<EvidenceItem> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل دخول المسؤولة لإضافة أو تعديل الشواهد.');

  const isEdit = Boolean(input.id && input.existingEvidence);
  const evidenceId = isEdit && input.id ? input.id : generateSafeId('ev');

  let fileId = input.existingEvidence?.fileId || '';
  let fileName = input.existingEvidence?.fileName || '';
  let mimeType = input.existingEvidence?.mimeType || '';
  let fileSize = input.existingEvidence?.fileSize || 0;
  let chunkCount = input.existingEvidence?.chunkCount || 0;
  let thumbnailDataUrl = input.existingEvidence?.thumbnailDataUrl || '';

  // Handle new uploaded file (Image or PDF)
  if ((input.mediaType === 'image' || input.mediaType === 'pdf') && input.file) {
    const file = input.file;
    if (file.size > SCHEMA_LIMITS.maxFileBytes) {
      throw new Error('حجم الملف يتجاوز الحد المسموح (4 ميجابايت). يرجى ضغط الملف والمحاولة مجددًا.');
    }

    input.onProgress?.(15);

    let fullDataUrl = '';
    if (input.mediaType === 'image') {
      const compressed = await compressImageToDataUrl(file, 1400, 0.82, false);
      fullDataUrl = compressed.dataUrl;
      mimeType = compressed.mimeType;
      fileSize = compressed.sizeBytes;

      // Create compact thumbnail for fast grid loading
      let thumb = await compressImageToDataUrl(file, 440, 0.68, false);
      if (thumb.dataUrl.length > SCHEMA_LIMITS.thumbnailMaxChars) {
        thumb = await compressImageToDataUrl(file, 300, 0.55, false);
      }
      thumbnailDataUrl = thumb.dataUrl.slice(0, SCHEMA_LIMITS.thumbnailMaxChars);
    } else {
      fullDataUrl = await readFileAsDataUrl(file);
      mimeType = file.type || 'application/pdf';
      fileSize = file.size;
      thumbnailDataUrl = '';
    }

    const base64Body = fullDataUrl.includes(',') ? fullDataUrl.split(',')[1] : fullDataUrl;
    const chunks: string[] = [];
    for (let i = 0; i < base64Body.length; i += SCHEMA_LIMITS.chunkMaxChars) {
      chunks.push(base64Body.slice(i, i + SCHEMA_LIMITS.chunkMaxChars));
    }

    if (chunks.length === 0 || chunks.length > SCHEMA_LIMITS.maxChunks) {
      throw new Error('تعذّر حفظ الملف بسبب تجاوز الحد الأقصى للأجزاء المسموح بها.');
    }

    const oldFileId = isEdit ? input.existingEvidence?.fileId || '' : '';
    fileId = generateSafeId('file');
    fileName = sanitizeString(file.name, SCHEMA_LIMITS.fileName);
    chunkCount = chunks.length;

    // 1. Write parent file manifest first (required by Master Gate rule)
    const manifestPath = `evidenceFiles/${fileId}`;
    try {
      await setDoc(doc(db, 'evidenceFiles', fileId), {
        isPublic: true,
        evidenceId,
        fileName,
        mimeType: sanitizeString(mimeType, 100),
        chunkCount,
        createdAt: serverTimestamp(),
        createdBy: uid,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, manifestPath);
    }

    input.onProgress?.(35);

    // 2. Write chunks sequentially with progress feedback
    for (let idx = 0; idx < chunks.length; idx++) {
      const chunkPath = `evidenceFiles/${fileId}/chunks/chunk-${idx}`;
      try {
        await setDoc(doc(db, 'evidenceFiles', fileId, 'chunks', `chunk-${idx}`), {
          isPublic: true,
          index: idx,
          data: chunks[idx],
          createdAt: serverTimestamp(),
          createdBy: uid,
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, chunkPath);
      }
      input.onProgress?.(35 + Math.round(((idx + 1) / chunks.length) * 50));
    }

    // Clean up replaced old file if editing
    if (oldFileId && oldFileId !== fileId) {
      await deleteEvidenceFile(oldFileId).catch(() => undefined);
    }
  } else if (input.mediaType === 'video' || input.mediaType === 'link') {
    fileId = '';
    fileName = '';
    mimeType = '';
    fileSize = 0;
    chunkCount = 0;
    thumbnailDataUrl = '';
  }

  const evidencePath = `evidences/${evidenceId}`;
  const cleanTrackId = VALID_ID_REGEX.test(input.trackId) ? input.trackId : 'general';
  const cleanExternalUrl =
    input.mediaType === 'video' || input.mediaType === 'link'
      ? sanitizeString(input.externalUrl, SCHEMA_LIMITS.externalUrl)
      : '';

  if (isEdit && input.existingEvidence) {
    try {
      await updateDoc(doc(db, 'evidences', evidenceId), {
        isPublic: true,
        title: sanitizeString(input.title, SCHEMA_LIMITS.evidenceTitle),
        description: sanitizeString(input.description || '', SCHEMA_LIMITS.evidenceDescription),
        trackId: cleanTrackId,
        mediaType: input.mediaType,
        executionDate: sanitizeString(input.executionDate, SCHEMA_LIMITS.executionDate),
        externalUrl: cleanExternalUrl,
        fileId,
        fileName,
        mimeType,
        fileSize,
        chunkCount,
        thumbnailDataUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, evidencePath);
    }
  } else {
    try {
      await setDoc(doc(db, 'evidences', evidenceId), {
        isPublic: true,
        title: sanitizeString(input.title, SCHEMA_LIMITS.evidenceTitle),
        description: sanitizeString(input.description || '', SCHEMA_LIMITS.evidenceDescription),
        trackId: cleanTrackId,
        mediaType: input.mediaType,
        executionDate: sanitizeString(input.executionDate, SCHEMA_LIMITS.executionDate),
        externalUrl: cleanExternalUrl,
        fileId,
        fileName,
        mimeType,
        fileSize,
        chunkCount,
        thumbnailDataUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: uid,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, evidencePath);
    }
  }

  input.onProgress?.(100);

  return {
    id: evidenceId,
    isPublic: true,
    title: sanitizeString(input.title, SCHEMA_LIMITS.evidenceTitle),
    description: sanitizeString(input.description || '', SCHEMA_LIMITS.evidenceDescription),
    trackId: cleanTrackId,
    mediaType: input.mediaType,
    executionDate: sanitizeString(input.executionDate, SCHEMA_LIMITS.executionDate),
    externalUrl: cleanExternalUrl,
    fileId,
    fileName,
    mimeType,
    fileSize,
    chunkCount,
    thumbnailDataUrl,
    createdBy: input.existingEvidence?.createdBy || uid,
  };
}

export async function deleteEvidenceFile(fileId: string): Promise<void> {
  if (!fileId) return;
  try {
    const chunksSnap = await getDocs(query(collection(db, 'evidenceFiles', fileId, 'chunks'), limit(25)));
    for (const chunkDoc of chunksSnap.docs) {
      await deleteDoc(chunkDoc.ref);
    }
    await deleteDoc(doc(db, 'evidenceFiles', fileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `evidenceFiles/${fileId}`);
  }
}

export async function deleteEvidence(evidence: EvidenceItem): Promise<void> {
  const path = `evidences/${evidence.id}`;
  try {
    if (evidence.fileId) {
      await deleteEvidenceFile(evidence.fileId);
    }
    await deleteDoc(doc(db, 'evidences', evidence.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteLogo(assetId: 'moe-logo' | 'school-logo', file: File, label: string): Promise<SiteAsset> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل دخول المسؤولة لرفع الشعار الرسمي.');

  const compressed = await compressImageToDataUrl(file, 360, 0.88, true);
  if (compressed.dataUrl.length > SCHEMA_LIMITS.logoMaxChars) {
    throw new Error('حجم صورة الشعار كبير جدًا. يرجى اختيار صورة أصغر.');
  }

  const path = `siteAssets/${assetId}`;
  try {
    await setDoc(doc(db, 'siteAssets', assetId), {
      isPublic: true,
      label: sanitizeString(label, 120),
      dataUrl: compressed.dataUrl,
      mimeType: sanitizeString(compressed.mimeType, 80),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    id: assetId,
    isPublic: true,
    label,
    dataUrl: compressed.dataUrl,
    mimeType: compressed.mimeType,
    updatedBy: uid,
  };
}

export async function deleteSiteLogo(assetId: 'moe-logo' | 'school-logo'): Promise<void> {
  const path = `siteAssets/${assetId}`;
  try {
    await deleteDoc(doc(db, 'siteAssets', assetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function initializeTracksInCloud(tracks: ProgramTrack[]): Promise<void> {
  for (const track of tracks) {
    await saveTrack(track);
  }
}

export async function fetchImpactMeasurement(): Promise<ImpactMeasurement> {
  const path = 'impactMeasurement/main';
  try {
    const snap = await getDoc(doc(db, 'impactMeasurement', 'main'));
    if (!snap.exists()) {
      return DEFAULT_IMPACT_MEASUREMENT;
    }
    const raw = snap.data() as Partial<ImpactMeasurement>;
    return {
      ...DEFAULT_IMPACT_MEASUREMENT,
      ...raw,
      acquiredSkills: Array.isArray(raw.acquiredSkills) ? raw.acquiredSkills : [],
      recommendations: Array.isArray(raw.recommendations) ? raw.recommendations : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveImpactMeasurement(data: ImpactMeasurement): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل دخول المسؤولة لحفظ بيانات قياس الأثر.');

  const path = 'impactMeasurement/main';
  const payload = {
    isPublic: true,
    beforeAwarenessPercent: sanitizePercent(data.beforeAwarenessPercent, 0, 100),
    afterAwarenessPercent: sanitizePercent(data.afterAwarenessPercent, 0, 100),
    beforeAwarenessLevel: sanitizeString(data.beforeAwarenessLevel || '', SCHEMA_LIMITS.awarenessLevel),
    afterAwarenessLevel: sanitizeString(data.afterAwarenessLevel || '', SCHEMA_LIMITS.awarenessLevel),
    improvementPercent: sanitizePercent(data.improvementPercent, -100, 1000),
    impactResultsSummary: sanitizeString(data.impactResultsSummary || '', SCHEMA_LIMITS.impactText),
    actualImpact: sanitizeString(data.actualImpact || '', SCHEMA_LIMITS.impactText),
    acquiredSkills: sanitizeStringList(data.acquiredSkills || [], SCHEMA_LIMITS.listMaxItems),
    recommendations: sanitizeStringList(data.recommendations || [], SCHEMA_LIMITS.listMaxItems),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    await setDoc(doc(db, 'impactMeasurement', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
