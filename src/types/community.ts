export type UserRole = 'member' | 'agent' | 'guard';
export type AppLanguage = 'en' | 'ur';
export type AppTheme = 'light' | 'dark';

export type MemberTab = 'home' | 'properties' | 'services' | 'notifications' | 'profile';
export type AgentTab = 'dashboard' | 'collect' | 'history' | 'summary' | 'profile';
export type GuardTab = 'gate' | 'scan' | 'visitors' | 'activity' | 'profile';
export type ServiceSubTab = 'financials' | 'complaints' | 'visitors' | 'events';

export type DueStatus = 'paid' | 'unpaid' | 'overdue' | 'partial';
export type PaymentMethod = 'cash' | 'bank_transfer' | 'raast' | 'card' | 'cheque';
export type ComplaintCategory = 'water' | 'electricity' | 'security' | 'sanitation' | 'maintenance' | 'billing';
export type ComplaintStatus = 'submitted' | 'assigned' | 'in_progress' | 'resolved' | 'reopened';
export type VisitorStatus = 'expected' | 'pending_approval' | 'inside' | 'checked_out' | 'rejected' | 'expired';
export type EventKind = 'event' | 'announcement' | 'circular' | 'emergency';
export type NotificationCategory = 'billing' | 'security' | 'complaints' | 'community';

export interface PropertyRecord {
  id: string;
  ownerId: string;
  propertyCode: string;
  type: 'residential' | 'commercial';
  title: string;
  sector: string;
  block: string;
  street: string;
  areaSize: string;
  ownerName: string;
  residentPhone: string;
  occupancyStatus: 'owner_occupied' | 'leased' | 'vacant';
  monthlyDues: number;
  outstandingDues: number;
  dueStatus: DueStatus;
  lastPaymentAmount: number;
  lastPaymentDate: string;
  isMemberOwned: boolean;
  createdAtIso?: string;
}

export interface ChargeLineItem {
  id: string;
  label: string;
  period: string;
  amount: number;
  status: DueStatus;
}

export interface PaymentRecord {
  id: string;
  ownerId: string;
  propertyId: string;
  propertyCode: string;
  residentName: string;
  receiptNo: string;
  amount: number;
  method: PaymentMethod;
  referenceNo: string;
  status: 'paid' | 'partial' | 'pending_sync';
  collectedByRole: 'member' | 'agent';
  collectorName: string;
  chargeLabel: string;
  reconciled: boolean;
  createdAtIso: string;
}

export interface ComplaintRecord {
  id: string;
  ownerId: string;
  propertyId: string;
  propertyCode: string;
  referenceNo: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: ComplaintStatus;
  staffResponse: string;
  attachmentName: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface VisitorRecord {
  id: string;
  ownerId: string;
  propertyId: string;
  propertyCode: string;
  hostName: string;
  passCode: string;
  visitorName: string;
  visitorPhone: string;
  purpose: string;
  vehicleNo: string;
  expectedArrival: string;
  validUntil: string;
  status: VisitorStatus;
  entryType: 'invited' | 'walk_in';
  gateName: string;
  checkedInAt: string;
  checkedOutAt: string;
  createdAtIso: string;
}

export interface CommunityEventRecord {
  id: string;
  ownerId: string;
  kind: EventKind;
  title: string;
  summary: string;
  eventDate: string;
  location: string;
  rsvpStatus: 'none' | 'going' | 'interested';
  attendeeCount: number;
  createdAtIso: string;
}

export interface NotificationRecord {
  id: string;
  ownerId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  channel: 'push' | 'in_app' | 'whatsapp';
  whatsappStatus: 'delivered' | 'read' | 'queued' | 'none';
  read: boolean;
  deepLinkTarget: string;
  createdAtIso: string;
}

export interface GateLogRecord {
  id: string;
  ownerId: string;
  visitorId: string;
  visitorName: string;
  propertyCode: string;
  action: 'checked_in' | 'checked_out' | 'rejected' | 'approval_requested';
  gateName: string;
  guardName: string;
  notes: string;
  createdAtIso: string;
}

export interface ReconciliationRecord {
  id: string;
  ownerId: string;
  agentName: string;
  sector: string;
  totalAmount: number;
  cashAmount: number;
  digitalAmount: number;
  transactionCount: number;
  status: 'pending' | 'submitted';
  createdAtIso: string;
}

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  propertyCodeMax: 32,
  titleMax: 140,
  descriptionMax: 1000,
  phoneMax: 30,
  referenceMax: 64,
  notesMax: 300,
} as const;

export const ASSETS = {
  communityHero: '/src/assets/images/community_enclave_hero_1796998828195.jpg',
  residentAvatar: '/src/assets/images/avatar_resident_member_1796998826118.jpg',
  agentAvatar: '/src/assets/images/avatar_collection_agent_1796998827458.jpg',
  guardAvatar: '/src/assets/images/avatar_security_guard_1796998826579.jpg',
} as const;
