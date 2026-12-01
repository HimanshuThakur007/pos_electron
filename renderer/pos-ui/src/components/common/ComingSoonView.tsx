import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  Zap,
  ShieldCheck,
  Cpu,
  ArrowUpRight,
} from "lucide-react";

interface ComingSoonViewProps {
  title: string;
}

export default function ComingSoonView({ title }: ComingSoonViewProps) {
  const navigate = useNavigate();

  return (
    <div className="h-full flex flex-col items-center justify-center p-8 sm:p-12 select-none bg-gradient-to-b from-slate-50/50 via-slate-100/40 to-slate-50/80 text-center relative overflow-hidden">
      <style>{`
        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(3deg); }
        }
        @keyframes pulseGlow {
          0%, 100% { opacity: 0.4; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.08); }
        }
        @keyframes orbitCW {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes orbitCCW {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes shimmerLine {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .animate-float {
          animation: floatSlow 5s ease-in-out infinite;
        }
        .animate-pulse-glow {
          animation: pulseGlow 4s ease-in-out infinite;
        }
        .animate-orbit-cw {
          animation: orbitCW 20s linear infinite;
        }
        .animate-orbit-ccw {
          animation: orbitCCW 15s linear infinite;
        }
        .animate-shimmer {
          animation: shimmerLine 2.5s infinite;
        }
      `}</style>

      <div className="absolute -top-24 -left-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none animate-pulse-glow" />
      <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

      {/* Top Header Controls */}
      <div className="w-full flex items-center justify-between mb-8 z-10">
        <button
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-xl text-sm font-semibold transition-all duration-200 border border-slate-200/80 shadow-sm hover:shadow active:scale-95 group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Back to Menu</span>
        </button>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/60 text-indigo-700 text-xs font-bold tracking-wider uppercase shadow-xs">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>Next Generation Feature</span>
        </div>
      </div>

      {/* Industry-Grade Animated Hero Illustration */}
      <div className="relative w-64 h-64 my-2 flex items-center justify-center animate-float z-10">
        {/* Outer Dashed Orbit Ring */}
        <div className="absolute inset-0 rounded-full border-2 border-dashed border-indigo-200/80 animate-orbit-cw" />

        {/* Inner Counter-Rotating Orbit Ring */}
        <div className="absolute inset-4 rounded-full border border-dotted border-blue-300/80 animate-orbit-ccw" />

        {/* Orbiting Satellites / Micro Badges */}
        <div className="absolute top-2 left-8 p-2 rounded-xl bg-white shadow-md border border-slate-100 animate-orbit-cw">
          <Zap className="w-4 h-4 text-amber-500" />
        </div>
        <div className="absolute bottom-4 right-8 p-2 rounded-xl bg-white shadow-md border border-slate-100 animate-orbit-ccw">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="absolute top-1/2 -right-3 -translate-y-1/2 p-2 rounded-xl bg-white shadow-md border border-slate-100">
          <Cpu className="w-4 h-4 text-indigo-500" />
        </div>

        {/* Core Sphere / Portal Effect */}
        <div className="w-36 h-36 rounded-full bg-gradient-to-tr from-indigo-600 via-blue-600 to-sky-400 p-1 shadow-xl shadow-indigo-500/25 flex items-center justify-center relative">
          {/* Inner Glass Layer */}
          <div className="w-full h-full rounded-full bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 via-transparent to-blue-500/30" />

            <Sparkles className="w-12 h-12 text-sky-300 drop-shadow-[0_0_12px_rgba(56,189,248,0.6)] mb-1 animate-pulse" />
            <span className="text-[10px] font-mono tracking-widest text-sky-200 uppercase font-semibold">
              BUILDING
            </span>
          </div>
        </div>
      </div>

      {/* Feature Title */}
      <div className="z-10 mt-4">
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">
          {title}{" "}
          <span className="bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
            Coming Soon
          </span>
        </h1>

        <p className="text-slate-600 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
          We are engineering a seamless{" "}
          <span className="font-semibold text-slate-800">{title}</span> workflow
          designed to accelerate billing and inventory synchronization.
        </p>
      </div>

      {/* Progress Indicator Shimmer Bar */}
      <div className="w-full max-w-md my-6 z-10">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2 px-1">
          <span className="flex items-center gap-1.5 text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Development Status
          </span>
          <span className="text-indigo-600 font-mono">In Progress</span>
        </div>

        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80 relative shadow-inner">
          <div className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full w-4/5 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
          </div>
        </div>
      </div>

      {/* Enterprise Quality Feature Preview Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-md z-10 text-xs font-semibold text-slate-700">
        <div className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/60 shadow-2xs hover:border-indigo-200 transition-colors">
          <Zap className="w-4 h-4 text-amber-500" />
          <span>High-Speed Sync</span>
        </div>
        <div className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/60 shadow-2xs hover:border-indigo-200 transition-colors">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Audit Logging</span>
        </div>
        <div className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/60 shadow-2xs hover:border-indigo-200 transition-colors">
          <ArrowUpRight className="w-4 h-4 text-indigo-500" />
          <span>Automated Flow</span>
        </div>
      </div>
    </div>
  );
}
