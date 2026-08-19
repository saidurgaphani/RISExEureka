import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Users, Lightbulb,
  Copy, Check, Clock,
  Shield, TrendingUp, Sparkles
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Accordion } from '../components/ui/Accordion';
import VantaHeroBackground from '../components/ui/VantaHeroBackground';
import ButtonWithIcon from '../components/ui/button-witn-icon';
import { EurekaHeroBrand } from '../components/ui/EurekaLogo';
import FeatureSections from '../components/ui/feature-sections';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import './Landing.css';

gsap.registerPlugin(ScrollTrigger);

const NEC_ID = 'NEC2685106';

export const Landing: React.FC = () => {
  const { user, appUser, loading } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [teamStatus, setTeamStatus] = useState<'loading' | 'registered' | 'not_registered'>('loading');
  const landingRef = useRef<HTMLDivElement>(null);

  // GSAP ScrollTrigger & Timeline Animations
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !landingRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Hero Entrance Timeline (Awwwards / Linear style)
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.85 } });
      heroTl
        .fromTo('.landing__banner', { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 })
        .fromTo('.hero__badge', { y: 15, opacity: 0, scale: 0.95 }, { y: 0, opacity: 1, scale: 1, duration: 0.6 }, '-=0.2')
        .fromTo('.hero__title', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, '-=0.35')
        .fromTo('.hero__tagline', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55 }, '-=0.45')
        .fromTo('.hero__description', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55 }, '-=0.35')
        .fromTo('.hero__actions', { y: 18, opacity: 0, scale: 0.98 }, { y: 0, opacity: 1, scale: 1, duration: 0.55 }, '-=0.35')
        .fromTo('.hero__deadline', { opacity: 0 }, { opacity: 1, duration: 0.45 }, '-=0.25');

      // 2. Stats Strip Stagger
      gsap.fromTo(
        '.stat-card',
        { y: 25, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.landing__stats-strip',
            start: 'top 88%',
            once: true,
          },
        }
      );

      // 3. Opportunity Section Header & Feature Cards
      gsap.fromTo(
        '#opportunity .opportunity-features__header',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#opportunity',
            start: 'top 85%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '#opportunity .opportunity-feature-card',
        { y: 35, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.14,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#opportunity',
            start: 'top 80%',
            once: true,
          },
        }
      );

      // 4. How It Works Pipeline Grid
      gsap.fromTo(
        '#how-it-works .section__header',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#how-it-works',
            start: 'top 85%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '#how-it-works .pipeline-card',
        { y: 35, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.12,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#how-it-works',
            start: 'top 80%',
            once: true,
          },
        }
      );

      // 5. Eligibility Grid
      gsap.fromTo(
        '#eligibility .section__header',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#eligibility',
            start: 'top 85%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '#eligibility .eligibility__tile',
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#eligibility',
            start: 'top 80%',
            once: true,
          },
        }
      );

      // 6. Official NEC Notice Box
      gsap.fromTo(
        '#nec-notice .nec-notice__content',
        { x: -25, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#nec-notice',
            start: 'top 85%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '#nec-notice .nec-notice__id-box',
        { x: 25, opacity: 0, scale: 0.98 },
        {
          x: 0,
          opacity: 1,
          scale: 1,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#nec-notice',
            start: 'top 85%',
            once: true,
          },
        }
      );

      // 7. Timeline Section
      gsap.fromTo(
        '.timeline__item',
        { y: 25, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.14,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.timeline',
            start: 'top 85%',
            once: true,
          },
        }
      );

      // 8. FAQ Section
      gsap.fromTo(
        '#faq .section__header',
        { y: 25, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#faq',
            start: 'top 85%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '#faq .faq__wrapper',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#faq',
            start: 'top 82%',
            once: true,
          },
        }
      );

      // 9. Final Call to Action
      gsap.fromTo(
        '.final-cta',
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.landing__section--cta',
            start: 'top 90%',
            once: true,
          },
        }
      );

      // Recalculate trigger positions after mount
      ScrollTrigger.refresh();
      setTimeout(() => ScrollTrigger.refresh(), 200);
      setTimeout(() => ScrollTrigger.refresh(), 600);
    }, landingRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setTeamStatus('not_registered');
      return;
    }

    const checkTeamStatus = async () => {
      try {
        let uid = appUser?.id;
        if (!uid && user.email) {
          const cleanEmail = user.email.trim().toLowerCase();
          const { data: userData } = await supabase
            .from('users')
            .select('id')
            .eq('email', cleanEmail)
            .maybeSingle();
          if (userData?.id) uid = userData.id;
        }

        if (!uid) {
          setTeamStatus('not_registered');
          return;
        }

        const { data, error } = await supabase
          .from('teams')
          .select('id, application_status')
          .eq('leader_user_id', uid)
          .maybeSingle();

        if (!error && data && data.application_status !== 'draft') {
          setTeamStatus('registered');
        } else {
          setTeamStatus('not_registered');
        }
      } catch {
        setTeamStatus('not_registered');
      }
    };

    checkTeamStatus();
  }, [user, appUser, loading]);

  const copyNecId = async () => {
    await navigator.clipboard.writeText(NEC_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const faqItems = [
    {
      question: 'Who is eligible to participate?',
      answer: 'Any student team with an innovative startup idea or prototype is eligible. Maximum team size is 3 members including the Team Leader.',
    },
    {
      question: 'What is the required Eureka! referral ID?',
      answer: 'All teams must register on the official Eureka! platform using referral code NEC2685106. You will need to provide your Eureka! Registration ID during application.',
    },
    {
      question: 'What is the registration deadline?',
      answer: 'Registrations close on 20 August 2026. All team details and Eureka! verification must be submitted before this date.',
    },
    {
      question: 'What happens after registration?',
      answer: 'Teams will receive a pitching slot for the campus event. You will present your idea to a jury of investors and industry mentors.',
    },
    {
      question: 'Is there a registration fee?',
      answer: 'No, participation in RISExEureka! is completely free.',
    },
  ];

  const handleHeroAction = () => {
    if (!user) {
      navigate('/signup');
      return;
    }

    if (teamStatus === 'registered') {
      navigate('/dashboard');
    } else {
      navigate('/register');
    }
  };

  const ctaButtonText = teamStatus === 'registered' 
    ? 'View Team' 
    : user 
      ? 'Register Team' 
      : 'Register Your Team';

  return (
    <div className="landing" ref={landingRef}>
      {/* Promo Banner */}
      <div className="landing__banner">
        <div className="container">
          <p className="landing__banner-text">
            <Clock size={14} />
            Registrations close <strong>20 August 2026</strong> — Apply now
          </p>
        </div>
      </div>

      {/* Hero Section with Vanta.js 3D Waves Background */}
      <VantaHeroBackground className="landing__hero-vanta-container">
        <section className="landing__hero">
          <div className="container">
            <div className="hero__content">
              {/* Floating Badge */}
              <div className="hero__badge">
                <Sparkles size={14} className="hero__badge-icon" />
                <span>E-Cell IIT Bombay × RISE Campus Edition</span>
              </div>

              <h1 className="hero__title hero__title--brand-lockup">
                <span className="hero__title-rise">RISE</span>
                <span className="hero__title-accent">×</span>
                <EurekaHeroBrand className="hero__title-eureka-brand" />
              </h1>
              <p className="hero__tagline">Pitch. Validate. Rise.</p>
              <p className="hero__description">
                Apply to pitch your startup idea at the Eureka! 2026 campus competition.
                Get expert feedback, connect with investors, and compete for incubation opportunities.
              </p>
              <div className="hero__actions">
                <ButtonWithIcon
                  onClick={handleHeroAction}
                  text={ctaButtonText}
                />
              </div>
              <p className="hero__deadline">
                <Clock size={14} />
                Registrations close 20 August 2026
              </p>
            </div>
          </div>
        </section>
      </VantaHeroBackground>

      {/* Quick Metrics / Stats Strip */}
      <section className="landing__stats-strip">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-card__val">₹50L+</span>
              <span className="stat-card__label">Prize Pool & Incubation</span>
            </div>
            <div className="stat-card">
              <span className="stat-card__val">30+</span>
              <span className="stat-card__label">VCs & Industry Mentors</span>
            </div>
            <div className="stat-card">
              <span className="stat-card__val">1 - 3</span>
              <span className="stat-card__label">Members per Founder Squad</span>
            </div>
            <div className="stat-card">
              <span className="stat-card__val">100%</span>
              <span className="stat-card__label">Free Entry for Students</span>
            </div>
          </div>
        </div>
      </section>

      {/* Opportunity Section */}
      <section className="landing__section" id="opportunity">
        <div className="container">
          <FeatureSections />
        </div>
      </section>

      {/* How It Works — Redesigned Interactive Pipeline */}
      <section className="landing__section landing__section--soft" id="how-it-works">
        <div className="container">
          <div className="section__header">
            <h2 className="section__title">How It Works</h2>
            <p className="section__subtitle">A clear 4-stage pipeline from team registration to the competition stage</p>
          </div>

          <div className="pipeline-grid">
            {/* Step 1 */}
            <div className="pipeline-card">
              <div className="pipeline-card__header">
                <div className="pipeline-card__step-badge">
                  <span className="pipeline-card__step-num">01</span>
                </div>
                <span className="pipeline-card__pill">5-Min Application</span>
              </div>
              <h3 className="pipeline-card__title">Register Your Team</h3>
              <p className="pipeline-card__desc">
                Assemble your squad of up to 3 members. Complete the streamlined 5-step application with your startup overview.
              </p>
              <div className="pipeline-card__footer">
                <span className="pipeline-card__bullet">• Team Leader + 2 Members</span>
                <span className="pipeline-card__bullet">• Streamlined Submission</span>
              </div>
            </div>

            {/* Step 2 */}
            <div className="pipeline-card pipeline-card--highlight">
              <div className="pipeline-card__header">
                <div className="pipeline-card__step-badge pipeline-card__step-badge--accent">
                  <span className="pipeline-card__step-num">02</span>
                </div>
                <span className="pipeline-card__pill pipeline-card__pill--accent">Required Code</span>
              </div>
              <h3 className="pipeline-card__title">Eureka! Verification</h3>
              <p className="pipeline-card__desc">
                Register on the official Eureka! platform using referral ID <strong>NEC2685106</strong> to verify competition eligibility.
              </p>
              <div className="pipeline-card__footer">
                <span className="pipeline-card__bullet">• Mandatory Referral ID</span>
                <span className="pipeline-card__bullet">• Verified Eligibility</span>
              </div>
            </div>

            {/* Step 3 */}
            <div className="pipeline-card">
              <div className="pipeline-card__header">
                <div className="pipeline-card__step-badge">
                  <span className="pipeline-card__step-num">03</span>
                </div>
                <span className="pipeline-card__pill">Live Portal</span>
              </div>
              <h3 className="pipeline-card__title">Get Pitch Slot</h3>
              <p className="pipeline-card__desc">
                Track status in your participant dashboard. Receive your designated pitch time, stage room, and presentation deck rules.
              </p>
              <div className="pipeline-card__footer">
                <span className="pipeline-card__bullet">• Automated Scheduling</span>
                <span className="pipeline-card__bullet">• Real-Time Updates</span>
              </div>
            </div>

            {/* Step 4 */}
            <div className="pipeline-card">
              <div className="pipeline-card__header">
                <div className="pipeline-card__step-badge">
                  <span className="pipeline-card__step-num">04</span>
                </div>
                <span className="pipeline-card__pill">Main Stage</span>
              </div>
              <h3 className="pipeline-card__title">Pitch & Win</h3>
              <p className="pipeline-card__desc">
                Deliver your 5-minute live pitch to our expert jury panel. Receive real-time critique, mentor connections, and awards.
              </p>
              <div className="pipeline-card__footer">
                <span className="pipeline-card__bullet">• 5-Min Pitch + Q&A</span>
                <span className="pipeline-card__bullet">• Grants & Incubation</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Eligibility */}
      <section className="landing__section" id="eligibility">
        <div className="container">
          <div className="section__header">
            <h2 className="section__title">Eligibility</h2>
            <p className="section__subtitle">Make sure your team qualifies before applying</p>
          </div>
          <div className="eligibility__grid">
            <div className="eligibility__tile">
              <Users size={32} strokeWidth={1.5} />
              <h3>1 to 3 Members</h3>
              <p>Team Leader plus up to 2 members</p>
            </div>
            <div className="eligibility__tile">
              <Lightbulb size={32} strokeWidth={1.5} />
              <h3>Early-Stage Idea</h3>
              <p>Idea, prototype, or early MVP stage</p>
            </div>
            <div className="eligibility__tile">
              <TrendingUp size={32} strokeWidth={1.5} />
              <h3>Student Led</h3>
              <p>Current college / university students</p>
            </div>
            <div className="eligibility__tile">
              <Shield size={32} strokeWidth={1.5} />
              <h3>NEC2685106</h3>
              <p>Required Eureka! referral ID</p>
            </div>
          </div>
        </div>
      </section>

      {/* NEC Notice */}
      <section className="landing__section landing__section--dark" id="nec-notice">
        <div className="container">
          <div className="nec-notice">
            <div className="nec-notice__content">
              <h2 className="nec-notice__title">Official Competition Referral</h2>
              <p className="nec-notice__text">
                All teams must complete their official Eureka! registration using
                <strong> NEC2685106 </strong>
                as the referral ID. Teams that do not use this NEC ID will not be considered
                eligible through RISExEureka!.
              </p>
            </div>
            <div className="nec-notice__id-box">
              <span className="nec-notice__label">Required NEC Referral ID</span>
              <span className="nec-notice__value">{NEC_ID}</span>
              <Button
                variant="secondary"
                onClick={copyNecId}
                icon={copied ? <Check size={16} /> : <Copy size={16} />}
              >
                {copied ? 'Copied!' : 'Copy NEC ID'}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="landing__section">
        <div className="container">
          <div className="section__header">
            <h2 className="section__title">Timeline</h2>
          </div>
          <div className="timeline">
            <div className="timeline__item">
              <div className="timeline__marker timeline__marker--active" />
              <div className="timeline__content">
                <span className="timeline__date">20 AUG</span>
                <h3 className="timeline__label">Registration Deadline</h3>
                <p className="timeline__desc">Complete your application and Eureka! verification</p>
              </div>
            </div>
            <div className="timeline__item">
              <div className="timeline__marker" />
              <div className="timeline__content">
                <span className="timeline__date">TBA</span>
                <h3 className="timeline__label">Pitching Event</h3>
                <p className="timeline__desc">Date configured by organizers</p>
              </div>
            </div>
            <div className="timeline__item">
              <div className="timeline__marker" />
              <div className="timeline__content">
                <span className="timeline__date">TBA</span>
                <h3 className="timeline__label">Results</h3>
                <p className="timeline__desc">After jury evaluation</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="landing__section landing__section--soft" id="faq">
        <div className="container">
          <div className="section__header">
            <h2 className="section__title">Frequently Asked Questions</h2>
          </div>
          <div className="faq__wrapper">
            <Accordion items={faqItems} />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="landing__section landing__section--cta">
        <div className="container">
          <div className="final-cta">
            <h2 className="final-cta__title">Have an idea worth building?</h2>
            <p className="final-cta__subtitle">Take the stage.</p>
            <ButtonWithIcon
              onClick={handleHeroAction}
              text={ctaButtonText}
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
