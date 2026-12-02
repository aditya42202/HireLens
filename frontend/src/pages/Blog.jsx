import React from 'react';
import { Link } from 'react-router-dom';

const posts = [
  {
    title: 'How to improve technical hiring quality',
    excerpt: 'Learn how structured interview flows help teams compare candidates more consistently and fairly.',
  },
  {
    title: 'The future of remote technical interviews',
    excerpt: 'Remote-first hiring is becoming the norm. Explore the tools and workflows that make it effective.',
  },
  {
    title: 'From screening to evaluation: a better hiring funnel',
    excerpt: 'See how modern recruitment systems reduce delays while improving signal quality at every stage.',
  },
];

const Blog = () => {
  return (
    <main className="policy-page">
      <div className="policy-shell">
        <Link to="/" className="brand-mark policy-brand">
          <span>H</span>
          <strong>HireLens</strong>
        </Link>

        <header className="policy-header">
          <div className="section-kicker">INSIGHTS</div>
          <h1>Blog</h1>
        </header>

        <div className="policy-content">
          {posts.map((post) => (
            <section key={post.title}>
              <h2>{post.title}</h2>
              <p>{post.excerpt}</p>
            </section>
          ))}
        </div>

        <Link to="/" className="primary-button policy-back">Back to Home</Link>
      </div>
    </main>
  );
};

export default Blog;
