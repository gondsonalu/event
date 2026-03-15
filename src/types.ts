export type UserRole = 'student' | 'faculty' | 'departmentHead' | 'admin' | 'superAdmin';

export type EventStatus = 'draft' | 'submitted' | 'facultyReview' | 'facultyApproved' | 'departmentReview' | 'approved' | 'rejected';

export interface User {
  id?: string;
  uid?: string; // For backward compatibility if needed
  name: string;
  email: string;
  role: UserRole;
  isVerified?: boolean;
  createdAt?: string;
  created_at?: string;
}

export interface EventProposal {
  id?: string;
  title: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  venue?: string;
  location?: string;
  expectedAudience: number;
  budget: number;
  equipment: string;
  security: string;
  facultyAdvisor: string;
  status: EventStatus;
  createdBy?: string;
  organizer_id?: string;
  createdAt?: string;
  created_at?: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  userId: string;
  type: string;
  createdAt: string;
}
