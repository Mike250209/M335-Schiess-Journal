import type { Routes } from '@angular/router';

import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'uebersicht',
        loadComponent: () => import('../pages/uebersicht/uebersicht.page').then((m) => m.UebersichtPage),
      },
      {
        path: 'uebersicht/:id',
        loadComponent: () =>
          import('../pages/schiessen-detail/schiessen-detail.page').then((m) => m.SchiessenDetailPage),
      },
      {
        path: 'uebersicht/:id/bearbeiten',
        loadComponent: () => import('../pages/schiessen-form/schiessen-form.page').then((m) => m.SchiessenFormPage),
      },
      {
        path: 'erfassen',
        loadComponent: () => import('../pages/schiessen-form/schiessen-form.page').then((m) => m.SchiessenFormPage),
      },
      {
        path: 'einstellungen',
        loadComponent: () => import('../pages/einstellungen/einstellungen.page').then((m) => m.EinstellungenPage),
      },
      {
        path: 'einstellungen/schiessstaende',
        loadComponent: () => import('../pages/schiessstaende/schiessstaende.page').then((m) => m.SchiessstaendePage),
      },
      {
        path: '',
        redirectTo: '/tabs/uebersicht',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/uebersicht',
    pathMatch: 'full',
  },
];
