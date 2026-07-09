import React from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, APP_DESCRIPTION } from '../utils/constants';
import Button from '../components/ui/Button';
import { ShieldCheck, Activity, Users, Zap, Clock, Key } from 'lucide-react';

const Landing = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      {/* Navigation Header */}
      <header className="mx-auto w-full max-w-7xl px-6 py-6 flex flex-col sm:flex-row gap-6 justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-primary to-primary-700 flex items-center justify-center text-white shadow-soft">
            <span className="font-bold text-lg">TV</span>
          </div>
          <div>
            <p className="text-sm font-bold text-text">TrafficVision AI</p>
            <p className="text-xs text-gray-500">Smart prediction & congestion management</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="outline" size="sm">Login</Button>
          </Link>
          <Link to="/register">
            <Button size="sm">Sign Up</Button>
          </Link>
        </div>
      </header>

      {/* Main Hero & Content Section */}
      <main className="mx-auto w-full max-w-7xl px-6 py-12 flex-1 grid gap-12 lg:grid-cols-[1.2fr_0.8fr] items-center">
        <section className="space-y-8">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary-100 text-primary-800">
              <Zap size={12} className="animate-bounce" /> Week 1 Platform Launch
            </span>
            <h1 className="text-5xl sm:text-6xl font-extrabold text-text leading-tight tracking-tight">
              Smart Cities Need <br />
              <span className="bg-gradient-to-r from-primary to-primary-800 bg-clip-text text-transparent">
                Intelligent Traffic
              </span>
            </h1>
            <p className="max-w-2xl text-lg text-gray-600 leading-relaxed">
              {APP_DESCRIPTION}. Access secure operator controls and user administration systems built for modern traffic operation centers.
            </p>
          </div>

          {/* Core Module Features list */}
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { title: 'Secure Identity', desc: 'Enterprise-grade JWT authorization.', icon: ShieldCheck },
              { title: 'Role Access Control', desc: 'Restricted permissions for Operators & Admins.', icon: Key },
              { title: 'Responsive Dashboard', desc: 'Clean, light-themed responsive console.', icon: Activity },
              { title: 'Personnel Directory', desc: 'Complete operator management database.', icon: Users },
            ].map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <div key={idx} className="rounded-2xl border border-border bg-white p-5 shadow-soft transition-all hover:shadow-medium hover:-translate-y-1">
                  <div className="p-2 w-10 h-10 rounded-lg bg-primary-50 text-primary mb-3">
                    <Icon size={24} />
                  </div>
                  <p className="text-sm font-semibold text-text">{feature.title}</p>
                  <p className="text-xs text-gray-500 mt-1">{feature.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Link to="/login">
              <Button className="w-full sm:w-auto px-8 py-3">Get Started</Button>
            </Link>
            <Link to="/register">
              <Button variant="secondary" className="w-full sm:w-auto px-8 py-3">Create Account</Button>
            </Link>
          </div>
        </section>

        {/* Informational Right-Side Card */}
        <section className="rounded-3xl bg-gradient-to-br from-primary to-primary-800 text-white p-10 shadow-xl relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.4),_transparent_30%)]"></div>
          <div className="relative space-y-6">
            <div className="text-white/80 text-sm uppercase tracking-[0.35em] font-semibold flex items-center gap-2">
              <Clock size={16} /> System Operations
            </div>
            <h2 className="text-4xl font-extrabold leading-tight">Secure access for city operators and administrators</h2>
            <p className="max-w-xl text-sm leading-relaxed text-white/85">
              Manage accounts, audit roles, and verify permissions across the TrafficVision AI core system module.
            </p>
            <div className="grid gap-4 pt-2">
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10 backdrop-blur-sm">
                <p className="text-sm font-semibold text-white">Personnel Directory</p>
                <p className="text-xs text-white/75 mt-1">Audit active operator sessions and change roles dynamically.</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10 backdrop-blur-sm">
                <p className="text-sm font-semibold text-white">Role protection</p>
                <p className="text-xs text-white/75 mt-1">Ensures dashboard metrics and account panels are accessible only to verified staff.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mx-auto w-full max-w-7xl px-6 py-6 text-center text-sm text-gray-500 border-t border-border mt-auto">
        © {new Date().getFullYear()} TrafficVision AI. Built for secure city infrastructure access. All rights reserved.
      </footer>
    </div>
  );
};

export default Landing;
