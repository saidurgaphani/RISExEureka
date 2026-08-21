import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Users, Lightbulb,
  Copy, Check, Clock,
  Shield, TrendingUp, AlertCircle, Megaphone
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Accordion } from '../components/ui/Accordion';
import FluidFlowGrid from '../components/ui/fluid-flow-grid';
import ButtonWithIcon from '../components/ui/button-witn-icon';
import { EurekaHeroBrand } from '../components/ui/EurekaLogo';
import FeatureSections from '../components/ui/feature-sections';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { EVENT_CONFIG } from '../config/event.config';
import type { Event, Announcement } from '../lib/database.types';
import './Landing.css';

gsap.registerPlugin(ScrollTrigger);

const NEC_ID = 'NEC2685106';

export const Landing: React.FC = () => {
  const { user, appUser, loading } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [teamStatus, setTeamStatus] = useState<'loading' | 'registered' | 'not_registered'>('loading');
  const [eventData, setEventData] = useState<Event | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const landingRef = useRef<HTMLDivElement>(null);

  // Fetch Event Configuration & Announcements
  useEffect(() => {
    const fetchEventData = async () => {
      try {
        const [{ data: event }, { data: anns }] = await Promise.all([
          supabase.from('events').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('announcements').select('*').eq('is_published', true).order('created_at', { ascending: false }),
        ]);

        if (event) setEventData(event as unknown as Event);
        if (anns) setAnnouncements(anns as unknown as Announcement[]);
      } catch (err) {
        console.error('Error loading landing page event details:', err);
      }
    };

    fetchEventData();
  }, []);

  // Compute whether registrations are open
  const isRegistrationOpen = (() => {
    if (eventData) {
      if (eventData.is_active === false) return false;
      if (eventData.registration_deadline) {
        return new Date().getTime() <= new Date(eventData.registration_deadline).getTime();
      }
    }
    return new Date().getTime() <= new Date(EVENT_CONFIG.REGISTRATION_DEADLINE).getTime();
  })();

  // GSAP ScrollTrigger & Timeline Animations
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !landingRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Hero Entrance Timeline
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.85 } });
      heroTl
        .fromTo('.landing__banner', { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 })
        .fromTo('.hero__title', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75 }, '-=0.25')
        .fromTo('.hero__tagline', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55 }, '-=0.45')
        .fromTo('.hero__description', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55 }, '-=0.35')
        .fromTo('.hero__actions', { y: 18, opacity: 0, scale: 0.98 }, { y: 0, opacity: 1, scale: 1, duration: 0.55 }, '-=0.35')
        .fromTo('.hero__deadline', { opacity: 0 }, { opacity: 1, duration: 0.45 }, '-=0.25');

      // 2. How It Works Pipeline Grid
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
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.12,
          scrollTrigger: {
            trigger: '#how-it-works',
            start: 'top 80%',
            once: true,
          },
        }
      );

      // 3. Eligibility Grid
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
          duration: 0.65,
          ease: 'power3.out',
          stagger: 0.1,
          scrollTrigger: {
            trigger: '#eligibility',
            start: 'top 80%',
            once: true,
          },
        }
      );

      // 4. Official NEC Notice Box
      gsap.fromTo(
        '#nec-notice .nec-notice__content',
        { x: -25, opacity: 0 },
        {
          y: 0,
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

      // 5. Timeline Section
      gsap.fromTo(
        '.timeline__item',
        { y: 25, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.14,
          scrollTrigger: {
            trigger: '.timeline',
            start: 'top 85%',
            once: true,
          },
        }
      );

      // 6. FAQ Section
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

      // 7. Final Call to Action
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

      // Recalculate all trigger positions once DOM & images load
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
      answer: 'Registrations close on 23 August 2026. All team details and Eureka! verification must be submitted before this date.',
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
      if (!isRegistrationOpen) {
        navigate('/login');
      } else {
        navigate('/signup');
      }
      return;
    }

    if (teamStatus === 'registered') {
      navigate('/dashboard');
    } else if (isRegistrationOpen) {
      navigate('/register');
    } else {
      navigate('/dashboard');
    }
  };

  const ctaButtonText = teamStatus === 'registered' 
    ? 'View Application' 
    : isRegistrationOpen
      ? (user ? 'Register Team' : 'Register Your Team')
      : (user ? 'View Dashboard' : 'Registrations Closed');

  return (
    <div className="landing" ref={landingRef}>
      {/* Live Broadcast Notice Strip (if published) */}
      {announcements.length > 0 && (
        <div className="landing__announcement-strip">
          <Megaphone size={16} />
          <span>
            <strong>Announcement:</strong> {announcements[0].title} — {announcements[0].content}
          </span>
        </div>
      )}

      {/* Promo Banner */}
      <div className={`landing__banner ${!isRegistrationOpen ? 'landing__banner--closed' : ''}`}>
        <div className="container">
          <p className="landing__banner-text">
            {!isRegistrationOpen ? (
              <>
                <AlertCircle size={15} />
                <span>Registrations Closed — Applications for RISExEureka! are now concluded.</span>
              </>
            ) : (
              <>
                <Clock size={14} />
                <span>Registrations close <strong>23 August 2026</strong> — Apply now</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Hero Section with Interactive Fluid Grid Background */}
      <FluidFlowGrid className="landing__hero-flow-container">
        <section className="landing__hero">
          <div className="container">
            <div className="hero__content">
              <h1 className="hero__title hero__title--brand-lockup">
                <span className="hero__title-rise">RISE</span>
                <span className="hero__title-accent">×</span>
                <EurekaHeroBrand className="hero__title-eureka-brand" />
              </h1>
              <p className="hero__tagline">Pitch. Validate. Rise.</p>
              <p className="hero__description">
                Apply to pitch your startup idea at the Eureka! 2026 campus competition.
                Get expert feedback, connect with mentors, and compete for further opportunities.
              </p>
              <div className="hero__actions">
                <ButtonWithIcon
                  onClick={handleHeroAction}
                  text={ctaButtonText}
                />
              </div>
              <p className="hero__deadline">
                <Clock size={14} />
                {isRegistrationOpen ? 'Registrations close 23 August 2026' : 'Registrations closed on 23 August 2026'}
              </p>
            </div>
          </div>
        </section>
      </FluidFlowGrid>

      {/* Opportunity Section */}
      <section className="landing__section" id="opportunity">
        <div className="container">
          <FeatureSections />
        </div>
      </section>

      {/* How It Works — Interactive Pipeline */}
      <section className="landing__section landing__section--soft" id="how-it-works">
        <div className="container">
          <div className="section__header">
            <h2 className="section__title">How It Works</h2>
            <p className="section__subtitle">A streamlined, four-phase path from campus idea to validated startup.</p>
          </div>
          <div className="pipeline-grid">
            <div className="pipeline-card">
              <div className="pipeline-card__header">
                <span className="pipeline-card__phase">Phase 01</span>
                <div className="pipeline-card__icon-wrap">
                  <Lightbulb size={20} />
                </div>
              </div>
              <h3 className="pipeline-card__title">Eureka! Registration</h3>
              <p className="pipeline-card__desc">
                Register on the official Eureka! portal with code <strong>NEC2685106</strong> to receive your unique Eureka! team ID.
              </p>
              <div className="pipeline-card__footer">
                <span className="pipeline-card__bullet">• Free Entry</span>
                <span className="pipeline-card__bullet">• Official E-Cell IITB</span>
              </div>
            </div>

            <div className="pipeline-card">
              <div className="pipeline-card__header">
                <span className="pipeline-card__phase">Phase 02</span>
                <div className="pipeline-card__icon-wrap">
                  <Users size={20} />
                </div>
              </div>
              <h3 className="pipeline-card__title">Team Application</h3>
              <p className="pipeline-card__desc">
                Submit team details, startup concept, target domain, and Eureka! verification proof through this portal.
              </p>
              <div className="pipeline-card__footer">
                <span className="pipeline-card__bullet">• 1-3 Members</span>
                <span className="pipeline-card__bullet">• Student Led</span>
              </div>
            </div>

            <div className="pipeline-card">
              <div className="pipeline-card__header">
                <span className="pipeline-card__phase">Phase 03</span>
                <div className="pipeline-card__icon-wrap">
                  <Shield size={20} />
                </div>
              </div>
              <h3 className="pipeline-card__title">Verification & Shortlist</h3>
              <p className="pipeline-card__desc">
                Admins verify your Eureka! ID. Top 20 qualifying teams receive an official pitch slot and jury schedule.
              </p>
              <div className="pipeline-card__footer">
                <span className="pipeline-card__bullet">• Fast Track</span>
                <span className="pipeline-card__bullet">• Guaranteed Review</span>
              </div>
            </div>

            <div className="pipeline-card">
              <div className="pipeline-card__header">
                <span className="pipeline-card__phase">Phase 04</span>
                <div className="pipeline-card__icon-wrap">
                  <TrendingUp size={20} />
                </div>
              </div>
              <h3 className="pipeline-card__title">Campus Pitch Day</h3>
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
                <span className="timeline__date">23 AUG</span>
                <h3 className="timeline__label">Registration Deadline</h3>
                <p className="timeline__desc">Complete your application and Eureka! verification before 23:59 IST</p>
              </div>
            </div>
            <div className="timeline__item">
              <div className="timeline__marker" />
              <div className="timeline__content">
                <span className="timeline__date">28 AUG</span>
                <h3 className="timeline__label">Pitching Event</h3>
                <p className="timeline__desc">Campus competition & live jury evaluation</p>
              </div>
            </div>
            <div className="timeline__item">
              <div className="timeline__marker" />
              <div className="timeline__content">
                <span className="timeline__date">29 AUG</span>
                <h3 className="timeline__label">Results & Incubation</h3>
                <p className="timeline__desc">Awards and incubation onboarding</p>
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
            <p className="section__subtitle">Everything you need to know about participating in RISExEureka!</p>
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
            <h2 className="final-cta__title">
              {isRegistrationOpen ? 'Ready to Pitch Your Startup?' : 'Registrations Are Concluded'}
            </h2>
            <p className="final-cta__text">
              {isRegistrationOpen
                ? 'Join top innovators, showcase your prototype, and accelerate your entrepreneurial journey.'
                : 'Thank you to all teams who registered! Registered teams can access their dashboard to track updates.'}
            </p>
            <Button
              variant="buy-cta"
              size="lg"
              onClick={handleHeroAction}
            >
              {ctaButtonText}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
