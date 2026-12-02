import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Shield, User } from 'lucide-react';
import { motion } from 'framer-motion';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';
import { getDashboardPathForRole } from '../utils/helpers';

const Login = () => {
  const navigate = useNavigate();
  const { login, verifyOtp } = useAuthStore();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [requiresOtp, setRequiresOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [emailForOtp, setEmailForOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) => setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.email.trim() || !formData.password) return toast.error('Email and password are required');
    setIsLoading(true);
    const result = await login(formData.email.trim().toLowerCase(), formData.password);
    if (result.success && result.requiresVerification) {
      setEmailForOtp(result.email); setRequiresOtp(true); toast.success('OTP sent. Please verify to continue.');
    } else if (result.success) {
      toast.success('Login successful!'); navigate(getDashboardPathForRole(result.user.role));
    } else toast.error(result.error || 'Login failed. Please check your credentials.');
    setIsLoading(false);
  };
  const handleOtpVerify = async (event) => {
    event.preventDefault();
    if (!otp.trim()) return toast.error('Enter the 6-digit OTP');
    setIsLoading(true);
    const result = await verifyOtp(emailForOtp, otp.trim());
    if (result.success) { toast.success('OTP verified successfully!'); navigate(getDashboardPathForRole(result.user.role)); }
    else toast.error(result.error || 'OTP verification failed');
    setIsLoading(false);
  };

  return (
    <main className="auth-page login-page">
      <header className="auth-nav"><Link to="/" className="auth-brand"><span>HL</span><strong>HireLens</strong></Link><div>Don't have an account? <Link to="/signup">Sign Up</Link></div></header>
      <div className="login-layout">
        <motion.aside className="login-intro" initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }}><h1>Welcome<br /><em>Back!</em></h1><div className="login-rule" /><p>Log in to access your interview<br />platform and continue where<br />you left off.</p><div className="login-illustration"><div className="login-laptop"><div><Lock size={24} /></div></div><div className="floating-user"><User size={23} /></div><div className="floating-shield"><Shield size={22} /></div><div className="plant">✦</div></div></motion.aside>
        <motion.section className="login-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <div className="form-heading"><div className="form-avatar login-avatar"><User size={25} /></div><h2>Welcome Back</h2><p>Login to your interview platform account</p></div>
          {requiresOtp ? <form onSubmit={handleOtpVerify} className="login-form"><label className="form-field"><span><Mail size={14} />Verification Code</span><input value={otp} onChange={(event) => setOtp(event.target.value)} placeholder="Enter 6-digit OTP" inputMode="numeric" maxLength={6} required /></label><button className="create-account-button" type="submit" disabled={isLoading}>{isLoading ? 'Verifying...' : 'Verify OTP'}<ArrowRight size={18} /></button><button type="button" className="back-login" onClick={() => { setRequiresOtp(false); setOtp(''); }}>Back to login</button></form> : <form onSubmit={handleSubmit} className="login-form"><label className="form-field"><span><Mail size={14} />Email Address</span><input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="your@gmail.com" required /></label><label className="form-field"><span><Lock size={14} />Password</span><div className="password-input"><input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} placeholder="••••••••" required /><button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label><div className="login-options"><label><input type="checkbox" /> Remember me</label><Link to="/forgot-password">Forgot Password?</Link></div><button className="create-account-button" type="submit" disabled={isLoading}><span>{isLoading ? 'Logging In...' : 'Login'}</span><ArrowRight size={18} /></button></form>}
          <p className="form-login">Don't have an account? <Link to="/signup">Sign up here</Link></p>
        </motion.section>
      </div>
    </main>
  );
};

export default Login;
