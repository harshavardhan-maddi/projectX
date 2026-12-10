import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Compass, Shield, Terminal } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#171717] text-[#E5E5E5] border-t border-[#262626] pt-12 pb-20 md:pb-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          
          {/* Brand & Description */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5 group inline-flex">
              <img src="/logo.svg" alt="" className="w-8 h-8" />
              <span className="font-display font-bold text-xl text-white tracking-tight">
                Project<span className="text-sky-400">X</span>
              </span>
            </Link>

            <p className="text-sm text-[#A3A3A3] max-w-md leading-relaxed">
              A place for students to publish their projects, find each other’s work, and connect across colleges.
            </p>
          </div>

          {/* Quick Navigation Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3 font-display">
              Platform
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="text-[#A3A3A3] hover:text-white transition-colors flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-sky-400" />
                  Explore Innovations
                </Link>
              </li>
              <li>
                <Link to="/?sort=most_liked" className="text-[#A3A3A3] hover:text-white transition-colors">
                  Trending Projects
                </Link>
              </li>
              <li>
                <Link to="/publish" className="text-[#A3A3A3] hover:text-white transition-colors">
                  Publish Your Innovation
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-[#A3A3A3] hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Governance */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3 font-display">
              Governance & Policies
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/privacy-policy" className="text-[#A3A3A3] hover:text-white transition-colors flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-soil-400" />
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-[#A3A3A3] hover:text-white transition-colors">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-[#A3A3A3] hover:text-white transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-[#D4D4D4] hover:text-white transition-colors text-xs font-mono">
                  Administrator Portal
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* Strict Requirement Bottom Credit */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#737373] gap-4">
          <p>
            © {new Date().getFullYear()} ProjectX. All rights reserved.
          </p>

          <p className="font-medium text-soil-200">
            Built by{' '}
            <a
              href="https://sakith-harvan-technologies.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-300 hover:text-sky-200 font-semibold underline underline-offset-4 inline-flex items-center gap-1 transition-colors group"
            >
              <span>Sakith Harvan Technologies</span>
              <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
          </p>
        </div>

      </div>
    </footer>
  );
};
