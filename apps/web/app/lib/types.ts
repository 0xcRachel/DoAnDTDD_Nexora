export type Theme = "light" | "dark" | "system";
export type Locale = "vi" | "en";
export type PresenceVisibility = "everyone" | "friends" | "nobody";
export type ConversationType = "dm" | "group";
export type MessageType = "text" | "image" | "file";
export type UserStatus = "active" | "away" | "busy";

export interface NotificationPreferences {
  desktop: boolean;
  sound: boolean;
  mentions_only: boolean;
}

export interface UserSettings {
  theme: Theme;
  locale: Locale;
  timezone: string;
  presence_visibility: PresenceVisibility;
  read_receipts: boolean;
  notification_preferences: NotificationPreferences;
}

export interface User {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  status: UserStatus | string;
  is_online: boolean;
  last_seen_at: string | null;
  created_at: string | null;
}

export interface Me extends User {
  email: string;
  email_verified: boolean;
  is_moderator: boolean;
  settings: UserSettings;
  unread_notifications?: number;
}

export interface AppMeta {
  name: string;
  locale: string;
  max_upload_bytes: number;
}

export interface RealtimeConfig {
  key: string;
  host: string;
  port: number;
  scheme: string;
  auth_endpoint: string;
}

export interface Bootstrap {
  app: AppMeta;
  features: Record<string, boolean>;
  realtime: RealtimeConfig;
  user: Me | null;
}

export interface Attachment {
  id: string;
  original_name: string;
  mime: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  is_image: boolean;
  scan_status: string;
  url: string;
  preview_url: string | null;
  created_at: string | null;
}

export interface ReactionGroup {
  emoji: string;
  count: number;
  user_ids: string[];
}

export interface ReplyPreview {
  id: string;
  seq: number;
  body: string | null;
  sender_id: string;
  type: MessageType;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender: User | null;
  sender_id: string;
  client_id: string | null;
  seq: number;
  type: MessageType;
  body: string | null;
  deleted_at: string | null;
  edited_at: string | null;
  created_at: string;
  updated_at: string | null;
  reply_to?: ReplyPreview | null;
  attachments: Attachment[];
  reactions: ReactionGroup[];
  my_reactions: string[];
  bookmarked: boolean;
}

export interface ConversationLastMessage {
  id: string;
  seq: number;
  body: string | null;
  type: MessageType;
  sender_id: string;
  created_at: string | null;
}

export interface ConversationMember extends User {
  role: "owner" | "admin" | "member" | string;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  title: string | null;
  avatar_url: string | null;
  owner_id: string | null;
  dm_partner?: User | null;
  members?: ConversationMember[];
  member_count?: number;
  last_message?: ConversationLastMessage | null;
  unread_count: number;
  next_seq: number;
  last_read_seq: number;
  role: string | null;
  pinned_at: string | null;
  archived_at: string | null;
  muted_until: string | null;
  history_policy: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface MessagesPage {
  data: Message[];
  meta: {
    has_more: boolean;
    oldest_seq: number | null;
    newest_seq: number | null;
  };
}

export interface SendMessageResult {
  message: Message;
  created: boolean;
}

export interface ContactList {
  friends: User[];
  incoming: { id: string; user: User; created_at: string | null }[];
  outgoing: { id: string; user: User; created_at: string | null }[];
  blocked: User[];
}

export interface Notification {
  id: string;
  type: string;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string | null;
}

export interface NotificationFeed {
  data: Notification[];
  unread_count: number;
}

export interface SavedItem {
  saved_at: string | null;
  conversation: { id: string; type: ConversationType; title: string | null };
  message: Message;
}

export interface SearchHit extends Message {
  conversation: { id: string; type: ConversationType; title: string | null };
}

export interface ReportRow {
  id: string;
  reason: string;
  details: string | null;
  status: "open" | "resolved" | "dismissed";
  created_at: string | null;
  resolved_at: string | null;
  reporter: { id: string; username: string; display_name: string } | null;
  target: { id: string; username: string; display_name: string } | null;
  message: { id: string; body: string | null; sender_id: string; conversation_id: string } | null;
}

/** Realtime envelope broadcast by the API on private channels. */
export interface RealtimeEvent<T = unknown> {
  event_id: string;
  type: string;
  conversation_id?: string;
  seq?: number | null;
  payload: T;
  occurred_at: string;
}
