import { Link } from 'react-router-dom';
import { ArrowRight, FileUp, Users, Sparkles, CalendarClock, LineChart, ShieldCheck, Database, Mail } from 'lucide-react';

const STEPS = [
  { icon: FileUp, title: 'Add your background', text: 'Upload your CV. We pull out your college, past companies, skills and interests. You check every fact.' },
  { icon: Users, title: 'Find the right founders', text: 'Founders of Indian startups, ranked by what you share and by how likely they are to reply. Every point comes with a reason.' },
  { icon: Sparkles, title: 'Generate in one go', text: 'Pick 5 or 50. Each email is short and built only from true facts: your shared college, a company you both worked at, why their startup.' },
  { icon: CalendarClock, title: 'Review, then schedule', text: 'Edit each email next to the founder’s profile. Send now or spread the batch over your best days and hours.' },
  { icon: LineChart, title: 'Track what happens', text: 'Replies, meetings, follow-ups and thank-yous, all in one place, with a calendar of your calls.' },
];

export default function Landing({ health, hasProfile }) {
  return (
    <div className="min-h-screen">
      <header className="max-w-6xl mx-auto px-4 md:px-8 py-5 flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-xl bg-indigo-600 grid place-items-center text-[#1a0d05] text-xl display italic">F</div>
        <div className="display text-2xl text-slate-900">FoundrUp<span className="text-indigo-500">.</span></div>
        <Link to={hasProfile ? '/people' : '/background'} className="btn-ghost ml-auto !py-2">Open the app</Link>
      </header>

      <section className="max-w-6xl mx-auto px-4 md:px-8 pt-10 md:pt-20 pb-16">
        <span className="chip bg-indigo-50 text-indigo-700 mb-6">AI outreach for startup jobs in India</span>
        <h1 className="text-5xl md:text-7xl text-slate-900 leading-[1.02] max-w-4xl">Email the founders you <em>actually</em> want to work with.</h1>
        <p className="text-slate-500 text-lg mt-6 max-w-2xl">Cold emails fail when they go to the wrong person, sound generic, or land in an inbox nobody reads. FoundrUp finds founders you share something real with, writes a short note from those facts, and tracks every reply.</p>
        <div className="flex flex-wrap gap-3 mt-8">
          <Link to="/background" className="btn-primary !px-6 !py-3 text-base">Get started<ArrowRight className="h-4 w-4" /></Link>
          <Link to="/background?sample=1" className="btn-ghost !px-6 !py-3 text-base">Try it with a sample CV</Link>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 mt-10 text-sm text-slate-500">
          <span className="flex items-center gap-2"><Database className="h-4 w-4 text-indigo-500" />{health ? `${health.startups} startups · ${health.founders} founders` : 'Hand-picked Indian startups'}</span>
          <span className="flex items-center gap-2"><Mail className="h-4 w-4 text-indigo-500" />Founder emails found from public evidence</span>
          <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-indigo-500" />Test mode: every email goes to you</span>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 md:px-8 pb-24">
        <h2 className="display text-3xl md:text-4xl text-slate-900 mb-6">How it works</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="h-10 w-10 rounded-xl bg-indigo-50 grid place-items-center"><Icon className="h-5 w-5 text-indigo-600" /></div>
                <span className="text-xs font-semibold text-slate-400">0{i + 1}</span>
              </div>
              <div className="font-semibold text-slate-900 mb-1.5">{title}</div>
              <p className="text-sm text-slate-500 leading-relaxed">{text}</p>
            </li>
          ))}
        </ol>
        <p className="text-xs text-slate-400 mt-10">Built with open-weight models and free tools. Every match is explainable, every email is reviewed by you, and nothing is sent to a founder in this demo.</p>
      </section>
    </div>
  );
}
