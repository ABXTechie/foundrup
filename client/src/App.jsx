import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { UserRound, Users, Send, Sparkles, Database, Mail, CalendarDays } from 'lucide-react';
import { api } from './api.js';
import Background from './pages/Background.jsx';
import People from './pages/People.jsx';
import FounderPage from './pages/Founder.jsx';
import Outreach from './pages/Outreach.jsx';
import Messages from './pages/Messages.jsx';
import Meetings from './pages/Meetings.jsx';
import Landing from './pages/Landing.jsx';

const NAV = [
  { to: '/background', label: 'Your background', icon: UserRound, step: 1 },
  { to: '/people', label: 'Find founders', icon: Users, step: 2 },
  { to: '/messages', label: 'Messages', icon: Mail, step: 3 },
  { to: '/outreach', label: 'Outreach', icon: Send, step: 4 },
  { to: '/meetings', label: 'Meetings', icon: CalendarDays, step: 5 },
];

export default function App() {
  const [health, setHealth] = useState(null);
  const [hasProfile, setHasProfile] = useState(null);
  const { pathname } = useLocation();

  useEffect(() => {
    api.health().then(setHealth).catch(() => {});
    api.getProfile().then((p) => setHasProfile(Boolean(p?.name))).catch(() => setHasProfile(false));
  }, []);

  // The landing page has no app chrome.
  if (pathname === '/') return <Landing health={health} hasProfile={hasProfile} />;

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="md:w-64 md:min-h-screen bg-white border-b md:border-b-0 md:border-r border-slate-200 md:sticky md:top-0 md:h-screen flex md:flex-col">
        <NavLink to="/" className="px-5 py-5 flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 grid place-items-center text-white text-xl display italic">F</div>
          <div>
            <div className="display text-2xl text-slate-900 leading-none">FoundrUp<span className="text-indigo-500">.</span></div>
            <div className="text-[11px] text-slate-500 leading-tight hidden md:block">Reach founders, not inboxes</div>
          </div>
        </NavLink>
        <nav className="flex md:flex-col gap-1 px-3 md:py-2 items-center md:items-stretch overflow-x-auto">
          {NAV.map(({ to, label, icon: Icon, step }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <span className="hidden md:grid h-5 w-5 place-items-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">{step}</span>
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        {health && (
          <div className="mt-auto hidden md:block m-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 space-y-1.5">
            <div className="flex items-center gap-2"><Database className="h-3.5 w-3.5" />{health.startups} startups · {health.founders} founders</div>
            <div className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5" />{health.ai ? health.ai.replace('-versatile', '') : 'Template mode (no AI key)'}</div>
            <div className="flex items-center gap-2"><Send className="h-3.5 w-3.5" />Test mode: emails go to you</div>
          </div>
        )}
      </aside>

      <main className="flex-1 min-w-0 px-4 py-6 md:px-10 md:py-8 max-w-6xl">
        {hasProfile === null ? null : (
          <Routes>
            <Route path="/background" element={<Background onSaved={() => setHasProfile(true)} />} />
            <Route path="/people" element={<People hasProfile={hasProfile} />} />
            <Route path="/people/:id" element={<FounderPage />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/outreach" element={<Outreach />} />
            <Route path="/meetings" element={<Meetings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </div>
  );
}
