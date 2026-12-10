import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const PILLARS = [
  {
    title: 'Projects',
    text: 'Proper write-ups with schematics, links, source code and the hardware used, so others can learn from them.',
  },
  {
    title: 'Student creators',
    text: 'Profiles for every student, with credit for each team member and links to their other work.',
  },
  {
    title: 'Honest feedback',
    text: 'Public stars for encouragement, plus private recommendations that only the project owner can read.',
  },
];

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-12">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-soil-950 tracking-tight">About ProjectX</h1>
        <p className="text-base sm:text-lg text-soil-600 mt-3 leading-relaxed">
          ProjectX is a place for students from different colleges to publish their projects, find each other’s work,
          and connect.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-soil-950">Why it exists</h2>
        <p className="text-[15px] text-soil-700 leading-relaxed">
          Every semester, students build impressive things: drones, prosthetics, IoT systems, research tools. Most of
          it ends up in a project report, an old GitHub repo or a single LinkedIn post, and nobody outside the classroom
          sees it.
        </p>
        <p className="text-[15px] text-soil-700 leading-relaxed">
          ProjectX gives that work a permanent, searchable home, so anyone can find a project, see how it was built,
          and reach the students behind it.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PILLARS.map((p) => (
          <div key={p.title} className="bg-white border border-soil-200 rounded-xl p-5">
            <h3 className="font-semibold text-soil-950 mb-1.5">{p.title}</h3>
            <p className="text-sm text-soil-600 leading-relaxed">{p.text}</p>
          </div>
        ))}
      </section>

      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white font-semibold text-sm hover:bg-sky-700 transition-colors"
        >
          Explore projects
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
