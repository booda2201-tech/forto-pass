import { Routes } from '@angular/router';

import { PassPage } from './pages/pass/pass.page';

/** Forto Pass is the whole app: the landing page and the member portal live on `/`. */
export const routes: Routes = [
  {
    path: '',
    component: PassPage,
    title: 'Forto Pass | عضوية فورتو السنوية لعربيتك - عرض الأعضاء المؤسسين',
  },
  { path: 'pass', redirectTo: '', pathMatch: 'full' },
  { path: '**', redirectTo: '' },
];
