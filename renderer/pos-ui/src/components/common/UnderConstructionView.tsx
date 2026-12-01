import { useNavigate } from "react-router-dom";
import { ArrowLeft, HardHat, Wrench, Construction } from "lucide-react";

interface UnderConstructionViewProps {
  title: string;
}

export default function UnderConstructionView({ title }: UnderConstructionViewProps) {
  const navigate = useNavigate();

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 select-none">
      <style>{`
        @keyframes boomSwing {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-8deg); }
        }
        @keyframes armMove {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(12deg); }
        }
        @keyframes bucketScoop {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-18deg); }
        }
        @keyframes wheelSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes smokeRise {
          0% { opacity: 0.8; transform: translateY(0) scale(0.6); }
          100% { opacity: 0; transform: translateY(-30px) scale(1.5); }
        }
        @keyframes dirtBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .animate-boom {
          transform-origin: 90px 140px;
          animation: boomSwing 4s ease-in-out infinite;
        }
        .animate-arm {
          transform-origin: 170px 90px;
          animation: armMove 4s ease-in-out infinite;
        }
        .animate-bucket {
          transform-origin: 230px 140px;
          animation: bucketScoop 4s ease-in-out infinite;
        }
        .animate-wheel-spin {
          animation: wheelSpin 3s linear infinite;
        }
        .animate-smoke-1 { animation: smokeRise 2s ease-out infinite; }
        .animate-smoke-2 { animation: smokeRise 2s ease-out 0.7s infinite; }
        .animate-smoke-3 { animation: smokeRise 2s ease-out 1.4s infinite; }
        .animate-dirt { animation: dirtBounce 1.5s ease-in-out infinite; }
      `}</style>

      {/* Main Container Card */}
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl border border-amber-200/80 overflow-hidden text-center flex flex-col items-center relative">
        
        {/* Top Caution Hazard Banner */}
        <div 
          className="w-full h-4 bg-repeat-x shadow-inner"
          style={{
            backgroundImage: `repeating-linear-gradient(
              -45deg,
              #fbbf24,
              #fbbf24 15px,
              #1e293b 15px,
              #1e293b 30px
            )`,
          }}
        />

        <div className="p-8 sm:p-12 flex flex-col items-center w-full">
          
          {/* Back Button */}
          <button
            onClick={() => navigate("/")}
            className="self-start mb-6 inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold transition-all duration-150 shadow-sm border border-slate-200 active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Menu
          </button>

          {/* JCB Excavator Animated SVG Container */}
          <div className="relative w-80 h-56 flex items-center justify-center my-2">
            
            {/* Exhaust Smoke */}
            <div className="absolute left-[62px] top-[40px] pointer-events-none">
              <div className="w-3 h-3 bg-slate-400/60 rounded-full animate-smoke-1 absolute" />
              <div className="w-4 h-4 bg-slate-400/50 rounded-full animate-smoke-2 absolute" />
              <div className="w-5 h-5 bg-slate-400/40 rounded-full animate-smoke-3 absolute" />
            </div>

            <svg
              viewBox="0 0 320 220"
              className="w-full h-full drop-shadow-md overflow-visible"
            >
              {/* Ground & Dirt Pile */}
              <path
                d="M 10 190 Q 160 185 310 190"
                stroke="#64748b"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              {/* Dirt Mound */}
              <path
                d="M 230 190 Q 260 165 290 190 Z"
                fill="#854d0e"
                className="animate-dirt"
              />
              <circle cx="245" cy="180" r="3" fill="#a16207" />
              <circle cx="270" cy="182" r="4" fill="#a16207" />
              <circle cx="255" cy="175" r="2" fill="#ca8a04" />

              {/* JCB Main Body Base */}
              {/* Heavy Tracks / Wheels Base */}
              <rect
                x="35"
                y="155"
                width="110"
                height="32"
                rx="16"
                fill="#1e293b"
                stroke="#0f172a"
                strokeWidth="3"
              />
              <rect
                x="40"
                y="160"
                width="100"
                height="22"
                rx="11"
                fill="#334155"
              />
              {/* Track Wheels */}
              <g className="animate-wheel-spin" style={{ transformOrigin: "52px 171px" }}>
                <circle cx="52" cy="171" r="8" fill="#64748b" stroke="#0f172a" strokeWidth="2" />
                <line x1="52" y1="163" x2="52" y2="179" stroke="#0f172a" strokeWidth="2" />
              </g>
              <g className="animate-wheel-spin" style={{ transformOrigin: "77px 171px" }}>
                <circle cx="77" cy="171" r="8" fill="#64748b" stroke="#0f172a" strokeWidth="2" />
                <line x1="77" y1="163" x2="77" y2="179" stroke="#0f172a" strokeWidth="2" />
              </g>
              <g className="animate-wheel-spin" style={{ transformOrigin: "102px 171px" }}>
                <circle cx="102" cy="171" r="8" fill="#64748b" stroke="#0f172a" strokeWidth="2" />
                <line x1="102" y1="163" x2="102" y2="179" stroke="#0f172a" strokeWidth="2" />
              </g>
              <g className="animate-wheel-spin" style={{ transformOrigin: "127px 171px" }}>
                <circle cx="127" cy="171" r="8" fill="#64748b" stroke="#0f172a" strokeWidth="2" />
                <line x1="127" y1="163" x2="127" y2="179" stroke="#0f172a" strokeWidth="2" />
              </g>

              {/* Cabin & Chassis (JCB Yellow) */}
              <path
                d="M 40 155 L 45 105 Q 45 95 55 95 L 115 95 Q 125 95 125 105 L 130 155 Z"
                fill="#f59e0b"
                stroke="#d97706"
                strokeWidth="3"
              />
              {/* Counterweight (Black Back) */}
              <rect x="35" y="115" width="22" height="40" rx="4" fill="#1e293b" />
              
              {/* Cabin Glass Window */}
              <path
                d="M 75 102 L 110 102 L 115 125 L 75 125 Z"
                fill="#38bdf8"
                opacity="0.85"
                stroke="#0284c7"
                strokeWidth="2"
              />
              {/* Window Glare */}
              <path d="M 80 105 L 95 105 L 85 122 Z" fill="#ffffff" opacity="0.4" />
              
              {/* Driver Seat & Steering Outline */}
              <circle cx="85" cy="115" r="4" fill="#1e293b" />
              <path d="M 98 118 L 94 122" stroke="#1e293b" strokeWidth="2" />

              {/* Exhaust Pipe */}
              <rect x="62" y="75" width="5" height="22" fill="#334155" rx="1" />

              {/* Flashing Hazard Beacon Light on Roof */}
              <rect x="85" y="88" width="8" height="7" rx="2" fill="#ef4444" />
              <circle cx="89" cy="91" r="6" fill="#f97316" className="animate-ping opacity-75" />

              {/* JCB Logo Branding */}
              <rect x="65" y="135" width="38" height="14" fill="#1e293b" rx="2" />
              <text
                x="84"
                y="146"
                fill="#f59e0b"
                fontSize="10"
                fontWeight="900"
                fontFamily="sans-serif"
                textAnchor="middle"
                letterSpacing="1"
              >
                JCB
              </text>

              {/* ANIMATED EXCAVATOR BOOM, ARM & BUCKET */}
              <g className="animate-boom">
                {/* Main Boom Arm (Yellow) */}
                <path
                  d="M 90 140 Q 120 70 170 90"
                  stroke="#f59e0b"
                  strokeWidth="18"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 90 140 Q 120 70 170 90"
                  stroke="#d97706"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Hydraulic Cylinder */}
                <line x1="100" y1="130" x2="140" y2="85" stroke="#94a3b8" strokeWidth="5" />
                <line x1="120" y1="108" x2="155" y2="92" stroke="#475569" strokeWidth="7" />

                {/* Dipper Arm (Secondary Arm) */}
                <g className="animate-arm">
                  <path
                    d="M 170 90 L 230 140"
                    stroke="#1e293b"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <line x1="170" y1="90" x2="230" y2="140" stroke="#f59e0b" strokeWidth="4" />
                  
                  {/* Bucket Joint Pin */}
                  <circle cx="170" cy="90" r="5" fill="#f59e0b" stroke="#1e293b" strokeWidth="2" />
                  
                  {/* Scoop Bucket (Digging Teeth) */}
                  <g className="animate-bucket">
                    <path
                      d="M 230 140 Q 255 145 260 170 Q 240 185 220 170 Z"
                      fill="#334155"
                      stroke="#0f172a"
                      strokeWidth="3"
                    />
                    {/* Bucket Digging Teeth */}
                    <path d="M 260 170 L 267 175" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                    <path d="M 255 174 L 261 180" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                    <path d="M 248 178 L 253 184" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />

                    {/* Dirt Inside Bucket */}
                    <circle cx="242" cy="162" r="6" fill="#854d0e" />
                  </g>
                </g>
              </g>
            </svg>
          </div>

          {/* Under Construction Pill Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold tracking-wider uppercase shadow-sm my-4 animate-pulse">
            <Construction className="w-4 h-4 text-amber-600" />
            <span>Under Construction</span>
            <HardHat className="w-4 h-4 text-amber-600" />
          </div>

          {/* Title Header */}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            {title} Page Under Construction
          </h1>

          {/* Descriptive Message */}
          <p className="text-slate-600 text-sm sm:text-base max-w-md mx-auto leading-relaxed mb-6">
            We are hard at work building the <span className="font-semibold text-slate-800">{title}</span> module. 
            This feature will be available very soon!
          </p>

          {/* Construction Features Micro Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full max-w-lg mb-4 text-xs font-medium text-slate-600">
            <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <Wrench className="w-4 h-4 text-amber-500" />
              <span>In Active Development</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <Construction className="w-4 h-4 text-amber-500" />
              <span>Testing Features</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
              <HardHat className="w-4 h-4 text-amber-500" />
              <span>Launching Soon</span>
            </div>
          </div>

        </div>

        {/* Bottom Caution Hazard Banner */}
        <div 
          className="w-full h-3 bg-repeat-x"
          style={{
            backgroundImage: `repeating-linear-gradient(
              45deg,
              #fbbf24,
              #fbbf24 15px,
              #1e293b 15px,
              #1e293b 30px
            )`,
          }}
        />

      </div>
    </div>
  );
}
