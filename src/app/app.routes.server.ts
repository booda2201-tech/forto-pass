import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * The membership page is prerendered so the fallback plan is in the HTML before JavaScript runs.
 * `/pass` is only a redirect to `/`. Anything else is not a page and falls back to the client shell.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'pass', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
