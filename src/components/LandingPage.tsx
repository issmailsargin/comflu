import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValue } from 'motion/react';
import { 
  Sparkles, 
  ArrowRight, 
  Play, 
  ShieldCheck, 
  Camera, 
  BarChart3, 
  ShoppingBag, 
  Zap, 
  TrendingDown, 
  Compass, 
  CheckCircle2, 
  Layers, 
  ExternalLink,
  ChevronRight,
  Eye,
  Terminal,
  Smartphone,
  Star
} from 'lucide-react';
import confetti from 'canvas-confetti';

import { UserProfile } from '../types';

interface LandingPageProps {
  user: UserProfile | null;
  onEnterApp: () => void;
  onOpenCustomScan: () => void;
  onOpenAuth: () => void;
  onOpenOnboarding: () => void;
  onOpenStudio?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ 
  user,
  onEnterApp, 
  onOpenCustomScan,
  onOpenAuth,
  onOpenOnboarding,
  onOpenStudio,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeFeatureTab, setActiveFeatureTab] = useState<number>(0);
  const [mockupVideoError, setMockupVideoError] = useState<boolean>(false);

  // Scroll animations for 3D Device Tilt
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 20,
    restDelta: 0.001,
  });

  // 3D rotation and scale values tied to scroll
  const rotateX = useTransform(smoothProgress, [0, 0.4, 0.8], [14, 0, -6]);
  const rotateY = useTransform(smoothProgress, [0, 0.4, 0.8], [-8, 0, 8]);
  const scale = useTransform(smoothProgress, [0, 0.4, 0.8], [0.92, 1.02, 0.96]);
  const deviceY = useTransform(smoothProgress, [0, 0.4, 0.8], [20, -10, 40]);

  // Interactive mouse 3D tilt on the mockup
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const mouseRotateX = useSpring(useTransform(mouseY, [-200, 200], [8, -8]), { stiffness: 120, damping: 15 });
  const mouseRotateY = useSpring(useTransform(mouseX, [-200, 200], [-8, 8]), { stiffness: 120, damping: 15 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleLaunchAppWithConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#3b82f6', '#60a5fa', '#34d399', '#ffffff'],
    });
    setTimeout(() => {
      onEnterApp();
    }, 300);
  };

  const FEATURES = [
    {
      id: 'f-1',
      title: 'Discover',
      subtitle: 'Smart Video Feed',
      desc: 'Watch real creator reviews seamlessly in an immersive vertical feed.',
      icon: Compass,
      tag: 'Feed & Trends',
      gradient: 'from-blue-500/20 to-indigo-500/20',
      borderGlow: 'hover:border-blue-400/50',
      stat: '+10K Product Reviews',
      highlight: 'Ultra-smooth Snap Scroll',
    },
    {
      id: 'f-2',
      title: 'AI Vision Recognition',
      subtitle: 'Gemini 3.7 Vision Engine',
      desc: 'Instantly identify and match any product featured in video frames in real time.',
      icon: Camera,
      tag: '0.18s Match Speed',
      gradient: 'from-cyan-500/20 to-blue-600/20',
      borderGlow: 'hover:border-cyan-400/50',
      stat: '99.4% Accuracy Rate',
      highlight: 'Live Frame Analysis',
    },
    {
      id: 'f-3',
      title: 'Compare Prices',
      subtitle: 'Live Price & Trust Index',
      desc: 'Compare Amazon, Best Buy, Target, and official store prices in a single unified list.',
      icon: BarChart3,
      tag: 'Market Intelligence',
      gradient: 'from-emerald-500/20 to-teal-600/20',
      borderGlow: 'hover:border-emerald-400/50',
      stat: 'Up to $120 Saved',
      highlight: 'Verified Buyer Score',
    },
    {
      id: 'f-4',
      title: 'Buy with Confidence',
      subtitle: '1-Click Best Retailer',
      desc: 'Apply automatic coupon codes and shop directly with verified authentic sellers.',
      icon: ShoppingBag,
      tag: 'Secure Checkout',
      gradient: 'from-purple-500/20 to-pink-600/20',
      borderGlow: 'hover:border-purple-400/50',
      stat: 'COMFLU10 Coupon',
      highlight: 'Authenticity Guarantee',
    },
  ];

  return (
    <div 
      ref={containerRef}
      className="relative w-full min-h-screen bg-[#050505] text-zinc-100 font-sans overflow-x-hidden selection:bg-blue-500 selection:text-white"
    >
      {/* 0. Ambient Mesh Gradients (Apple Dark Aurora) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-[20%] left-1/2 -translate-x-1/2 w-[900px] h-[650px] bg-gradient-to-b from-blue-600/15 via-indigo-600/10 to-transparent rounded-full blur-[140px] animate-pulse" />
        <div className="absolute top-[40%] -left-[10%] w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[160px]" />
        <div className="absolute top-[60%] -right-[10%] w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[160px]" />
        {/* Subtle grid mesh */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      </div>

      {/* 1. Frosted Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4 transition-all backdrop-blur-2xl bg-black/40 border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 cursor-pointer group" onClick={onEnterApp}>
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-black italic text-lg text-white shadow-[0_0_20px_rgba(37,99,235,0.6)] group-hover:scale-105 transition-transform">
              C
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                Comflu
                <span className="px-1.5 py-0.2 rounded-full bg-blue-500/20 border border-blue-500/30 text-[9px] font-mono text-blue-400">
                  v2.0
                </span>
              </span>
              <span className="text-[10px] text-zinc-400 tracking-wider">
                Video Commerce Intelligence
              </span>
            </div>
          </div>

          {/* Center Links (Desktop) */}
          <div className="hidden md:flex items-center gap-8 text-xs font-medium text-zinc-400">
            <a href="#demo-section" className="hover:text-white transition-colors">3D Demo</a>
            <a href="#features-section" className="hover:text-white transition-colors">Özellikler</a>
            {onOpenStudio && (
              <button
                onClick={onOpenStudio}
                className="text-blue-400 hover:text-blue-300 font-semibold transition-colors flex items-center gap-1"
                id="landing-nav-studio"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <span>Creator Studio</span>
              </button>
            )}
            <button 
              onClick={onOpenCustomScan}
              className="hover:text-blue-400 transition-colors flex items-center gap-1"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>AI Vision Tarayıcı</span>
            </button>
          </div>

          {/* Right Action Button */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenOnboarding}
                  className="hidden sm:flex px-3.5 py-2 rounded-full bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold items-center gap-1.5 transition-all"
                  id="btn-nav-onboarding-edit"
                  title="Edit Preferences & Interests"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  <span>Preferences</span>
                </button>
                <div 
                  onClick={onOpenAuth}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 border border-white/10 hover:border-white/25 cursor-pointer transition-all"
                  id="nav-user-profile-badge"
                >
                  <img
                    src={user.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                    alt={user.name}
                    className="w-6 h-6 rounded-full object-cover border border-white/20"
                  />
                  <span className="text-xs font-medium text-zinc-200 hidden sm:inline max-w-[100px] truncate">
                    {user.name}
                  </span>
                </div>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-white flex items-center gap-2 shadow-lg transition-all"
                id="btn-nav-signin-google"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>Sign In</span>
              </button>
            )}

            <button
              onClick={handleLaunchAppWithConfetti}
              className="relative group px-5 py-2.5 rounded-full bg-white text-black text-xs font-bold shadow-[0_0_25px_rgba(255,255,255,0.2)] hover:bg-zinc-200 active:scale-95 transition-all flex items-center gap-2"
              id="btn-nav-enter-app"
            >
              <span>Launch App</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </nav>

      {/* 2. Hero Section */}
      <section className="relative z-10 pt-36 pb-20 px-6 max-w-6xl mx-auto flex flex-col items-center text-center">
        {/* Animated Badge Pill */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-zinc-900/80 border border-white/10 backdrop-blur-xl shadow-lg mb-8"
        >
          <span className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_8px_#4ade80] animate-ping" />
          <span className="text-xs font-medium text-zinc-300">
            Apple Glassmorphism & Gemini 3.7 Vision Engine
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-bold">
            NEW
          </span>
        </motion.div>

        {/* Hero Title */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.08] max-w-4xl"
        >
          See What You Love.{' '}
          <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_0_35px_rgba(59,130,246,0.3)]">
            Find It Instantly.
          </span>
          <br />
          Buy at Lowest Price.
        </motion.h1>

        {/* Hero Value Prop Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mt-6 text-base sm:text-lg md:text-xl text-zinc-400 max-w-2xl leading-relaxed font-normal"
        >
          Real-time AI video commerce intelligence. Analyze products in short video feeds, verify authentic merchants, inspect trust scores, and get the lowest market price in seconds.
        </motion.p>

        {/* Hero Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto"
        >
          {/* Glowing Primary CTA Button */}
          <div className="relative group w-full sm:w-auto">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 rounded-full blur-lg opacity-70 group-hover:opacity-100 transition duration-500 group-hover:duration-200 animate-pulse" />
            <button
              onClick={handleLaunchAppWithConfetti}
              className="relative w-full sm:w-auto px-8 py-4 rounded-full bg-white text-black font-extrabold text-sm sm:text-base flex items-center justify-center gap-3 shadow-2xl hover:bg-zinc-100 active:scale-95 transition-all"
              id="btn-hero-launch-app"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>Launch Experience</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Secondary Vision Scan Button */}
          <button
            onClick={onOpenCustomScan}
            className="w-full sm:w-auto px-7 py-4 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-white/15 text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 backdrop-blur-xl transition-all active:scale-95 shadow-lg"
            id="btn-hero-scan-modal"
          >
            <Camera className="w-4 h-4 text-blue-400" />
            <span>Scan Photo with AI</span>
          </button>
        </motion.div>

        {/* Quick Micro Proof Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="mt-12 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs text-zinc-500"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-400" />
            <span>100% Authentic Authorized Sellers</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Live AI Verification</span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-emerald-400" />
            <span>Average $35 Savings</span>
          </div>
        </motion.div>
      </section>

      {/* 3. 3D Interactive Device Mockup & Surrounding Glassmorphic Cards Section */}
      <section 
        id="demo-section" 
        className="relative z-10 py-16 px-6 max-w-7xl mx-auto flex flex-col items-center"
      >
        <div className="text-center mb-12">
          <span className="text-xs font-mono font-bold text-blue-400 tracking-widest uppercase block mb-2">
            Interactive Experience
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Live Video Commerce Intelligence
          </h2>
          <p className="text-sm text-zinc-400 mt-2 max-w-xl mx-auto">
            Spatial 3D depth and real-time product analysis HUD that adapts seamlessly.
          </p>
        </div>

        {/* Container for 3D Perspective Canvas with 4 Floating Cards */}
        <div 
          className="relative w-full max-w-5xl flex items-center justify-center min-h-[640px] perspective-[1200px]"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {/* FLOATING CARD 1: TOP-LEFT (Discover) */}
          <motion.div
            initial={{ opacity: 0, x: -40, y: -20 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -8, scale: 1.03 }}
            transition={{ duration: 0.5 }}
            className="hidden lg:block absolute -left-6 top-12 w-64 p-5 rounded-3xl bg-zinc-900/60 backdrop-blur-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] z-30 group cursor-pointer"
            onClick={handleLaunchAppWithConfetti}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                <Compass className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                01. Discover
              </span>
            </div>
            <h3 className="text-base font-bold text-white mb-1 group-hover:text-blue-300 transition-colors">
              Smart Video Feed
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed mb-3">
              Browse authentic community creator tests in a smooth vertical feed.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] text-zinc-500">
              <span>+10K Videos</span>
              <span className="text-blue-400 font-semibold flex items-center gap-0.5">
                Explore <ChevronRight className="w-3 h-3" />
              </span>
            </div>
          </motion.div>

          {/* FLOATING CARD 2: BOTTOM-LEFT (AI Vision) */}
          <motion.div
            initial={{ opacity: 0, x: -40, y: 20 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -8, scale: 1.03 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="hidden lg:block absolute -left-6 bottom-16 w-68 p-5 rounded-3xl bg-zinc-900/60 backdrop-blur-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] z-30 group cursor-pointer"
            onClick={onOpenCustomScan}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
                <Camera className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                02. AI Vision
              </span>
            </div>
            <h3 className="text-base font-bold text-white mb-1 group-hover:text-cyan-300 transition-colors">
              Gemini 3.7 Recognition
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed mb-3">
              Laser HUD frame analyzes products on video frames with pinpoint accuracy.
            </p>
            <div className="p-2 rounded-xl bg-cyan-500/5 border border-cyan-500/20 font-mono text-[10px] text-cyan-300 flex items-center justify-between">
              <span>{`{ match: 0.994 }`}</span>
              <span className="text-green-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Live
              </span>
            </div>
          </motion.div>

          {/* 3D iPHONE MOCKUP IN CENTER */}
          <motion.div
            style={{
              rotateX: mouseRotateX,
              rotateY: mouseRotateY,
              scale: scale,
              y: deviceY,
              transformStyle: 'preserve-3d',
            }}
            className="relative z-20 w-[300px] sm:w-[330px] h-[610px] rounded-[50px] p-3.5 bg-gradient-to-b from-zinc-700 via-zinc-800 to-zinc-950 shadow-[0_30px_100px_rgba(0,0,0,0.9),0_0_50px_rgba(59,130,246,0.25)] border-[4px] border-zinc-700/80 cursor-pointer"
            onClick={handleLaunchAppWithConfetti}
          >
            {/* Phone Outer Edge Glare */}
            <div className="absolute inset-0 rounded-[46px] border border-white/20 pointer-events-none" />

            {/* Side Buttons Simulation */}
            <div className="absolute -left-[7px] top-24 w-[3px] h-9 bg-zinc-600 rounded-l-md" />
            <div className="absolute -left-[7px] top-36 w-[3px] h-12 bg-zinc-600 rounded-l-md" />
            <div className="absolute -left-[7px] top-52 w-[3px] h-12 bg-zinc-600 rounded-l-md" />
            <div className="absolute -right-[7px] top-32 w-[3px] h-16 bg-zinc-600 rounded-r-md" />

            {/* Inner Phone Screen */}
            <div className="relative w-full h-full rounded-[40px] bg-black overflow-hidden border border-black shadow-inner flex flex-col justify-between select-none">
              
              {/* Dynamic Island Top Pill */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-40 w-28 h-6 rounded-full bg-black border border-white/10 flex items-center justify-between px-2.5 shadow-lg">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500/40 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                </div>
                <span className="text-[9px] font-mono text-zinc-300 font-bold">Comflu AI</span>
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-800 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-green-400" />
                </div>
              </div>

              {/* Demo Video Frame Playing Inside Phone */}
              <div className="absolute inset-0 w-full h-full">
                {!mockupVideoError ? (
                  <video
                    src="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
                    poster="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800"
                    autoPlay
                    loop
                    muted
                    playsInline
                    onError={(e) => {
                      e.preventDefault();
                      setMockupVideoError(true);
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800"
                    alt="Demo Product"
                    className="w-full h-full object-cover opacity-90 scale-105"
                  />
                )}

                {/* Dark Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/90 pointer-events-none" />

                {/* Laser Reticle Overlay on Mockup Video */}
                <div className="absolute inset-0 border border-blue-500/40 m-6 rounded-2xl pointer-events-none">
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-0.5 bg-blue-400 shadow-[0_0_12px_#3b82f6] animate-laser-sweep" />
                </div>

                {/* Simulated Floating Video Tag */}
                <div className="absolute top-12 left-4 right-4 z-30 flex items-center justify-between">
                  <div className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-medium text-white flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-ping" />
                    <span>Sony WH-1000XM5</span>
                  </div>
                  <div className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[9px] font-bold">
                    9.8 Score
                  </div>
                </div>

                {/* Bottom Interactive Preview inside Mockup */}
                <div className="absolute bottom-6 left-3.5 right-3.5 z-30">
                  <div className="p-3.5 rounded-2xl bg-zinc-900/80 backdrop-blur-xl border border-white/15 shadow-2xl flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[9px] text-zinc-400 uppercase font-bold">Best Price (Amazon)</div>
                        <div className="text-base font-extrabold text-green-400">$328.00</div>
                      </div>
                      <div className="px-2.5 py-1 rounded-xl bg-white text-black text-[10px] font-bold flex items-center gap-1 shadow-md">
                        <span>Buy Deal</span>
                        <ArrowRight className="w-3 h-3" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* FLOATING CARD 3: TOP-RIGHT (Compare) */}
          <motion.div
            initial={{ opacity: 0, x: 40, y: -20 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -8, scale: 1.03 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="hidden lg:block absolute -right-6 top-12 w-64 p-5 rounded-3xl bg-zinc-900/60 backdrop-blur-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] z-30 group cursor-pointer"
            onClick={handleLaunchAppWithConfetti}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                <BarChart3 className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                03. Compare
              </span>
            </div>
            <h3 className="text-base font-bold text-white mb-1 group-hover:text-emerald-300 transition-colors">
              Market Price Index
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed mb-3">
              Compare Amazon, Best Buy, and official store listings side-by-side.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px]">
              <span className="text-zinc-500">Savings:</span>
              <span className="text-green-400 font-bold">$71.00 Value</span>
            </div>
          </motion.div>

          {/* FLOATING CARD 4: BOTTOM-RIGHT (Buy) */}
          <motion.div
            initial={{ opacity: 0, x: 40, y: 20 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -8, scale: 1.03 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="hidden lg:block absolute -right-6 bottom-16 w-68 p-5 rounded-3xl bg-zinc-900/60 backdrop-blur-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] z-30 group cursor-pointer"
            onClick={handleLaunchAppWithConfetti}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                04. Shop Direct
              </span>
            </div>
            <h3 className="text-base font-bold text-white mb-1 group-hover:text-purple-300 transition-colors">
              Direct Verified Checkout
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed mb-3">
              Authenticity guarantee & COMFLU10 extra discount code applied.
            </p>
            <div className="flex items-center justify-between p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[10px] text-purple-300 font-semibold">
              <span>Code: COMFLU10</span>
              <span className="text-white">Extra 10% Off</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4. Responsive 4 Feature Grid for Mobile & Tablet */}
      <section id="features-section" className="relative z-10 py-20 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <span className="text-xs font-mono font-bold text-blue-400 tracking-widest uppercase block mb-2">
            Features & Technology
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            4 Steps to Modern Video Shopping
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 mt-3 max-w-xl mx-auto">
            Skip endless searching. Find, compare, and verify products seen in videos effortlessly.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                whileHover={{ y: -6, scale: 1.02 }}
                onClick={handleLaunchAppWithConfetti}
                className={`relative p-6 rounded-3xl bg-zinc-900/40 backdrop-blur-2xl border border-white/10 shadow-xl flex flex-col justify-between group cursor-pointer transition-all duration-300 ${feature.borderGlow}`}
              >
                {/* Glow Backdrop */}
                <div className={`absolute -inset-0.5 bg-gradient-to-r ${feature.gradient} rounded-3xl blur opacity-0 group-hover:opacity-100 transition duration-500`} />

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                      <Icon className="w-6 h-6 text-blue-400" />
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400 bg-white/[0.04] px-2.5 py-1 rounded-full border border-white/5">
                      {feature.tag}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-1 group-hover:text-blue-300 transition-colors">
                    {feature.title}
                  </h3>
                  <div className="text-xs font-semibold text-blue-400/90 mb-2">
                    {feature.subtitle}
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {feature.desc}
                  </p>
                </div>

                <div className="relative z-10 mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-zinc-500 font-medium">{feature.highlight}</span>
                  <span className="text-white font-bold">{feature.stat}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 5. Metrics & Technology Showcase Bar */}
      <section id="metrics-section" className="relative z-10 py-16 px-6 max-w-6xl mx-auto">
        <div className="p-8 sm:p-10 rounded-[36px] bg-gradient-to-b from-zinc-900/80 to-zinc-950 border border-white/10 shadow-2xl backdrop-blur-2xl">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center divide-y lg:divide-y-0 lg:divide-x divide-white/10">
            <div className="pt-4 lg:pt-0">
              <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">0.18s</div>
              <div className="text-xs text-zinc-400 mt-1 font-medium">AI Recognition Speed</div>
            </div>
            <div className="pt-4 lg:pt-0 lg:pl-6">
              <div className="text-3xl sm:text-4xl font-extrabold text-blue-400 tracking-tight">99.4%</div>
              <div className="text-xs text-zinc-400 mt-1 font-medium">Model Match Accuracy</div>
            </div>
            <div className="pt-4 lg:pt-0 lg:pl-6">
              <div className="text-3xl sm:text-4xl font-extrabold text-green-400 tracking-tight">350+</div>
              <div className="text-xs text-zinc-400 mt-1 font-medium">Integrated Merchants</div>
            </div>
            <div className="pt-4 lg:pt-0 lg:pl-6">
              <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">$4.2M+</div>
              <div className="text-xs text-zinc-400 mt-1 font-medium">Total User Savings</div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Big Final Call to Action Section */}
      <section className="relative z-10 py-24 px-6 max-w-4xl mx-auto text-center">
        <div className="relative p-10 sm:p-14 rounded-[40px] bg-gradient-to-b from-blue-900/20 via-zinc-900/60 to-black border border-blue-500/30 backdrop-blur-3xl shadow-[0_0_80px_rgba(37,99,235,0.25)] overflow-hidden">
          {/* Subtle Ambient Laser Line */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-blue-500 shadow-[0_0_25px_#3b82f6]" />

          <span className="text-xs font-mono font-bold text-blue-400 tracking-widest uppercase block mb-3">
            Get Started
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">
            Transform How You Shop from Videos
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto mb-8 leading-relaxed">
            Never search manually again. With Comflu, discover products, compare authorized sellers, and unlock the lowest price in real time.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={handleLaunchAppWithConfetti}
              className="w-full sm:w-auto px-9 py-4 rounded-full bg-white text-black font-extrabold text-base shadow-[0_0_30px_rgba(255,255,255,0.3)] hover:bg-zinc-200 active:scale-95 transition-all flex items-center justify-center gap-2.5"
              id="btn-footer-enter-app"
            >
              <span>Open Live App</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenCustomScan}
              className="w-full sm:w-auto px-7 py-4 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-white font-semibold text-sm flex items-center justify-center gap-2"
              id="btn-footer-custom-scan"
            >
              <Camera className="w-4 h-4 text-blue-400" />
              <span>Upload Photo</span>
            </button>
          </div>
        </div>
      </section>

      {/* 7. Minimalist Apple Glass Footer */}
      <footer className="relative z-10 border-t border-white/[0.08] py-10 px-6 bg-black/60 backdrop-blur-md text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black italic text-xs">
              C
            </div>
            <span className="font-bold text-zinc-300">Comflu</span>
            <span>• © {new Date().getFullYear()} All Rights Reserved.</span>
          </div>

          <div className="flex items-center gap-6">
            <button onClick={onEnterApp} className="hover:text-zinc-300 transition-colors">App</button>
            <button onClick={onOpenCustomScan} className="hover:text-zinc-300 transition-colors">AI Vision</button>
            <a href="#demo-section" className="hover:text-zinc-300 transition-colors">3D Demo</a>
            <span className="text-zinc-600">Privacy & Terms</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
