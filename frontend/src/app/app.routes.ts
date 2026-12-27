import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { adminGuard, applicationAccessGuard, permissionGuard } from './core/guards/application.guard';
import { AppShellComponent } from './shared/layout/app-shell/app-shell.component';

export const routes: Routes = [
  // Public Auth Routes
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'reset-password',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
  },

  // Signed in, but with nothing to do here, such as a customer
  {
    path: 'no-access',
    canActivate: [authGuard],
    loadComponent: () => import('./features/auth/no-access/no-access.component').then(m => m.NoAccessComponent)
  },

  // Authenticated Application Shell Routes
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'admin/dashboard'
      },

      // ==========================================
      // APPLICATION 1: ADMINISTRATION (/admin/...)
      // ==========================================
      {
        path: 'admin',
        canActivate: [applicationAccessGuard('ADMIN')],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard'
          },
          {
            path: 'dashboard',
            canActivate: [adminGuard],
            loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
          },
          {
            path: 'users',
            children: [
              {
                path: '',
                loadComponent: () => import('./features/users/user-list/user-list.component').then(m => m.UserListComponent)
              },
              {
                path: 'create',
                loadComponent: () => import('./features/users/user-create/user-create.component').then(m => m.UserCreateComponent)
              },
              {
                path: ':id',
                loadComponent: () => import('./features/users/user-detail/user-detail.component').then(m => m.UserDetailComponent)
              }
            ]
          },
          {
            path: 'roles',
            children: [
              {
                path: '',
                loadComponent: () => import('./features/roles/role-list/role-list.component').then(m => m.RoleListComponent)
              },
              {
                path: ':id',
                loadComponent: () => import('./features/roles/role-detail/role-detail.component').then(m => m.RoleDetailComponent)
              }
            ]
          },
          {
            path: 'permissions',
            children: [
              {
                path: '',
                loadComponent: () => import('./features/permissions/permission-list/permission-list.component').then(m => m.PermissionListComponent)
              },
              {
                path: ':id',
                loadComponent: () => import('./features/permissions/permission-detail/permission-detail.component').then(m => m.PermissionDetailComponent)
              }
            ]
          },
          {
            path: 'sessions',
            canActivate: [adminGuard],
            loadComponent: () => import('./features/sessions/session-list/session-list.component').then(m => m.SessionListComponent)
          },
          {
            path: 'activity',
            canActivate: [permissionGuard('ACTIVITY_READ')],
            loadComponent: () => import('./features/activity/activity.component').then(m => m.ActivityComponent)
          },
          {
            path: 'audit-logs',
            canActivate: [adminGuard],
            loadComponent: () => import('./features/audit/audit-list/audit-list.component').then(m => m.AuditListComponent)
          },
          {
            path: 'settings',
            loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent)
          }
        ]
      },

      // ==========================================
      // APPLICATION 2: PEOPLE & ORGANIZATIONS (/party/...)
      // ==========================================
      {
        path: 'party',
        canActivate: [applicationAccessGuard('PARTY')],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard'
          },
          {
            path: 'dashboard',
            canActivate: [permissionGuard('PARTY_ALL')],
            loadComponent: () => import('./features/parties/party-dashboard/party-dashboard.component').then(m => m.PartyDashboardComponent)
          },
          {
            path: 'people',
            children: [
              {
                path: '',
                loadComponent: () => import('./features/parties/party-list/party-list.component').then(m => m.PartyListComponent)
              },
              {
                path: 'create',
                canActivate: [permissionGuard('PARTY_CREATE')],
                loadComponent: () => import('./features/parties/party-create/party-create.component').then(m => m.PartyCreateComponent)
              },
              {
                path: ':id',
                loadComponent: () => import('./features/parties/party-detail/party-detail.component').then(m => m.PartyDetailComponent)
              }
            ]
          },
          {
            path: 'organizations',
            loadComponent: () => import('./features/parties/party-list/party-list.component').then(m => m.PartyListComponent)
          },
          {
            path: 'relationships',
            canActivate: [permissionGuard('PARTY_ALL')],
            loadComponent: () => import('./features/parties/party-relationships/party-relationships.component').then(m => m.PartyRelationshipsComponent)
          },
          {
            path: 'network',
            canActivate: [permissionGuard('PARTY_ALL')],
            loadComponent: () => import('./features/parties/party-network/party-network.component').then(m => m.PartyNetworkComponent)
          },
          {
            path: 'onboarding',
            canActivate: [permissionGuard('PARTY_ALL')],
            loadComponent: () => import('./features/parties/party-onboarding/party-onboarding.component').then(m => m.PartyOnboardingComponent)
          }
        ]
      },

      // ==========================================
      // APPLICATION 3: WORKFLOWS (/workflow/...)
      // ==========================================
      {
        path: 'workflow',
        canActivate: [applicationAccessGuard('WORKFLOW')],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard'
          },
          {
            path: 'dashboard',
            loadComponent: () => import('./features/workflow/workflow-list/workflow-list.component').then(m => m.WorkflowListComponent)
          },
          {
            path: 'list',
            loadComponent: () => import('./features/workflow/workflow-list/workflow-list.component').then(m => m.WorkflowListComponent)
          },
          {
            path: 'designer/:referenceId',
            loadComponent: () => import('./features/workflow/workflow-designer/workflow-designer.component').then(m => m.WorkflowDesignerComponent)
          },
          {
            path: 'simulator',
            loadComponent: () => import('./features/workflow/workflow-simulator/workflow-simulator.component').then(m => m.WorkflowSimulatorComponent)
          },
          {
            path: 'instances',
            loadComponent: () => import('./features/workflow/workflow-instances/workflow-instances.component').then(m => m.WorkflowInstancesComponent)
          },
          {
            path: 'executions',
            loadComponent: () => import('./features/workflow/workflow-instances/workflow-instances.component').then(m => m.WorkflowInstancesComponent)
          },
          {
            path: 'tasks',
            loadComponent: () => import('./features/workflow/workflow-instances/workflow-instances.component').then(m => m.WorkflowInstancesComponent)
          }
        ]
      },

      // ==========================================
      // APPLICATION 4: PRODUCTS (/product/...)
      // ==========================================
      {
        path: 'product',
        canActivate: [applicationAccessGuard('PRODUCT')],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard'
          },
          {
            path: 'dashboard',
            loadComponent: () => import('./features/products/product-dashboard/product-dashboard.component').then(m => m.ProductDashboardComponent)
          },
          {
            path: 'list',
            loadComponent: () => import('./features/products/product-list/product-list.component').then(m => m.ProductListComponent)
          },
          {
            path: 'list/create',
            canActivate: [permissionGuard('PRODUCT_WRITE')],
            loadComponent: () => import('./features/products/product-form/product-form.component').then(m => m.ProductFormComponent)
          },
          {
            path: 'list/:id',
            loadComponent: () => import('./features/products/product-detail/product-detail.component').then(m => m.ProductDetailComponent)
          },
          {
            path: 'list/:id/edit',
            canActivate: [permissionGuard('PRODUCT_WRITE')],
            loadComponent: () => import('./features/products/product-form/product-form.component').then(m => m.ProductFormComponent)
          },
          {
            path: 'categories',
            loadComponent: () => import('./features/products/product-categories/product-categories.component').then(m => m.ProductCategoriesComponent)
          },
          {
            path: 'home',
            canActivate: [permissionGuard('PRODUCT_WRITE'), permissionGuard('PRODUCT_ALL')],
            loadComponent: () => import('./features/products/home/home-editor.component').then(m => m.HomeEditorComponent)
          },
          {
            path: 'deals',
            canActivate: [permissionGuard('PRODUCT_WRITE'), permissionGuard('PRODUCT_ALL')],
            loadComponent: () => import('./features/products/deals/deals.component').then(m => m.DealsComponent)
          },
          {
            path: 'delivery',
            canActivate: [permissionGuard('PRODUCT_WRITE')],
            loadComponent: () => import('./features/products/delivery/delivery.component').then(m => m.DeliveryComponent)
          },
          {
            path: 'details',
            canActivate: [permissionGuard('PRODUCT_WRITE'), permissionGuard('PRODUCT_ALL')],
            loadComponent: () => import('./features/products/product-attributes/product-attributes.component').then(m => m.ProductAttributesComponent)
          },
          {
            path: 'inventory',
            loadComponent: () => import('./features/products/product-list/product-list.component').then(m => m.ProductListComponent)
          }
        ]
      },

      // ==========================================
      // APPLICATION 5: ORDERS (/order/...)
      // ==========================================
      {
        path: 'order',
        canActivate: [applicationAccessGuard('ORDER')],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard'
          },
          {
            path: 'dashboard',
            loadComponent: () => import('./features/orders/order-dashboard/order-dashboard.component').then(m => m.OrderDashboardComponent)
          },
          {
            path: 'list',
            loadComponent: () => import('./features/orders/order-list/order-list.component').then(m => m.OrderListComponent)
          },
          {
            path: 'list/:id',
            loadComponent: () => import('./features/orders/order-detail/order-detail.component').then(m => m.OrderDetailComponent)
          },
          {
            path: 'returns',
            loadComponent: () => import('./features/orders/return-list/return-list.component').then(m => m.ReturnListComponent)
          },
          {
            path: 'returns/:id',
            loadComponent: () => import('./features/orders/return-detail/return-detail.component').then(m => m.ReturnDetailComponent)
          },
          {
            path: 'customers',
            canActivate: [permissionGuard('ORDER_ALL'), permissionGuard('USER_READ')],
            loadComponent: () => import('./features/orders/customer-list/customer-list.component').then(m => m.CustomerListComponent)
          },
          {
            path: 'customers/:id',
            canActivate: [permissionGuard('ORDER_ALL'), permissionGuard('USER_READ')],
            loadComponent: () => import('./features/orders/customer-detail/customer-detail.component').then(m => m.CustomerDetailComponent)
          }
        ]
      },

      // ==========================================
      // APPLICATION 6: PAYMENTS (/payment/...)
      // ==========================================
      {
        path: 'payment',
        canActivate: [applicationAccessGuard('PAYMENT')],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard'
          },
          {
            path: 'dashboard',
            loadComponent: () => import('./features/payments/payment-dashboard/payment-dashboard.component').then(m => m.PaymentDashboardComponent)
          },
          {
            path: 'transactions',
            loadComponent: () => import('./features/payments/payment-feature.component').then(m => m.PaymentFeatureComponent)
          },
          {
            path: 'methods',
            loadComponent: () => import('./features/payments/payment-feature.component').then(m => m.PaymentFeatureComponent)
          },
          {
            path: 'refunds',
            loadComponent: () => import('./features/payments/payment-feature.component').then(m => m.PaymentFeatureComponent)
          },
          {
            path: 'operations',
            loadComponent: () => import('./features/payments/payment-feature.component').then(m => m.PaymentFeatureComponent)
          }
        ]
      },

      // ==========================================
      // APPLICATION 7: CAMPAIGNS (/campaign/...)
      // ==========================================
      {
        path: 'campaign',
        canActivate: [applicationAccessGuard('CAMPAIGN')],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard'
          },
          {
            path: 'dashboard',
            loadComponent: () => import('./features/campaigns/campaign-dashboard/campaign-dashboard.component').then(m => m.CampaignDashboardComponent)
          },
          {
            path: 'list',
            loadComponent: () => import('./features/campaigns/campaign-feature.component').then(m => m.CampaignFeatureComponent)
          },
          {
            path: 'discounts',
            loadComponent: () => import('./features/campaigns/campaign-feature.component').then(m => m.CampaignFeatureComponent)
          },
          {
            path: 'coupons',
            loadComponent: () => import('./features/campaigns/campaign-feature.component').then(m => m.CampaignFeatureComponent)
          },
          {
            path: 'promotions',
            loadComponent: () => import('./features/campaigns/campaign-feature.component').then(m => m.CampaignFeatureComponent)
          }
        ]
      },

      // ==========================================
      // APPLICATION 8: REPORTS & ANALYTICS (/reports/...)
      // ==========================================
      {
        path: 'reports',
        canActivate: [applicationAccessGuard('REPORTING')],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard'
          },
          {
            path: 'dashboard',
            loadComponent: () => import('./features/reporting/reporting-dashboard/reporting-dashboard.component').then(m => m.ReportingDashboardComponent)
          },
          {
            path: 'analytics',
            loadComponent: () => import('./features/reporting/reporting-feature.component').then(m => m.ReportingFeatureComponent)
          },
          {
            path: 'list',
            loadComponent: () => import('./features/reporting/reporting-feature.component').then(m => m.ReportingFeatureComponent)
          },
          {
            path: 'exports',
            loadComponent: () => import('./features/reporting/reporting-feature.component').then(m => m.ReportingFeatureComponent)
          }
        ]
      },

      // ==========================================
      // LEGACY REDIRECTS (Backward Compatibility)
      // ==========================================
      { path: 'dashboard', redirectTo: 'admin/dashboard', pathMatch: 'full' },
      { path: 'users', redirectTo: 'admin/users', pathMatch: 'full' },
      { path: 'users/create', redirectTo: 'admin/users/create', pathMatch: 'full' },
      { path: 'users/:id', redirectTo: 'admin/users/:id', pathMatch: 'full' },
      { path: 'roles', redirectTo: 'admin/roles', pathMatch: 'full' },
      { path: 'roles/:id', redirectTo: 'admin/roles/:id', pathMatch: 'full' },
      { path: 'permissions', redirectTo: 'admin/permissions', pathMatch: 'full' },
      { path: 'permissions/:id', redirectTo: 'admin/permissions/:id', pathMatch: 'full' },
      { path: 'sessions', redirectTo: 'admin/sessions', pathMatch: 'full' },
      { path: 'audit-logs', redirectTo: 'admin/audit-logs', pathMatch: 'full' },
      { path: 'settings', redirectTo: 'admin/settings', pathMatch: 'full' },
      { path: 'parties', redirectTo: 'party/people', pathMatch: 'full' },
      { path: 'parties/dashboard', redirectTo: 'party/dashboard', pathMatch: 'full' },
      { path: 'parties/create', redirectTo: 'party/people/create', pathMatch: 'full' },
      { path: 'parties/network', redirectTo: 'party/network', pathMatch: 'full' },
      { path: 'parties/relationships', redirectTo: 'party/relationships', pathMatch: 'full' },
      { path: 'parties/onboarding', redirectTo: 'party/onboarding', pathMatch: 'full' },
      { path: 'parties/:id', redirectTo: 'party/people/:id', pathMatch: 'full' },
      { path: 'workflows', redirectTo: 'workflow/list', pathMatch: 'full' },
      { path: 'workflows/designer/:referenceId', redirectTo: 'workflow/designer/:referenceId', pathMatch: 'full' },
      { path: 'workflows/simulator', redirectTo: 'workflow/simulator', pathMatch: 'full' },
      { path: 'workflows/instances', redirectTo: 'workflow/instances', pathMatch: 'full' }
    ]
  },

  // Fallback Route
  {
    path: '**',
    redirectTo: 'admin/dashboard'
  }
];
