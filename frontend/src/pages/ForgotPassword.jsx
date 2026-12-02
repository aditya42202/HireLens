import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Mail, Lock, Send, Shield, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { authService } from '../services/api';
import toast from 'react-hot-toast';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim()) return toast.error('Email is required');
    setIsLoading(true);
    try {
      const response = await authService.forgotPassword({ email: email.trim().toLowerCase() });
      toast.success(response.data.message || 'If that email exists, a reset link has been sent.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to send reset link');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="auth-page forgot-page">
      <header className="auth-nav"><Link to="/" className="auth-brand"><span>HL</span><strong>HireLens</strong></Link><div>Remember your password? <Link to="/login">Login</Link></div></header>
      <div className="forgot-decoration left-dots" /><div className="forgot-decoration right-dots" /><div className="forgot-orb orb-one" /><div className="forgot-orb orb-two" /><div className="forgot-lock-art"><div><Lock size={58} /></div><span /></div>
      <motion.section className="forgot-card" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }}>
        <div className="forgot-badge"><Lock size={28} /></div>
        <div className="forgot-kicker">ACCOUNT RECOVERY</div>
        <h1>Forgot <em>Password?</em></h1>
        <div className="forgot-rule" />
        <p className="forgot-copy">No worries! Enter your email address and<br />we'll send you a secure link to reset your password.</p>
        <div className="mail-art"><div className="envelope"><Lock size={25} /><span /></div><Send size={34} className="paper-plane" /></div>
        <form onSubmit={handleSubmit} className="forgot-form"><label className="form-field"><span><Mail size={14} />Email Address</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="your@email.com" required /></label><button className="create-account-button" type="submit" disabled={isLoading}><Sparkles size={15} />{isLoading ? 'Sending...' : 'Send Reset Link'}<ArrowRight size={18} /></button></form>
        <div className="or-divider"><span>OR</span></div>
        <Link className="forgot-back" to="/login"><ArrowLeft size={16} />Back to Login</Link>
        <div className="forgot-security"><div><Shield size={19} /></div><span><b>Your security is our priority</b><small>We never share your email with anyone.</small></span></div>
      </motion.section>
    </main>
  );
};

export default ForgotPassword;
