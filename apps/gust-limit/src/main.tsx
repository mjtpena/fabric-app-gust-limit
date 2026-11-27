import { mountApp } from '@x10/shared/runtime';
import { ClipboardList, Flag, Info, Printer, ShieldAlert, Wind } from 'lucide-react';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, React.ReactNode> = {
  '/': <Flag className="h-4 w-4" />,
  '/anemometer': <Wind className="h-4 w-4" />,
  '/rigging': <ClipboardList className="h-4 w-4" />,
  '/strike': <ShieldAlert className="h-4 w-4" />,
  '/pennant': <Printer className="h-4 w-4" />,
  '/about': <Info className="h-4 w-4" />,
};

const nav = config.nav.map((item) => ({ ...item, icon: icons[item.to] }));

mountApp({ ...config, nav }, <App />);
