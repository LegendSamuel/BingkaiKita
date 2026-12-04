'use client';

import { Link } from '../lib/router';
import { Sparkles, Users } from 'lucide-react';

export default function TwibbonCard({ twibbon }) {
  return (
    <article className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col">
      <Link
        to={`/twibbon/${twibbon.id}`}
        className="block relative aspect-square bg-checkerboard overflow-hidden group"
      >
        <img
          src={twibbon.thumbnailUrl || twibbon.frameUrl}
          alt={`Preview Twibbon ${twibbon.name}`}
          loading="lazy"
          className="w-full h-full object-contain p-2 group-hover:scale-[1.03] transition-transform duration-300"
        />
        <span className="absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-navy-900 shadow-sm border border-slate-200/80">
          {twibbon.category}
        </span>
      </Link>

      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1.5">
          <Users className="w-3.5 h-3.5 text-sky-600" />
          <span>{(twibbon.usageCount || 0).toLocaleString('id-ID')} kali digunakan</span>
        </div>

        <Link to={`/twibbon/${twibbon.id}`} className="hover:text-sky-700 transition-colors">
          <h3 className="text-lg font-bold text-navy-900 leading-snug line-clamp-2">
            {twibbon.name}
          </h3>
        </Link>

        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1">
          {twibbon.description}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
          <Link
            to={`/setup/${twibbon.id}`}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white font-bold text-sm shadow-sm transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Gunakan Twibbon
          </Link>
          <Link
            to={`/twibbon/${twibbon.id}`}
            className="px-3.5 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
          >
            Detail
          </Link>
        </div>
      </div>
    </article>
  );
}
