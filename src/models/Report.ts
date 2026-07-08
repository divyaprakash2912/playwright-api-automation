export interface AsyncReportPayload {
  report_type: string;
  date_range: {
    start_date: string;
    end_date: string;
  };
  dimensions?: string[];
  metrics?: string[];
  filters?: Record<string, any>;
  callback_url?: string;
  format?: 'CSV' | 'JSON' | 'XLSX';
}

export interface AsyncReportResponse {
  report_id: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  report_type: string;
  download_url?: string;
  error?: string;
  initiated_at: string;
  completed_at?: string;
}

export interface SyncReportPayload {
  report_type: string;
  date_range: {
    start_date: string;
    end_date: string;
  };
  dimensions?: string[];
  metrics?: string[];
  filters?: Record<string, any>;
}

export interface SyncReportResponse {
  report_type: string;
  date_range: {
    start_date: string;
    end_date: string;
  };
  data: Record<string, any>[];
  total_rows: number;
  generated_at: string;
}

export interface KamReportPayload {
  account_manager_id: string;
  date_range: {
    start_date: string;
    end_date: string;
  };
  report_type?: string;
  dimensions?: string[];
  metrics?: string[];
  filters?: Record<string, any>;
}

export interface KamReportResponse {
  account_manager_id: string;
  date_range: {
    start_date: string;
    end_date: string;
  };
  data: Record<string, any>[];
  summary?: Record<string, any>;
  generated_at: string;
}

export interface KamConfigurationPayload {
  account_manager_id: string;
  default_metrics?: string[];
  default_dimensions?: string[];
  notification_email?: string;
  schedule?: string;
}

export interface KamSegmentPayload {
  account_manager_id: string;
  segment_name: string;
  criteria: Record<string, any>;
  description?: string;
}
