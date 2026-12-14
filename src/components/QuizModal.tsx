import type { FormEvent, ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { PackageKey, PackagePlan, QuizAnswers, QuizStep, TrainingFrequencyKey } from '../data/siteContent';
import { COMPANY_EMAIL, packages, WHATSAPP_NUMBER } from '../data/siteContent';
import { clarityEvent, pushDataLayerEvent, setVirtualRoute, trackEvent, trackPageView } from '../lib/tracking';
import { cn, ghostButtonClass, primaryButtonClass } from '../lib/utils';

type SubmitStatus = {
  type: 'idle' | 'loading' | 'success' | 'error';
  message: string;
};

type ContactErrors = {
  email?: string;
  phone?: string;
};

type QuizModalProps = {
  isOpen: boolean;
  steps: QuizStep[];
  startAtPackages?: boolean;
  initialPackageKey?: PackageKey | null;
  onClose: () => void;
  onSubmitLead: (answers: QuizAnswers) => Promise<boolean>;
  onSelectPackage: (
    packageKey: PackageKey,
    answers: QuizAnswers,
    trainingFrequency?: TrainingFrequencyKey,
  ) => void | Promise<void>;
};

function getPackageSlug(packageKey: PackageKey) {
  if (packageKey === 'training') return 'my-humble-training';
  if (packageKey === 'online') return 'my-humble-online';
  return 'my-humble-program';
}

function getQuizStepPath(stepKey: QuizStep['key']) {
  if (stepKey === 'details') return '/intake/contactgegevens';
  if (stepKey === 'profile') return '/intake/profiel';
  return '/intake/contactgegevens';
}

function getQuizStepLabel(stepKey: QuizStep['key']) {
  if (stepKey === 'goal') return 'doel';
  if (stepKey === 'level') return 'niveau';
  if (stepKey === 'commitment') return 'commitment';
  if (stepKey === 'profile') return 'profiel';
  if (stepKey === 'details') return 'contactgegevens';
  return stepKey;
}

type PackageOverviewProps = {
  activePackage: PackagePlan | null;
  onBack: () => void;
  onSelectPackage: (
    packageKey: PackageKey,
    answers: QuizAnswers,
    trainingFrequency?: TrainingFrequencyKey,
  ) => void | Promise<void>;
  onOpenPackage: (packageKey: PackageKey) => void;
  answers: QuizAnswers;
};

function FunnelStep({
  number,
  title,
  description,
  children,
  isLast = false,
}: {
  number: string;
  title: string;
  description: string;
  children: ReactNode;
  isLast?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-[1.6rem] border border-white/10 bg-gradient-to-br from-white/[0.05] via-black/75 to-black p-6 sm:p-7">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(40,114,250,0.12),_transparent_35%)]" />
      <div className="relative">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2872fa] text-sm font-black text-white">
              {number}
            </div>
            {!isLast ? <div className="absolute left-1/2 top-12 h-10 w-px -translate-x-1/2 bg-gradient-to-b from-[#2872fa]/40 to-transparent" /> : null}
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#2872fa]">Stap {number}</p>
            <h4 className="mt-1 text-xl font-black uppercase text-white sm:text-2xl">{title}</h4>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-white/68 sm:text-base sm:leading-8">{description}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

function getPackageFlowCopy(activePackage: PackagePlan) {
  if (activePackage.key === 'training') {
    return {
      badge: '1-op-1 begeleiding',
      stepOne:
        'Dit pakket is gemaakt voor mensen die niet langer willen blijven twijfelen, maar willen voelen hoe het is om echt begeleid te worden.',
      stepTwo:
        'Je krijgt een aanpak waarmee je niet alleen traint, maar stap voor stap werkt aan meer energie, meer structuur en zichtbaar resultaat.',
      stepThree:
        'Kies hieronder het ritme dat past bij jouw week en bij het niveau waarop jij nu wilt instappen.',
      cta:
        'Je ziet hierboven precies voor wie dit pakket is, wat je krijgt en hoe je begint. Kies nu het ritme dat bij je past.',
      after: [
        'Je kiest het ritme dat past bij jouw week.',
        'Je rondt je keuze af via de beveiligde betaalpagina.',
        'Daarna starten we jouw traject helder en persoonlijk op.',
      ],
    };
  }

  if (activePackage.key === 'online') {
    return {
      badge: 'Online begeleiding',
      stepOne:
        'Dit pakket is voor mensen die zelfstandig willen trainen, maar wel richting, contact en duidelijkheid nodig hebben om het echt vol te houden.',
      stepTwo:
        'Je krijgt overzicht in de app, vaste check-ins en begeleiding die je helpt om niet terug te vallen in losse pogingen.',
      stepThree:
        'Hier zie je hoe het pakket in de praktijk werkt, zodat je vooraf precies weet wat je kunt verwachten zodra je begint.',
      cta:
        'Als jij klaar bent om niet meer alles zelf uit te zoeken, dan is dit het moment om door te pakken.',
      after: [
        'Je kiest het pakket dat bij jou past.',
        'Je rondt je keuze af via de beveiligde betaalpagina.',
        'Daarna wordt jouw traject duidelijk en persoonlijk opgestart.',
      ],
    };
  }

  return {
    badge: 'Flexibel programma',
    stepOne:
      'Dit pakket is voor mensen die wel willen, maar merken dat tijdgebrek, onrust en te weinig ritme ze steeds opnieuw tegenhouden.',
    stepTwo:
      'Je krijgt een aanpak die haalbaar voelt, met korte trainingen, duidelijke video’s en begeleiding die je helpt om weer in beweging te komen.',
    stepThree:
      'Hier zie je hoe het programma werkt in jouw dagelijks leven, zodat je vooraf voelt of dit past bij wat jij nodig hebt.',
    cta:
      'Als jij iets zoekt dat echt in je leven past, dan is dit het moment om die stap voor jezelf te zetten.',
    after: [
      'Je aanvraag komt direct binnen bij My Humble.',
      'Een trainer neemt contact met je op om alles rustig door te nemen.',
      'Daarna start je met een plan dat past bij jouw ritme en doel.',
    ],
  };
}

function PackageOverview({ activePackage, onBack, onSelectPackage, onOpenPackage, answers }: PackageOverviewProps) {
  const [selectedTrainingFrequency, setSelectedTrainingFrequency] = useState<TrainingFrequencyKey | null>(null);
  const [trainingSelectionError, setTrainingSelectionError] = useState('');

  useEffect(() => {
    setSelectedTrainingFrequency(null);
    setTrainingSelectionError('');
  }, [activePackage]);

  useEffect(() => {
    if (activePackage) {
      trackEvent('package_viewed', { package_name: activePackage.key });
      pushDataLayerEvent('myhumble_package_detail_view', {
        package_name: activePackage.key,
        package_slug: getPackageSlug(activePackage.key),
      });
      return;
    }

    pushDataLayerEvent('myhumble_packages_overview_view', {
      packages_total: packages.length,
    });
  }, [activePackage]);

  if (activePackage) {
    const flowCopy = getPackageFlowCopy(activePackage);
    const isTrainingPackage = activePackage.key === 'training';

    const handlePrimaryAction = () => {
      if (isTrainingPackage) {
        if (!selectedTrainingFrequency) {
          setTrainingSelectionError('Kies eerst hoeveel personal training sessies per week je wilt.');
          trackEvent('training_frequency_missing', { package_name: activePackage.key });
          return;
        }

        pushDataLayerEvent('myhumble_package_selected', {
          package_name: activePackage.key,
          package_slug: getPackageSlug(activePackage.key),
          training_frequency: selectedTrainingFrequency,
        });
        trackEvent('package_selected', {
          package_name: activePackage.key,
          training_frequency: selectedTrainingFrequency,
        });
        trackEvent('checkout_clicked', {
          package_name: activePackage.key,
          training_frequency: selectedTrainingFrequency,
        });
        void onSelectPackage(activePackage.key, answers, selectedTrainingFrequency);
        return;
      }

      pushDataLayerEvent('myhumble_package_selected', {
        package_name: activePackage.key,
        package_slug: getPackageSlug(activePackage.key),
      });
      trackEvent('package_selected', {
        package_name: activePackage.key,
      });
      trackEvent('checkout_clicked', {
        package_name: activePackage.key,
        training_frequency: selectedTrainingFrequency ?? '',
      });
      void onSelectPackage(activePackage.key, answers, selectedTrainingFrequency ?? undefined);
    };

    return (
      <div className="space-y-5">
        <button type="button" onClick={onBack} className={cn(ghostButtonClass, 'w-full px-5 py-3 text-[11px] sm:w-auto sm:px-7 sm:py-4 sm:text-sm')}>
          Terug naar pakketten
        </button>

        <div className="overflow-hidden rounded-[1.9rem] border border-white/10 bg-white/[0.03]">
          <div className="relative border-b border-white/10">
            <img src={activePackage.image} alt={activePackage.title} className="h-44 w-full object-cover sm:h-80 lg:h-[24rem]" />
            <div className="absolute inset-0 hidden bg-gradient-to-t from-black via-black/45 to-black/10 sm:block" />
            {activePackage.isNew ? (
              <div className="absolute right-5 top-5 hidden items-center gap-2 rounded-full border border-[#2872fa]/35 bg-black/65 px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.24em] text-white shadow-[0_0_24px_rgba(40,114,250,0.24)] backdrop-blur-md sm:inline-flex">
                <span className="relative flex h-2 w-2 sm:h-2.5 sm:w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2872fa] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2872fa] sm:h-2.5 sm:w-2.5" />
                </span>
                Nieuw traject
              </div>
            ) : null}
            <div className="hidden absolute inset-x-0 bottom-0 sm:block sm:p-8 lg:p-10">
              <div className="flex flex-wrap items-start gap-2 sm:items-center sm:gap-3">
                <div className="rounded-full border border-[#2872fa]/30 bg-[#2872fa]/12 px-4 py-2 text-[11px] font-black uppercase tracking-[0.2em] text-[#2872fa]">
                  {flowCopy.badge}
                </div>
                <div className="rounded-full border border-white/10 bg-black/45 px-4 py-2 text-[11px] font-black uppercase tracking-[0.2em] text-white/70">
                  14 dagen gratis proberen
                </div>
              </div>
              <h3 className="mt-4 max-w-3xl text-5xl font-black uppercase leading-[1.02] text-white">
                {activePackage.title}
              </h3>
              <p className="mt-3 max-w-2xl text-lg leading-8 text-white/78">
                {activePackage.description}
              </p>
            </div>
          </div>

          <div className="border-b border-white/10 p-4 sm:hidden">
            <div className="flex flex-wrap items-start gap-2">
              {activePackage.isNew ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-[#2872fa]/35 bg-black/65 px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-white shadow-[0_0_24px_rgba(40,114,250,0.24)] backdrop-blur-md">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2872fa] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2872fa]" />
                  </span>
                  Nieuw traject
                </div>
              ) : null}
              <div className="rounded-full border border-[#2872fa]/30 bg-[#2872fa]/12 px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-[#2872fa]">
                {flowCopy.badge}
              </div>
              <div className="rounded-full border border-white/10 bg-black/45 px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-white/70">
                14 dagen gratis proberen
              </div>
            </div>
            <h3 className="mt-4 max-w-[16rem] text-[1.55rem] font-black uppercase leading-[0.98] text-white">
              {activePackage.title}
            </h3>
            <p className="mt-3 max-w-[19rem] text-[13px] leading-6 text-white/80">
              {activePackage.description}
            </p>
          </div>

          <div className="p-4 sm:p-8 lg:p-10">
            <div className="grid gap-4">
              <FunnelStep number="01" title="Voor wie dit is" description={flowCopy.stepOne}>
                <p className="text-[15px] leading-7 text-white/80 sm:text-base sm:leading-8">{activePackage.forWho}</p>
              </FunnelStep>

              <FunnelStep number="02" title={isTrainingPackage ? 'Wat je krijgt en kunt verwachten' : 'Wat je krijgt'} description={flowCopy.stepTwo}>
                <div className="grid gap-3 sm:grid-cols-2">
                  {activePackage.includes.map((item, index) => (
                    <div key={item} className="rounded-[1.15rem] border border-white/10 bg-black/35 px-4 py-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2872fa]/12 text-[10px] font-black text-[#2872fa]">
                          {index + 1}
                        </div>
                        <p className="text-sm leading-7 text-white/78">{item}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </FunnelStep>

              <FunnelStep
                number="03"
                title={isTrainingPackage ? 'Kies het ritme dat bij je past' : 'Hoe dit in de praktijk werkt'}
                description={flowCopy.stepThree}
                isLast
              >
                {isTrainingPackage ? (
                  <div className="grid gap-3">
                    {activePackage.trainingFrequencies?.map((option) => (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => {
                          setSelectedTrainingFrequency(option.key);
                          setTrainingSelectionError('');
                        trackEvent('training_frequency_selected', {
                          package_name: activePackage.key,
                          training_frequency: option.key,
                        });
                        pushDataLayerEvent('myhumble_training_frequency_selected', {
                          package_name: activePackage.key,
                          training_frequency: option.key,
                        });
                      }}
                        className={cn(
                          'rounded-[1.2rem] border px-4 py-4 text-left transition',
                          selectedTrainingFrequency === option.key
                            ? 'border-[#2872fa] bg-[#2872fa]/10 shadow-[0_0_0_1px_rgba(40,114,250,0.25)]'
                            : 'border-white/10 bg-black/35 hover:border-white/25',
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-black uppercase tracking-[0.16em] text-white">{option.label}</p>
                            <p className="mt-1.5 text-sm leading-7 text-white/65">{option.description}</p>
                          </div>
                          <div
                            className={cn(
                              'mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition',
                              selectedTrainingFrequency === option.key
                                ? 'border-[#2872fa] bg-[#2872fa] text-white'
                                : 'border-white/20 text-transparent',
                            )}
                          >
                            ✓
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[15px] leading-7 text-white/80 sm:text-base sm:leading-8">{activePackage.story}</p>
                )}
              </FunnelStep>
            </div>

            <div className="mt-4 rounded-[1.7rem] border border-white/10 bg-gradient-to-br from-white/[0.04] via-black/80 to-black p-5 sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-xl">
                  <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#2872fa]">Direct starten</p>
                  <h4 className="mt-3 text-2xl font-black uppercase leading-[1.04] text-white sm:text-[2rem]">
                    Klaar om dit pakket te kiezen?
                  </h4>
                  <p className="mt-3 text-sm leading-7 text-white/74 sm:text-[15px]">{flowCopy.cta}</p>
                </div>

                <div className="w-full max-w-md space-y-3">
                  <button
                    type="button"
                    onClick={handlePrimaryAction}
                    className={cn(primaryButtonClass, 'w-full px-5 py-3 text-[11px] sm:px-7 sm:py-4 sm:text-sm')}
                  >
                    Kies dit pakket
                  </button>
                  {trainingSelectionError ? <p className="text-xs uppercase tracking-[0.16em] text-[#2872fa]">{trainingSelectionError}</p> : null}
                  <button
                    type="button"
                    onClick={onBack}
                    className={cn(ghostButtonClass, 'w-full px-5 py-3 text-[11px] sm:px-7 sm:py-4 sm:text-sm')}
                  >
                    Bekijk andere pakketten
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="rounded-[1.55rem] border border-white/10 bg-gradient-to-br from-[#2872fa]/12 via-[#080d16] to-black p-5 sm:p-6">
                <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#2872fa]">Wat dit je oplevert</p>
                <p className="mt-3 text-[15px] leading-7 text-white/82 sm:text-base sm:leading-8">{activePackage.outcome}</p>
              </div>

              <div className="rounded-[1.55rem] border border-white/10 bg-black/40 p-5 sm:p-6">
                <p className="text-[11px] font-black uppercase tracking-[0.22em] text-white/52">Zo gaat het verder</p>
                <div className="mt-3 space-y-2.5">
                  {flowCopy.after.map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <div className="mt-2 h-1.5 w-1.5 rounded-full bg-[#2872fa]" />
                      <p className="text-sm leading-6 text-white/72">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {packages.map((pkg) => (
        <button
          key={pkg.key}
          type="button"
          onClick={() => {
            pushDataLayerEvent('myhumble_package_card_clicked', {
              package_name: pkg.key,
              package_slug: getPackageSlug(pkg.key),
            });
            onOpenPackage(pkg.key);
          }}
          className="block w-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-black/60 text-left transition hover:border-[#2872fa]"
        >
          <div className="relative">
            <img src={pkg.image} alt={pkg.title} className="h-52 w-full object-cover" />
            {pkg.isNew ? (
              <div className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full border border-[#2872fa]/35 bg-black/65 px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.22em] text-white shadow-[0_0_24px_rgba(40,114,250,0.22)] backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2872fa] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2872fa]" />
                </span>
                Nieuw
              </div>
            ) : null}
          </div>
          <div className="p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    pushDataLayerEvent('myhumble_package_card_clicked', {
                      package_name: pkg.key,
                      package_slug: getPackageSlug(pkg.key),
                    });
                    onOpenPackage(pkg.key);
                  }}
                  className="text-left transition hover:opacity-85"
                >
                  <h3 className="text-2xl font-black uppercase">{pkg.title}</h3>
                </button>
                <p className="mt-2 text-xs font-black uppercase tracking-[0.2em] text-white/45">{pkg.tag}</p>
                <p className="mt-3 max-w-xl text-base leading-8 text-white/65">{pkg.description}</p>
              </div>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  trackEvent('package_selected', { package_name: pkg.key });
                  pushDataLayerEvent('myhumble_package_selected', {
                    package_name: pkg.key,
                    package_slug: getPackageSlug(pkg.key),
                  });
                  if (pkg.key === 'training') {
                    onOpenPackage(pkg.key);
                    return;
                  }

                  trackEvent('checkout_clicked', { package_name: pkg.key });
                  void onSelectPackage(pkg.key, answers);
                }}
                className={cn(primaryButtonClass, 'w-full shrink-0 px-5 py-3 text-[11px] sm:w-auto sm:px-7 sm:py-4 sm:text-sm')}
              >
                {pkg.key === 'training' ? 'Kies jouw ritme' : 'Kies dit pakket'}
              </button>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

const initialAnswers: QuizAnswers = {
  goal: '',
  level: '',
  commitment: '',
  gender: '',
  height: '',
  weight: '',
  firstName: '',
  email: '',
  phone: '',
};

function isValidEmail(value: string) {
  const email = value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) {
    return false;
  }

  const [, domain = ''] = email.split('@');
  if (domain.includes('..') || email.includes('..')) {
    return false;
  }

  return true;
}

function isValidPhone(value: string) {
  const normalized = value.replace(/[\s\-()]/g, '');

  // Dutch mobile: 06xxxxxxxx, +316xxxxxxxx, 00316xxxxxxxx
  const isDutchMobile = /^(?:\+31|0031|0)6\d{8}$/.test(normalized);

  // Dutch landline: 0101234567, 0151234567, +31151234567, 0031151234567
  const isDutchLandline = /^(?:\+31|0031|0)(?:1\d{8}|[2-5]\d{8}|7\d{8}|8\d{8}|9\d{8})$/.test(normalized);

  // Belgian mobile (04xxxxxxxx) and any international number in +/00 format
  const isBelgianMobile = /^04\d{8}$/.test(normalized);
  const isInternational = /^(?:\+|00)[1-9]\d{7,14}$/.test(normalized);

  return isDutchMobile || isDutchLandline || isBelgianMobile || isInternational;
}

function buildFallbackWhatsapp(answers: QuizAnswers) {
  const text =
    `Hoi My Humble! Het intakeformulier lukte niet, hierbij mijn gegevens:\n` +
    `Naam: ${answers.firstName}\n` +
    `E-mail: ${answers.email}\n` +
    `Telefoon: ${answers.phone}\n` +
    `Doel: ${answers.goal}`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

function buildFallbackMailto(answers: QuizAnswers) {
  const subject = 'Intake My Humble';
  const body =
    `Hoi My Humble,\n\nHet intakeformulier lukte niet, hierbij mijn gegevens:\n\n` +
    `Naam: ${answers.firstName}\n` +
    `E-mail: ${answers.email}\n` +
    `Telefoon: ${answers.phone}\n\n` +
    `Doel: ${answers.goal}\n` +
    `Niveau: ${answers.level}\n` +
    `Commitment: ${answers.commitment}\n`;
  return `mailto:${COMPANY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function QuizModal({
  isOpen,
  steps,
  startAtPackages = false,
  initialPackageKey = null,
  onClose,
  onSubmitLead,
  onSelectPackage,
}: QuizModalProps) {
  const [step, setStep] = useState(0);
  const [selectedPackage, setSelectedPackage] = useState<PackageKey | null>(null);
  const [answers, setAnswers] = useState<QuizAnswers>(initialAnswers);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>({ type: 'idle', message: '' });
  const [contactErrors, setContactErrors] = useState<ContactErrors>({});
  const showPackages = step >= steps.length;
  const currentStep = steps[step] || null;

  useEffect(() => {
    if (!isOpen) {
      setStep(startAtPackages ? steps.length : 0);
      setSelectedPackage(initialPackageKey);
      setSubmitStatus({ type: 'idle', message: '' });
      setAnswers(initialAnswers);
      setContactErrors({});
    }
  }, [initialPackageKey, isOpen, startAtPackages, steps.length]);

  useEffect(() => {
    if (!isOpen) return;
    setStep(startAtPackages ? steps.length : 0);
    setSelectedPackage(initialPackageKey);
  }, [initialPackageKey, isOpen, startAtPackages, steps.length]);

  useEffect(() => {
    if (!isOpen) return;

    pushDataLayerEvent('myhumble_quiz_step_view', {
      quiz_step_key: showPackages ? 'packages' : currentStep?.key || '',
      quiz_step_label: showPackages ? 'pakketten' : getQuizStepLabel(currentStep?.key || 'goal'),
      quiz_step_index: step + 1,
      quiz_phase: showPackages ? 'pakketten' : 'intake',
    });

    trackEvent('quiz_step_viewed', {
      quiz_step: showPackages ? 'packages' : currentStep?.key || '',
      quiz_step_index: step + 1,
    });
  }, [isOpen, step, showPackages, currentStep]);

  useEffect(() => {
    if (!isOpen) return;

    pushDataLayerEvent('myhumble_quiz_open', {
      start_at_packages: startAtPackages,
      initial_package: initialPackageKey ?? '',
    });
  }, [initialPackageKey, isOpen, startAtPackages]);

  const activePackage = useMemo(() => packages.find((pkg) => pkg.key === selectedPackage) || null, [selectedPackage]);

  useEffect(() => {
    if (!isOpen || !activePackage) return;

    window.requestAnimationFrame(() => {
      const modalContent = document.querySelector('[data-quiz-modal-content]');
      if (modalContent instanceof HTMLElement) {
        modalContent.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }, [isOpen, activePackage]);

  useEffect(() => {
    if (!isOpen) return;

    if (activePackage) {
      setVirtualRoute(`/pakketten/${getPackageSlug(activePackage.key)}`, { replace: true });
      return;
    }

    if (showPackages) {
      setVirtualRoute('/pakketten', { replace: true });
      return;
    }

    if (currentStep?.key === 'details') {
      setVirtualRoute('/intake/contactgegevens', { replace: true });
      return;
    }

    setVirtualRoute('/intake-gestart', { replace: true });
  }, [activePackage, currentStep, isOpen, showPackages]);

  if (!isOpen) {
    return null;
  }

  const isDetailsStep = currentStep?.key === 'details';
  const isProfileStep = currentStep?.key === 'profile';
  const activeChoiceKey =
    currentStep && currentStep.key !== 'details' && currentStep.key !== 'profile' ? currentStep.key : null;
  const hasValidContactDetails =
    Boolean(answers.firstName.trim()) && isValidEmail(answers.email) && isValidPhone(answers.phone);
  const canContinue = isDetailsStep
    ? hasValidContactDetails
    : isProfileStep
      ? Boolean(answers.gender && answers.height && answers.weight)
      : Boolean(activeChoiceKey && answers[activeChoiceKey]);

  function handleModalClose() {
    pushDataLayerEvent('myhumble_quiz_closed', {
      quiz_step_key: showPackages ? 'packages' : currentStep?.key || '',
      quiz_step_label: showPackages ? 'pakketten' : getQuizStepLabel(currentStep?.key || 'goal'),
      quiz_step_index: step + 1,
      quiz_phase: showPackages ? 'pakketten' : 'intake',
    });

    trackEvent('quiz_closed', {
      quiz_step: showPackages ? 'packages' : currentStep?.key || '',
      quiz_step_index: step + 1,
    });

    if (currentStep?.key === 'details' && submitStatus.type !== 'success') {
      setVirtualRoute('/intake/contact-afhaak');
      clarityEvent('intake_contact_afgehaakt');
      trackPageView('Contactgegevens afgehaakt');
      pushDataLayerEvent('myhumble_contact_details_abandoned', {
        quiz_step_key: currentStep.key,
        quiz_step_label: getQuizStepLabel(currentStep.key),
        quiz_step_index: step + 1,
        first_name_started: Boolean(answers.firstName.trim()),
        email_started: Boolean(answers.email.trim()),
        phone_started: Boolean(answers.phone.trim()),
      });
      trackEvent('quiz_contact_details_abandoned', {
        quiz_step: currentStep.key,
        quiz_step_index: step + 1,
        first_name_started: Boolean(answers.firstName.trim()),
        email_started: Boolean(answers.email.trim()),
        phone_started: Boolean(answers.phone.trim()),
      });
    }

    onClose();
  }

  function handleAnswer(key: keyof QuizAnswers, value: string) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    pushDataLayerEvent('myhumble_quiz_answer_selected', {
      answer_key: key,
      answer_value: value,
      quiz_step_key: currentStep?.key || '',
      quiz_step_label: currentStep ? getQuizStepLabel(currentStep.key) : '',
      quiz_step_index: step + 1,
    });
    trackEvent('quiz_answer_selected', { answer_key: key, answer_value: value });

    if (key === 'email' || key === 'phone') {
      setContactErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: ContactErrors = {};

    if (!isValidEmail(answers.email)) {
      nextErrors.email = 'Vul een geldig e-mailadres in.';
    }

    if (!isValidPhone(answers.phone)) {
      nextErrors.phone = 'Vul een geldig telefoonnummer in (bijv. 0612345678 of +32 470 12 34 56).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setContactErrors(nextErrors);
      pushDataLayerEvent('myhumble_contact_details_validation_failed', {
        quiz_step_key: currentStep?.key || '',
        quiz_step_label: currentStep ? getQuizStepLabel(currentStep.key) : '',
        email_invalid: Boolean(nextErrors.email),
        phone_invalid: Boolean(nextErrors.phone),
      });
      return;
    }

    if (!canContinue) return;
    setSubmitStatus({ type: 'loading', message: 'Aanvraag wordt verzonden...' });
    const ok = await onSubmitLead(answers);
    if (ok) {
      setVirtualRoute('/intake/contact-ingevuld');
      trackPageView('Contactgegevens ingevuld');
      pushDataLayerEvent('myhumble_contact_details_submitted', {
        quiz_step_key: currentStep?.key || '',
        quiz_step_label: currentStep ? getQuizStepLabel(currentStep.key) : 'contactgegevens',
        quiz_step_index: step + 1,
      });
      trackEvent('quiz_submitted', { status: 'success' });
      setSubmitStatus({ type: 'success', message: 'Top. Kies nu jouw pakket hieronder.' });
      setStep(steps.length);
    } else {
      pushDataLayerEvent('myhumble_contact_details_submit_failed', {
        quiz_step_key: currentStep?.key || '',
        quiz_step_label: currentStep ? getQuizStepLabel(currentStep.key) : 'contactgegevens',
        quiz_step_index: step + 1,
      });
      trackEvent('quiz_submitted', { status: 'error' });
      setSubmitStatus({
        type: 'error',
        message: 'Het verzenden lukte niet. Geen zorgen: stuur je gegevens met één klik via WhatsApp of e-mail hieronder, dan nemen we persoonlijk contact met je op.',
      });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-3 backdrop-blur-sm sm:px-4 sm:py-6">
      <div
        data-quiz-modal-content
        className="relative max-h-[96vh] w-full max-w-5xl overflow-y-auto rounded-[1.75rem] border border-white/10 bg-[#050505] p-5 shadow-2xl sm:max-h-[92vh] sm:rounded-[2rem] sm:p-8 lg:p-10"
      >
        <button
          type="button"
          onClick={handleModalClose}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-lg text-white/70 transition hover:border-white hover:text-white"
        >
          ×
        </button>

        <div className="mb-6 flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="pr-10 sm:pr-0">
            <p className="text-[10px] uppercase tracking-[0.22em] text-white/45 sm:text-xs sm:tracking-[0.3em]">{showPackages ? 'Kies jouw pakket' : currentStep?.eyebrow}</p>
            <h2 className="mt-2 text-[1.75rem] font-black uppercase leading-[1.05] sm:text-2xl sm:leading-tight">
              {showPackages ? 'Welke My Humble route past bij jou?' : currentStep?.title}
            </h2>
          </div>
          {!showPackages ? (
            <span className="w-fit shrink-0 rounded-full border border-white/10 px-4 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-white/60 sm:text-xs sm:tracking-[0.22em]">
              Stap {step + 1} / {steps.length}
            </span>
          ) : null}
        </div>

        {!showPackages ? (
          <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#2872fa] transition-all duration-300" style={{ width: `${(step / steps.length) * 100}%` }} />
          </div>
        ) : null}

        {showPackages ? (
          <PackageOverview
            activePackage={activePackage}
            onBack={() => setSelectedPackage(null)}
            onSelectPackage={onSelectPackage}
            onOpenPackage={setSelectedPackage}
            answers={answers}
          />
        ) : isProfileStep ? (
          <div className="space-y-6">
            <div>
              <p className="mb-3 text-[11px] font-black uppercase tracking-[0.22em] text-white/50">Geslacht</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {['Man', 'Vrouw', 'Non-binair / anders'].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleAnswer('gender', option)}
                    className={cn(
                      'rounded-2xl border px-5 py-4 text-sm font-bold uppercase tracking-[0.16em] transition',
                      answers.gender === option
                        ? 'border-[#2872fa] bg-[#2872fa] text-white'
                        : 'border-white/10 bg-black/70 text-white hover:border-white/30',
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-3 block text-[11px] font-black uppercase tracking-[0.22em] text-white/50">
                  Lengte
                </span>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Bijv. 182"
                    value={answers.height}
                    onChange={(event) => handleAnswer('height', event.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-black/70 px-5 py-4 pr-16 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#2872fa]"
                  />
                  <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-xs font-black uppercase tracking-[0.16em] text-white/35">
                    CM
                  </span>
                </div>
              </label>

              <label className="block">
                <span className="mb-3 block text-[11px] font-black uppercase tracking-[0.22em] text-white/50">
                  Huidig gewicht
                </span>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Bijv. 84"
                    value={answers.weight}
                    onChange={(event) => handleAnswer('weight', event.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-black/70 px-5 py-4 pr-16 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#2872fa]"
                  />
                  <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-xs font-black uppercase tracking-[0.16em] text-white/35">
                    KG
                  </span>
                </div>
              </label>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
              <p className="text-sm leading-7 text-white/65">
                Deze gegevens helpen om je traject beter af te stemmen op jouw startpunt en doelen.
              </p>
            </div>
          </div>
        ) : !isDetailsStep ? (
          <div className="space-y-4">
            {currentStep?.options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => activeChoiceKey && handleAnswer(activeChoiceKey, option)}
                className={cn(
                  'w-full rounded-2xl border px-5 py-5 text-left text-sm font-bold uppercase tracking-[0.16em] transition',
                  activeChoiceKey && answers[activeChoiceKey] === option
                    ? 'border-[#2872fa] bg-[#2872fa] text-white'
                    : 'border-white/10 bg-black/70 text-white hover:border-white/30',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-[1.5rem] border border-[#2872fa]/20 bg-[#2872fa]/10 p-5">
              <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#2872fa]">
                Bijna klaar
              </p>
              <h3 className="mt-3 text-xl font-black uppercase leading-tight text-white">
                We gebruiken je gegevens alleen om jouw intake persoonlijk op te volgen.
              </h3>
              <p className="mt-3 text-sm leading-7 text-white/72">
                Je zit nog nergens direct aan vast. Na je intake kijken we eerst rustig mee naar jouw antwoorden en nemen
                we persoonlijk contact met je op om te kijken welk traject echt bij je past.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                '1. We bekijken je intake',
                '2. We nemen persoonlijk contact op',
                '3. We adviseren wat bij je past',
              ].map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm font-semibold text-white/75">
                  {item}
                </div>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Voornaam"
                value={answers.firstName}
                onChange={(event) => handleAnswer('firstName', event.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-black/70 px-5 py-4 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#2872fa]"
              />
              <div>
                <input
                  type="email"
                  inputMode="email"
                  placeholder="E-mailadres"
                  value={answers.email}
                  onChange={(event) => handleAnswer('email', event.target.value)}
                  className={cn(
                    'w-full rounded-2xl border bg-black/70 px-5 py-4 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#2872fa]',
                    contactErrors.email ? 'border-red-500/60' : 'border-white/10',
                  )}
                />
                {contactErrors.email ? <p className="mt-2 text-sm text-red-300">{contactErrors.email}</p> : null}
              </div>
              <div>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="Telefoonnummer"
                  value={answers.phone}
                  onChange={(event) => handleAnswer('phone', event.target.value)}
                  className={cn(
                    'w-full rounded-2xl border bg-black/70 px-5 py-4 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#2872fa]',
                    contactErrors.phone ? 'border-red-500/60' : 'border-white/10',
                  )}
                />
                {contactErrors.phone ? <p className="mt-2 text-sm text-red-300">{contactErrors.phone}</p> : null}
              </div>
              <button type="submit" className={cn(primaryButtonClass, 'w-full')} disabled={!canContinue || submitStatus.type === 'loading'}>
                {submitStatus.type === 'loading' ? 'Bezig met verzenden...' : 'Verstuur intake en bekijk pakketten'}
              </button>
              <p className="text-center text-xs leading-6 text-white/45">
                Je gegevens worden alleen gebruikt om contact met je op te nemen over jouw intake.
              </p>
            </form>
          </div>
        )}

        {submitStatus.type !== 'idle' ? (
          <div
            className={cn(
              'mt-4 rounded-2xl border px-4 py-4 text-base leading-8',
              submitStatus.type === 'success' ? 'border-[#2872fa]/40 bg-[#2872fa]/10 text-white' : 'border-red-500/30 bg-red-500/10 text-white',
            )}
          >
            {submitStatus.message}
            {submitStatus.type === 'error' ? (
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <a
                  href={buildFallbackWhatsapp(answers)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => clarityEvent('intake_fallback_whatsapp_geklikt')}
                  className={cn(primaryButtonClass, 'flex-1')}
                >
                  Via WhatsApp
                </a>
                <a
                  href={buildFallbackMailto(answers)}
                  onClick={() => clarityEvent('intake_fallback_mail_geklikt')}
                  className={cn(ghostButtonClass, 'flex-1')}
                >
                  Via e-mail
                </a>
              </div>
            ) : null}
          </div>
        ) : null}

        {!showPackages ? (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((current) => current - 1)}
                className={ghostButtonClass}
              >
                Terug
              </button>
            ) : null}
            {step < steps.length - 1 ? (
              <button
                type="button"
                className={cn(primaryButtonClass, 'flex-1')}
                onClick={() => {
                  if (!canContinue) return;
                  pushDataLayerEvent('myhumble_quiz_step_completed', {
                    quiz_step_key: currentStep?.key || '',
                    quiz_step_label: currentStep ? getQuizStepLabel(currentStep.key) : '',
                    quiz_step_index: step + 1,
                  });
                  setStep((current) => current + 1);
                }}
              >
                Volgende stap
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
