import React from 'react';
import { Link } from 'react-router-dom';

const CookiePolicy = () => {
  return (
    <main className="policy-page">
      <div className="policy-shell">
        <Link to="/" className="brand-mark policy-brand">
          <span>H</span>
          <strong>HireLens</strong>
        </Link>

        <header className="policy-header">
          <div className="section-kicker">LEGAL</div>
          <h1>Cookie Policy</h1>
        </header>

        <div className="policy-content">
          <section>
            <h2>1. What Are Cookies?</h2>
            <p>
              Cookies are small text files stored on your device that help websites remember information about your visit,
              such as login status and preferences.
            </p>
          </section>

          <section>
            <h2>2. Why We Use Cookies</h2>
            <p>
              We use cookies to keep you signed in, remember your selected settings, improve website performance, and gain
              insights into usage patterns so we can improve experience and security.
            </p>
          </section>

          <section>
            <h2>3. Types of Cookies</h2>
            <ul>
              <li>Essential cookies for authentication, security, and session continuity.</li>
              <li>Preference cookies to remember your settings and UI choices.</li>
              <li>Analytics cookies to understand product usage and error trends.</li>
            </ul>
          </section>

          <section>
            <h2>4. Managing Cookies</h2>
            <p>
              Most browsers allow you to control or disable cookies via settings. Disabling cookies may affect login
              session behavior and some platform features.
            </p>
          </section>

          <section>
            <h2>5. Changes to This Policy</h2>
            <p>
              We may update this Cookie Policy as needed to reflect changes in our platform or current legal requirements.
            </p>
          </section>
        </div>

        <Link to="/" className="primary-button policy-back">Back to Home</Link>
      </div>
    </main>
  );
};

export default CookiePolicy;
