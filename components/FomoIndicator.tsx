
import React from 'react';

interface FomoIndicatorProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const FomoIndicator: React.FC<FomoIndicatorProps> = ({ score, size = 'md', showLabel = true }) => {
  const getColorClass = (s: number) => {
    if (s >= 80) return 'text-red-300 border-red-400 bg-slate-950/80';
    if (s >= 60) return 'text-orange-300 border-orange-400 bg-slate-950/80';
    if (s >= 30) return 'text-yellow-300 border-yellow-400 bg-slate-950/80';
    return 'text-blue-300 border-blue-400 bg-slate-950/80';
  };

  const getLabel = (s: number) => {
    if (s >= 80) return 'VERY POPULAR';
    if (s >= 60) return 'POPULAR';
    if (s >= 30) return 'PICKING UP';
    return 'JUST STARTING';
  };

  const getExplanation = (s: number) => {
    if (s >= 80) return "Many recent RSVPs and saves compared with other events here.";
    if (s >= 60) return "A good number of RSVPs and saves.";
    if (s >= 30) return "Some people have saved this or said they are going.";
    return "Few RSVPs so far. You could be the first.";
  };

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 border',
    md: 'text-sm px-3 py-1 border-2 font-bold',
    lg: 'text-lg px-4 py-2 border-2 font-black'
  };

  const tooltipWidth = size === 'lg' ? 'w-64' : 'w-48';

  return (
    <div className="relative group/fomo flex flex-col items-start gap-1">
      {/* Tooltip */}
      <div className={`absolute bottom-full mb-2 left-0 ${tooltipWidth} p-3 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl opacity-0 invisible group-hover/fomo:opacity-100 group-hover/fomo:visible transition-all duration-200 z-50 pointer-events-none transform translate-y-1 group-hover/fomo:translate-y-0`}>
        <p className="text-white text-[11px] font-bold uppercase tracking-wider mb-1 flex items-center gap-2">
          <i className="fas fa-circle-info text-cyan-400"></i>
          FOMO Index Guide
        </p>
        <p className="text-slate-400 text-[10px] leading-relaxed font-medium">
          {getExplanation(score)}
        </p>
        {/* Tooltip Arrow */}
        <div className="absolute top-full left-4 -translate-y-1/2 border-8 border-transparent border-t-slate-900"></div>
      </div>

      <div className={`rounded-full flex items-center justify-center cursor-help ${getColorClass(score)} ${sizeClasses[size]}`}>
        {score >= 80 && <i className="fas fa-fire mr-1 text-red-500 animate-pulse"></i>}
        {score}% FOMO
      </div>
      {showLabel && (
        <span className={`text-[10px] uppercase tracking-widest font-bold ${getColorClass(score).split(' ')[0]}`}>
          {getLabel(score)}
        </span>
      )}
    </div>
  );
};

export default FomoIndicator;
