import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Logo from '../components/Logo.jsx';

const features = [
  {
    title: 'Inventario inteligente',
    description: 'Controla existencias en tiempo real con kardex avanzados y alertas automáticas.',
    icon: '📦'
  },
  {
    title: 'Contabilidad asistida',
    description: 'Automatiza asientos contables, reportes financieros y conciliaciones bancarias.',
    icon: '📊'
  },
  {
    title: 'Reportes ejecutivos',
    description: 'Tableros visuales, comparativos y exportación a PDF en un clic.',
    icon: '📈'
  }
];

const IndexPage = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <nav className="flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-lg font-semibold text-white">ContaPlus</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link className="text-slate-300 transition hover:text-white" to="/auth/login">
            Iniciar sesión
          </Link>
          <Link
            className="rounded-full bg-[var(--accent)] px-4 py-2 font-semibold text-slate-950 transition hover:bg-emerald-500"
            to="/auth/register"
          >
            Comenzar gratis
          </Link>
        </div>
      </nav>

      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-6 pb-24">
        <section className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-8">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-5xl font-bold text-white sm:text-6xl"
            >
              Inteligencia contable y de inventarios en un solo panel.
            </motion.h1>
            <p className="max-w-xl text-lg text-slate-300">
              Acelera cierres contables, vigila tu stock y toma decisiones con datos confiables. ContaPlus
              combina automatización, reportes interactivos y colaboración en tiempo real.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                to="/auth/register"
                className="rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-500"
              >
                Crear cuenta
              </Link>
              <Link
                to="/manual"
                className="rounded-full border border-white/10 px-6 py-3 font-semibold text-white transition hover:border-white/30 hover:bg-white/5"
              >
                Ver manual
              </Link>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="relative rounded-[32px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-emerald-500/10"
          >
            <div className="absolute inset-6 rounded-[28px] bg-gradient-to-br from-[var(--accent)]/20 via-transparent to-slate-900/60" />
            <img
              src="/screenshots/dashboard.png"
              alt="Dashboard ContaPlus"
              className="relative h-full w-full rounded-[24px] border border-white/10 object-cover"
            />
            <p className="relative mt-4 text-center text-xs text-slate-400">
              Visualiza KPIs, flujo de caja y kardex actualizados en segundos.
            </p>
          </motion.div>
        </section>

        <section>
          <h2 className="text-3xl font-semibold text-white">Por qué equipos financieros eligen ContaPlus</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                whileHover={{ translateY: -4, scale: 1.01 }}
                className="rounded-[28px] border border-white/10 bg-slate-900/60 p-6 shadow-xl shadow-emerald-500/5"
              >
                <div className="text-4xl">{feature.icon}</div>
                <h3 className="mt-4 text-xl font-semibold text-white">{feature.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="rounded-[32px] border border-white/10 bg-gradient-to-br from-slate-900 to-slate-950/95 p-10 text-center shadow-emerald-500/10">
          <h2 className="text-3xl font-semibold text-white">Listo para cerrar tu próximo periodo con más control?</h2>
          <p className="mt-3 text-sm text-slate-400">
            Prueba ContaPlus gratis por 14 días. Sin tarjeta, sin fricciones, con soporte humano.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            <Link
              to="/auth/register"
              className="rounded-full bg-[var(--accent)] px-8 py-3 font-semibold text-slate-950 transition hover:bg-emerald-500"
            >
              Prueba ahora
            </Link>
            <a
              href="mailto:contacto@contaplus.com"
              className="rounded-full border border-white/10 px-8 py-3 font-semibold text-white transition hover:border-white/30 hover:bg-white/5"
            >
              Agenda demo
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-slate-900/70 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} ContaPlus. Todos los derechos reservados.
      </footer>
    </div>
  );
};

export default IndexPage;
