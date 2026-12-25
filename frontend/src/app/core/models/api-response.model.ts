/**
 * Standard API Response envelope matching the backend ApiResponse<T>
 */
export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
  executionId?: string;
  correlationId?: string;
  timestamp?: string;
}

/**
 * Standard Page envelope matching the backend PageDto<T>
 */
export interface PageDto<T> {
  items: T[];
  content?: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}
