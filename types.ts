import { Timestamp } from "firebase/firestore";

export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type UserRole = 'manager' | 'team-lead' | 'member';
export type PageName = 'dashboard' | 'kanban' | 'tasks' | 'inbox' | 'projects' | 'team' | 'chat' | 'reports' | 'settings' | 'my-work' | 'project-detail';
export type TaskGroupKey = 'project' | 'assignee' | 'priority' | 'status' | 'none';
export type TaskColumnKey = 'id' | 'title' | 'status' | 'priority' | 'dueDate' | 'assignees' | 'projectId' | 'creatorId' | 'lastModified';
export type DateRangeFilter = 'all' | 'overdue' | 'this_week' | 'no_date';
export type InboxItemType = 'assignment' | 'comment' | 'mention' | 'status_change' | 'due_date_change' | 'dependency_unblocked';
export type Complexity = 'low' | 'medium' | 'high';
export type ProjectStatus = 'on-track' | 'at-risk' | 'off-track' | 'on-hold' | 'completed';

export interface UserPreferences {
    emailNotifications: {
        assignments: boolean;
        mentions: boolean;
        updates: boolean;
    };
    language: string;
    viewDensity: 'comfortable' | 'compact';
}

export interface Assignee {
  id: string;
  name: string;
  avatar: string;
  role: UserRole;
  email?: string;
  reportsTo?: string; // Manager's ID
  skills: string[];
  teamId?: string;
  hourlyRate?: number;
  preferences?: UserPreferences;
}

export interface Comment {
  id: string;
  authorId: string;
  text: string;
  timestamp: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface FileAttachment {
  id: string;
  name: string; // Original filename for display
  url: string; // Public download URL from Firebase Storage
  storagePath: string; // Full path in Firebase Storage for deletion
  uploaderId: string;
  timestamp: string;
  size: number;
  type: string; // MIME type
  folderId?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  assigneeIds: string[];
  creatorId: string;
  createdAt: string;
  dueDate: string | null;
  lastModified: string;
  comments: Comment[];
  checklist: ChecklistItem[];
  attachmentIds?: string[];
  projectId?: string;
  isPrivate?: boolean;
  blockedBy?: string[];
  blocking?: string[];
  archived?: boolean;
  // New fields for advanced workload calculation
  storyPoints?: number;
  complexity?: Complexity;
  estimatedHours?: number;
  actualHours?: number;
}

export interface Column {
  id: string;
  title: string;
  taskIds: string[];
  wipLimit?: number | null;
}

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface Folder {
  id: string;
  name: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  overview: string;
  keyResources: { title: string; url: string }[];
  statusUpdates: { authorId: string; text: string; timestamp: string }[];
  memberIds: string[];
  status: ProjectStatus;
  taskIds: string[];
  files?: FileAttachment[];
  folders?: Folder[];
  isTemplate?: boolean;
  startDate?: string;
  endDate?: string;
  tags?: string[];
  milestones?: Milestone[];
  blockedByProjects?: string[]; // IDs of projects that block this one
  blockingProjects?: string[]; // IDs of projects blocked by this one
  channelId?: string;
}

export interface Team {
    id: string;
    name: string;
    memberIds: string[];
}

export interface BoardFilters {
  searchTerm?: string;
  assigneeIds?: string[];
  priority?: Priority;
  columnIds?: string[];
}

export interface TasksPageFilters {
    searchTerm: string;
    priorities: Priority[];
    dateRange: DateRangeFilter;
}

export interface CustomView {
    id:string;
    name: string;
    filters: TasksPageFilters;
    sort: { key: TaskColumnKey; order: 'asc' | 'desc' };
    groupBy: TaskGroupKey[];
    visibleColumns: TaskColumnKey[];
}

export interface InboxItem {
  id: string;
  type: InboxItemType;
  text: string;
  senderId: string;
  taskId?: string;
  conversationId?: string;
  timestamp: string;
  isRead: boolean;
  archived: boolean;
  previousValue?: string;
  newValue?: string;
}

export interface ChatMessage {
    id: string;
    conversationId: string; // Can be a channel ID or a DM identifier
    senderId: string;
    text: string;
    timestamp: string;
    reactions?: { [emoji: string]: string[] };
}

export interface ChatChannel {
    id: string;
    name: string;
    description: string;
    memberIds: string[];
    isPrivate: boolean;
}

export interface ArchivingSettings {
    enabled: boolean;
    archiveAfterDays: number;
}