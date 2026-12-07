import { renderToString } from 'react-dom/server';
import { Router } from 'wouter';
import Home from '../src/pages/home';
import { Privacy, Terms } from '../src/pages/legal';

export function renderPublicPage(path: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const Page = path === '/privacy' ? Privacy : path === '/terms' ? Terms : Home;
  return renderToString(<Router base={base} ssrPath={`${base}${path}`}><Page /></Router>);
}
