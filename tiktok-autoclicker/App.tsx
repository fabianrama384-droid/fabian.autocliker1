
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Play, 
  Square, 
  Settings as SettingsIcon, 
  ShieldCheck, 
  Activity, 
  Heart, 
  AlertTriangle,
  Clock,
  Coffee,
  Radio,
  Timer,
  Zap,
  MousePointer2,
  Gauge,
  Trophy
} from 'lucide-react';
import { AutomationStatus, AutomationSettings, SessionStats } from './types';
import { getHumanBehaviorStrategy } from './services/geminiService';

const App: React.FC = () => {
  const REST_THRESHOLD = 2000;
  const REST_DURATION_SEC = 120; // 2 minutos

  const [status, setStatus] = useState<AutomationStatus>(AutomationStatus.IDLE);
  const [cooldownTime, setCooldownTime] = useState(0);
  const [showClickAnim, setShowClickAnim] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  
  const [stats, setStats] = useState<SessionStats>({
    likesDone: 0,
    videosSkipped: 0,
    startTime: null,
    estimatedNextAction: 'N/A'
  });

  const likesDoneRef = useRef(0);
  const speedRef = useRef(1.0);
  const timerRef = useRef<number | null>(null);
  const cooldownIntervalRef = useRef<number | null>(null);
  const [aiStrategy, setAiStrategy] = useState<any>(null);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    const loadStrategy = async () => {
      const strategy = await getHumanBehaviorStrategy();
      setAiStrategy(strategy);
    };
    loadStrategy();
  }, []);

  const triggerRestMode = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setStatus(AutomationStatus.COOLDOWN);
    setCooldownTime(REST_DURATION_SEC);
    
    if (cooldownIntervalRef.current) window.clearInterval(cooldownIntervalRef.current);
    
    cooldownIntervalRef.current = window.setInterval(() => {
      setCooldownTime(prev => {
        if (prev <= 1) {
          if (cooldownIntervalRef.current) window.clearInterval(cooldownIntervalRef.current);
          setStatus(AutomationStatus.IDLE);
          likesDoneRef.current = 0;
          setStats(s => ({ ...s, likesDone: 0, estimatedNextAction: 'N/A' }));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const performAction = useCallback(() => {
    if (statusRef.current !== AutomationStatus.RUNNING) return;

    if (likesDoneRef.current >= REST_THRESHOLD) {
      triggerRestMode();
      return;
    }

    setShowClickAnim(true);
    setTimeout(() => setShowClickAnim(false), 80);

    likesDoneRef.current += 1;
    setStats(prev => ({ ...prev, likesDone: likesDoneRef.current }));

    const baseMin = 600;
    const baseMax = 2000;
    const rawDelay = Math.floor(Math.random() * (baseMax - baseMin + 1) + baseMin);
    const finalDelay = Math.max(50, rawDelay / speedRef.current);
    
    setStats(prev => ({ 
      ...prev, 
      estimatedNextAction: `${(finalDelay / 1000).toFixed(3)}s` 
    }));

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(performAction, finalDelay);
  }, [triggerRestMode]);

  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const startAutomation = () => {
    if (status === AutomationStatus.COOLDOWN || status === AutomationStatus.RUNNING) return;
    setStatus(AutomationStatus.RUNNING);
    if (!stats.startTime) setStats(prev => ({ ...prev, startTime: new Date() }));
    timerRef.current = window.setTimeout(performAction, 100);
  };

  const stopAutomation = () => {
    setStatus(AutomationStatus.IDLE);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setStats(prev => ({ ...prev, estimatedNextAction: 'PAUSADO' }));
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="w-[400px] h-[600px] p-4 flex flex-col bg-[#010101] text-white">
      {/* Header Compacto */}
      <header className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl tiktok-gradient flex items-center justify-center shadow-lg shadow-red-500/20">
            <Zap size={20} className="text-white fill-white" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tighter uppercase italic leading-none">Ultra <span className="text-red-500 text-sm">PRO</span></h1>
            <div className="flex items-center gap-1.5 mt-1">
               <div className={`w-1.5 h-1.5 rounded-full ${status === AutomationStatus.RUNNING ? 'bg-green-500 animate-pulse' : status === AutomationStatus.COOLDOWN ? 'bg-amber-500 animate-bounce' : 'bg-gray-600'}`}></div>
               <span className="text-[8px] font-black text-gray-500 uppercase tracking-widest">{status}</span>
            </div>
          </div>
        </div>
        <div className="px-3 py-1.5 bg-white/5 rounded-xl border border-white/10 text-right">
           <span className="text-[7px] font-black text-gray-500 uppercase block tracking-widest">Ritmo</span>
           <span className="text-[10px] font-mono font-bold text-cyan-400 leading-none">{status === AutomationStatus.RUNNING ? stats.estimatedNextAction : '--'}</span>
        </div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {/* Panel de Likes */}
        <section className={`glass rounded-[2rem] p-6 relative overflow-hidden border-2 transition-all ${status === AutomationStatus.COOLDOWN ? 'border-amber-500/40 bg-amber-500/5' : 'border-white/5 shadow-xl shadow-white/5'}`}>
          {status === AutomationStatus.COOLDOWN && (
            <div className="absolute inset-0 z-30 bg-black/95 flex flex-col items-center justify-center text-center p-4">
              <Coffee size={40} className="text-amber-500 mb-3 animate-pulse" />
              <h3 className="text-xl font-black text-amber-500 uppercase italic leading-none mb-2">Descanso Activo</h3>
              <p className="text-[9px] text-gray-500 mb-6 uppercase font-bold">Límite 2000 alcanzado</p>
              <div className="text-5xl font-black tracking-tighter text-white font-mono bg-white/5 px-8 py-4 rounded-2xl border border-white/10">
                {formatTime(cooldownTime)}
              </div>
            </div>
          )}

          <div className="text-center">
            <span className="text-[8px] font-black text-gray-500 uppercase tracking-[0.4em] mb-2 block">Likes Sesión</span>
            <div className={`text-8xl font-black tracking-tighter leading-none tabular-nums transition-all ${showClickAnim ? 'scale-110 text-red-500' : 'text-white'}`}>
              {stats.likesDone}
            </div>
          </div>

          <div className="mt-8">
            <div className="flex justify-between text-[8px] font-black text-gray-500 uppercase mb-2">
              <span>Progreso</span>
              <span>{stats.likesDone}/2000</span>
            </div>
            <div className="w-full bg-white/5 h-2.5 rounded-full p-0.5 border border-white/5 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-cyan-500 to-red-500 rounded-full transition-all duration-150"
                style={{ width: `${(stats.likesDone / REST_THRESHOLD) * 100}%` }}
              ></div>
            </div>
          </div>
        </section>

        {/* Control de Velocidad */}
        <section className="glass rounded-[2rem] p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-4">
            <Gauge size={12} className="text-red-500" />
            <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">Velocidad</span>
          </div>
          
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-white/5 rounded-xl mb-4">
            {[{l: 'Lento', v: 1.0}, {l: 'Normal', v: 3.5}, {l: 'Turbo', v: 10.0}].map(p => (
              <button key={p.l} onClick={() => setSpeedMultiplier(p.v)} className={`py-2 rounded-lg text-[8px] font-black uppercase transition-all ${Math.abs(speedMultiplier - p.v) < 0.1 ? 'bg-white text-black' : 'text-gray-500 hover:text-white'}`}>
                {p.l}
              </button>
            ))}
          </div>

          <input type="range" min="0.5" max="15.0" step="0.5" value={speedMultiplier} onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))} className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-red-500 mb-2" />
          <div className="flex justify-between items-center">
             <span className="text-[8px] font-black text-gray-500 uppercase">Multiplicador</span>
             <span className="text-[10px] font-black text-cyan-400">{speedMultiplier.toFixed(1)}x</span>
          </div>
        </section>
      </div>

      {/* Botón Principal */}
      <footer className="mt-4 pb-2">
        {status !== AutomationStatus.RUNNING ? (
          <button onClick={startAutomation} disabled={status === AutomationStatus.COOLDOWN} className="w-full tiktok-gradient h-16 rounded-2xl font-black uppercase tracking-widest text-lg flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all disabled:opacity-20">
            <Play fill="white" size={20} /> Iniciar
          </button>
        ) : (
          <button onClick={stopAutomation} className="w-full bg-white text-black h-16 rounded-2xl font-black uppercase tracking-widest text-lg flex items-center justify-center gap-3 active:scale-95 transition-all">
            <Square fill="black" size={20} /> Parar
          </button>
        )}
        <div className="mt-4 flex items-center justify-center gap-2 text-[8px] font-black text-gray-600 uppercase tracking-[0.3em]">
           <ShieldCheck size={10} /> Stealth Guard Activo
        </div>
      </footer>
    </div>
  );
};

export default App;
