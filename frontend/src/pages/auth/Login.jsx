import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { motion } from 'framer-motion';
import { LogIn } from 'lucide-react';
import * as yup from 'yup';
import api, { setSession } from '../../services/apiClient.js';
import Logo from '../../components/Logo.jsx';

const schema = yup.object({
  email: yup.string().required('El correo es obligatorio').email('Formato no válido'),
  password: yup.string().required('La contraseña es obligatoria')
});

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [errorMessage, setErrorMessage] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    defaultValues: {
      email: '',
      password: ''
    },
    resolver: yupResolver(schema)
  });

  const onSubmit = async (values) => {
    setErrorMessage('');
    try {
      const { data } = await api.post('/auth/login', values);
      setSession({ token: data?.token, companyId: data?.company?.id });

      const redirectPath = location.state?.from?.pathname || '/dashboard';
      const redirectSearch = location.state?.from?.search || '';

      navigate(`${redirectPath}${redirectSearch}`, { replace: true });
    } catch (error) {
      const apiMessage = error?.response?.data?.message || 'No fue posible iniciar sesión';
      setErrorMessage(apiMessage);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 py-12 text-slate-100">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl shadow-emerald-500/10"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <Logo className="mb-2" />
          <h1 className="text-2xl font-semibold text-white">Bienvenido a ContaPlus</h1>
          <p className="text-sm text-slate-400">Inicia sesión para continuar con tu gestión contable.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-medium text-slate-300">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="w-full rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-white outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/40"
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-rose-400">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium text-slate-300">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="w-full rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-white outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/40"
              {...register('password')}
            />
            {errors.password && <p className="text-xs text-rose-400">{errors.password.message}</p>}
          </div>

          {errorMessage && <p className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-300">{errorMessage}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {isSubmitting ? 'Accediendo…' : 'Iniciar sesión'}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default LoginPage;
