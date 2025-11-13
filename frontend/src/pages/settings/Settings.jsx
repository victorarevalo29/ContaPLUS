import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Upload, Save, Sun, Moon, Monitor, Languages, Gauge, ShieldCheck, KeyRound } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api, { setSession } from '../../services/apiClient.js';
import FormField from '../../components/FormField.jsx';
import { useToast } from '../../components/Toast.jsx';
import { usePreferences, useTranslation } from '../../context/PreferencesContext.jsx';
import useAuth from '../../hooks/useAuth.js';
import { useLocation } from 'react-router-dom';

const schema = yup.object({
  companyName: yup.string().trim().required('Nombre requerido'),
  vatPercentage: yup
    .number()
    .transform((value, originalValue) => {
      if (originalValue === '' || originalValue === null || typeof originalValue === 'undefined') {
        return null;
      }
      return Number(originalValue);
    })
    .typeError('IGV inválido')
    .min(0)
    .max(100)
    .required('IGV requerido'),
  email: yup
    .string()
    .transform((value) => (value === null ? '' : value))
    .trim()
    .nullable()
    .email('Correo inválido')
    .optional(),
  language: yup
    .string()
    .oneOf(['es', 'en'], 'Idioma inválido')
    .required('Idioma requerido'),
  appearanceMode: yup
    .string()
    .oneOf(['dark', 'light', 'system'], 'Tema inválido')
    .required('Tema requerido'),
  appearanceBrightness: yup
    .number()
    .transform((value, originalValue) => {
      if (originalValue === '' || originalValue === null || typeof originalValue === 'undefined') {
        return null;
      }
      return Number(originalValue);
    })
    .typeError('Brillo inválido')
    .min(50, 'Mínimo 50%')
    .max(150, 'Máximo 150%')
    .required('Brillo requerido')
});

const buildFormValues = (company) => ({
  companyName: company?.companyName ?? '',
  email: company?.email ?? '',
  vatPercentage:
    typeof company?.vatPercentage === 'number' && !Number.isNaN(company.vatPercentage)
      ? company.vatPercentage
      : '',
  language: company?.language ?? 'es',
  appearanceMode: company?.appearance?.mode ?? 'dark',
  appearanceBrightness:
    typeof company?.appearance?.brightness === 'number' ? company.appearance.brightness : 100
});

const passwordField = yup
  .string()
  .nullable()
  .transform((value) => (value ? value.trim() : ''))
  .test('min-length', 'Debe tener al menos 8 caracteres', (value) => !value || value.length >= 8);

const profileSchema = yup.object({
  name: yup.string().trim().required('Nombre requerido'),
  currentPassword: passwordField.when('newPassword', {
    is: (value) => Boolean(value && value.length),
    then: (schema) => schema.required('Ingresa tu contraseña actual')
  }),
  newPassword: passwordField,
  confirmPassword: yup
    .string()
    .nullable()
    .transform((value) => (value ? value.trim() : ''))
    .test('passwords-match', 'Las contraseñas no coinciden', function (value) {
      const { newPassword } = this.parent;
      if (!newPassword) return true;
      return value === newPassword;
    })
});

const buildProfileValues = (user) => ({
  name: user?.name ?? '',
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
});

const themeIcons = {
  dark: Moon,
  light: Sun,
  system: Monitor
};

const SettingsPage = () => {
  const toast = useToast();
  const { t } = useTranslation();
  const [logoPreview, setLogoPreview] = useState(null);
  const queryClient = useQueryClient();
  const { updatePreferences, resetPreferences } = usePreferences();
  const { user } = useAuth();
  const location = useLocation();
  const preferencesSectionRef = useRef(null);
  const profileSectionRef = useRef(null);
  const temporaryLogoUrlRef = useRef(null);

  const themeOptions = useMemo(
    () => [
      {
        value: 'dark',
        label: t('theme.dark.title'),
        description: t('theme.dark.description'),
        Icon: themeIcons.dark
      },
      {
        value: 'light',
        label: t('theme.light.title'),
        description: t('theme.light.description'),
        Icon: themeIcons.light
      },
      {
        value: 'system',
        label: t('theme.system.title'),
        description: t('theme.system.description'),
        Icon: themeIcons.system
      }
    ],
    [t]
  );

  const languageOptions = useMemo(
    () => [
      { value: 'es', label: t('language.es') },
      { value: 'en', label: t('language.en') }
    ],
    [t]
  );

  const { data: company } = useQuery({
    queryKey: ['company-settings'],
    queryFn: async () => {
      const { data } = await api.get('/companies/current');
      return data;
    },
    initialData: {
      companyName: 'ContaPlus Perú',
      vatPercentage: 18,
      email: 'contacto@contaplus.com',
      logoUrl: '/logo.png',
      language: 'es',
      appearance: {
        mode: 'dark',
        brightness: 100
      }
    }
  });

  const {
    control,
    handleSubmit,
    reset,
    watch
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: buildFormValues(company)
  });

  const watchedLanguage = watch('language');
  const watchedMode = watch('appearanceMode');
  const watchedBrightness = watch('appearanceBrightness');

  useEffect(() => {
    reset(buildFormValues(company));
    if (company?.logoUrl) {
      setLogoPreview(company.logoUrl);
      if (temporaryLogoUrlRef.current) {
        URL.revokeObjectURL(temporaryLogoUrlRef.current);
        temporaryLogoUrlRef.current = null;
      }
    }
  }, [company, reset]);

  useEffect(() => {
    const updates = {};
    if (typeof watchedLanguage === 'string' && watchedLanguage) {
      updates.language = watchedLanguage;
    }
    if (typeof watchedMode === 'string' && watchedMode) {
      updates.theme = watchedMode;
    }
    if (typeof watchedBrightness === 'number' && !Number.isNaN(watchedBrightness)) {
      updates.brightness = watchedBrightness;
    }
    if (Object.keys(updates).length > 0) {
      updatePreferences(updates);
    }
  }, [updatePreferences, watchedBrightness, watchedLanguage, watchedMode]);

  useEffect(() => () => resetPreferences(), [resetPreferences]);

  useEffect(() => () => {
    if (temporaryLogoUrlRef.current) {
      URL.revokeObjectURL(temporaryLogoUrlRef.current);
    }
  }, []);

  useEffect(() => {
    if (!location) return;
    const params = new URLSearchParams(location.search);
    const section = params.get('section');
    if (section === 'preferencias' && preferencesSectionRef.current) {
      preferencesSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (section === 'perfil' && profileSectionRef.current) {
      profileSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location]);

  const {
    control: profileControl,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile
  } = useForm({
    resolver: yupResolver(profileSchema),
    defaultValues: buildProfileValues(user)
  });

  useEffect(() => {
    resetProfile(buildProfileValues(user));
  }, [resetProfile, user]);

  const mutation = useMutation({
    mutationFn: async (values) => {
      const payload = {
        companyName: values.companyName?.trim(),
        email: values.email?.trim() || null,
        vatPercentage:
          values.vatPercentage === '' || values.vatPercentage === null || Number.isNaN(values.vatPercentage)
            ? null
            : Number(values.vatPercentage),
        language: values.language,
        appearanceMode: values.appearanceMode,
        appearanceBrightness:
          typeof values.appearanceBrightness === 'number' ? values.appearanceBrightness : null
      };
      const sanitizedPayload = Object.fromEntries(
        Object.entries(payload).filter(([, value]) => value !== null && typeof value !== 'undefined' && value !== '')
      );
      const { data } = await api.put('/companies/current', sanitizedPayload);
      setSession({ companyId: data.id });
      return data;
    },
    onSuccess: (data) => {
      toast.success(t('alerts.saveSuccess'));
      reset(buildFormValues(data));
      queryClient.invalidateQueries({ queryKey: ['company-profile'] });
      queryClient.invalidateQueries({ queryKey: ['company-settings'] });
      updatePreferences({
        language: data.language,
        theme: data.appearance?.mode,
        brightness: data.appearance?.brightness
      });
    },
    onError: (error) => {
      const message = error?.response?.data?.message || t('alerts.saveError');
      toast.error(message);
    }
  });

  const logoMutation = useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append('logo', file);
      const { data } = await api.post('/companies/current/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return data;
    },
    onSuccess: (data) => {
      toast.success(t('alerts.logoSuccess'));
      setLogoPreview(data.logoUrl);
      if (temporaryLogoUrlRef.current) {
        URL.revokeObjectURL(temporaryLogoUrlRef.current);
        temporaryLogoUrlRef.current = null;
      }
      queryClient.invalidateQueries({ queryKey: ['company-profile'] });
      queryClient.invalidateQueries({ queryKey: ['company-settings'] });
    },
    onError: (error) => {
      const message = error?.response?.data?.message || t('alerts.logoError');
      toast.error(message);
    }
  });

  const profileMutation = useMutation({
    mutationFn: async (values) => {
      const payload = {
        name: values.name?.trim(),
        currentPassword: values.currentPassword || undefined,
        newPassword: values.newPassword || undefined
      };
      const sanitizedPayload = Object.fromEntries(
        Object.entries(payload).filter(([, value]) => value && value.length)
      );
      const { data } = await api.put('/auth/profile', sanitizedPayload);
      return data;
    },
    onSuccess: (data) => {
      setSession({ token: data.token });
      toast.success(t('alerts.profileSuccess'));
      resetProfile(buildProfileValues(data.user));
    },
    onError: (error) => {
      const message = error?.response?.data?.message || t('alerts.profileError');
      toast.error(message);
    }
  });

  const onSubmit = (values) => mutation.mutate(values);
  const onSubmitProfile = (values) => profileMutation.mutate(values);

  const isSavingCompany = mutation.isPending || mutation.isLoading;
  const isUploadingLogo = logoMutation.isPending || logoMutation.isLoading;
  const isSavingProfile = profileMutation.isPending || profileMutation.isLoading;

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const preview = URL.createObjectURL(file);
    if (temporaryLogoUrlRef.current) {
      URL.revokeObjectURL(temporaryLogoUrlRef.current);
    }
    temporaryLogoUrlRef.current = preview;
    setLogoPreview(preview);
    logoMutation.mutate(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">{t('settings.title')}</h1>
        <p className="text-xs text-slate-400">{t('settings.subtitle')}</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-6 rounded-[32px] border border-white/10 bg-slate-900/70 p-6"
        >
          <section className="space-y-4">
            <div>
              <p className="text-sm font-semibold text-white">{t('settings.companyData.title')}</p>
              <p className="text-xs text-slate-400">{t('settings.companyData.description')}</p>
            </div>
            <FormField
              control={control}
              name="companyName"
              label={t('settings.fields.companyName')}
            />
            <FormField
              control={control}
              name="email"
              label={t('settings.fields.email')}
              type="email"
            />
            <FormField
              control={control}
              name="vatPercentage"
              label={t('settings.fields.vat')}
              type="number"
            />
          </section>

          <section
            ref={preferencesSectionRef}
            className="space-y-5 rounded-[28px] border border-white/10 bg-slate-900/60 p-5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)]">
                <Languages className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{t('settings.preferences.title')}</p>
                <p className="text-xs text-slate-400">{t('settings.preferences.description')}</p>
              </div>
            </div>

            <FormField
              control={control}
              name="language"
              label={t('settings.preferences.language')}
              type="select"
              options={languageOptions}
              placeholder={t('settings.preferences.placeholder')}
            />

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t('settings.preferences.themeTitle')}</p>
              <Controller
                control={control}
                name="appearanceMode"
                render={({ field, fieldState }) => (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {themeOptions.map(({ value, label, description, Icon }) => {
                      const isActive = field.value === value;
                      return (
                        <button
                          type="button"
                          key={value}
                          onClick={() => field.onChange(value)}
                          className={`flex h-full flex-col gap-2 rounded-2xl border px-4 py-3 text-left transition ${
                            isActive
                              ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-white'
                              : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/20 hover:text-white'
                          }`}
                        >
                          <Icon className="h-5 w-5 text-[var(--accent)]" />
                          <div className="space-y-1">
                            <p className="text-sm font-semibold">{label}</p>
                            <p className="text-xs text-slate-400">{description}</p>
                          </div>
                        </button>
                      );
                    })}
                    {fieldState.error && (
                      <p className="col-span-full text-xs text-rose-300">{fieldState.error.message}</p>
                    )}
                  </div>
                )}
              />
            </div>

            <Controller
              control={control}
              name="appearanceBrightness"
              render={({ field, fieldState }) => {
                const value =
                  typeof field.value === 'number' && !Number.isNaN(field.value) ? field.value : 100;
                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-200">
                        <Gauge className="h-4 w-4 text-[var(--accent)]" />
                        {t('settings.preferences.brightness')}
                      </span>
                      <span className="text-slate-300">{value}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={150}
                      step={5}
                      value={value}
                      onChange={(event) => field.onChange(Number(event.target.value))}
                      className="w-full"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <p className="text-[11px] text-slate-500">{t('settings.preferences.brightnessHelp')}</p>
                    {fieldState.error && <p className="text-xs text-rose-300">{fieldState.error.message}</p>}
                  </div>
                );
              }}
            />
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingCompany}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500 disabled:pointer-events-none disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {t('settings.buttons.save')}
            </button>
          </div>
        </form>

        <div className="space-y-6">
          <div className="rounded-[32px] border border-white/10 bg-slate-900/70 p-6">
            <p className="text-sm font-semibold text-white">{t('settings.logo.title')}</p>
            <p className="text-xs text-slate-400">{t('settings.logo.description')}</p>
            <div className="mt-6 flex flex-col items-center gap-4">
              <div className="flex h-32 w-32 items-center justify-center rounded-full bg-[var(--accent)]/10">
                <img
                  src={logoPreview || company.logoUrl || '/placeholder-logo.svg'}
                  alt="Logo actual"
                  className="h-24 w-24 rounded-full object-contain"
                />
              </div>
              <label className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white transition hover:border-white/20 hover:text-[var(--accent)]">
                <Upload className="h-4 w-4" />
                {isUploadingLogo ? t('settings.logo.uploading') : t('settings.logo.upload')}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoChange}
                  disabled={isUploadingLogo}
                />
              </label>
              <p className="text-[11px] text-slate-500">{t('settings.logo.help')}</p>
            </div>
          </div>

          <form
            ref={profileSectionRef}
            onSubmit={handleProfileSubmit(onSubmitProfile)}
            className="space-y-4 rounded-[32px] border border-white/10 bg-slate-900/70 p-6"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{t('settings.profile.title')}</p>
                <p className="text-xs text-slate-400">{t('settings.profile.description')}</p>
              </div>
            </div>

            <FormField control={profileControl} name="name" label={t('settings.profile.fields.name')} />
            <p className="text-[11px] text-slate-500">
              {t('settings.profile.accessEmail')}: <span className="text-slate-300">{user?.email ?? t('settings.profile.emailUnassigned')}</span>
            </p>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t('settings.profile.passwordSection')}</p>
              <div className="grid gap-3 md:grid-cols-2">
                <FormField
                  control={profileControl}
                  name="currentPassword"
                  label={t('settings.profile.passwordCurrent')}
                  type="password"
                />
                <FormField
                  control={profileControl}
                  name="newPassword"
                  label={t('settings.profile.passwordNew')}
                  type="password"
                />
                <div className="md:col-span-2">
                  <FormField
                    control={profileControl}
                    name="confirmPassword"
                    label={t('settings.profile.passwordConfirm')}
                    type="password"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500">{t('settings.profile.passwordHelp')}</p>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-2 text-sm font-semibold text-white transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:pointer-events-none disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                {t('settings.profile.save')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
