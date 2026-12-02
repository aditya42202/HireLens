import React from 'react';
import { Link } from 'react-router-dom';

const roles = [
  'Frontend Engineer',
  'Backend Engineer',
  'Product Designer',
  'Customer Success Manager',
  'Security Analyst',
];

const Careers = () => {
  return (
    <main className="policy-page">
      <div className="policy-shell">
        <Link to="/" className="brand-mark policy-brand">
          <span>H</span>
          <strong>HireLens</strong>
        </Link>

        <header className="policy-header">
          <div className="section-kicker">JOIN US</div>
          <h1>Careers</h1>
        </header>

        <div className="policy-content">
          <section>
            <h2>Build the future of hiring</h2>
            <p>
              We are looking for people who care deeply about product quality, engineering excellence, and better hiring experiences.
            </p>
          </section>

          <section>
            <h2>Open roles</h2>
            <ul>
              {roles.map((role) => (
                <li key={role}>{role}</li>
              ))}
            </ul>
          </section>
        </div>

        <Link to="/" className="primary-button policy-back">Back to Home</Link>
      </div>
    </main>
  );
};

export default Careers;
