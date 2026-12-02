import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import { authService } from '../services/api';
import toast from 'react-hot-toast';

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!token) return toast.error('This reset link is invalid');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(password)) return toast.error('Password needs 8+ characters, uppercase, lowercase, number and symbol');
    if (password !== confirmPassword) return toast.error('Passwords do not match');
    setIsLoading(true);
    try {
      const response = await authService.resetPassword({ token, password });
      toast.success(response.data.message || 'Password reset successful');
      navigate('/login');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Reset link is invalid or expired');
    } finally {
      setIsLoading(false);
    }
  };

  return <main className="auth-page password-page"><header className="auth-nav"><Link to="/" className="auth-brand"><span>HL</span><strong>HireLens</strong></Link><div>Back to <Link to="/login">Login</Link></div></header><motion.section className="password-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}><div className="form-avatar"><Shield size={25} /></div><h1>Create New Password</h1><p>Use a strong password to secure your HireLens account.</p><form onSubmit={handleSubmit} className="login-form"><label className="form-field"><span><Lock size={14} />New Password</span><div className="password-input"><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" required /><button type="button" onClick={() => setShowPassword((current) => !current)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label><label className="form-field"><span><Lock size={14} />Confirm Password</span><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="••••••••" required /></label><button className="create-account-button" type="submit" disabled={isLoading}>{isLoading ? 'Updating...' : 'Reset Password'}<ArrowRight size={18} /></button></form></motion.section></main>;
};

export default ResetPassword;
