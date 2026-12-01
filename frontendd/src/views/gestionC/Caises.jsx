import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { useLanguage } from '../../context/LanguageContext';
import {
  Table, Button, Card, Spinner, Badge, Form, Modal,
  Toast, ToastContainer, Alert, Row, Col, InputGroup
} from 'react-bootstrap';
import {
  FaCashRegister, FaPlus, FaArrowUp, FaArrowDown,
  FaPrint, FaDownload, FaSyncAlt, FaTimes,
FaInfoCircle, FaWallet, FaCoins, FaSearch, FaTrash, FaUserShield, FaEye, FaEyeSlash
} from 'react-icons/fa';

const I18N = {
  fr: {
    dir: 'ltr', locale: 'fr-FR', currency: 'MRU',
    title: 'Gestion de Caisse',
    subtitle: 'Chaque compte a sa propre caisse. Les achats et ventes arrivent automatiquement.',
    add_movement: 'Nouveau mouvement',
    export: 'Exporter', refresh: 'Actualiser',
    stat_income: 'Total Entrées',
    stat_expense: 'Total Sorties',
    stat_balance: 'Solde actuel',
    stat_count: 'Nombre de mouvements',
    history: 'Historique des mouvements',
    search_ph: 'Rechercher description, référence...',
    filter_type: 'Type',
    all_types: 'Tous les types',
    income: 'Entrée',
    expense: 'Sortie',
    filter_category: 'Catégorie',
    all_categories: 'Toutes catégories',
    start_date: 'Du', end_date: 'Au',
    reset: 'Réinitialiser',
    th_date: 'Date', th_type: 'Type', th_category: 'Catégorie',
    th_desc: 'Description', th_ref: 'Référence', th_amount: 'Montant', th_actions: 'Actions', th_user: 'Compte',
    modal_movement: 'Nouveau mouvement',
    f_type: 'Type de mouvement',
    f_category: 'Catégorie',
    f_amount: 'Montant (MRU)',
    f_desc: 'Description', f_desc_ph: 'Ex : Vente du jour, Paiement fournisseur...',
    f_ref: 'Référence (optionnel)',
    cancel: 'Annuler', save: 'Enregistrer', saving: 'Enregistrement...',
    cat_vente: 'Vente', cat_achat: 'Achat', cat_depense: 'Dépense',
    cat_depot: 'Dépôt', cat_retrait: 'Retrait', cat_salaire: 'Salaire', cat_autre: 'Autre',
    print: 'Imprimer', delete: 'Supprimer',
    delete_title: 'Supprimer ce mouvement ?',
    delete_q: 'Confirmez-vous la suppression de ce mouvement ?',
    confirm_delete: 'Oui, supprimer', deleting: 'Suppression...',
    err_load: 'Erreur de chargement.',
    ok_movement: 'Mouvement ajouté.',
    ok_deleted: 'Mouvement supprimé.',
    warn_amount: 'Entrez un montant > 0.',
    loading: 'Chargement...',
    none_movement: 'Aucun mouvement.',
    balance_after: 'Solde après ce mouvement :',
    today_income: "Entrées aujourd'hui",
    today_expense: "Sorties aujourd'hui",
    my_cash: 'Ma caisse',
    all_cash: 'Toutes les caisses (Admin)',
    auto: 'Auto',
    manual: 'Manuel',
  },
  ar: {
    dir: 'rtl', locale: 'ar-u-nu-latn', currency: 'أوقية',
    title: 'إدارة الصندوق',
    subtitle: 'لكل حساب صندوقه الخاص. المشتريات والمبيعات تصل تلقائيًا.',
    add_movement: 'حركة جديدة',
    export: 'تصدير', refresh: 'تحديث',
    stat_income: 'إجمالي المداخيل',
    stat_expense: 'إجمالي المصاريف',
    stat_balance: 'الرصيد الحالي',
    stat_count: 'عدد الحركات',
    history: 'سجل الحركات',
    search_ph: 'ابحث بالوصف أو المرجع...',
    filter_type: 'النوع',
    all_types: 'كل الأنواع',
    income: 'دخول',
    expense: 'خروج',
    filter_category: 'الفئة',
    all_categories: 'كل الفئات',
    start_date: 'من', end_date: 'إلى',
    reset: 'إعادة تعيين',
    th_date: 'التاريخ', th_type: 'النوع', th_category: 'الفئة',
    th_desc: 'الوصف', th_ref: 'المرجع', th_amount: 'المبلغ', th_actions: 'إجراءات', th_user: 'الحساب',
    modal_movement: 'حركة جديدة',
    f_type: 'نوع الحركة',
    f_category: 'الفئة',
    f_amount: 'المبلغ (أوقية)',
    f_desc: 'الوصف', f_desc_ph: 'مثال : مبيعات اليوم، دفع للمورد...',
    f_ref: 'المرجع (اختياري)',
    cancel: 'إلغاء', save: 'حفظ', saving: 'جارٍ الحفظ...',
    cat_vente: 'بيع', cat_achat: 'شراء', cat_depense: 'مصروف',
    cat_depot: 'إيداع', cat_retrait: 'سحب', cat_salaire: 'راتب', cat_autre: 'أخرى',
    print: 'طباعة', delete: 'حذف',
    delete_title: 'حذف هذه الحركة؟',
    delete_q: 'هل تؤكد حذف هذه الحركة؟',
    confirm_delete: 'نعم، احذف', deleting: 'جارٍ الحذف...',
    err_load: 'تعذر التحميل.',
    ok_movement: 'تمت إضافة الحركة.',
    ok_deleted: 'تم حذف الحركة.',
    warn_amount: 'أدخل مبلغًا أكبر من صفر.',
    loading: 'جارٍ التحميل...',
    none_movement: 'لا توجد حركات.',
    balance_after: 'الرصيد بعد هذه الحركة :',
    today_income: 'مداخيل اليوم',
    today_expense: 'مصاريف اليوم',
    my_cash: 'صندوقي',
    all_cash: 'كل الصناديق (مدير)',
    auto: 'تلقائي',
    manual: 'يدوي',
  },
};

const CATEGORIES = [
  { value: 'vente', fr: 'Vente', ar: 'بيع' },
  { value: 'achat', fr: 'Achat', ar: 'شراء' },
  { value: 'depense', fr: 'Dépense', ar: 'مصروف' },
  { value: 'depot', fr: 'Dépôt', ar: 'إيداع' },
  { value: 'retrait', fr: 'Retrait', ar: 'سحب' },
  { value: 'salaire', fr: 'Salaire', ar: 'راتب' },
  { value: 'autre', fr: 'Autre', ar: 'أخرى' },
];

const formatMoney = (v, cur = 'MRU') => {
  const n = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(v) || 0);
  return `${n} ${cur}`;
};
const formatDateTime = (v, locale) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const catLabel = (val, lang) => {
  const c = CATEGORIES.find((x) => x.value === val);
  if (!c) return val || '—';
  return lang === 'ar' ? c.ar : c.fr;
};
const isAuto = (m) => {
  const d = String(m.description || '') + ' ' + String(m.reason || '');
  return d.includes('automatique') || d.includes('تلقائي');
};

export default function CashRegisterPage() {
  const { lang } = useLanguage();
  const t = I18N[lang] || I18N.fr;
  const cur = t.currency;
// ✅ Cacher / Afficher les chiffres - même clé que les autres pages
const [showStats, setShowStats] = useState(() => {
  return localStorage.getItem('gestistock_hide_stats') !== '1';
});

const toggleStats = () => {
  setShowStats(prev => {
    const next = !prev;
    localStorage.setItem('gestistock_hide_stats', next ? '0' : '1');
    return next;
  });
};

const mask = (value) => showStats ? value : '••••';
const maskMoney = (value) => showStats ? formatMoney(value, cur) : '••••';

  const [movements, setMovements] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [showMovement, setShowMovement] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [movementToDelete, setMovementToDelete] = useState(null);
  const [movementForm, setMovementForm] = useState({ type: 'income', category: 'vente', amount: '', description: '', reference: '' });

  const [toasts, setToasts] = useState([]);
  const showToast = useCallback((message, variant = 'success') => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message, variant }]);
    setTimeout(() => setToasts((p) => p.filter((x) => x.id !== id)), 4000);
  }, []);

  // ============ CHARGEMENT AVEC FILTRE PAR COMPTE ============
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setMovements([]); setLoading(false); return; }
      setCurrentUser(user);

      // Vérifie si Admin dans profiles
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      const admin = String(profile?.role || '').toLowerCase() === 'admin' || user.email === 'meddelile@gmail.com';
      setIsAdmin(admin);

      let query = supabase.from('cash_movements').select('*').order('created_at', { ascending: false });

      // Si ce n'est PAS admin -> ne voit que ses mouvements
      if (!admin) {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      setMovements(data || []);
    } catch (e) {
      console.error(e);
      showToast(t.err_load, 'danger');
    } finally { setLoading(false); }
  }, [showToast, t.err_load]);

  useEffect(() => { loadData(); }, [loadData]);

  // ============ STATS ============
  const stats = useMemo(() => {
    const income = movements.filter((m) => m.type === 'income').reduce((s, m) => s + Number(m.amount || 0), 0);
    const expense = movements.filter((m) => m.type === 'expense').reduce((s, m) => s + Number(m.amount || 0), 0);
    const today = new Date().toISOString().slice(0, 10);
    const todayIncome = movements.filter((m) => m.type === 'income' && String(m.created_at || '').slice(0, 10) === today).reduce((s, m) => s + Number(m.amount || 0), 0);
    const todayExpense = movements.filter((m) => m.type === 'expense' && String(m.created_at || '').slice(0, 10) === today).reduce((s, m) => s + Number(m.amount || 0), 0);
    return { income, expense, balance: income - expense, count: movements.length, todayIncome, todayExpense };
  }, [movements]);

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements.filter((m) => {
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      if (q && !String(m.description || '').toLowerCase().includes(q) && !String(m.reason || '').toLowerCase().includes(q) && !String(m.reference || '').toLowerCase().includes(q)) return false;
      const d = String(m.created_at || '').slice(0, 10);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    });
  }, [movements, typeFilter, categoryFilter, search, startDate, endDate]);

  const hasFilters = Boolean(search || typeFilter !== 'all' || categoryFilter !== 'all' || startDate || endDate);
  const resetFilters = () => { setSearch(''); setTypeFilter('all'); setCategoryFilter('all'); setStartDate(''); setEndDate(''); };

  // ============ AJOUT MOUVEMENT MANUEL ============
  const handleAddMovement = async () => {
    if (!Number(movementForm.amount) || Number(movementForm.amount) <= 0) return showToast(t.warn_amount, 'warning');
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('cash_movements').insert([{
        type: movementForm.type,
        category: movementForm.category,
        amount: Number(movementForm.amount),
        description: movementForm.description.trim() || catLabel(movementForm.category, lang),
        reason: movementForm.description.trim() || catLabel(movementForm.category, lang),
        reference: movementForm.reference.trim() || null,
        register_id: null,
        user_id: user?.id || null,
        created_by: user?.email || null,
      }]);
      if (error) throw error;
      setShowMovement(false);
      setMovementForm({ type: 'income', category: 'vente', amount: '', description: '', reference: '' });
      showToast(t.ok_movement);
      await loadData();
    } catch (e) { console.error(e); showToast(e.message, 'danger'); }
    finally { setSaving(false); }
  };

  const confirmDeleteMovement = (m) => { setMovementToDelete(m); setShowDelete(true); };
  const deleteMovement = async () => {
    if (!movementToDelete) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('cash_movements').delete().eq('id', movementToDelete.id);
      if (error) throw error;
      setShowDelete(false); setMovementToDelete(null);
      showToast(t.ok_deleted);
      await loadData();
    } catch (e) { console.error(e); showToast(e.message, 'danger'); }
    finally { setDeleting(false); }
  };

  const printCaisse = () => {
    const rows = filteredMovements.map((m) => `<tr><td>${formatDateTime(m.created_at, t.locale)}</td><td>${m.type === 'income' ? t.income : t.expense}</td><td>${catLabel(m.category, lang)}</td><td>${m.description || m.reason || ''}</td><td>${m.type === 'income' ? '+' : '-'}${formatMoney(m.amount, cur)}</td></tr>`).join('');
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html lang="${lang}" dir="${t.dir}"><head><meta charset="UTF-8"><title>${t.title}</title><style>body{font-family:Arial;padding:30px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:10px;text-align:${t.dir === 'rtl' ? 'right' : 'left'}}th{background:#eee}</style></head><body><h2>${t.title} - ${currentUser?.email || ''}</h2><p>${t.stat_income} : ${formatMoney(stats.income, cur)} | ${t.stat_expense} : ${formatMoney(stats.expense, cur)} | ${t.stat_balance} : ${formatMoney(stats.balance, cur)}</p><table><thead><tr><th>${t.th_date}</th><th>${t.th_type}</th><th>${t.th_category}</th><th>${t.th_desc}</th><th>${t.th_amount}</th></tr></thead><tbody>${rows}</tbody></table><script>window.onload=function(){window.print()}</script></body></html>`);
    win.document.close();
  };

  const exportCSV = () => {
    const rows = [[t.th_date, t.th_type, t.th_category, t.th_desc, t.th_ref, t.th_amount, t.th_user],
      ...filteredMovements.map((m) => [formatDateTime(m.created_at, t.locale), m.type === 'income' ? t.income : t.expense, catLabel(m.category, lang), m.description || m.reason || '', m.reference || '', m.amount, m.created_by || ''])];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'Caisse.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };

  return (
    <div className="container-fluid py-4" dir={t.dir} lang={lang}>
      <ToastContainer position="top-end" className="p-3">
        {toasts.map((toast) => (
          <Toast key={toast.id} onClose={() => setToasts((p) => p.filter((x) => x.id !== toast.id))} bg={toast.variant} autohide delay={4000}>
            <Toast.Body className="text-white">{toast.message}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>

      {/* HEADER */}
      <Card className="shadow-sm mb-4">
        <Card.Header className="bg-dark text-white d-flex justify-content-between align-items-center flex-wrap gap-2">
          <h5 className="mb-0"><FaCashRegister className="me-2" />{t.title} {isAdmin ? <Badge bg="warning" text="dark" className="ms-2"><FaUserShield className="me-1" />{t.all_cash}</Badge> : <Badge bg="success" className="ms-2">{t.my_cash}</Badge>}</h5>
          <div className="d-flex gap-2">
            <Button variant="light" size="sm" onClick={loadData}><FaSyncAlt /> {t.refresh}</Button>
            <Button variant="outline-light" size="sm" onClick={exportCSV}><FaDownload /> {t.export}</Button>
            <Button variant="outline-light" size="sm" onClick={printCaisse}><FaPrint /> {t.print}</Button>
            <Button variant="success" size="sm" onClick={() => setShowMovement(true)}><FaPlus /> {t.add_movement}</Button>
          </div>
        </Card.Header>
        <Card.Body>
          <p className="text-muted mb-1">{t.subtitle}</p>
         <div className="small text-muted">
  {lang === 'ar' ? 'متصل بـ : ' : 'Connecté : '} <strong>{currentUser?.email || '...'}</strong> — {t.today_income} : <strong className="text-success">{maskMoney(stats.todayIncome)}</strong> — {t.today_expense} : <strong className="text-danger">{maskMoney(stats.todayExpense)}</strong>
</div>
        </Card.Body>
      </Card>

      {/* STATS */}
      {/* BOUTON CACHER / AFFICHER */}

{/* STATS */}
<Row className="mb-4 g-3">
  <Col md={3}>
    <Card className="bg-success text-white shadow-sm">
      <Card.Body className="d-flex justify-content-between align-items-center">
        <div>
          <h6 className="mb-0">{t.stat_income}</h6>
          <h2 className="mb-0">{maskMoney(stats.income)}</h2>
        </div>
        <FaArrowUp size={32} />
      </Card.Body>
    </Card>
  </Col>
  <Col md={3}>
    <Card className="bg-danger text-white shadow-sm">
      <Card.Body className="d-flex justify-content-between align-items-center">
        <div>
          <h6 className="mb-0">{t.stat_expense}</h6>
          <h2 className="mb-0">{maskMoney(stats.expense)}</h2>
        </div>
        <FaArrowDown size={32} />
      </Card.Body>
    </Card>
  </Col>
  <Col md={3}>
    <Card className="bg-info text-white shadow-sm">
      <Card.Body className="d-flex justify-content-between align-items-center">
        <div>
          <h6 className="mb-0">{t.stat_balance}</h6>
          <h2 className="mb-0">{maskMoney(stats.balance)}</h2>
        </div>
        <FaCoins size={32} />
      </Card.Body>
    </Card>
  </Col>
  <Col md={3}>
    <Card className="bg-primary text-white shadow-sm">
      <Card.Body className="d-flex justify-content-between align-items-center">
        <div>
          <h6 className="mb-0">{t.stat_count}</h6>
          <h2 className="mb-0">{mask(stats.count)}</h2>
        </div>
        <FaWallet size={32} />
      </Card.Body>
    </Card>
  </Col>
</Row>
      {/* HISTORIQUE */}
      <Card className="shadow-sm">
        
        <Card.Header className="bg-primary text-white"><h5 className="mb-0">{t.history} ({filteredMovements.length})</h5
        >
        <div className="d-flex justify-content-end mb-2">
  <Button
    variant={showStats ? 'outline-secondary' : 'primary'}
    size="sm"
    onClick={toggleStats}
    title={showStats ? t.hide_stats : t.show_stats}
  >
    {showStats ? <FaEyeSlash className="me-1" /> : <FaEye className="me-1" />}
    {showStats ? t.hide_stats : t.show_stats}
  </Button>
</div>
        </Card.Header>
        <Card.Body>
          <Row className="mb-3 g-2">
            <Col md={3}><Form.Group><Form.Label className="fw-bold"><FaSearch className="me-1" />{t.th_desc}</Form.Label><InputGroup><Form.Control placeholder={t.search_ph} value={search} onChange={(e) => setSearch(e.target.value)} />{search && <Button variant="outline-secondary" onClick={() => setSearch('')}>×</Button>}</InputGroup></Form.Group></Col>
            <Col md={2}><Form.Group><Form.Label className="fw-bold">{t.filter_type}</Form.Label><Form.Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}><option value="all">{t.all_types}</option><option value="income">{t.income}</option><option value="expense">{t.expense}</option></Form.Select></Form.Group></Col>
            <Col md={2}><Form.Group><Form.Label className="fw-bold">{t.filter_category}</Form.Label><Form.Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option value="all">{t.all_categories}</option>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{lang === 'ar' ? c.ar : c.fr}</option>)}</Form.Select></Form.Group></Col>
            <Col md={2}><Form.Group><Form.Label className="fw-bold">{t.start_date}</Form.Label><Form.Control type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></Form.Group></Col>
            <Col md={2}><Form.Group><Form.Label className="fw-bold">{t.end_date}</Form.Label><Form.Control type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></Form.Group></Col>
            <Col md={1} className="d-flex align-items-end">{hasFilters && <Button variant="outline-secondary" className="w-100" onClick={resetFilters}><FaTimes /> {t.reset}</Button>}</Col>
          </Row>

          {loading ? (<div className="text-center py-4"><Spinner animation="border" /><p>{t.loading}</p></div>)
          : filteredMovements.length === 0 ? (
            <div className="text-center py-4 text-muted"><FaInfoCircle size={30} /><p className="mt-2">{t.none_movement}</p><Button variant="primary" onClick={() => setShowMovement(true)}><FaPlus className="me-1" /> {t.add_movement}</Button></div>
          ) : (
            <div className="table-responsive">
              <Table striped bordered hover size="sm">
                <thead className="table-dark"><tr><th>{t.th_date}</th><th>{t.th_type}</th><th>{t.th_category}</th><th>{t.th_desc}</th><th>{t.th_ref}</th><th className="text-end">{t.th_amount}</th>{isAdmin && <th>{t.th_user}</th>}<th></th><th style={{ width: 60 }}></th></tr></thead>
                <tbody>
                  {filteredMovements.map((m) => (
                    <tr key={m.id}>
                      <td>{formatDateTime(m.created_at, t.locale)}</td>
                      <td><Badge bg={m.type === 'income' ? 'success' : 'danger'}>{m.type === 'income' ? <><FaArrowUp className="me-1" />{t.income}</> : <><FaArrowDown className="me-1" />{t.expense}</>}</Badge></td>
                      <td>{catLabel(m.category, lang)}</td>
                      <td>{m.description || m.reason || '—'}</td>
                      <td>{m.reference || '—'}</td>
                      <td className={`text-end fw-bold ${m.type === 'income' ? 'text-success' : 'text-danger'}`}>{m.type === 'income' ? '+' : '-'}{formatMoney(m.amount, cur)}</td>
                      {isAdmin && <td className="small text-muted">{m.created_by || m.user_id?.slice(0, 8) || '—'}</td>}
                      <td><Badge bg={isAuto(m) ? 'info' : 'secondary'}>{isAuto(m) ? t.auto : t.manual}</Badge></td>
                      <td className="text-end"><Button variant="outline-danger" size="sm" onClick={() => confirmDeleteMovement(m)}><FaTrash /></Button></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className="table-light"><td colSpan="5" className="text-end fw-bold">{t.stat_balance}</td><td className="text-end fw-bold">{formatMoney(filteredMovements.reduce((s, m) => s + (m.type === 'income' ? Number(m.amount || 0) : -Number(m.amount || 0)), 0), cur)}</td><td colSpan={isAdmin ? 3 : 2}></td></tr></tfoot>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* MODAL MOUVEMENT */}
      <Modal show={showMovement} onHide={() => setShowMovement(false)}>
        <Modal.Header closeButton><Modal.Title><FaPlus className="me-2" />{t.modal_movement}</Modal.Title></Modal.Header>
        <Modal.Body>
          <Row className="g-2">
            <Col md={6}><Form.Group><Form.Label>{t.f_type}</Form.Label><Form.Select value={movementForm.type} onChange={(e) => setMovementForm({ ...movementForm, type: e.target.value })}><option value="income">{t.income} (+)</option><option value="expense">{t.expense} (-)</option></Form.Select></Form.Group></Col>
            <Col md={6}><Form.Group><Form.Label>{t.f_category}</Form.Label><Form.Select value={movementForm.category} onChange={(e) => setMovementForm({ ...movementForm, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{lang === 'ar' ? c.ar : c.fr}</option>)}</Form.Select></Form.Group></Col>
            <Col md={12}><Form.Group><Form.Label>{t.f_amount}</Form.Label><Form.Control type="number" min="0" value={movementForm.amount} onChange={(e) => setMovementForm({ ...movementForm, amount: e.target.value })} placeholder="0" autoFocus /></Form.Group></Col>
            <Col md={12}><Form.Group><Form.Label>{t.f_desc}</Form.Label><Form.Control value={movementForm.description} onChange={(e) => setMovementForm({ ...movementForm, description: e.target.value })} placeholder={t.f_desc_ph} /></Form.Group></Col>
            <Col md={12}><Form.Group><Form.Label>{t.f_ref}</Form.Label><Form.Control value={movementForm.reference} onChange={(e) => setMovementForm({ ...movementForm, reference: e.target.value })} placeholder={t.f_ref} /></Form.Group></Col>
          </Row>
          <Alert variant="info" className="mt-3 mb-0">{t.stat_balance} : <strong>{formatMoney(stats.balance, cur)}</strong> — {t.balance_after} <strong>{formatMoney(stats.balance + (movementForm.type === 'income' ? Number(movementForm.amount || 0) : -Number(movementForm.amount || 0)), cur)}</strong></Alert>
        </Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={() => setShowMovement(false)}>{t.cancel}</Button><Button variant={movementForm.type === 'income' ? 'success' : 'danger'} onClick={handleAddMovement} disabled={saving}>{saving ? t.saving : t.save}</Button></Modal.Footer>
      </Modal>

      {/* MODAL DELETE */}
      <Modal show={showDelete} onHide={() => setShowDelete(false)}>
        <Modal.Header closeButton><Modal.Title>{t.delete_title}</Modal.Title></Modal.Header>
        <Modal.Body><p>{t.delete_q}</p>{movementToDelete && <Alert variant="light">{movementToDelete.description || movementToDelete.reason} — <strong>{formatMoney(movementToDelete.amount, cur)}</strong></Alert>}</Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={() => setShowDelete(false)}>{t.cancel}</Button><Button variant="danger" onClick={deleteMovement} disabled={deleting}>{deleting ? t.deleting : t.confirm_delete}</Button></Modal.Footer>
      </Modal>
    </div>
  );
}