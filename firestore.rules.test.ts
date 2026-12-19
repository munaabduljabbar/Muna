/**
 * Phase 0 Security Rules Specification Test Suite
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules expectations.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: AdversarialCase[] = [
  {
    id: 1,
    name: 'Unauthenticated write to programConfig',
    operation: 'update',
    path: '/programConfig/main',
    auth: null,
    payload: { programTitle: 'Unauthorized Change' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-admin authenticated create on evidences',
    operation: 'create',
    path: '/evidences/ev-unauth',
    auth: { uid: 'visitor-1', email: 'visitor@example.com', email_verified: true },
    payload: { isPublic: true, title: 'Injected Evidence' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Email spoofing with unverified admin email',
    operation: 'update',
    path: '/programConfig/main',
    auth: { uid: 'spoof-uid', email: 't9713962@rg.moe.gov.sa', email_verified: false },
    payload: { programTitle: 'Spoofed Update' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on track creation',
    operation: 'create',
    path: '/tracks/shadow-track',
    auth: { uid: 'admin-uid', email: 't9713962@rg.moe.gov.sa', email_verified: true },
    payload: { isPublic: true, title: 'Track', ghostField: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'PII read attempt on admins collection by non-admin',
    operation: 'get',
    path: '/admins/admin-uid',
    auth: { uid: 'visitor-1', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unfiltered list query attempting to read unpublished evidences',
    operation: 'list',
    path: '/evidences',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Path ID poisoning with invalid characters',
    operation: 'create',
    path: '/evidences/invalid id$with*symbols',
    auth: { uid: 'admin-uid', email: 't9713962@rg.moe.gov.sa', email_verified: true },
    payload: { isPublic: true, title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-spoofed createdAt timestamp',
    operation: 'create',
    path: '/evidences/ev-time',
    auth: { uid: 'admin-uid', email: 't9713962@rg.moe.gov.sa', email_verified: true },
    payload: { isPublic: true, createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Identity spoofing on createdBy field',
    operation: 'create',
    path: '/evidences/ev-spoof-owner',
    auth: { uid: 'admin-uid', email: 't9713962@rg.moe.gov.sa', email_verified: true },
    payload: { isPublic: true, createdBy: 'other-user-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Tampering with immutable createdBy field during update',
    operation: 'update',
    path: '/evidences/ev-1',
    auth: { uid: 'admin-uid', email: 't9713962@rg.moe.gov.sa', email_verified: true },
    payload: { createdBy: 'mutated-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value poisoning with negative metric count',
    operation: 'update',
    path: '/programConfig/main',
    auth: { uid: 'admin-uid', email: 't9713962@rg.moe.gov.sa', email_verified: true },
    payload: { metrics: { initiativesCount: -10 } },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned chunk write without existing parent evidenceFile',
    operation: 'create',
    path: '/evidenceFiles/missing-parent/chunks/0',
    auth: { uid: 'admin-uid', email: 't9713962@rg.moe.gov.sa', email_verified: true },
    payload: { isPublic: true, index: 0, data: 'AAAA' },
    expected: 'PERMISSION_DENIED',
  },
];
