import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, LockKeyhole } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useLocation, useNavigate } from 'react-router-dom';
import SEO from '../components/SEO';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/api';
import { loginSchema } from '../utils/validation';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, bootstrapping } = useAuth();

  useEffect(() => {
    if (!bootstrapping && isAuthenticated) {
      navigate('/admin', { replace: true });
    }
  }, [bootstrapping, isAuthenticated, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'admin@spineclinic.com',
      password: 'Admin@123',
    },
  });

  const onSubmit = async (values) => {
    try {
      const { data } = await authApi.login(values);
      login(data);
      toast.success('Welcome back to the admin dashboard.');
      navigate(location.state?.from?.pathname || '/admin', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid login credentials.');
    }
  };

  return (
    <>
      <SEO title="Admin Login | Spine Clinic Physiotherapy" path="/admin/login" />
      <section className="flex min-h-screen items-center justify-center bg-hero-grid px-4 py-12">
        <div className="glass-card w-full max-w-md rounded-[32px] p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-primary to-brand-secondary text-white">
            <LockKeyhole size={28} />
          </div>
          <h1 className="mt-6 text-center font-display text-3xl font-bold text-brand-dark">Admin Login</h1>
          <p className="mt-2 text-center text-sm text-brand-light">Secure access for admin and reception staff.</p>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-dark">Email</label>
              <input className="input-base" {...register('email')} />
              {errors.email ? <p className="mt-2 text-xs text-brand-error">{errors.email.message}</p> : null}
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-dark">Password</label>
              <input type="password" className="input-base" {...register('password')} />
              {errors.password ? <p className="mt-2 text-xs text-brand-error">{errors.password.message}</p> : null}
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
              {isSubmitting ? <LoaderCircle size={18} className="animate-spin" /> : 'Login to Dashboard'}
            </button>
          </form>
        </div>
      </section>
    </>
  );
};

export default LoginPage;
