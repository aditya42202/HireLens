import React from 'react';
import { Link } from 'react-router-dom';

const TermsOfService = () => {
  return (
    <main className="policy-page">
      <div className="policy-shell">
        <Link to="/" className="brand-mark policy-brand">
          <span>H</span>
          <strong>HireLens</strong>
        </Link>

        <header className="policy-header">
          <div className="section-kicker">LEGAL</div>
          <h1>Terms of Service</h1>
        </header>

        <div className="policy-content">
          <section>
            <h2>1. Acceptance of Terms</h2>
            <p>
              By creating an account or using HireLens, you agree to comply with these Terms of Service.
              If you do not agree, you must not access or use the platform.
            </p>
          </section>

          <section>
            <h2>2. Account Responsibilities</h2>
            <p>
              You are responsible for maintaining the confidentiality of your account credentials and for all activity
              performed through your account. You must provide accurate information and keep your details updated.
            </p>
          </section>

          <section>
            <h2>3. Appropriate Use</h2>
            <p>
              You agree not to misuse the platform, attempt unauthorized access, interfere with another user’s interview,
              reverse engineer system components, or distribute harmful or malicious content.
            </p>
          </section>

          <section>
            <h2>4. Subscription and Pricing</h2>
            <p>
              Certain features may require a paid plan or subscription. Pricing, billing cycles, and feature access may be
              updated from time to time with notice to users where required.
            </p>
          </section>

          <section>
            <h2>5. Content Ownership</h2>
            <p>
              You retain ownership of content you provide, but you grant HireLens the right to process, store, and use
              your content as needed to provide the platform services and perform system operations.
            </p>
          </section>

          <section>
            <h2>6. Service Availability</h2>
            <p>
              We aim to provide reliable service, but we do not guarantee uninterrupted access. Maintenance, outages, or
              technical limitations may affect availability from time to time.
            </p>
          </section>

          <section>
            <h2>7. Termination</h2>
            <p>
              We may suspend or terminate access to the platform if you violate these terms, misuse our services, or pose
              a risk to the security or integrity of the platform.
            </p>
          </section>
        </div>

        <Link to="/" className="primary-button policy-back">Back to Home</Link>
      </div>
    </main>
  );
};

export default TermsOfService;
