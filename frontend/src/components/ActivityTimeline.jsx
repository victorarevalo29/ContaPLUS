import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';

const ActivityTimeline = ({ events }) => {
  const timeline = Array.isArray(events)
    ? events
    : events?.records && Array.isArray(events.records)
      ? events.records
      : [];

  return (
    <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-5 shadow-inner shadow-emerald-500/10">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Clock className="h-4 w-4 text-[var(--accent)]" />
        Actividad reciente
      </h3>
      <ul className="mt-4 space-y-4">
        {timeline.map((event, index) => (
          <li key={event.id} className="grid grid-cols-[auto_1fr] gap-4 text-sm text-slate-300">
            <div className="flex flex-col items-center">
              <span className="text-xs text-slate-500">{event.time}</span>
              {index < timeline.length - 1 && <span className="mt-2 h-full w-px bg-white/10" aria-hidden="true" />}
            </div>
            <motion.div
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              className="rounded-2xl border border-white/10 bg-slate-900/70 p-3"
            >
              <p className="text-sm text-white">{event.title}</p>
              <p className="text-xs text-slate-400">{event.description}</p>
            </motion.div>
          </li>
        ))}
        {timeline.length === 0 && <li className="text-xs text-slate-500">Sin actividad registrada.</li>}
      </ul>
    </div>
  );
};

export default ActivityTimeline;
