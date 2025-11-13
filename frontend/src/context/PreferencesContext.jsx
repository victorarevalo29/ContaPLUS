import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import useCompany from '../hooks/useCompany.js';
import { SESSION_EVENT } from '../services/apiClient.js';

const translations = {
  es: {
    'nav.dashboard': 'Dashboard',
    'nav.users': 'Usuarios',
    'nav.activity': 'Actividad',
    'nav.inventory': 'Inventario',
    'nav.accounts': 'Cuentas',
    'nav.journal': 'Diario',
    'nav.purchases': 'Compras',
    'nav.sales': 'Ventas',
    'nav.suppliers': 'Proveedores',
    'nav.reports': 'Reportes',
    'nav.settings': 'Configuración',
    'nav.manual': 'Manual',
    'sidebar.defaultSubtitle': 'Operación diaria',
    'sidebar.baseCurrency': 'Moneda base: {{currency}}',
    'sidebar.systemStatus': 'Estado del sistema',
    'sidebar.operational': 'Operativo',
    'navbar.shortcutHint': 'Atajo global: Ctrl / Cmd + K',
    'navbar.search': 'Buscar',
    'navbar.notifications': 'Notificaciones',
    'navbar.activeSession': 'Sesión activa',
    'navbar.myProfile': 'Mi perfil',
    'navbar.preferences': 'Configuración',
    'navbar.logout': 'Cerrar sesión',
    'navbar.sessionClosed': 'Sesión cerrada correctamente',
    'navbar.menuLabel': 'Menú de usuario',
    'navbar.toggleMenu': 'Alternar menú',
  'user.guest': 'Invitado',
    'alerts.saveSuccess': 'Configuración guardada',
    'alerts.saveError': 'No fue posible guardar los datos',
    'alerts.logoSuccess': 'Logo actualizado',
    'alerts.logoError': 'No fue posible subir el logo',
    'alerts.profileSuccess': 'Perfil actualizado',
    'alerts.profileError': 'No fue posible actualizar tu perfil',
    'settings.title': 'Configuración de la empresa',
    'settings.subtitle': 'Actualiza datos corporativos, tasas y branding.',
    'settings.companyData.title': 'Datos fiscales y contacto',
    'settings.companyData.description': 'Se utilizan en reportes, comprobantes y comunicaciones automáticas.',
    'settings.fields.companyName': 'Nombre comercial',
    'settings.fields.email': 'Correo de contacto',
    'settings.fields.vat': 'Porcentaje de IGV',
    'settings.preferences.title': 'Preferencias del espacio de trabajo',
    'settings.preferences.description': 'Idioma y apariencia aplicarán a toda la empresa al guardar los cambios.',
    'settings.preferences.language': 'Idioma de la interfaz',
    'settings.preferences.placeholder': 'Selecciona un idioma',
    'settings.preferences.themeTitle': 'Tema del panel',
    'settings.preferences.brightness': 'Brillo general',
    'settings.preferences.brightnessHelp': 'Ajusta el contraste global del panel (100% es el valor recomendado).',
    'settings.buttons.save': 'Guardar cambios',
    'settings.logo.title': 'Logo de la empresa',
    'settings.logo.description': 'La imagen aparecerá en reportes y comprobantes.',
    'settings.logo.upload': 'Subir nuevo logo',
    'settings.logo.uploading': 'Subiendo…',
    'settings.logo.help': 'Formatos recomendados: PNG o SVG (máx. 1 MB).',
    'settings.profile.title': 'Perfil personal',
    'settings.profile.description': 'Gestiona tu nombre visible y credenciales de acceso.',
    'settings.profile.fields.name': 'Nombre completo',
    'settings.profile.accessEmail': 'Correo de acceso',
    'settings.profile.passwordSection': 'Actualizar contraseña',
    'settings.profile.passwordCurrent': 'Contraseña actual',
    'settings.profile.passwordNew': 'Nueva contraseña',
    'settings.profile.passwordConfirm': 'Confirmar contraseña',
    'settings.profile.passwordHelp': 'Para cambiar la contraseña ingresa la actual y la nueva con al menos 8 caracteres.',
    'settings.profile.save': 'Guardar perfil',
    'settings.profile.emailUnassigned': 'Sin asignar',
    'theme.dark.title': 'Modo oscuro',
    'theme.dark.description': 'Contraste alto para jornadas extensas.',
    'theme.light.title': 'Modo claro',
    'theme.light.description': 'Mayor nitidez en espacios bien iluminados.',
    'theme.system.title': 'Automático',
    'theme.system.description': 'Se adapta al tema del sistema operativo.',
    'language.es': 'Español (Perú)',
    'language.en': 'English (US)',
    'roles.Administrador': 'Administrador',
    'roles.SuperAdmin': 'Super administrador',
    'roles.Usuario': 'Usuario',
    'roles.default': 'Administrador',
    'breadcrumbs.settings': 'Configuración',
    'activity.title': 'Actividad de la empresa',
    'activity.subtitle': 'Revisa cada acción registrada por los usuarios de tu organización.',
    'activity.refresh': 'Actualizar',
    'activity.error': 'No fue posible cargar la actividad. Intenta nuevamente más tarde.',
    'activity.columns.date': 'Fecha',
    'activity.columns.user': 'Usuario',
    'activity.columns.module': 'Módulo',
    'activity.columns.summary': 'Resumen',
    'activity.summary.register': 'Registró la empresa {{company}}',
    'activity.summary.register.generic': 'Registró una empresa',
    'activity.summary.login': 'Inició sesión',
    'activity.summary.createUser': 'Creó un usuario',
    'activity.summary.createUser.role': 'Creó un usuario con rol {{role}}',
    'activity.summary.updateUser': 'Actualizó un usuario',
    'activity.summary.updateUser.role': 'Actualizó un usuario (rol {{role}})',
    'activity.summary.activateUser': 'Activó un usuario',
    'activity.summary.deactivateUser': 'Desactivó un usuario',
    'activity.summary.createProduct': 'Agregó un producto',
    'activity.summary.updateProduct': 'Actualizó un producto',
    'activity.summary.deleteProduct': 'Eliminó un producto',
    'activity.summary.createAdjustment': 'Registró un ajuste de inventario',
    'activity.summary.createPurchase': 'Registró una compra',
    'activity.summary.updatePurchase': 'Actualizó una compra',
    'activity.summary.deletePurchase': 'Eliminó una compra',
    'activity.summary.createSale': 'Registró una venta',
    'activity.summary.updateSale': 'Actualizó una venta',
    'activity.summary.deleteSale': 'Eliminó una venta',
    'activity.summary.createJournalEntry': 'Registró un asiento contable',
    'activity.summary.updateJournalEntry': 'Actualizó un asiento contable',
    'activity.summary.postJournalEntry': 'Publicó un asiento contable',
    'activity.summary.generateReport': 'Generó un reporte',
    'activity.summary.genericAction': '{{action}} en {{module}}',
    'activity.summary.generic': '{{action}}',
    'activity.summary.genericModule': 'Actividad en {{module}}',
  'activity.summary.default': 'Actividad registrada',
  'common.cancel': 'Cancelar',
  'common.save': 'Guardar',
  'common.generate': 'Generar',
  'common.preview': 'Vista previa',
  'common.loading': 'Cargando…',
  'common.selectOption': 'Selecciona una opción',
  'purchases.title': 'Compras',
  'purchases.subtitle': 'Recepciona mercadería y genera asientos automáticos.',
  'purchases.actions.new': 'Registrar compra',
  'purchases.table.document': 'Documento',
  'purchases.table.supplier': 'Proveedor',
  'purchases.table.date': 'Fecha',
  'purchases.table.status': 'Estado',
  'purchases.table.total': 'Total',
  'purchases.modal.title': 'Registrar compra',
  'purchases.modal.description': 'Completa los datos del proveedor y los ítems comprados.',
  'purchases.modal.preview': 'Vista previa del asiento',
  'purchases.modal.preview.loading': 'Generando…',
  'purchases.fields.supplier': 'Proveedor',
  'purchases.fields.invoice': 'Número de factura',
  'purchases.fields.date': 'Fecha',
  'purchases.fields.currency': 'Moneda',
  'purchases.fields.autoJournal': 'Generar asiento contable automático',
  'purchases.fields.selectSupplier': 'Selecciona proveedor',
  'purchases.items.title': 'Ítems',
  'purchases.items.add': 'Agregar ítem',
  'purchases.items.product': 'Producto',
  'purchases.items.selectProduct': 'Selecciona producto',
  'purchases.items.quantity': 'Cantidad',
  'purchases.items.unitCost': 'Costo unitario',
  'purchases.items.applyVat': 'Aplicar IVA',
  'purchases.items.base': 'Base',
  'purchases.items.vat': 'IVA',
  'purchases.items.lineTotal': 'Total línea',
  'purchases.items.remove': 'Quitar',
  'purchases.summary.net': 'Base imponible',
  'purchases.summary.vat': 'IVA',
  'purchases.summary.total': 'Total',
  'purchases.preview.title': 'Vista previa del asiento',
  'purchases.preview.description': 'Confirma el asiento contable antes de guardar la compra.',
  'purchases.preview.back': 'Volver',
  'purchases.preview.confirm': 'Confirmar y guardar',
  'purchases.preview.saving': 'Guardando…',
  'purchases.preview.summaryTitle': 'Resumen de la compra',
  'purchases.preview.summary.net': 'Base imponible',
  'purchases.preview.summary.vat': 'IVA',
  'purchases.preview.summary.total': 'Total',
  'purchases.preview.journalTitle': 'Asiento contable generado',
  'purchases.preview.journal.balanced': 'Balanceado',
  'purchases.preview.journal.unbalanced': 'Revisar diferencias',
  'purchases.preview.journal.account': 'Cuenta',
  'purchases.preview.journal.debit': 'Debe',
  'purchases.preview.journal.credit': 'Haber',
  'purchases.preview.journal.totals': 'Totales',
  'purchases.toast.success': 'Compra registrada',
  'purchases.toast.error': 'No fue posible registrar la compra',
  'purchases.toast.previewError': 'No fue posible generar la vista previa',
  'sales.title': 'Ventas',
  'sales.subtitle': 'Emite comprobantes y registra salidas automáticamente.',
  'sales.actions.new': 'Registrar venta',
  'sales.table.document': 'Comprobante',
  'sales.table.customer': 'Cliente',
  'sales.table.date': 'Fecha',
  'sales.table.status': 'Estado',
  'sales.table.total': 'Total',
  'sales.modal.title': 'Registrar venta',
  'sales.modal.description': 'Selecciona productos y genera la salida en kardex.',
  'sales.fields.customer': 'Cliente',
  'sales.fields.document': 'Comprobante',
  'sales.fields.date': 'Fecha',
  'sales.fields.currency': 'Moneda',
  'sales.fields.autoJournal': 'Generar asiento contable automático',
  'sales.items.title': 'Productos',
  'sales.items.add': 'Agregar',
  'sales.items.product': 'Producto',
  'sales.items.selectProduct': 'Selecciona producto',
  'sales.items.quantity': 'Cantidad',
  'sales.items.unitPrice': 'Precio unitario',
  'sales.items.remove': 'Quitar',
  'sales.summary.total': 'Total a cobrar',
  'sales.toast.success': 'Venta registrada',
  'sales.toast.error': 'No fue posible registrar la venta',
  'journal.title': 'Libro diario',
  'journal.subtitle': 'Registra asientos y asegura el balance en tiempo real.',
  'journal.actions.new': 'Nuevo asiento',
  'journal.table.number': 'Número',
  'journal.table.date': 'Fecha',
  'journal.table.description': 'Descripción',
  'journal.table.total': 'Total',
  'journal.modal.title': 'Nuevo asiento contable',
  'journal.modal.description': 'Registra débitos y créditos en tu diario.',
  'journal.fields.date': 'Fecha',
  'journal.fields.description': 'Descripción',
  'journal.toast.success': 'Asiento creado',
  'journal.toast.error': 'No fue posible registrar el asiento',
  'manual.title': 'Guía del sistema',
  'manual.description': 'Consulta cada módulo del sistema y aprende cómo usar sus principales funciones.',
  'manual.contents': 'Contenido',
  'manual.emptyToc': 'No hay secciones disponibles en este momento.',
  'manual.actions.export': 'Exportar PDF',
    'generic.system': 'Sistema',
    'generic.none': '—'
  },
  en: {
    'nav.dashboard': 'Dashboard',
    'nav.users': 'Users',
    'nav.activity': 'Activity',
    'nav.inventory': 'Inventory',
    'nav.accounts': 'Accounts',
    'nav.journal': 'Journal',
    'nav.purchases': 'Purchases',
    'nav.sales': 'Sales',
    'nav.suppliers': 'Suppliers',
    'nav.reports': 'Reports',
    'nav.settings': 'Settings',
    'nav.manual': 'Manual',
    'sidebar.defaultSubtitle': 'Daily operations',
    'sidebar.baseCurrency': 'Base currency: {{currency}}',
    'sidebar.systemStatus': 'System status',
    'sidebar.operational': 'Operational',
    'navbar.shortcutHint': 'Global shortcut: Ctrl / Cmd + K',
    'navbar.search': 'Search',
    'navbar.notifications': 'Notifications',
    'navbar.activeSession': 'Active session',
    'navbar.myProfile': 'My profile',
    'navbar.preferences': 'Settings',
    'navbar.logout': 'Sign out',
    'navbar.sessionClosed': 'Signed out successfully',
    'navbar.menuLabel': 'User menu',
    'navbar.toggleMenu': 'Toggle menu',
  'user.guest': 'Guest',
    'alerts.saveSuccess': 'Settings saved',
    'alerts.saveError': 'Unable to save your changes',
    'alerts.logoSuccess': 'Logo updated',
    'alerts.logoError': 'Logo upload failed',
    'alerts.profileSuccess': 'Profile updated',
    'alerts.profileError': 'Unable to update your profile',
    'settings.title': 'Company settings',
    'settings.subtitle': 'Update corporate data, taxes, and branding.',
    'settings.companyData.title': 'Fiscal and contact details',
    'settings.companyData.description': 'Used in reports, receipts, and automated communications.',
    'settings.fields.companyName': 'Business name',
    'settings.fields.email': 'Contact email',
    'settings.fields.vat': 'Sales tax percentage',
    'settings.preferences.title': 'Workspace preferences',
    'settings.preferences.description': 'Language and appearance apply to the whole company after saving.',
    'settings.preferences.language': 'Interface language',
    'settings.preferences.placeholder': 'Select a language',
    'settings.preferences.themeTitle': 'Panel theme',
    'settings.preferences.brightness': 'Global brightness',
    'settings.preferences.brightnessHelp': 'Adjust the overall panel contrast (100% is recommended).',
    'settings.buttons.save': 'Save changes',
    'settings.logo.title': 'Company logo',
    'settings.logo.description': 'The image will appear on reports and receipts.',
    'settings.logo.upload': 'Upload new logo',
    'settings.logo.uploading': 'Uploading…',
    'settings.logo.help': 'Recommended formats: PNG or SVG (max. 1 MB).',
    'settings.profile.title': 'Personal profile',
    'settings.profile.description': 'Manage your display name and login credentials.',
    'settings.profile.fields.name': 'Full name',
    'settings.profile.accessEmail': 'Login email',
    'settings.profile.passwordSection': 'Update password',
    'settings.profile.passwordCurrent': 'Current password',
    'settings.profile.passwordNew': 'New password',
    'settings.profile.passwordConfirm': 'Confirm password',
    'settings.profile.passwordHelp': 'To change your password, enter the current one and a new one with at least 8 characters.',
    'settings.profile.save': 'Save profile',
    'settings.profile.emailUnassigned': 'Unassigned',
    'theme.dark.title': 'Dark mode',
    'theme.dark.description': 'High contrast for long sessions.',
    'theme.light.title': 'Light mode',
    'theme.light.description': 'Sharper view in bright spaces.',
    'theme.system.title': 'Automatic',
    'theme.system.description': 'Follows your operating system theme.',
    'language.es': 'Spanish (Peru)',
    'language.en': 'English (US)',
    'roles.Administrador': 'Administrator',
    'roles.SuperAdmin': 'Super admin',
    'roles.Usuario': 'User',
    'roles.default': 'Administrator',
    'breadcrumbs.settings': 'Settings',
    'activity.title': 'Company activity',
    'activity.subtitle': 'Review every action recorded by your organization.',
    'activity.refresh': 'Refresh',
    'activity.error': 'Unable to load activity. Please try again later.',
    'activity.columns.date': 'Date',
    'activity.columns.user': 'User',
    'activity.columns.module': 'Module',
    'activity.columns.summary': 'Summary',
    'activity.summary.register': 'Registered the company {{company}}',
    'activity.summary.register.generic': 'Registered a company',
    'activity.summary.login': 'Signed in',
    'activity.summary.createUser': 'Created a user',
    'activity.summary.createUser.role': 'Created a user with the {{role}} role',
    'activity.summary.updateUser': 'Updated a user',
    'activity.summary.updateUser.role': 'Updated a user (role {{role}})',
    'activity.summary.activateUser': 'Activated a user',
    'activity.summary.deactivateUser': 'Deactivated a user',
    'activity.summary.createProduct': 'Added a product',
    'activity.summary.updateProduct': 'Updated a product',
    'activity.summary.deleteProduct': 'Deleted a product',
    'activity.summary.createAdjustment': 'Logged an inventory adjustment',
    'activity.summary.createPurchase': 'Logged a purchase',
    'activity.summary.updatePurchase': 'Updated a purchase',
    'activity.summary.deletePurchase': 'Deleted a purchase',
    'activity.summary.createSale': 'Logged a sale',
    'activity.summary.updateSale': 'Updated a sale',
    'activity.summary.deleteSale': 'Deleted a sale',
    'activity.summary.createJournalEntry': 'Logged a journal entry',
    'activity.summary.updateJournalEntry': 'Updated a journal entry',
    'activity.summary.postJournalEntry': 'Posted a journal entry',
    'activity.summary.generateReport': 'Generated a report',
    'activity.summary.genericAction': '{{action}} in {{module}}',
    'activity.summary.generic': '{{action}}',
    'activity.summary.genericModule': 'Activity in {{module}}',
  'activity.summary.default': 'Activity logged',
  'common.cancel': 'Cancel',
  'common.save': 'Save',
  'common.generate': 'Generate',
  'common.preview': 'Preview',
  'common.loading': 'Loading…',
  'common.selectOption': 'Select an option',
  'purchases.title': 'Purchases',
  'purchases.subtitle': 'Receive goods and create journal entries automatically.',
  'purchases.actions.new': 'Register purchase',
  'purchases.table.document': 'Document',
  'purchases.table.supplier': 'Supplier',
  'purchases.table.date': 'Date',
  'purchases.table.status': 'Status',
  'purchases.table.total': 'Total',
  'purchases.modal.title': 'Register purchase',
  'purchases.modal.description': 'Complete supplier details and purchased items.',
  'purchases.modal.preview': 'Journal preview',
  'purchases.modal.preview.loading': 'Generating…',
  'purchases.fields.supplier': 'Supplier',
  'purchases.fields.invoice': 'Invoice number',
  'purchases.fields.date': 'Date',
  'purchases.fields.currency': 'Currency',
  'purchases.fields.autoJournal': 'Create journal entry automatically',
  'purchases.fields.selectSupplier': 'Select supplier',
  'purchases.items.title': 'Items',
  'purchases.items.add': 'Add item',
  'purchases.items.product': 'Product',
  'purchases.items.selectProduct': 'Select product',
  'purchases.items.quantity': 'Quantity',
  'purchases.items.unitCost': 'Unit cost',
  'purchases.items.applyVat': 'Apply VAT',
  'purchases.items.base': 'Base',
  'purchases.items.vat': 'VAT',
  'purchases.items.lineTotal': 'Line total',
  'purchases.items.remove': 'Remove',
  'purchases.summary.net': 'Taxable base',
  'purchases.summary.vat': 'VAT',
  'purchases.summary.total': 'Total',
  'purchases.preview.title': 'Journal preview',
  'purchases.preview.description': 'Confirm the journal entry before saving the purchase.',
  'purchases.preview.back': 'Go back',
  'purchases.preview.confirm': 'Confirm and save',
  'purchases.preview.saving': 'Saving…',
  'purchases.preview.summaryTitle': 'Purchase summary',
  'purchases.preview.summary.net': 'Net amount',
  'purchases.preview.summary.vat': 'VAT',
  'purchases.preview.summary.total': 'Total',
  'purchases.preview.journalTitle': 'Generated journal entry',
  'purchases.preview.journal.balanced': 'Balanced',
  'purchases.preview.journal.unbalanced': 'Check differences',
  'purchases.preview.journal.account': 'Account',
  'purchases.preview.journal.debit': 'Debit',
  'purchases.preview.journal.credit': 'Credit',
  'purchases.preview.journal.totals': 'Totals',
  'purchases.toast.success': 'Purchase recorded',
  'purchases.toast.error': 'Unable to record the purchase',
  'purchases.toast.previewError': 'Unable to generate the preview',
  'sales.title': 'Sales',
  'sales.subtitle': 'Issue invoices and automatically track outbound stock.',
  'sales.actions.new': 'Register sale',
  'sales.table.document': 'Invoice',
  'sales.table.customer': 'Customer',
  'sales.table.date': 'Date',
  'sales.table.status': 'Status',
  'sales.table.total': 'Total',
  'sales.modal.title': 'Register sale',
  'sales.modal.description': 'Select products and create the outbound entry.',
  'sales.fields.customer': 'Customer',
  'sales.fields.document': 'Document',
  'sales.fields.date': 'Date',
  'sales.fields.currency': 'Currency',
  'sales.fields.autoJournal': 'Create journal entry automatically',
  'sales.items.title': 'Products',
  'sales.items.add': 'Add',
  'sales.items.product': 'Product',
  'sales.items.selectProduct': 'Select product',
  'sales.items.quantity': 'Quantity',
  'sales.items.unitPrice': 'Unit price',
  'sales.items.remove': 'Remove',
  'sales.summary.total': 'Amount to collect',
  'sales.toast.success': 'Sale recorded',
  'sales.toast.error': 'Unable to record the sale',
  'journal.title': 'General journal',
  'journal.subtitle': 'Record entries and keep balances aligned in real time.',
  'journal.actions.new': 'New entry',
  'journal.table.number': 'Number',
  'journal.table.date': 'Date',
  'journal.table.description': 'Description',
  'journal.table.total': 'Total',
  'journal.modal.title': 'New journal entry',
  'journal.modal.description': 'Capture debits and credits for your journal.',
  'journal.fields.date': 'Date',
  'journal.fields.description': 'Description',
  'journal.toast.success': 'Entry created',
  'journal.toast.error': 'Unable to record the entry',
  'manual.title': 'System guide',
  'manual.description': 'Browse the system modules and learn how to use their key workflows.',
  'manual.contents': 'Contents',
  'manual.emptyToc': 'No sections available yet.',
  'manual.actions.export': 'Export PDF',
    'generic.system': 'System',
    'generic.none': '—'
  }
};

const resolveLocale = (language) => {
  switch (language) {
    case 'en':
      return 'en-US';
    case 'es':
    default:
      return 'es-PE';
  }
};

const defaultPreferences = Object.freeze({
  language: 'es',
  locale: resolveLocale('es'),
  theme: 'dark',
  brightness: 100
});

const emptyFn = () => {};

const PreferencesContext = createContext({
  ...defaultPreferences,
  baseline: defaultPreferences,
  updatePreferences: emptyFn,
  resetPreferences: emptyFn,
  translate: (key, params, fallback) => fallback || key
});

export const PreferencesProvider = ({ children }) => {
  const { data: company } = useCompany();
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [baseline, setBaseline] = useState(defaultPreferences);
  const baselineRef = useRef(defaultPreferences);
  const translateRef = useRef((key, params = {}, fallback) => fallback || key);

  useEffect(() => {
    if (!company) return;
    const language = company.language || 'es';
    const mode = company.appearance?.mode || 'dark';
    const brightness =
      typeof company.appearance?.brightness === 'number' ? company.appearance.brightness : 100;

    const nextPreferences = {
      language,
      locale: resolveLocale(language),
      theme: mode,
      brightness
    };

    baselineRef.current = nextPreferences;
    setBaseline(nextPreferences);
    setPreferences(nextPreferences);
  }, [company]);

  const updatePreferences = useCallback((updates) => {
    if (!updates || typeof updates !== 'object') return;
    setPreferences((prev) => {
      const merged = { ...prev, ...updates };

      if (typeof updates.language === 'string' && updates.language) {
        merged.language = updates.language;
        merged.locale = resolveLocale(updates.language);
      }

      if (typeof updates.brightness !== 'undefined') {
        const numericBrightness = Number(updates.brightness);
        if (!Number.isNaN(numericBrightness)) {
          merged.brightness = numericBrightness;
        }
      }

      if (typeof updates.theme === 'string' && updates.theme) {
        merged.theme = updates.theme;
      }

      return merged;
    });
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(baselineRef.current);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const applyTheme = () => {
      const body = document.body;
      const { theme, brightness } = preferences;
      const mode = theme === 'system'
        ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : theme;

      body.classList.remove('theme-dark', 'theme-light');
      body.classList.add(mode === 'dark' ? 'theme-dark' : 'theme-light');

      const normalizedBrightness = Math.min(Math.max(brightness, 50), 150) / 100;
      body.style.setProperty('--app-brightness', normalizedBrightness.toString());

      return mode;
    };

    const appliedMode = applyTheme();

    const handleSystemChange = (event) => {
      if (preferences.theme !== 'system') return;
      const body = document.body;
      body.classList.remove('theme-dark', 'theme-light');
      body.classList.add(event.matches ? 'theme-dark' : 'theme-light');
    };

    let mediaQuery;
    if (preferences.theme === 'system' && window.matchMedia) {
      mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener('change', handleSystemChange);
    }

    const handleSessionUpdate = () => {
      // Re-apply theme in case preferences changed via another tab
      applyTheme();
    };

    window.addEventListener(SESSION_EVENT, handleSessionUpdate);

    return () => {
      if (mediaQuery) {
        mediaQuery.removeEventListener('change', handleSystemChange);
      }
      window.removeEventListener(SESSION_EVENT, handleSessionUpdate);
      document.body.classList.remove('theme-dark', 'theme-light');
      document.body.classList.add(appliedMode === 'dark' ? 'theme-dark' : 'theme-light');
    };
  }, [preferences]);

  useEffect(() => {
    const { language } = preferences;
    const dict = translations[language] || translations.es;
    translateRef.current = (key, params = {}, fallback) => {
      const template = dict[key] ?? fallback ?? key;
      if (!params || typeof params !== 'object') return template;
      return template.replace(/{{(.*?)}}/g, (_, token) => {
        const value = params[token.trim()];
        return value !== undefined && value !== null ? String(value) : '';
      });
    };

    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', language);
    }
  }, [preferences]);

  const value = useMemo(
    () => ({
      ...preferences,
      baseline,
      updatePreferences,
      resetPreferences,
      translate: translateRef.current
    }),
    [baseline, preferences, resetPreferences, updatePreferences]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
};

export const usePreferences = () => useContext(PreferencesContext);

export const useTranslation = () => {
  const { translate, language } = usePreferences();
  const t = useCallback(
    (key, params = {}, fallback) => translate(key, params, fallback),
    [translate]
  );

  return { t, language };
};
