import React from 'react';
import { Link } from 'react-router-dom';

const AboutUs = () => {
  return (
    <main className="policy-page">
      <div className="policy-shell">
        <Link to="/" className="brand-mark policy-brand">
          <span>H</span>
          <strong>HireLens</strong>
        </Link>

        <header className="policy-header">
          <div className="section-kicker">OUR STORY</div>
          <h1>About HireLens</h1>
        </header>

        <div className="policy-content">
          <section>
            <h2>Who We Are</h2>
            <p>
              HireLens helps companies evaluate technical talent through structured, secure, and scalable remote interviews.
              We built the platform to reduce friction between talent acquisition and engineering teams while improving the quality of candidate assessment.
            </p>
          </section>

          <section>
            <h2>What We Believe</h2>
            <p>
              Great hiring is not just about speed—it is about fairness, clarity, and confidence. We design our tools to support better conversations, more accurate evaluation, and richer candidate experiences.
            </p>
          </section>

          <section>
            <h2>Why It Matters</h2>
            <p>
              Technical hiring often breaks down because teams rely on fragmented tools and inconsistent processes. HireLens brings interview scheduling, live collaboration, code evaluation, and scoring into one platform.
            </p>
          </section>
        </div>

        <Link to="/" className="primary-button policy-back">Back to Home</Link>
      </div>
    </main>
  );
};

export default AboutUs;
