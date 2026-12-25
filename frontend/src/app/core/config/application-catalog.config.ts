import { Application, Persona } from '../models/application.models';

export const APPLICATION_CATALOG: Application[] = [
  {
    code: 'ADMIN',
    name: 'Commerce Control',
    description: 'Manage users, access and platform security',
    icon: 'shield',
    route: '/admin/dashboard',
    accentColor: '#4f46e5', // royal indigo
    enabled: true,
    requiredRoles: ['PLATFORM_ADMIN', 'PLATFORM_OPERATOR', 'IAM_ADMIN', 'ADMIN'],
    navigation: [
      {
        code: 'admin-dash',
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/admin/dashboard'
      },
      {
        code: 'admin-users',
        label: 'Users',
        icon: 'users',
        route: '/admin/users'
      },
      {
        code: 'admin-roles',
        label: 'Roles',
        icon: 'roles',
        route: '/admin/roles'
      },
      {
        code: 'admin-permissions',
        label: 'Permissions',
        icon: 'permissions',
        route: '/admin/permissions'
      },
      {
        code: 'admin-sessions',
        label: 'Sessions',
        icon: 'sessions',
        route: '/admin/sessions'
      },
      {
        code: 'admin-audit',
        label: 'Audit Logs',
        icon: 'audit',
        route: '/admin/audit-logs'
      },
      {
        code: 'admin-settings',
        label: 'Settings',
        icon: 'settings',
        route: '/admin/settings'
      }
    ]
  },
  {
    code: 'PARTY',
    name: 'People & Organizations',
    description: 'Manage customers, partners, creators and organizations',
    icon: 'users',
    route: '/party/dashboard',
    accentColor: '#10b981', // emerald
    enabled: true,
    requiredRoles: [
      'PLATFORM_ADMIN',
      'PARTY_ADMIN',
      'PARTNER_ADMIN',
      'PARTNER_OPERATOR',
      'SELLER_ADMIN',
      'SELLER_OPERATOR',
      'CREATOR_ADMIN',
      'INFLUENCER_ADMIN'
    ],
    navigation: [
      {
        code: 'party-dash',
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/party/dashboard'
      },
      {
        code: 'party-people',
        label: 'People & Orgs',
        icon: 'parties',
        route: '/party/people'
      },
      {
        code: 'party-network',
        label: 'Party Network',
        icon: 'network',
        route: '/party/network'
      },
      {
        code: 'party-rel',
        label: 'Relationships',
        icon: 'relationships',
        route: '/party/relationships'
      },
      {
        code: 'party-onboarding',
        label: 'Onboarding Pipeline',
        icon: 'onboarding',
        route: '/party/onboarding'
      }
    ]
  },
  {
    code: 'WORKFLOW',
    name: 'Workflows',
    description: 'Design and manage business processes',
    icon: 'workflow',
    route: '/workflow/dashboard',
    accentColor: '#8b5cf6', // purple
    enabled: true,
    requiredRoles: ['PLATFORM_ADMIN', 'WORKFLOW_AUTHOR', 'WORKFLOW_OPERATOR'],
    navigation: [
      {
        code: 'workflow-dash',
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/workflow/dashboard'
      },
      {
        code: 'workflow-list',
        label: 'Workflows',
        icon: 'workflow',
        route: '/workflow/list'
      },
      {
        code: 'workflow-exec',
        label: 'Executions',
        icon: 'workflow-instance',
        route: '/workflow/instances'
      },
      {
        code: 'workflow-sim',
        label: 'Simulator',
        icon: 'workflow-simulator',
        route: '/workflow/simulator'
      }
    ]
  },
  {
    code: 'PRODUCT',
    name: 'Products',
    description: 'Manage products and catalog',
    icon: 'package',
    route: '/product/dashboard',
    accentColor: '#f59e0b', // amber
    enabled: true,
    requiredRoles: ['PLATFORM_ADMIN', 'PRODUCT_ADMIN', 'SELLER_ADMIN', 'SELLER_OPERATOR', 'PARTNER_ADMIN'],
    navigation: [
      {
        code: 'prod-dash',
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/product/dashboard'
      },
      {
        code: 'prod-list',
        label: 'Product Catalog',
        icon: 'package',
        route: '/product/list'
      },
      {
        code: 'prod-cat',
        label: 'Categories',
        icon: 'grid',
        route: '/product/categories'
      },
      {
        code: 'prod-inv',
        label: 'Inventory',
        icon: 'inventory',
        route: '/product/inventory'
      },
      {
        code: 'prod-price',
        label: 'Pricing & Tiers',
        icon: 'pricing',
        route: '/product/pricing'
      }
    ]
  },
  {
    code: 'ORDER',
    name: 'Orders',
    description: 'Manage orders and fulfillment',
    icon: 'shopping-cart',
    route: '/order/dashboard',
    accentColor: '#06b6d4', // vivid cyan
    enabled: true,
    requiredRoles: ['PLATFORM_ADMIN', 'ORDER_OPERATOR', 'SELLER_ADMIN', 'SELLER_OPERATOR', 'PARTNER_ADMIN', 'CUSTOMER'],
    navigation: [
      {
        code: 'order-dash',
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/order/dashboard'
      },
      {
        code: 'order-list',
        label: 'All Orders',
        icon: 'shopping-cart',
        route: '/order/list'
      },
      {
        code: 'order-fulfill',
        label: 'Fulfillment & Shipping',
        icon: 'truck',
        route: '/order/fulfillment'
      },
      {
        code: 'order-returns',
        label: 'Returns & Claims',
        icon: 'returns',
        route: '/order/returns'
      }
    ]
  },
  {
    code: 'PAYMENT',
    name: 'Payments',
    description: 'Manage payments and transactions',
    icon: 'credit-card',
    route: '/payment/dashboard',
    accentColor: '#14b8a6', // teal
    enabled: true,
    requiredRoles: ['PLATFORM_ADMIN', 'PAYMENT_ADMIN', 'FINANCE_OPERATOR', 'PARTNER_ADMIN', 'SELLER_ADMIN'],
    navigation: [
      {
        code: 'pay-dash',
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/payment/dashboard'
      },
      {
        code: 'pay-tx',
        label: 'Transactions',
        icon: 'credit-card',
        route: '/payment/transactions'
      },
      {
        code: 'pay-methods',
        label: 'Payment Methods',
        icon: 'methods',
        route: '/payment/methods'
      },
      {
        code: 'pay-refunds',
        label: 'Refunds & Disputes',
        icon: 'refunds',
        route: '/payment/refunds'
      }
    ]
  },
  {
    code: 'CAMPAIGN',
    name: 'Campaigns',
    description: 'Manage campaigns and promotions',
    icon: 'megaphone',
    route: '/campaign/dashboard',
    accentColor: '#ec4899', // pink
    enabled: true,
    requiredRoles: ['PLATFORM_ADMIN', 'MARKETING_ADMIN', 'CREATOR_ADMIN', 'INFLUENCER_ADMIN', 'PARTNER_ADMIN'],
    navigation: [
      {
        code: 'camp-dash',
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/campaign/dashboard'
      },
      {
        code: 'camp-list',
        label: 'Campaigns',
        icon: 'megaphone',
        route: '/campaign/list'
      },
      {
        code: 'camp-discounts',
        label: 'Discounts & Offers',
        icon: 'discounts',
        route: '/campaign/discounts'
      },
      {
        code: 'camp-coupons',
        label: 'Coupon Codes',
        icon: 'coupons',
        route: '/campaign/coupons'
      }
    ]
  },
  {
    code: 'REPORTING',
    name: 'Reports & Analytics',
    description: 'View reports and platform insights',
    icon: 'bar-chart',
    route: '/reports/dashboard',
    accentColor: '#6366f1', // indigo
    enabled: true,
    requiredRoles: ['PLATFORM_ADMIN', 'ANALYST', 'REPORTING_USER', 'PARTNER_ADMIN', 'SELLER_ADMIN'],
    navigation: [
      {
        code: 'rep-dash',
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/reports/dashboard'
      },
      {
        code: 'rep-analytics',
        label: 'Analytics Explorer',
        icon: 'bar-chart',
        route: '/reports/analytics'
      },
      {
        code: 'rep-list',
        label: 'Standard Reports',
        icon: 'reports',
        route: '/reports/list'
      },
      {
        code: 'rep-exports',
        label: 'Data Exports',
        icon: 'exports',
        route: '/reports/exports'
      }
    ]
  }
];

export const DEVELOPMENT_PERSONAS: Persona[] = [
  {
    id: 'platform-admin',
    name: 'Sarah Chen',
    description: 'Full system administration across all applications and infrastructure',
    role: 'Platform Administrator',
    roles: ['PLATFORM_ADMIN'],
    permissions: ['*'],
    defaultApp: 'ADMIN',
    applications: ['ADMIN', 'PARTY', 'WORKFLOW', 'PRODUCT', 'ORDER', 'PAYMENT', 'CAMPAIGN', 'REPORTING'],
    avatarBg: '#4f46e5',
    partyReferenceId: 'PTY-PLATFORM-001'
  },
  {
    id: 'iam-admin',
    name: 'Alex Rivera',
    description: 'User provisioning, role definitions, sessions and audit logging',
    role: 'Security & Access Administrator',
    roles: ['IAM_ADMIN'],
    permissions: ['USERS_READ', 'USERS_WRITE', 'ROLES_READ', 'ROLES_WRITE', 'PERMISSIONS_READ'],
    defaultApp: 'ADMIN',
    applications: ['ADMIN'],
    avatarBg: '#6366f1',
    partyReferenceId: 'PTY-PLATFORM-001'
  },
  {
    id: 'party-admin',
    name: 'Elena Rostova',
    description: 'Customer profiles, vendors, creator onboarding and ecosystem relations',
    role: 'People & Partner Manager',
    roles: ['PARTY_ADMIN'],
    permissions: ['PARTY_READ', 'PARTY_WRITE', 'RELATIONSHIPS_MANAGE'],
    defaultApp: 'PARTY',
    applications: ['PARTY'],
    avatarBg: '#10b981',
    partyReferenceId: 'PTY-PLATFORM-001'
  },
  {
    id: 'partner-admin',
    name: 'Alice Smith',
    description: 'Partner organization management, alliances and partner networks',
    role: 'Partner Executive (Global Retail Alliance)',
    roles: ['PARTNER_ADMIN'],
    permissions: ['PARTY_READ', 'PARTY_WRITE', 'RELATIONSHIPS_MANAGE'],
    defaultApp: 'PARTY',
    applications: ['PARTY', 'REPORTING'],
    avatarBg: '#6366f1',
    partyReferenceId: 'PTY-PARTNER-001'
  },
  {
    id: 'seller-admin',
    name: 'Charlie Davis',
    description: 'Merchant catalog, store inventory, order processing and supplier relations',
    role: 'Merchant Principal (Apex Electronics)',
    roles: ['SELLER_ADMIN'],
    permissions: ['PARTY_READ', 'PRODUCT_READ', 'PRODUCT_WRITE', 'ORDER_READ'],
    defaultApp: 'PARTY',
    applications: ['PARTY', 'PRODUCT', 'REPORTING'],
    avatarBg: '#f59e0b',
    partyReferenceId: 'PTY-SELLER-001'
  },
  {
    id: 'creator-admin',
    name: 'Emma Watson',
    description: 'Content creator media hub, product endorsements and influencer alliances',
    role: 'Digital Creator (TechVision Media)',
    roles: ['CREATOR_ADMIN'],
    permissions: ['PARTY_READ', 'CAMPAIGN_READ'],
    defaultApp: 'PARTY',
    applications: ['PARTY', 'CAMPAIGN'],
    avatarBg: '#a855f7',
    partyReferenceId: 'PTY-CREATOR-001'
  },
  {
    id: 'influencer-admin',
    name: 'Grace Hopper',
    description: 'Brand influencer representation, campaigns, and commercial partnerships',
    role: 'Brand Influencer (Apex Talent)',
    roles: ['INFLUENCER_ADMIN'],
    permissions: ['PARTY_READ', 'CAMPAIGN_READ'],
    defaultApp: 'PARTY',
    applications: ['PARTY', 'CAMPAIGN'],
    avatarBg: '#ec4899',
    partyReferenceId: 'PTY-INFLUENCER-001'
  },
  {
    id: 'customer-user',
    name: 'John Doe',
    description: 'Consumer account for shopping, order tracking and personal details',
    role: 'End Consumer',
    roles: ['CUSTOMER'],
    permissions: ['ORDER_READ'],
    defaultApp: 'ORDER',
    applications: ['ORDER'],
    avatarBg: '#06b6d4',
    partyReferenceId: 'PTY-CUSTOMER-001'
  },
  {
    id: 'workflow-author',
    name: 'Marcus Vance',
    description: 'Visual workflow designer, transition rules and business logic blueprints',
    role: 'Process Automation Designer',
    roles: ['WORKFLOW_AUTHOR'],
    permissions: ['WORKFLOW_READ', 'WORKFLOW_WRITE', 'WORKFLOW_PUBLISH'],
    defaultApp: 'WORKFLOW',
    applications: ['WORKFLOW'],
    avatarBg: '#8b5cf6'
  },
  {
    id: 'workflow-operator',
    name: 'Priya Sharma',
    description: 'Live instance monitoring, manual state overrides and task triage',
    role: 'Workflow Operations Specialist',
    roles: ['WORKFLOW_OPERATOR'],
    permissions: ['WORKFLOW_READ', 'WORKFLOW_EXECUTE', 'TASK_COMPLETE'],
    defaultApp: 'WORKFLOW',
    applications: ['WORKFLOW'],
    avatarBg: '#a855f7'
  },
  {
    id: 'product-admin',
    name: 'David Kim',
    description: 'Product definitions, variants, inventory, pricing and catalog',
    role: 'Catalog & Product Manager',
    roles: ['PRODUCT_ADMIN'],
    permissions: ['PRODUCT_READ', 'PRODUCT_WRITE', 'CATALOG_MANAGE'],
    defaultApp: 'PRODUCT',
    applications: ['PRODUCT'],
    avatarBg: '#f59e0b'
  },
  {
    id: 'order-operator',
    name: 'Maya Lin',
    description: 'Customer order tracking, shipments, returns and warehouse dispatch',
    role: 'Fulfillment & Order Specialist',
    roles: ['ORDER_OPERATOR'],
    permissions: ['ORDER_READ', 'ORDER_WRITE', 'FULFILLMENT_MANAGE'],
    defaultApp: 'ORDER',
    applications: ['ORDER'],
    avatarBg: '#06b6d4'
  }
];
