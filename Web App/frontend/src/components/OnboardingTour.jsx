import { useEffect, useRef, useState } from 'react';
import { Mascot } from 'page-mascot';

const STEPS = [
  {
    target: '[data-tour="welcome"]',
    title: 'Welcome to ePay',
    body: 'Your balance and next action are always at the top. No digging through menus.'
  },
  {
    target: '[data-tour="balance"]',
    title: 'Know what you owe',
    body: 'Outstanding Balance is the amount you still need to pay. Everything else is context.'
  },
  {
    target: '[data-tour="pay"]',
    title: 'Act from here',
    body: 'Pay an open fee, or open a successful payment to download its receipt. The next action is always one button away.'
  },
  {
    target: '[data-tour="history"]',
    title: 'Keep your receipt',
    body: 'Every successful payment has a downloadable PDF receipt here.'
  }
];

function OnboardingTour({ open, onClose }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const nextRef = useRef(null);

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const measure = () => {
      const el = document.querySelector(STEPS[index].target);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({
        top: r.top - 8,
        left: r.left - 8,
        width: r.width + 16,
        height: r.height + 16,
        bottom: r.bottom + 8
      });
    };

    const el = document.querySelector(STEPS[index].target);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    measure();
    const timer = setTimeout(measure, 400);

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, index]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    nextRef.current?.focus();

    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') setIndex((i) => Math.min(STEPS.length - 1, i + 1));
      if (event.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;
  const tooltipWidth = Math.min(360, window.innerWidth - 32);
  let tooltipTop = rect ? rect.bottom + 14 : window.innerHeight / 2;
  let tooltipLeft = rect ? rect.left : window.innerWidth / 2 - tooltipWidth / 2;
  if (rect) {
    tooltipLeft = Math.min(Math.max(16, tooltipLeft), window.innerWidth - tooltipWidth - 16);
    if (tooltipTop + 230 > window.innerHeight) tooltipTop = Math.max(16, rect.top - 230);
  }

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="ePay quick tour">
      <div className="absolute inset-0" onClick={(event) => event.stopPropagation()} />

      {rect && (
        <div
          className="fixed z-[101] rounded-xl ring-2 ring-white/70 pointer-events-none"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.86)'
          }}
        />
      )}

      <div
        data-testid="tour-tooltip"
        className="fixed z-[102] rounded-2xl bg-white p-5 shadow-2xl border border-gray-200"
        style={{
          width: tooltipWidth,
          top: rect ? tooltipTop : '50%',
          left: rect ? tooltipLeft : '50%',
          transform: rect ? undefined : 'translate(-50%, -50%)'
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#E11D2E]">
            Step {index + 1} of {STEPS.length}
          </span>
          <button onClick={onClose} className="text-sm font-medium text-gray-500 hover:text-gray-800">
            Skip
          </button>
        </div>

        <h2 className="text-xl font-bold text-gray-900">{step.title}</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">{step.body}</p>

        <div className="mt-4 flex items-center gap-1.5">
          {STEPS.map((s, i) => (
            <span
              key={s.title}
              className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-[#14225A]' : 'w-1.5 bg-gray-300'}`}
            />
          ))}
        </div>

        <div className="mt-5 flex justify-between gap-3">
          <button
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            className="px-4 py-2 rounded-xl border border-gray-300 font-semibold text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Back
          </button>
          <button
            ref={nextRef}
            onClick={() => (isLast ? onClose() : setIndex((i) => i + 1))}
            className="px-5 py-2 rounded-xl bg-[#14225A] text-white font-semibold hover:bg-[#0F1B47]"
          >
            {isLast ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>

      <div className="fixed z-[103] bottom-3 left-3 sm:bottom-4 sm:left-4 lg:left-[19rem] pointer-events-auto drop-shadow-2xl origin-bottom-left scale-75 sm:scale-100">
        <Mascot
          directions="/mascots/lume-directions.webp"
          reactions="/mascots/lume-reactions.webp"
          size={96}
          label="LUMÉ tour guide"
        />
      </div>
    </div>
  );
}

export default OnboardingTour;
