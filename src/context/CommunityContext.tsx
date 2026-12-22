import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, signInWithGoogle, signOutUser } from '../firebase';
import { createInitialPreviewDataset } from '../data/seedData';
import {
  AppLanguage,
  AppTheme,
  BLUEPRINT_LIMITS,
  CommunityEventRecord,
  ComplaintCategory,
  ComplaintRecord,
  DueStatus,
  GateLogRecord,
  NotificationRecord,
  PaymentMethod,
  PaymentRecord,
  PropertyRecord,
  ReconciliationRecord,
  UserRole,
  VisitorRecord,
} from '../types/community';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface CommunityContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  isCloudMode: boolean;
  workspaceSeeded: boolean;
  loadingData: boolean;
  dataError: string | null;
  role: UserRole;
  setRole: (role: UserRole) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  isOffline: boolean;
  setIsOffline: (offline: boolean) => void;
  selectedPropertyId: string;
  setSelectedPropertyId: (id: string) => void;
  selectedProperty: PropertyRecord | null;
  memberProperties: PropertyRecord[];
  properties: PropertyRecord[];
  payments: PaymentRecord[];
  complaints: ComplaintRecord[];
  visitors: VisitorRecord[];
  events: CommunityEventRecord[];
  notifications: NotificationRecord[];
  gateLogs: GateLogRecord[];
  reconciliations: ReconciliationRecord[];
  unreadNotificationCount: number;
  pendingOfflineCount: number;
  toast: ToastMessage | null;
  showToast: (type: ToastMessage['type'], text: string) => void;
  dismissToast: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  seedCloudWorkspace: () => Promise<void>;
  refreshCloudData: () => Promise<void>;
  recordPayment: (input: {
    propertyId: string;
    amount: number;
    method: PaymentMethod;
    referenceNo: string;
    chargeLabel: string;
    collectedByRole: 'member' | 'agent';
    collectorName: string;
  }) => Promise<PaymentRecord | null>;
  syncOfflineQueue: () => Promise<void>;
  createComplaint: (input: {
    propertyId: string;
    category: ComplaintCategory;
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    attachmentName: string;
  }) => Promise<ComplaintRecord | null>;
  reopenComplaint: (complaintId: string) => Promise<void>;
  createVisitorPass: (input: {
    propertyId: string;
    visitorName: string;
    visitorPhone: string;
    purpose: string;
    vehicleNo: string;
    expectedArrival: string;
    validUntil: string;
    entryType: 'invited' | 'walk_in';
  }) => Promise<VisitorRecord | null>;
  updateVisitorStatus: (
    visitorId: string,
    action: 'approve' | 'reject' | 'check_in' | 'check_out',
    notes?: string
  ) => Promise<{ ok: boolean; reason?: string }>;
  toggleEventRsvp: (eventId: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  submitDailyReconciliation: (input: {
    agentName: string;
    sector: string;
    totalAmount: number;
    cashAmount: number;
    digitalAmount: number;
    transactionCount: number;
  }) => Promise<ReconciliationRecord | null>;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const id = `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
  return id.slice(0, 60);
}

function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const initialPreview = useMemo(() => createInitialPreviewDataset('local-preview'), []);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [workspaceSeeded, setWorkspaceSeeded] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [role, setRoleState] = useState<UserRole>('member');
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [theme, setThemeState] = useState<AppTheme>('light');
  const [isOffline, setIsOffline] = useState(false);

  const [properties, setProperties] = useState<PropertyRecord[]>(initialPreview.properties);
  const [payments, setPayments] = useState<PaymentRecord[]>(initialPreview.payments);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>(initialPreview.complaints);
  const [visitors, setVisitors] = useState<VisitorRecord[]>(initialPreview.visitors);
  const [events, setEvents] = useState<CommunityEventRecord[]>(initialPreview.events);
  const [notifications, setNotifications] = useState<NotificationRecord[]>(initialPreview.notifications);
  const [gateLogs, setGateLogs] = useState<GateLogRecord[]>(initialPreview.gateLogs);
  const [reconciliations, setReconciliations] = useState<ReconciliationRecord[]>(initialPreview.reconciliations);

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(initialPreview.properties[0]?.id || '');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const isCloudMode = Boolean(firebaseUser);

  const showToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = String(Date.now());
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Sync light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Sync RTL / LTR direction on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dir = language === 'ur' ? 'rtl' : 'ltr';
    root.lang = language;
  }, [language]);

  // Load user cloud collections (owner-scoped + bounded limit)
  const loadCloudCollections = useCallback(async (uid: string) => {
    setLoadingData(true);
    setDataError(null);
    try {
      const fetchCol = async <T,>(colName: string): Promise<T[]> => {
        try {
          const q = query(collection(db, colName), where('ownerId', '==', uid), limit(50));
          const snap = await getDocs(q);
          return snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...raw,
              id: d.id,
              createdAtIso: tsToIso(raw.createdAt),
              updatedAtIso: tsToIso(raw.updatedAt),
            } as T;
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, colName);
        }
      };

      const [props, pays, cmps, vis, evts, ntfs, logs, recs] = await Promise.all([
        fetchCol<PropertyRecord>('properties'),
        fetchCol<PaymentRecord>('payments'),
        fetchCol<ComplaintRecord>('complaints'),
        fetchCol<VisitorRecord>('visitors'),
        fetchCol<CommunityEventRecord>('events'),
        fetchCol<NotificationRecord>('notifications'),
        fetchCol<GateLogRecord>('gateLogs'),
        fetchCol<ReconciliationRecord>('reconciliations'),
      ]);

      const byNewest = <T extends { createdAtIso?: string }>(arr: T[]) =>
        [...arr].sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));

      setProperties(props);
      setPayments(byNewest(pays));
      setComplaints(byNewest(cmps));
      setVisitors(byNewest(vis));
      setEvents(byNewest(evts));
      setNotifications(byNewest(ntfs));
      setGateLogs(byNewest(logs));
      setReconciliations(byNewest(recs));

      const firstMemberProp = props.find((p) => p.isMemberOwned) || props[0];
      setSelectedPropertyId(firstMemberProp?.id || '');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load cloud records.';
      setDataError(msg);
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        // Return cleanly to local interactive preview data
        const preview = createInitialPreviewDataset('local-preview');
        setProperties(preview.properties);
        setPayments(preview.payments);
        setComplaints(preview.complaints);
        setVisitors(preview.visitors);
        setEvents(preview.events);
        setNotifications(preview.notifications);
        setGateLogs(preview.gateLogs);
        setReconciliations(preview.reconciliations);
        setSelectedPropertyId(preview.properties[0]?.id || '');
        setWorkspaceSeeded(false);
        setDataError(null);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }

        if (!userSnap.exists()) {
          try {
            await setDoc(userRef, {
              uid: user.uid,
              displayName: sanitizeText(user.displayName || 'Community Member', 120),
              email: sanitizeText(user.email || '', 180),
              activeRole: 'member',
              language: 'en',
              theme: 'light',
              communityName: 'Arbor Grove Enclave',
              workspaceSeeded: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setWorkspaceSeeded(false);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
          }
        } else {
          const profile = userSnap.data();
          if (profile.activeRole === 'member' || profile.activeRole === 'agent' || profile.activeRole === 'guard') {
            setRoleState(profile.activeRole);
          }
          if (profile.language === 'en' || profile.language === 'ur') {
            setLanguageState(profile.language);
          }
          if (profile.theme === 'light' || profile.theme === 'dark') {
            setThemeState(profile.theme);
          }
          setWorkspaceSeeded(Boolean(profile.workspaceSeeded));
        }

        await loadCloudCollections(user.uid);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to initialize cloud profile.';
        setDataError(msg);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [loadCloudCollections]);

  const updateUserPrefs = useCallback(
    async (patch: Partial<{ activeRole: UserRole; language: AppLanguage; theme: AppTheme }>) => {
      if (!firebaseUser) return;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser]
  );

  const setRole = useCallback(
    (next: UserRole) => {
      setRoleState(next);
      void updateUserPrefs({ activeRole: next });
    },
    [updateUserPrefs]
  );

  const setLanguage = useCallback(
    (next: AppLanguage) => {
      setLanguageState(next);
      void updateUserPrefs({ language: next });
    },
    [updateUserPrefs]
  );

  const setTheme = useCallback(
    (next: AppTheme) => {
      setThemeState(next);
      void updateUserPrefs({ theme: next });
    },
    [updateUserPrefs]
  );

  const signIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      showToast('success', 'Signed in with Google. Cloud sync is active.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      showToast('error', msg);
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    try {
      await signOutUser();
      showToast('info', 'Signed out. Returned to local preview mode.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-out failed.';
      showToast('error', msg);
    }
  }, [showToast]);

  // Explicit user-triggered bounded seeding (<= 10 docs total) guarded by workspaceSeeded sentinel
  const seedCloudWorkspace = useCallback(async () => {
    if (!firebaseUser) return;
    if (workspaceSeeded) {
      showToast('info', 'Sample workspace is already loaded.');
      return;
    }

    setLoadingData(true);
    try {
      const uid = firebaseUser.uid;
      const sample = createInitialPreviewDataset(uid);
      const batch = writeBatch(db);

      // Strictly bounded to 10 operational documents + 1 profile sentinel update
      const seededProps = sample.properties.slice(0, 3); // 3 properties
      const seededPayments = sample.payments.slice(0, 1); // 1 payment
      const seededComplaints = sample.complaints.slice(0, 1); // 1 complaint
      const seededVisitors = sample.visitors.slice(0, 2); // 2 visitors
      const seededEvents = sample.events.slice(0, 1); // 1 event
      const seededNotifications = sample.notifications.slice(0, 1); // 1 notification
      const seededLogs = sample.gateLogs.filter((l) => l.visitorId === 'vis_9012').slice(0, 1); // 1 gate log matching seeded visitor

      seededProps.forEach((p) => {
        const ref = doc(db, 'properties', `${uid.slice(0, 8)}_${p.id}`);
        batch.set(ref, {
          ownerId: uid,
          propertyCode: p.propertyCode,
          type: p.type,
          title: p.title,
          sector: p.sector,
          block: p.block,
          street: p.street,
          areaSize: p.areaSize,
          ownerName: p.ownerName,
          residentPhone: p.residentPhone,
          occupancyStatus: p.occupancyStatus,
          monthlyDues: p.monthlyDues,
          outstandingDues: p.outstandingDues,
          dueStatus: p.dueStatus,
          lastPaymentAmount: p.lastPaymentAmount,
          lastPaymentDate: p.lastPaymentDate,
          isMemberOwned: p.isMemberOwned,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const propIdMap = (oldId: string) => `${uid.slice(0, 8)}_${oldId}`;

      seededPayments.forEach((pay) => {
        const ref = doc(db, 'payments', `${uid.slice(0, 8)}_${pay.id}`);
        batch.set(ref, {
          ownerId: uid,
          propertyId: propIdMap(pay.propertyId),
          propertyCode: pay.propertyCode,
          residentName: pay.residentName,
          receiptNo: pay.receiptNo,
          amount: pay.amount,
          method: pay.method,
          referenceNo: pay.referenceNo,
          status: pay.status,
          collectedByRole: pay.collectedByRole,
          collectorName: pay.collectorName,
          chargeLabel: pay.chargeLabel,
          reconciled: pay.reconciled,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      seededComplaints.forEach((cmp) => {
        const ref = doc(db, 'complaints', `${uid.slice(0, 8)}_${cmp.id}`);
        batch.set(ref, {
          ownerId: uid,
          propertyId: propIdMap(cmp.propertyId),
          propertyCode: cmp.propertyCode,
          referenceNo: cmp.referenceNo,
          category: cmp.category,
          title: cmp.title,
          description: cmp.description,
          priority: cmp.priority,
          status: cmp.status,
          staffResponse: cmp.staffResponse,
          attachmentName: cmp.attachmentName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      seededVisitors.forEach((vis) => {
        const ref = doc(db, 'visitors', `${uid.slice(0, 8)}_${vis.id}`);
        batch.set(ref, {
          ownerId: uid,
          propertyId: propIdMap(vis.propertyId),
          propertyCode: vis.propertyCode,
          hostName: vis.hostName,
          passCode: vis.passCode,
          visitorName: vis.visitorName,
          visitorPhone: vis.visitorPhone,
          purpose: vis.purpose,
          vehicleNo: vis.vehicleNo,
          expectedArrival: vis.expectedArrival,
          validUntil: vis.validUntil,
          status: vis.status,
          entryType: vis.entryType,
          gateName: vis.gateName,
          checkedInAt: vis.checkedInAt,
          checkedOutAt: vis.checkedOutAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      seededEvents.forEach((evt) => {
        const ref = doc(db, 'events', `${uid.slice(0, 8)}_${evt.id}`);
        batch.set(ref, {
          ownerId: uid,
          kind: evt.kind,
          title: evt.title,
          summary: evt.summary,
          eventDate: evt.eventDate,
          location: evt.location,
          rsvpStatus: evt.rsvpStatus,
          attendeeCount: evt.attendeeCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      seededNotifications.forEach((ntf) => {
        const ref = doc(db, 'notifications', `${uid.slice(0, 8)}_${ntf.id}`);
        batch.set(ref, {
          ownerId: uid,
          category: ntf.category,
          title: ntf.title,
          message: ntf.message,
          channel: ntf.channel,
          whatsappStatus: ntf.whatsappStatus,
          read: ntf.read,
          deepLinkTarget: ntf.deepLinkTarget,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      seededLogs.forEach((log) => {
        const ref = doc(db, 'gateLogs', `${uid.slice(0, 8)}_${log.id}`);
        batch.set(ref, {
          ownerId: uid,
          visitorId: `${uid.slice(0, 8)}_${log.visitorId}`,
          visitorName: log.visitorName,
          propertyCode: log.propertyCode,
          action: log.action,
          gateName: log.gateName,
          guardName: log.guardName,
          notes: log.notes,
          createdAt: serverTimestamp(),
        });
      });

      batch.update(doc(db, 'users', uid), {
        workspaceSeeded: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setWorkspaceSeeded(true);
      await loadCloudCollections(uid);
      showToast('success', 'Arbor Grove Enclave sample workspace loaded to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'workspace_seed_batch');
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, workspaceSeeded, loadCloudCollections, showToast]);

  const refreshCloudData = useCallback(async () => {
    if (!firebaseUser) return;
    await loadCloudCollections(firebaseUser.uid);
    showToast('info', 'Workspace records refreshed.');
  }, [firebaseUser, loadCloudCollections, showToast]);

  const recordPayment: CommunityContextValue['recordPayment'] = useCallback(
    async (input) => {
      const prop = properties.find((p) => p.id === input.propertyId);
      if (!prop || input.amount <= 0) {
        showToast('error', 'Enter a valid property and positive payment amount.');
        return null;
      }

      const ownerId = firebaseUser?.uid || 'local-preview';
      const id = makeDocId('pay');
      const receiptNo = `RCP-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      const remaining = Math.max(0, prop.outstandingDues - input.amount);
      const nextDueStatus: DueStatus = remaining === 0 ? 'paid' : 'partial';
      const payStatus: PaymentRecord['status'] = isOffline
        ? 'pending_sync'
        : remaining === 0
        ? 'paid'
        : 'partial';
      const todayLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });

      const newPayment: PaymentRecord = {
        id,
        ownerId,
        propertyId: prop.id,
        propertyCode: prop.propertyCode,
        residentName: prop.ownerName,
        receiptNo,
        amount: input.amount,
        method: input.method,
        referenceNo: sanitizeText(input.referenceNo || receiptNo, BLUEPRINT_LIMITS.referenceMax),
        status: payStatus,
        collectedByRole: input.collectedByRole,
        collectorName: sanitizeText(input.collectorName, 120),
        chargeLabel: sanitizeText(input.chargeLabel, 160),
        reconciled: false,
        createdAtIso: new Date().toISOString(),
      };

      const notifId = makeDocId('ntf');
      const newNotif: NotificationRecord = {
        id: notifId,
        ownerId,
        category: 'billing',
        title: `Payment received — ${prop.propertyCode}`,
        message: `Receipt ${receiptNo} issued for PKR ${input.amount.toLocaleString()} (${input.method.replace('_', ' ')}). Remaining balance: PKR ${remaining.toLocaleString()}.`,
        channel: 'in_app',
        whatsappStatus: 'delivered',
        read: false,
        deepLinkTarget: 'services:financials',
        createdAtIso: new Date().toISOString(),
      };

      if (firebaseUser && !isOffline) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'payments', id), {
            ownerId,
            propertyId: prop.id,
            propertyCode: prop.propertyCode,
            residentName: prop.ownerName,
            receiptNo,
            amount: input.amount,
            method: input.method,
            referenceNo: newPayment.referenceNo,
            status: payStatus,
            collectedByRole: input.collectedByRole,
            collectorName: newPayment.collectorName,
            chargeLabel: newPayment.chargeLabel,
            reconciled: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          batch.update(doc(db, 'properties', prop.id), {
            outstandingDues: remaining,
            dueStatus: nextDueStatus,
            lastPaymentAmount: input.amount,
            lastPaymentDate: todayLabel,
            updatedAt: serverTimestamp(),
          });

          batch.set(doc(db, 'notifications', notifId), {
            ownerId,
            category: newNotif.category,
            title: newNotif.title,
            message: newNotif.message,
            channel: newNotif.channel,
            whatsappStatus: newNotif.whatsappStatus,
            read: false,
            deepLinkTarget: newNotif.deepLinkTarget,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `payments/${id}`);
        }
      }

      setPayments((prev) => [newPayment, ...prev]);
      setProperties((prev) =>
        prev.map((p) =>
          p.id === prop.id
            ? {
                ...p,
                outstandingDues: remaining,
                dueStatus: nextDueStatus,
                lastPaymentAmount: input.amount,
                lastPaymentDate: todayLabel,
              }
            : p
        )
      );
      setNotifications((prev) => [newNotif, ...prev]);

      showToast(
        'success',
        isOffline
          ? `Saved offline (${receiptNo}). Ready to sync when online.`
          : `Payment confirmed. Receipt ${receiptNo} issued.`
      );
      return newPayment;
    },
    [properties, firebaseUser, isOffline, showToast]
  );

  const syncOfflineQueue = useCallback(async () => {
    const queued = payments.filter((p) => p.status === 'pending_sync');
    if (queued.length === 0) {
      setIsOffline(false);
      showToast('info', 'No queued payments to sync.');
      return;
    }

    if (firebaseUser) {
      try {
        const batch = writeBatch(db);
        queued.forEach((pay) => {
          const prop = properties.find((p) => p.id === pay.propertyId);
          batch.set(doc(db, 'payments', pay.id), {
            ownerId: firebaseUser.uid,
            propertyId: pay.propertyId,
            propertyCode: pay.propertyCode,
            residentName: pay.residentName,
            receiptNo: pay.receiptNo,
            amount: pay.amount,
            method: pay.method,
            referenceNo: pay.referenceNo,
            status: 'paid',
            collectedByRole: pay.collectedByRole,
            collectorName: pay.collectorName,
            chargeLabel: pay.chargeLabel,
            reconciled: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (prop) {
            batch.update(doc(db, 'properties', prop.id), {
              outstandingDues: prop.outstandingDues,
              dueStatus: prop.dueStatus,
              lastPaymentAmount: prop.lastPaymentAmount,
              lastPaymentDate: prop.lastPaymentDate,
              updatedAt: serverTimestamp(),
            });
          }
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'payments_offline_sync');
      }
    }

    setPayments((prev) => prev.map((p) => (p.status === 'pending_sync' ? { ...p, status: 'paid' } : p)));
    setIsOffline(false);
    showToast('success', `Synced ${queued.length} queued payment${queued.length > 1 ? 's' : ''} cleanly.`);
  }, [payments, properties, firebaseUser, showToast]);

  const createComplaint: CommunityContextValue['createComplaint'] = useCallback(
    async (input) => {
      const prop = properties.find((p) => p.id === input.propertyId);
      const cleanTitle = sanitizeText(input.title, BLUEPRINT_LIMITS.titleMax);
      const cleanDesc = sanitizeText(input.description, BLUEPRINT_LIMITS.descriptionMax);
      if (!prop || cleanTitle.length < 3 || cleanDesc.length < 5) {
        showToast('error', 'Provide a title (3+ chars) and description (5+ chars).');
        return null;
      }

      const ownerId = firebaseUser?.uid || 'local-preview';
      const id = makeDocId('cmp');
      const referenceNo = `CMP-2026-${Math.floor(4200 + Math.random() * 5700)}`;
      const nowIso = new Date().toISOString();

      const record: ComplaintRecord = {
        id,
        ownerId,
        propertyId: prop.id,
        propertyCode: prop.propertyCode,
        referenceNo,
        category: input.category,
        title: cleanTitle,
        description: cleanDesc,
        priority: input.priority,
        status: 'submitted',
        staffResponse: 'Ticket registered with Estate Helpdesk. Supervisor assignment pending.',
        attachmentName: sanitizeText(input.attachmentName || '', 120),
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'complaints', id), {
            ownerId,
            propertyId: record.propertyId,
            propertyCode: record.propertyCode,
            referenceNo: record.referenceNo,
            category: record.category,
            title: record.title,
            description: record.description,
            priority: record.priority,
            status: record.status,
            staffResponse: record.staffResponse,
            attachmentName: record.attachmentName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `complaints/${id}`);
        }
      }

      setComplaints((prev) => [record, ...prev]);
      showToast('success', `Complaint ${referenceNo} registered.`);
      return record;
    },
    [properties, firebaseUser, showToast]
  );

  const reopenComplaint = useCallback(
    async (complaintId: string) => {
      const target = complaints.find((c) => c.id === complaintId);
      if (!target) return;

      const nextResponse = 'Reopened by resident for follow-up inspection.';
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'complaints', complaintId), {
            status: 'reopened',
            staffResponse: nextResponse,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `complaints/${complaintId}`);
        }
      }

      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? { ...c, status: 'reopened', staffResponse: nextResponse, updatedAtIso: new Date().toISOString() }
            : c
        )
      );
      showToast('info', `Complaint ${target.referenceNo} reopened.`);
    },
    [complaints, firebaseUser, showToast]
  );

  const createVisitorPass: CommunityContextValue['createVisitorPass'] = useCallback(
    async (input) => {
      const prop = properties.find((p) => p.id === input.propertyId);
      const cleanName = sanitizeText(input.visitorName, 120);
      const cleanPhone = sanitizeText(input.visitorPhone, BLUEPRINT_LIMITS.phoneMax);
      const cleanPurpose = sanitizeText(input.purpose, 120);
      if (!prop || cleanName.length < 2 || cleanPhone.length < 5) {
        showToast('error', 'Enter visitor name and valid contact number.');
        return null;
      }

      const ownerId = firebaseUser?.uid || 'local-preview';
      const id = makeDocId('vis');
      const codePrefix = input.entryType === 'walk_in' ? 'WALK' : 'PASS';
      const passCode = `${codePrefix}-${Math.floor(1000 + Math.random() * 8999)}`;
      const status = input.entryType === 'walk_in' ? 'pending_approval' : 'expected';
      const nowIso = new Date().toISOString();

      const record: VisitorRecord = {
        id,
        ownerId,
        propertyId: prop.id,
        propertyCode: prop.propertyCode,
        hostName: prop.ownerName,
        passCode,
        visitorName: cleanName,
        visitorPhone: cleanPhone,
        purpose: cleanPurpose || 'Personal Visit',
        vehicleNo: sanitizeText(input.vehicleNo || 'On Foot', 30),
        expectedArrival: sanitizeText(input.expectedArrival || 'Today', 60),
        validUntil: sanitizeText(input.validUntil || 'Today, 11:59 PM', 60),
        status,
        entryType: input.entryType,
        gateName: 'Main Gate 1 — North Avenue',
        checkedInAt: '',
        checkedOutAt: '',
        createdAtIso: nowIso,
      };

      const logId = makeDocId('log');
      const notifId = makeDocId('ntf');

      if (firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'visitors', id), {
            ownerId,
            propertyId: record.propertyId,
            propertyCode: record.propertyCode,
            hostName: record.hostName,
            passCode: record.passCode,
            visitorName: record.visitorName,
            visitorPhone: record.visitorPhone,
            purpose: record.purpose,
            vehicleNo: record.vehicleNo,
            expectedArrival: record.expectedArrival,
            validUntil: record.validUntil,
            status: record.status,
            entryType: record.entryType,
            gateName: record.gateName,
            checkedInAt: '',
            checkedOutAt: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (input.entryType === 'walk_in') {
            batch.set(doc(db, 'gateLogs', logId), {
              ownerId,
              visitorId: id,
              visitorName: record.visitorName,
              propertyCode: record.propertyCode,
              action: 'approval_requested',
              gateName: record.gateName,
              guardName: 'Rashid Mehmood (GRD-118)',
              notes: `Walk-in visitor (${record.purpose}) awaiting resident approval.`,
              createdAt: serverTimestamp(),
            });
            batch.set(doc(db, 'notifications', notifId), {
              ownerId,
              category: 'security',
              title: `Gate approval requested — ${record.propertyCode}`,
              message: `${record.visitorName} is at Main Gate 1 (${record.purpose}). Tap to approve or reject.`,
              channel: 'push',
              whatsappStatus: 'delivered',
              read: false,
              deepLinkTarget: 'services:visitors',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `visitors/${id}`);
        }
      }

      setVisitors((prev) => [record, ...prev]);
      if (input.entryType === 'walk_in') {
        setGateLogs((prev) => [
          {
            id: logId,
            ownerId,
            visitorId: id,
            visitorName: record.visitorName,
            propertyCode: record.propertyCode,
            action: 'approval_requested',
            gateName: record.gateName,
            guardName: 'Rashid Mehmood (GRD-118)',
            notes: `Walk-in visitor (${record.purpose}) awaiting resident approval.`,
            createdAtIso: nowIso,
          },
          ...prev,
        ]);
        setNotifications((prev) => [
          {
            id: notifId,
            ownerId,
            category: 'security',
            title: `Gate approval requested — ${record.propertyCode}`,
            message: `${record.visitorName} is at Main Gate 1 (${record.purpose}). Tap to approve or reject.`,
            channel: 'push',
            whatsappStatus: 'delivered',
            read: false,
            deepLinkTarget: 'services:visitors',
            createdAtIso: nowIso,
          },
          ...prev,
        ]);
      }

      showToast(
        'success',
        input.entryType === 'walk_in'
          ? `Walk-in logged (${passCode}). Resident notified.`
          : `QR Pass ${passCode} generated.`
      );
      return record;
    },
    [properties, firebaseUser, showToast]
  );

  const updateVisitorStatus: CommunityContextValue['updateVisitorStatus'] = useCallback(
    async (visitorId, action, notes) => {
      const target = visitors.find((v) => v.id === visitorId);
      if (!target) return { ok: false, reason: 'Pass record not found.' };

      // Prevent duplicate check-in and expired/rejected pass acceptance
      if (action === 'check_in') {
        if (target.status === 'inside') {
          return { ok: false, reason: 'Duplicate check-in blocked: visitor is already inside.' };
        }
        if (target.status === 'expired') {
          return { ok: false, reason: 'Pass expired and cannot be accepted at gate.' };
        }
        if (target.status === 'rejected') {
          return { ok: false, reason: 'Pass was rejected and cannot be checked in.' };
        }
        if (target.status === 'checked_out') {
          return { ok: false, reason: 'Single-use pass has already been completed and checked out.' };
        }
      }

      if (action === 'check_out' && target.status !== 'inside') {
        return { ok: false, reason: 'Only visitors currently inside can be checked out.' };
      }

      const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      const nowLabel = `Today, ${nowTime}`;
      let nextStatus = target.status;
      let checkedInAt = target.checkedInAt;
      let checkedOutAt = target.checkedOutAt;
      let logAction: GateLogRecord['action'] = 'checked_in';
      let defaultNote = '';

      if (action === 'approve') {
        nextStatus = 'expected';
        logAction = 'checked_in';
        defaultNote = 'Resident approved walk-in entry pass.';
      } else if (action === 'reject') {
        nextStatus = 'rejected';
        logAction = 'rejected';
        defaultNote = notes || 'Entry declined at gate / by resident.';
      } else if (action === 'check_in') {
        nextStatus = 'inside';
        checkedInAt = nowLabel;
        logAction = 'checked_in';
        defaultNote = notes || `Pass ${target.passCode} verified at Main Gate 1.`;
      } else if (action === 'check_out') {
        nextStatus = 'checked_out';
        checkedOutAt = nowLabel;
        logAction = 'checked_out';
        defaultNote = notes || `Visitor departed via Main Gate 1.`;
      }

      const ownerId = firebaseUser?.uid || 'local-preview';
      const logId = makeDocId('log');
      const shouldLog = action !== 'approve';

      if (firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'visitors', visitorId), {
            status: nextStatus,
            checkedInAt,
            checkedOutAt,
            updatedAt: serverTimestamp(),
          });

          if (shouldLog) {
            batch.set(doc(db, 'gateLogs', logId), {
              ownerId,
              visitorId,
              visitorName: target.visitorName,
              propertyCode: target.propertyCode,
              action: logAction,
              gateName: target.gateName,
              guardName: 'Rashid Mehmood (GRD-118)',
              notes: sanitizeText(defaultNote, BLUEPRINT_LIMITS.notesMax),
              createdAt: serverTimestamp(),
            });
          }

          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `visitors/${visitorId}`);
        }
      }

      setVisitors((prev) =>
        prev.map((v) =>
          v.id === visitorId ? { ...v, status: nextStatus, checkedInAt, checkedOutAt } : v
        )
      );

      if (shouldLog) {
        setGateLogs((prev) => [
          {
            id: logId,
            ownerId,
            visitorId,
            visitorName: target.visitorName,
            propertyCode: target.propertyCode,
            action: logAction,
            gateName: target.gateName,
            guardName: 'Rashid Mehmood (GRD-118)',
            notes: sanitizeText(defaultNote, BLUEPRINT_LIMITS.notesMax),
            createdAtIso: new Date().toISOString(),
          },
          ...prev,
        ]);
      }

      const labelMap = {
        approve: `Approved ${target.visitorName} for entry.`,
        reject: `Rejected ${target.visitorName}.`,
        check_in: `Verified entry for ${target.visitorName}.`,
        check_out: `Checked out ${target.visitorName}.`,
      };
      showToast(action === 'reject' ? 'info' : 'success', labelMap[action]);
      return { ok: true };
    },
    [visitors, firebaseUser, showToast]
  );

  const toggleEventRsvp = useCallback(
    async (eventId: string) => {
      const target = events.find((e) => e.id === eventId);
      if (!target) return;

      const nextStatus: CommunityEventRecord['rsvpStatus'] =
        target.rsvpStatus === 'going' ? 'none' : 'going';
      const nextCount = Math.max(0, target.attendeeCount + (nextStatus === 'going' ? 1 : -1));

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'events', eventId), {
            rsvpStatus: nextStatus,
            attendeeCount: nextCount,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `events/${eventId}`);
        }
      }

      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId ? { ...e, rsvpStatus: nextStatus, attendeeCount: nextCount } : e
        )
      );
      showToast(
        'success',
        nextStatus === 'going' ? `RSVP confirmed for ${target.title}.` : 'RSVP cancelled.'
      );
    },
    [events, firebaseUser, showToast]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      const target = notifications.find((n) => n.id === notificationId);
      if (!target || target.read) return;

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'notifications', notificationId), {
            read: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
        }
      }

      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
    },
    [notifications, firebaseUser]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;

    if (firebaseUser) {
      try {
        const batch = writeBatch(db);
        unread.forEach((n) => {
          batch.update(doc(db, 'notifications', n.id), {
            read: true,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'notifications_mark_all');
      }
    }

    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('info', 'All notifications marked as read.');
  }, [notifications, firebaseUser, showToast]);

  const submitDailyReconciliation: CommunityContextValue['submitDailyReconciliation'] = useCallback(
    async (input) => {
      if (input.transactionCount <= 0 || input.totalAmount <= 0) {
        showToast('error', 'No unreconciled collections available to submit.');
        return null;
      }

      const ownerId = firebaseUser?.uid || 'local-preview';
      const id = makeDocId('rec');
      const record: ReconciliationRecord = {
        id,
        ownerId,
        agentName: sanitizeText(input.agentName, 120),
        sector: sanitizeText(input.sector, 80),
        totalAmount: input.totalAmount,
        cashAmount: input.cashAmount,
        digitalAmount: input.digitalAmount,
        transactionCount: input.transactionCount,
        status: 'submitted',
        createdAtIso: new Date().toISOString(),
      };

      const unreconciledAgentPayments = payments.filter(
        (p) => p.collectedByRole === 'agent' && !p.reconciled && p.status !== 'pending_sync'
      );

      if (firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'reconciliations', id), {
            ownerId,
            agentName: record.agentName,
            sector: record.sector,
            totalAmount: record.totalAmount,
            cashAmount: record.cashAmount,
            digitalAmount: record.digitalAmount,
            transactionCount: record.transactionCount,
            status: 'submitted',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          unreconciledAgentPayments.forEach((p) => {
            batch.update(doc(db, 'payments', p.id), {
              reconciled: true,
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `reconciliations/${id}`);
        }
      }

      setReconciliations((prev) => [record, ...prev]);
      setPayments((prev) =>
        prev.map((p) =>
          p.collectedByRole === 'agent' && !p.reconciled && p.status !== 'pending_sync'
            ? { ...p, reconciled: true }
            : p
        )
      );
      showToast('success', 'Daily collection summary submitted for accounts reconciliation.');
      return record;
    },
    [payments, firebaseUser, showToast]
  );

  const memberProperties = useMemo(
    () => properties.filter((p) => p.isMemberOwned),
    [properties]
  );

  const selectedProperty = useMemo(() => {
    const found = memberProperties.find((p) => p.id === selectedPropertyId);
    return found || memberProperties[0] || properties[0] || null;
  }, [memberProperties, properties, selectedPropertyId]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const pendingOfflineCount = useMemo(
    () => payments.filter((p) => p.status === 'pending_sync').length,
    [payments]
  );

  const value: CommunityContextValue = {
    authReady,
    firebaseUser,
    isCloudMode,
    workspaceSeeded,
    loadingData,
    dataError,
    role,
    setRole,
    language,
    setLanguage,
    theme,
    setTheme,
    isOffline,
    setIsOffline,
    selectedPropertyId,
    setSelectedPropertyId,
    selectedProperty,
    memberProperties,
    properties,
    payments,
    complaints,
    visitors,
    events,
    notifications,
    gateLogs,
    reconciliations,
    unreadNotificationCount,
    pendingOfflineCount,
    toast,
    showToast,
    dismissToast,
    signIn,
    signOut,
    seedCloudWorkspace,
    refreshCloudData,
    recordPayment,
    syncOfflineQueue,
    createComplaint,
    reopenComplaint,
    createVisitorPass,
    updateVisitorStatus,
    toggleEventRsvp,
    markNotificationRead,
    markAllNotificationsRead,
    submitDailyReconciliation,
  };

  return <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>;
}

export function useCommunity() {
  const ctx = useContext(CommunityContext);
  if (!ctx) throw new Error('useCommunity must be used within CommunityProvider');
  return ctx;
}
