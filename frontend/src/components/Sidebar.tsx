'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Database, 
  BrainCircuit, 
  BarChart4, 
  ShieldAlert, 
  Activity,
  FileCheck2,
  Moon,
  Sun
} from 'lucide-react';
import { Button } from './ui/button';

export function Sidebar() {
  const pathname = usePathname();
  const [isDark, setIsDark] = useState(false);

  const toggleTheme = () => {
    setIsDark(!isDark);
    if (!isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const navItems = [
    { name: 'Dataset', href: '/', icon: Database },
    { name: 'Train Models', href: '/train', icon: BrainCircuit },
    { name: 'Dashboard', href: '/dashboard', icon: BarChart4 },
    { name: 'Explainability', href: '/explain', icon: ShieldAlert },
    { name: 'Bias & Drift', href: '/bias-drift', icon: Activity },
    { name: 'AI Reviewer', href: '/reviewer', icon: FileCheck2 },
  ];

  return (
    <div className="flex flex-col w-64 bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-screen sticky top-0">
      <div className="flex items-center gap-2 p-6 border-b border-slate-200 dark:border-slate-800">
        <Activity className="h-6 w-6 text-blue-600" />
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">ModelScope AI</h1>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                  isActive 
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-medium' 
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <item.icon className={`h-5 w-5 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <span className="text-sm text-slate-500">Theme</span>
        <Button variant="ghost" size="icon" onClick={toggleTheme}>
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>
      </div>
    </div>
  );
}
