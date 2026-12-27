import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AccountService } from './core/account.service';
import { BRAND } from './core/brand';

const signedIn: CanActivateFn = (_route, state) =>
  inject(AccountService).signedIn() || inject(Router).createUrlTree(['/sign-in'], { queryParams: { next: state.url } });

export const routes: Routes = [
  { path: '', title: BRAND, loadComponent: () => import('./pages/home.page').then((m) => m.HomePage) },
  { path: 'search', title: 'Search', loadComponent: () => import('./pages/search.page').then((m) => m.SearchPage) },
  { path: 'product/:id', title: 'Product', loadComponent: () => import('./pages/product.page').then((m) => m.ProductPage) },
  { path: 'saved', title: 'Saved', loadComponent: () => import('./pages/saved.page').then((m) => m.SavedPage) },
  { path: 'cart', title: 'Your bag', loadComponent: () => import('./pages/cart.page').then((m) => m.CartPage) },
  { path: 'checkout', title: 'Checkout', canActivate: [signedIn], loadComponent: () => import('./pages/checkout.page').then((m) => m.CheckoutPage) },
  { path: 'sign-in', title: 'Sign in', loadComponent: () => import('./pages/sign-in.page').then((m) => m.SignInPage) },
  { path: 'forgot-password', title: 'Forgot your password?', loadComponent: () => import('./pages/password.page').then((m) => m.PasswordPage) },
  { path: 'reset-password', title: 'New password', loadComponent: () => import('./pages/password.page').then((m) => m.PasswordPage) },
  { path: 'profile', title: 'Your profile', canActivate: [signedIn], loadComponent: () => import('./pages/profile.page').then((m) => m.ProfilePage) },
  { path: 'orders', title: 'Your orders', canActivate: [signedIn], loadComponent: () => import('./pages/orders.page').then((m) => m.OrdersPage) },
  { path: 'orders/:id', title: 'Your order', canActivate: [signedIn], loadComponent: () => import('./pages/order.page').then((m) => m.OrderPage) },
  { path: '**', title: 'Page not found', loadComponent: () => import('./pages/not-found.page').then((m) => m.NotFoundPage) },
];
