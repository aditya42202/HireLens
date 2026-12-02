import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, Bell, BellRing, BrainCircuit, Check, CheckCircle2, Code2, FileText, Gavel, Github, LayoutDashboard, Linkedin, Shield, ShieldCheck, Sparkles, Twitter, User, Users, Video, Zap, Play } from 'lucide-react';
import useAuthStore from '../store/authStore';

export const interviewFlowSteps = [
  { icon: User, title: 'Recruiter creates interview', description: 'The recruiter defines the role, schedule, and interview setup for the candidate.', color: 'violet' },
  { icon: Bell, title: 'Candidate notification', description: 'The candidate receives a notification and gets invited to the interview process.', color: 'blue' },
  { icon: LayoutDashboard, title: 'Candidate dashboard', description: 'The candidate sees all upcoming interview requests in a personalized dashboard.', color: 'green' },
  { icon: Check, title: 'Accept / decline', description: 'The candidate confirms or declines the interview invitation.', color: 'orange' },
  { icon: Video, title: 'Live recruiter-candidate interview', description: 'The recruiter and candidate connect in a live technical interview session.', color: 'pink' },
  { icon: FileText, title: 'Recruiter evaluation', description: 'The recruiter reviews performance, communication, and technical execution live.', color: 'violet' },
  { icon: CheckCircle2, title: 'Interview completion', description: 'Once the session ends, the interview is marked as complete in the system.', color: 'blue' },
  { icon: BrainCircuit, title: 'AI report generation', description: 'AI compiles interview evidence into a detailed evaluation report.', color: 'green' },
  { icon: ShieldCheck, title: 'AI recommendation', description: 'The AI weighs role-specific evidence and recommends SELECT, REVIEW_REQUIRED, or REJECT.', color: 'orange' },
  { icon: Gavel, title: 'Recruiter final decision', description: 'The recruiter reviews the AI recommendation and finalizes their decision.', color: 'pink' },
  { icon: BellRing, title: 'Candidate result notification', description: 'The candidate receives the final outcome and next-step feedback.', color: 'violet' },
];

const Home = () => {
  const { user } = useAuthStore();
  const dashboardPath = user ? `/dashboard/${user.role}` : '/signup';
  const features = [
    { icon: Video, title: 'Real-time Video', description: 'Crystal clear video conferencing with WebRTC technology', tone: 'violet' },
    { icon: Code2, title: 'Live Code Editor', description: 'Monaco Editor with syntax highlighting and real-time sync', tone: 'blue' },
    { icon: Users, title: 'Collaboration', description: 'Work together with screen sharing and chat', tone: 'green' },
    { icon: BarChart3, title: 'Analytics', description: 'Detailed performance metrics and feedback tracking', tone: 'orange' },
    { icon: Zap, title: 'Fast & Reliable', description: 'Optimized for performance with minimal latency', tone: 'pink' },
    { icon: Shield, title: 'Secure', description: 'Enterprise-grade security with JWT authentication', tone: 'blue' },
  ];
  const steps = interviewFlowSteps;
  const benefits = {
    candidates: ['Practice with real interview conditions', 'Get instant feedback on your performance', 'Access interview history and analytics', 'Improve coding and communication skills'],
    interviewers: ['Evaluate candidates effectively', 'Structured interview framework', 'Automated recording and playback', 'Detailed feedback and rating system'],
  };

  return (
    <main className="hirelens-page">
      <header className="landing-nav">
        <Link to="/" className="brand-mark"><span>H</span><strong>HireLens</strong></Link>
        <nav className="landing-links" aria-label="Main navigation"><a href="#features">Features</a><a href="#process">How It Works</a><a href="#audiences">Use Cases</a><a href="#cta">Pricing</a><a href="#footer">Resources <small>⌄</small></a></nav>
        <div className="landing-actions"><Link to={user ? dashboardPath : '/login'} className="nav-login">{user ? 'Dashboard' : 'Login'}</Link><Link to="/signup" className="nav-signup">Sign Up</Link></div>
      </header>

      <section className="hero-section"><div className="hero-copy"><div className="eyebrow"><Sparkles size={13} /> AI-Powered. Human Focused.</div><h1>The Future of<br /><em>Technical Interviews</em></h1><p>Connect, collaborate, and evaluate with our comprehensive platform for remote interviews.</p><div className="hero-actions"><Link to={dashboardPath} className="primary-button">{user ? 'Go to Dashboard' : 'Get Started'} <ArrowRight size={17} /></Link><Link to="/login" className="outline-button">Sign In</Link></div><div className="trusted"><span className="avatar-stack"><i>J</i><i>M</i><i>A</i><i>R</i></span><span>Trusted by <b>1000+</b> companies worldwide</span></div></div>
        <div className="hero-visual" aria-label="Live interview workspace preview"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="code-window"><div className="window-bar"><span><Play size={9} fill="currentColor" /> Live Code Editor</span><b>JS</b></div><pre>{`function twoSum(nums, target) {
  let map = {};
  for (let i = 0; i < nums.length; i++) {
    let complement = target - nums[i];
    if (map[complement] !== undefined) {
      return [map[complement], i];
    }
    map[nums[i]] = i;
  }
}`}</pre><div className="code-glow" /></div><div className="candidate-video"><div className="video-avatar">👋</div><span>●</span><span>●</span></div><div className="mini-panel graph-panel"><strong>Analytics</strong><div className="graph-line">╱╲╱╲╱╲</div></div><div className="mini-panel shield-panel"><Shield size={20} /><span>Secure<br /><small>Enterprise Grade Security</small></span></div><div className="laptop-base" /></div>
      </section>

      <section id="features" className="features-section section-light"><div className="section-heading"><div className="section-kicker"><Sparkles size={12} /> POWERFUL FEATURES</div><h2>Everything you need for technical interviews</h2><div className="heading-rule" /></div><div className="feature-grid">{features.map(({ icon: Icon, title, description, tone }) => <article className="feature-card" key={title}><div className={`feature-icon ${tone}`}><Icon size={24} /></div><div><h3>{title}</h3><p>{description}</p></div></article>)}</div></section>
      <section id="process" className="process-section"><div className="section-heading process-heading"><div className="section-kicker">HOW IT WORKS</div><h2>Interview lifecycle flow</h2></div><div className="steps-row">{steps.map(({ icon: Icon, title, description, color }, index) => <div className="step" key={title}><div className={`step-icon ${color}`}><Icon size={24} /><b>{String(index + 1).padStart(2, '0')}</b></div><h3>{title}</h3><p>{description}</p></div>)}</div></section>
      <section id="audiences" className="audiences-section section-light"><Audience title="For Candidates" icon={User} items={benefits.candidates} tone="candidate" action={user?.role === 'candidate' ? '/dashboard/candidate' : '/signup'} /><Audience title="For Interviewers" icon={User} items={benefits.interviewers} tone="interviewer" action={user?.role === 'interviewer' ? '/dashboard/interviewer' : '/signup'} /></section>
      <section id="cta" className="cta-section"><div className="rocket-art">🚀</div><div><h2>Ready to transform your interviews?</h2><p>Join thousands of companies using our platform<br />for seamless remote interviews.</p></div><Link to={dashboardPath} className="primary-button">Start Your Free Trial <ArrowRight size={17} /></Link></section>
      <footer id="footer" className="landing-footer"><div className="footer-brand"><Link to="/" className="brand-mark"><span>H</span><strong>HireLens</strong></Link><p>The all-in-one platform for conducting<br />technical interviews remotely with<br />powerful tools and insights.</p><div className="footer-socials"><a href="https://www.linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={14} /></a><a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter"><Twitter size={14} /></a><a href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={14} /></a></div></div><FooterColumn title="Product" items={['Features', 'Pricing', 'Security', 'Integrations']} /><FooterColumn title="Company" items={[{ label: 'About Us', to: '/about-us' }, { label: 'Blog', to: '/blog' }, { label: 'Careers', to: '/careers' }, { label: 'Contact', to: '/contact' }]} /><FooterColumn title="Resources" items={[{ label: 'Docs', to: '/faq' }, { label: 'Support', to: '/contact' }, { label: 'API', to: '/faq' }, { label: 'Changelog', to: '/blog' }]} /><FooterColumn title="Legal" items={[{ label: 'Privacy Policy', to: '/privacy-policy' }, { label: 'Terms of Service', to: '/terms-of-service' }, { label: 'Cookie Policy', to: '/cookie-policy' }, 'License']} /><div className="copyright">© 2024 HireLens. All rights reserved.</div></footer>
    </main>
  );
};

const Audience = ({ title, icon: Icon, items, tone, action }) => <motion.article className={`audience-card ${tone}`} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}><div className="audience-copy"><div className="audience-title"><Icon size={16} /><h3>{title}</h3></div>{items.map((item) => <p key={item}><Check size={14} />{item}</p>)}<Link to={action} className="audience-link">Explore <ArrowRight size={14} /></Link></div><div className="audience-art"><Code2 size={44} /></div></motion.article>;
const FooterColumn = ({ title, items }) => <div className="footer-column"><h4>{title}</h4>{items.map((item) => typeof item === 'string' ? <Link to={item === 'Features' ? '#features' : item === 'Pricing' ? '#cta' : item === 'Security' ? '/privacy-policy' : item === 'Integrations' ? '/faq' : '/contact'} key={item}>{item}</Link> : <Link to={item.to} key={item.label}>{item.label}</Link>)}</div>;

export default Home;
