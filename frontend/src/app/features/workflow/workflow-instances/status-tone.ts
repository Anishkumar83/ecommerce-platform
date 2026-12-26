/** Workflow and run statuses in the colours `app-status-badge` already knows. */
export function statusTone(statusCode: string | null | undefined): string {
  switch (statusCode) {
    case 'PUBLISHED':
    case 'COMPLETED':
      return 'ACTIVE';
    case 'IN_PROGRESS':
      return 'PENDING';
    case 'PAUSED':
      return 'SUSPENDED';
    case 'ACTIVE':
    case 'DRAFT':
    case 'FAILED':
      return statusCode;
    default:
      return 'INACTIVE';
  }
}
