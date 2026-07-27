// ============================================
// Attachment Types
// ============================================

export interface Attachment {
  id: string;
  task_id: string;
  uploaded_by: string;
  file_name: string;
  file_url: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}
