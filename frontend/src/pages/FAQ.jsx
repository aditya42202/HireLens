import React from 'react';
import { Link } from 'react-router-dom';

const faqItems = [
  {
    question: 'How do I create an interview?',
    answer:
      'Go to the interviewer dashboard, click on Create Interview, fill in the basic details, schedule the time, and share the session with relevant candidates.',
  },
  {
    question: 'Can candidates practice before their live interview?',
    answer:
      'Yes. Candidates can use the practice and assessment flows to prepare and review their performance in a guided environment.',
  },
  {
    question: 'Is the platform secure?',
    answer:
      'Yes. The platform includes authentication, role-based access, session security controls, and secure interview workflows to protect user data.',
  },
  {
    question: 'Do you offer support for hiring teams?',
    answer:
      'Absolutely. We support interviewers, admins, and hiring managers with structured evaluation and reporting tools.',
  },
];

const FAQ = () => {
  return (
    <main className="policy-page">
      <div className="policy-shell">
        <Link to="/" className="brand-mark policy-brand">
          <span>H</span>
          <strong>HireLens</strong>
        </Link>

        <header className="policy-header">
          <div className="section-kicker">HELP</div>
          <h1>Frequently Asked Questions</h1>
        </header>

        <div className="policy-content">
          {faqItems.map((item) => (
            <section key={item.question}>
              <h2>{item.question}</h2>
              <p>{item.answer}</p>
            </section>
          ))}
        </div>

        <Link to="/" className="primary-button policy-back">Back to Home</Link>
      </div>
    </main>
  );
};

export default FAQ;
