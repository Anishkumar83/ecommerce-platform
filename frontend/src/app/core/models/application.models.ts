export type ApplicationCode =
  | 'ADMIN'
  | 'PARTY'
  | 'WORKFLOW'
  | 'PRODUCT'
  | 'ORDER'
  | 'PAYMENT'
  | 'CAMPAIGN'
  | 'REPORTING'
  | 'PLATFORM';

export interface ApplicationNavigationItem {
  code: string;
  label: string;
  icon: string;
  route: string;
  badge?: string;
  section?: string;
  requiredRoles?: string[];
  requiredPermission?: string;
  requiredPermissions?: string[];
  children?: ApplicationNavigationItem[];
  visible?: boolean;
}

export interface Application {
  code: ApplicationCode;
  name: string;
  description: string;
  icon: string;
  route: string;
  accentColor: string;
  enabled: boolean;
  navigation: ApplicationNavigationItem[];
  requiredRoles?: string[];
  requiredPermissions?: string[];
}

export interface Persona {
  id: string;
  name: string;
  description: string;
  role: string;
  roles: string[];
  permissions: string[];
  defaultApp: ApplicationCode;
  applications: ApplicationCode[];
  avatarBg?: string;
  partyReferenceId?: string;
}
