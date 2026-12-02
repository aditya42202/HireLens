import React from 'react';
import { Link } from 'react-router-dom';

const PrivacyPolicy = () => {
  return (
    <main className="policy-page">
      <div className="policy-shell">
        <Link to="/" className="brand-mark policy-brand">
          <span>H</span>
          <strong>HireLens</strong>
        </Link>

        <header className="policy-header">
          <div className="section-kicker">LEGAL</div>
          <h1>Privacy Policy</h1>
        </header>

        <div className="policy-content">
          <section>
            <h2>1. Information We Collect</h2>
            <p>
              We collect information necessary to provide interview, assessment, and account-management services,
              including your name, email address, role information, interview activity, account usage data, and any
              profile details you choose to submit.
            </p>
          </section>

          <section>
            <h2>2. How We Use Your Information</h2>
            <p>
              We use your information to create and secure your account, enable interview sessions, monitor platform
              integrity, provide analytics and reports, communicate updates, and improve the quality and reliability
              of our services.
            </p>
          </section>

          <section>
            <h2>3. Data Sharing</h2>
            <p>
              We do not sell personal data. We may share information with trusted service providers who support hosting,
              authentication, communication, analytics, and security monitoring, and only as needed to operate the platform.
            </p>
          </section>

          <section>
            <h2>4. Security</h2>
            <p>
              We implement reasonable administrative, technical, and organizational safeguards to protect data against
              unauthorized access, disclosure, alteration, or destruction. However, no system is completely immune to risk.
            </p>
          </section>

          <section>
            <h2>5. Your Rights</h2>
            <ul>
              <li>You can access and update your account information from your profile page.</li>
              <li>You may request correction or deletion of certain personal data where applicable.</li>
              <li>You may contact us to ask questions about how your information is handled.</li>
            </ul>
          </section>

          <section>
            <h2>6. Cookies and Tracking</h2>
            <p>
              We use cookies and similar technologies for session management, authentication, performance monitoring, and
              product improvement. You can disable cookies in your browser settings, although some features may not work properly.
            </p>
          </section>

          <section>
            <h2>7. Updates to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. Continued use of the platform after updates indicates your
              acceptance of the revised policy.
            </p>
          </section>
        </div>

        <Link to="/" className="primary-button policy-back">Back to Home</Link>
      </div>
    </main>
  );
};

export default PrivacyPolicy;
