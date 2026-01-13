
import React from 'react';

interface HeaderProps {
  onOpenHistory: () => void;
}

const Header: React.FC<HeaderProps> = ({ onOpenHistory }) => {
  return (
    <header className="bg-[#f1f7f1]/80 backdrop-blur-xl border-b border-[#e2eee2] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-[#4a7c59] rounded-lg sm:rounded-xl flex items-center justify-center text-white shadow-sm">
            <i className="fas fa-graduation-cap text-sm sm:text-lg"></i>
          </div>
          <div>
            <h1 className="text-sm sm:text-lg font-extrabold text-[#2d3a2d] tracking-tight leading-tight">与Carl对话</h1>
            <p className="hidden sm:block text-[10px] text-[#4a7c59] font-bold tracking-widest uppercase">Premium AI Tutor</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-3">
          <button 
            onClick={onOpenHistory}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white border border-[#e2eee2] text-[#4a7c59] flex items-center justify-center shadow-sm hover:bg-[#f1f7f1] transition-all"
          >
            <i className="fas fa-history text-xs"></i>
          </button>
          
          <div className="flex items-center gap-2 bg-[#fdfefd] px-3 sm:px-4 py-1 sm:py-1.5 rounded-full border border-[#e2eee2] shadow-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-[#4a7c59] animate-pulse"></div>
            <span className="text-[10px] sm:text-[11px] font-bold text-[#4a7c59]">就绪</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
