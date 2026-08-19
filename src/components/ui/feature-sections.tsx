import { CheckCircle, Rocket, Sparkles, Award } from "lucide-react";
import "./feature-sections.css";

export function FeatureSections() {
  return (
    <section className="opportunity-features-section">
      <div className="opportunity-features__header">
        <h2 className="section__title">Your Opportunity</h2>
        <p className="section__subtitle">
          What makes this campus pitching competition worth your time
        </p>
      </div>

      {/* Cards container */}
      <div className="opportunity-features__grid">
        {/* Card 1: Feedback Analyser / Pitch & Jury Feedback */}
        <div className="opportunity-feature-card">
          <div className="opportunity-feature-card__preview opportunity-feature-card__preview--purple">
            {/* Visual mock: Testimonial & Jury appraisal cards */}
            <div className="preview-bubble preview-bubble--top">
              <div className="preview-bubble__avatar">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                  alt="Jury Mentor"
                />
              </div>
              <div className="preview-bubble__body">
                <div className="preview-bubble__name">
                  <span>Dr. Rohit Sharma</span>
                  <CheckCircle size={13} className="verified-badge" />
                </div>
                <p className="preview-bubble__quote">
                  "Strong product-market thesis. The unit economics are well validated."
                </p>
              </div>
            </div>

            <div className="preview-bubble preview-bubble--bottom">
              <div className="preview-bubble__avatar">
                <img
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
                  alt="VC Partner"
                />
              </div>
              <div className="preview-bubble__body">
                <div className="preview-bubble__name">
                  <span>Ananya Verma</span>
                  <CheckCircle size={13} className="verified-badge" />
                </div>
                <p className="preview-bubble__quote">
                  "Clear execution strategy and market moat. Ready for acceleration."
                </p>
              </div>
            </div>
          </div>

          <h3 className="opportunity-feature-card__title">Pitch Your Ideas & Get Feedback</h3>
          <p className="opportunity-feature-card__desc">
            Present on stage before an experienced jury panel of venture capitalists and seasoned founders. Receive instant, actionable critique.
          </p>
        </div>

        {/* Card 2: Network & Mentorship */}
        <div className="opportunity-feature-card">
          <div className="opportunity-feature-card__preview opportunity-feature-card__preview--blue">
            {/* Connected node network */}
            <div className="network-graph">
              <div className="network-node network-node--center">
                <img
                  src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80"
                  alt="Team Lead"
                />
                <span className="network-node__label">You</span>
              </div>
              <div className="network-node network-node--top">
                <img
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80"
                  alt="Tech Mentor"
                />
              </div>
              <div className="network-node network-node--left">
                <img
                  src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80"
                  alt="Angel Investor"
                />
              </div>
              <div className="network-node network-node--right">
                <img
                  src="https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=120&auto=format&fit=crop&q=80"
                  alt="Incubator Lead"
                />
              </div>
              <div className="network-node network-node--bottom">
                <img
                  src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80"
                  alt="E-Cell Mentor"
                />
              </div>

              {/* Connecting dashed lines SVG */}
              <svg className="network-lines" viewBox="0 0 300 200" fill="none">
                <line x1="150" y1="100" x2="150" y2="35" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeDasharray="4 4" />
                <line x1="150" y1="100" x2="60" y2="90" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeDasharray="4 4" />
                <line x1="150" y1="100" x2="240" y2="90" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeDasharray="4 4" />
                <line x1="150" y1="100" x2="150" y2="165" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeDasharray="4 4" />
              </svg>
            </div>
          </div>

          <h3 className="opportunity-feature-card__title">Investor & Mentor Network</h3>
          <p className="opportunity-feature-card__desc">
            Connect directly with IIT Bombay E-Cell ecosystem partners, startup mentors, and active angel networks looking for high-potential student founders.
          </p>
        </div>

        {/* Card 3: Incubation, Perks & Recognition */}
        <div className="opportunity-feature-card">
          <div className="opportunity-feature-card__preview opportunity-feature-card__preview--indigo">
            {/* Perks & Recognition Showcase Card */}
            <div className="grant-card-mockup">
              <div className="grant-card-mockup__header">
                <span className="grant-card-mockup__tag">STARTUP PERKS & RECOGNITION</span>
                <h4 className="grant-card-mockup__amount">Incubation & Credits</h4>
                <p className="grant-card-mockup__sub">Ecosystem Perks & Mentorship Benefits</p>
              </div>

              <div className="perks-list">
                <div className="perk-item">
                  <Rocket size={15} className="perk-item__icon" />
                  <span className="perk-item__text">Direct Semi-Finals Entry</span>
                </div>
                <div className="perk-item">
                  <Sparkles size={15} className="perk-item__icon" />
                  <span className="perk-item__text">Cloud & Software Credits</span>
                </div>
                <div className="perk-item">
                  <Award size={15} className="perk-item__icon" />
                  <span className="perk-item__text">IIT Bombay Certificate</span>
                </div>
              </div>
            </div>
          </div>

          <h3 className="opportunity-feature-card__title">Incubation, Credits & Recognition</h3>
          <p className="opportunity-feature-card__desc">
            Gain direct access to startup incubation support, cloud developer credits, mentorship from industry leaders, and official E-Cell IIT Bombay certificates.
          </p>
        </div>
      </div>
    </section>
  );
}

export default FeatureSections;
