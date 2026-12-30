import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Sparkles } from 'lucide-react';
import type { SupportedLanguage } from '../types';
import { getWelcomeBannerTranslations } from '../data/welcomeBannerTranslations';
import { getRtlLayoutAttrs } from '../data/dashboardLocalization';

export interface WelcomeBannerProps {
  role: 'parent' | 'tutor' | 'admin';
  uid: string;
  name: string;
  language: SupportedLanguage;
}

const BURST_RIBBONS = [
  { id: 0, top: '12%', delay: '0ms', width: 'w-28 sm:w-44', height: 'h-3' },
  { id: 1, top: '24%', delay: '60ms', width: 'w-20 sm:w-36', height: 'h-2.5' },
  { id: 2, top: '36%', delay: '120ms', width: 'w-32 sm:w-52', height: 'h-3.5' },
  { id: 3, top: '50%', delay: '90ms', width: 'w-24 sm:w-40', height: 'h-2.5' },
  { id: 4, top: '64%', delay: '150ms', width: 'w-28 sm:w-44', height: 'h-3' },
  { id: 5, top: '76%', delay: '40ms', width: 'w-20 sm:w-32', height: 'h-2.5' },
];

const BURST_SPARKS = [
  { id: 0, top: '18%', delay: '50ms', size: 'w-3 h-3', shape: 'rounded-sm' },
  { id: 1, top: '30%', delay: '140ms', size: 'w-3.5 h-3.5', shape: 'rounded-full' },
  { id: 2, top: '44%', delay: '80ms', size: 'w-2.5 h-2.5', shape: 'rounded-sm' },
  { id: 3, top: '58%', delay: '180ms', size: 'w-3 h-3', shape: 'rounded-full' },
  { id: 4, top: '70%', delay: '110ms', size: 'w-3.5 h-3.5', shape: 'rounded-sm' },
  { id: 5, top: '22%', delay: '220ms', size: 'w-2.5 h-2.5', shape: 'rounded-full' },
];

export const WelcomeBanner: React.FC<WelcomeBannerProps> = React.memo(
  ({ role, uid, name, language }) => {
    const tr = useMemo(() => getWelcomeBannerTranslations(language), [language]);
    const langKey = language || 'en';
    const cleanUid = (uid || 'guest').trim() || 'guest';
    const storageKey = `ador_welcomed_${role}_${cleanUid}`;
    const guardKey = `${role}:${cleanUid}`;

    const checkedGuardRef = useRef<string>('');
    const [isFirstTime, setIsFirstTime] = useState<boolean>(false);
    const [showBurst, setShowBurst] = useState<boolean>(false);

    useEffect(() => {
      if (typeof window === 'undefined') return;
      if (checkedGuardRef.current === guardKey) return;
      checkedGuardRef.current = guardKey;

      let alreadyWelcomed = false;
      try {
        alreadyWelcomed = window.localStorage.getItem(storageKey) === 'true';
      } catch {
        alreadyWelcomed = false;
      }

      if (!alreadyWelcomed) {
        setIsFirstTime(true);
        setShowBurst(true);
        try {
          window.localStorage.setItem(storageKey, 'true');
        } catch {
          // ignore quota/private-mode errors
        }
        const prefersReduced =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const hideDelay = prefersReduced ? 1200 : 2850;
        const timer = window.setTimeout(() => {
          setShowBurst(false);
        }, hideDelay);
        return () => window.clearTimeout(timer);
      }

      setIsFirstTime(false);
      setShowBurst(false);
    }, [guardKey, storageKey]);

    const roleSubtitle =
      role === 'parent'
        ? tr.parentSubtitle
        : role === 'tutor'
          ? tr.tutorSubtitle
          : tr.adminSubtitle;

    const defaultRoleName =
      role === 'admin' ? 'Administrator' : role === 'tutor' ? 'Educator' : 'Parent';
    const formattedName = (name || '').trim() || defaultRoleName;

    const burstOverlay =
      showBurst && typeof document !== 'undefined' && document.body
        ? createPortal(
            <div
              aria-hidden="true"
              className="ador-burst-overlay pointer-events-none fixed inset-0 z-[100050] overflow-hidden flex items-center justify-center"
            >
              {/* Left-edge #004AAD / #FFFFFF celebratory ribbons */}
              {BURST_RIBBONS.map((r) => (
                <div
                  key={`ador-lb-${r.id}`}
                  style={{ top: r.top, animationDelay: r.delay }}
                  className={`ador-burst-ribbon-left absolute left-0 ${r.width} ${r.height} rounded-full border border-white/80 ${
                    r.id % 2 === 0
                      ? 'bg-[#004AAD]'
                      : 'bg-white border-[#004AAD]'
                  }`}
                />
              ))}

              {/* Right-edge #004AAD / #FFFFFF celebratory ribbons */}
              {BURST_RIBBONS.map((r) => (
                <div
                  key={`ador-rb-${r.id}`}
                  style={{ top: r.top, animationDelay: r.delay }}
                  className={`ador-burst-ribbon-right absolute right-0 ${r.width} ${r.height} rounded-full border border-white/80 ${
                    r.id % 2 === 0
                      ? 'bg-[#004AAD]'
                      : 'bg-white border-[#004AAD]'
                  }`}
                />
              ))}

              {/* Left-edge confetti sparks */}
              {BURST_SPARKS.map((s) => (
                <div
                  key={`ador-ls-${s.id}`}
                  style={{ top: s.top, animationDelay: s.delay }}
                  className={`ador-burst-spark-left absolute left-3 ${s.size} ${s.shape} ${
                    s.id % 3 === 0
                      ? 'bg-[#004AAD] border border-white'
                      : s.id % 3 === 1
                        ? 'bg-white border border-[#004AAD]'
                        : 'bg-[#3B7CE0] border border-white'
                  }`}
                />
              ))}

              {/* Right-edge confetti sparks */}
              {BURST_SPARKS.map((s) => (
                <div
                  key={`ador-rs-${s.id}`}
                  style={{ top: s.top, animationDelay: s.delay }}
                  className={`ador-burst-spark-right absolute right-3 ${s.size} ${s.shape} ${
                    s.id % 3 === 0
                      ? 'bg-[#004AAD] border border-white'
                      : s.id % 3 === 1
                        ? 'bg-white border border-[#004AAD]'
                        : 'bg-[#3B7CE0] border border-white'
                  }`}
                />
              ))}

              {/* Center Ta-da Badge */}
              <div className="ador-burst-badge-pop px-5 py-3 rounded-2xl bg-[#004AAD] text-white border-2 border-white shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-black tracking-wide">
                <Sparkles className="w-5 h-5 text-white shrink-0" />
                <span>{tr.firstTimeBadge}</span>
                <Sparkles className="w-5 h-5 text-white shrink-0" />
              </div>
            </div>,
            document.body
          )
        : null;

    return (
      <>
        {burstOverlay}
        <section
          key={guardKey}
          {...getRtlLayoutAttrs(langKey)}
          aria-label={`${tr.welcomePrefix} ${formattedName}`}
          className="ador-welcome-banner-enter relative overflow-hidden w-full rounded-2xl bg-white border-2 border-[#004AAD] p-4 sm:p-5 shadow-md text-[#004AAD]"
        >
          {/* Returning-visit / mount curtain ink-reveal sweep */}
          <div
            aria-hidden="true"
            className="ador-welcome-curtain-sweep pointer-events-none absolute inset-0 bg-[#004AAD]"
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#004AAD] text-white border border-[#004AAD]">
                  {isFirstTime ? tr.firstTimeBadge : tr.returningBadge}
                </span>
                <span className="text-[11px] font-bold text-[#004AAD]">
                  Ador Tutorial Center
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black text-[#004AAD] leading-snug break-words tracking-tight">
                <span>{tr.welcomePrefix}</span>{' '}
                <span className="relative inline-block pb-1">
                  <bdi>{formattedName}</bdi>
                  <span
                    aria-hidden="true"
                    className="ador-welcome-underline absolute left-0 right-0 bottom-0 h-1 bg-[#004AAD] rounded-full"
                  />
                </span>
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[#004AAD] leading-relaxed break-words">
                {roleSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <div className="w-10 h-10 rounded-xl bg-[#004AAD] text-white flex items-center justify-center shadow-xs border border-[#004AAD]">
                {isFirstTime ? (
                  <Sparkles className="w-5 h-5 text-white" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-white" />
                )}
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }
);

WelcomeBanner.displayName = 'WelcomeBanner';
