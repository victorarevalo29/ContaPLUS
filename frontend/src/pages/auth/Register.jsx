import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { motion } from 'framer-motion';
import { UserPlus } from 'lucide-react';
import * as yup from 'yup';
import api, { setSession } from '../../services/apiClient.js';
import Logo from '../../components/Logo.jsx';
import FormField from '../../components/FormField.jsx';
import Toast, { useToast } from '../../components/Toast.jsx';

const schema = yup.object({
  name: yup.string().required('El nombre es obligatorio'),
  email: yup.string().required('El correo es obligatorio').email('Formato no válido'),
  password: yup.string().min(8, 'Mínimo 8 caracteres').required('La contraseña es obligatoria'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Las contraseñas no coinciden')
    .required('Debes confirmar la contraseña'),
  companyName: yup.string().required('El nombre de la empresa es obligatorio'),
  phone: yup.string().nullable()
});

const RegisterPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [errorMessage, setErrorMessage] = useState('');

  const {
    control,
    handleSubmit,
    formState: { isSubmitting }
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      companyName: '',
      phone: ''
    }
  });

  const onSubmit = async (values) => {
    setErrorMessage('');
    try {
      const payload = { ...values };
      delete payload.confirmPassword;
      const { data } = await api.post('/auth/register', payload);
      setSession({ token: data?.token, companyId: data?.company?.id });
      toast.success('Cuenta creada con éxito');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const apiMessage = error?.response?.data?.message || 'No fue posible completar el registro';
      setErrorMessage(apiMessage);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <Toast />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="w-full max-w-2xl rounded-[32px] border border-white/10 bg-slate-900/80 p-8 shadow-2xl shadow-emerald-500/10"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo className="mb-2" />
          <h1 className="text-3xl font-semibold text-white">Crear tu cuenta</h1>
          <p className="max-w-md text-sm text-slate-400">
            Completa los datos y activa el periodo de prueba gratis. Puedes invitar a tu equipo luego desde el
            panel de administración.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField control={control} name="name" label="Nombre completo" placeholder="Ana López" />
          <FormField control={control} name="email" label="Correo" placeholder="ana@empresa.com" type="email" />
          <FormField control={control} name="password" label="Contraseña" type="password" />
          <FormField control={control} name="confirmPassword" label="Confirmar contraseña" type="password" />
          <FormField control={control} name="companyName" label="Empresa" placeholder="Mi PyME SAC" />
          <FormField control={control} name="phone" label="Teléfono" placeholder="Opcional" />

          {errorMessage && (
            <div className="md:col-span-2">
              <p className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-300">{errorMessage}</p>
            </div>
          )}

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {isSubmitting ? 'Creando cuenta…' : 'Registrarme'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default RegisterPage;
