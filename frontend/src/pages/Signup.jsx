import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Rocket, Shield, Sparkles, Users, User } from 'lucide-react';
import { motion } from 'framer-motion';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const initialForm = { firstName: '', lastName: '', email: '', password: '', confirmPassword: '', role: 'candidate', userType: 'student' };

const Signup = () => {
  const navigate = useNavigate();
  const { signup } = useAuthStore();
  const [formData, setFormData] = useState(initialForm);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (event) => setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim()) return toast.error('First and last name are required');
    if (!formData.email.trim()) return toast.error('Email is required');
    if (!/^[^\s@]+@gmail\.com$/i.test(formData.email.trim())) return toast.error('Please use a valid Gmail address');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(formData.password)) return toast.error('Password needs 8+ characters, uppercase, lowercase, number and symbol');
    if (formData.password !== formData.confirmPassword) return toast.error('Passwords do not match');

    setIsLoading(true);
    const result = await signup({ ...formData, firstName: formData.firstName.trim(), lastName: formData.lastName.trim(), email: formData.email.trim().toLowerCase() });
    if (result.success) {
      toast.success('Account created! Please login to continue.');
      setFormData(initialForm);
      navigate('/login');
    } else toast.error(result.error || 'Signup failed. Please try again.');
    setIsLoading(false);
  };

  return (
    <main className="auth-page signup-page">
      <header className="auth-nav"><Link to="/" className="auth-brand"><span>HL</span><strong>HireLens</strong></Link><div>Already have an account? <Link to="/login">Login</Link></div></header>
      <div className="signup-layout">
        <motion.aside className="signup-intro" initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }}>
          <div className="auth-kicker"><Sparkles size={14} /> BUILD BETTER INTERVIEWS</div>
          <h1>Let's Build the<br />Future of<br /><em>Interviews</em></h1>
          <p className="intro-text">Create your account and start<br />streamlining your interview process<br />with HireLens.</p>
          <div className="intro-points"><IntroPoint icon={Rocket} title="Fast & Easy Setup" text="Get started in less than a minute" /><IntroPoint icon={Shield} title="Secure & Reliable" text="Enterprise-grade security for your data" /><IntroPoint icon={Users} title="Join 1000+ Companies" text="Trusted by recruiters worldwide" /></div>
          <div className="signup-illustration"><div className="illustration-card"><User size={28} /><i /><i /><i /></div><div className="illustration-lock"><Lock size={18} /></div><div className="illustration-cube">HL</div></div>
        </motion.aside>
        <motion.section className="signup-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <div className="form-heading"><div className="form-avatar"><User size={25} /></div><h2>Join <em>Us</em></h2><p>Create your interview platform account</p><div className="heading-rule" /></div>
          <form onSubmit={handleSubmit} className="signup-form">
            <div className="form-row"><Field label="First Name" icon={User}><input name="firstName" value={formData.firstName} onChange={handleChange} placeholder="First Name" required /></Field><Field label="Last Name" icon={Users}><input name="lastName" value={formData.lastName} onChange={handleChange} placeholder="Last Name" required /></Field></div>
            <Field label="Email Address" icon={Mail}><input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="your@email.com" required /></Field>
            <div className="form-row"><Field label="Account Type" icon={Users}><select name="role" value={formData.role} onChange={handleChange}><option value="candidate">Candidate</option><option value="recruiter">Recruiter</option><option value="interviewer">Interviewer</option></select></Field><Field label="User Type" icon={User}><select name="userType" value={formData.userType} onChange={handleChange}><option value="student">Student/Job Seeker</option><option value="professional">Professional/Recruiter</option></select></Field></div>
            <PasswordField label="Password" name="password" value={formData.password} onChange={handleChange} visible={showPassword} toggle={() => setShowPassword((current) => !current)} />
            <PasswordField label="Confirm Password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} visible={showConfirmPassword} toggle={() => setShowConfirmPassword((current) => !current)} />
            <button className="create-account-button" type="submit" disabled={isLoading}><Sparkles size={16} />{isLoading ? 'Creating Account...' : 'Create Account'}<ArrowRight size={18} /></button>
          </form>
          <p className="form-login">Already have an account? <Link to="/login">Login here</Link></p>
        </motion.section>
      </div>
    </main>
  );
};

const IntroPoint = ({ icon: Icon, title, text }) => <div className="intro-point"><div><Icon size={19} /></div><span><b>{title}</b><small>{text}</small></span></div>;
const Field = ({ label, icon: Icon, children }) => <label className="form-field"><span><Icon size={14} />{label}</span>{children}</label>;
const PasswordField = ({ label, name, value, onChange, visible, toggle }) => <Field label={label} icon={Lock}><div className="password-input"><input type={visible ? 'text' : 'password'} name={name} value={value} onChange={onChange} placeholder="••••••••" required /><button type="button" onClick={toggle} aria-label={visible ? `Hide ${label}` : `Show ${label}`}>{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></Field>;

export default Signup;
