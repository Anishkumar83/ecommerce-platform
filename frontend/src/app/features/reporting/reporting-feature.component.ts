import { Component } from '@angular/core';
import { UnavailablePageComponent, UnavailablePages } from '../shared-preview/unavailable-page.component';

@Component({
  selector: 'app-reporting-feature',
  standalone: true,
  imports: [UnavailablePageComponent],
  template: `<app-unavailable-page [pages]="pages" homeUrl="/reports/dashboard" homeLabel="reports" />`,
})
export class ReportingFeatureComponent {
  readonly pages: UnavailablePages = {
    analytics: {
      title: 'Analytics',
      description: 'This page will chart orders, customers and products over a period you choose.',
    },
    list: {
      title: 'Standard reports',
      description: 'This page will list ready-made reports to run now or on a schedule.',
    },
    exports: {
      title: 'Data exports',
      description: 'This page will export records as files to use in other tools.',
    },
  };
}
