// src/pages/SuppliersPage.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { suppliersApi } from '../../api';
import { supabase } from '../../supabaseClient';
import { useLanguage } from '../../context/LanguageContext';
import { Table, Button, Card, Spinner, Badge, Form, Modal, Alert, Row, Col, InputGroup } from 'react-bootstrap';
import { FaTruck, FaMoneyBillWave, FaExclamationTriangle, FaPlus, FaEdit, FaTrash, FaSearch, FaTimes, FaHistory, FaEye, FaEyeSlash} from 'react-icons/fa';

const I18N = {
  fr: {
    dir: 'ltr', locale: 'fr-FR', currency: 'MRU',
    title: 'Gestion des fournisseurs', subtitle: 'Gérez vos fournisseurs, leurs coordonnées et vos dettes envers eux.',
    add: 'Nouveau fournisseur',
    stat_total: 'Total fournisseurs', records: (n) => `${n} fournisseur(s)`,
    stat_payable: 'Total à payer', stat_payable_sub: 'Montants dus aux fournisseurs',
    stat_with_debt: 'À payer', with_debt_sub: 'Soldes non nuls',
    search_ph: 'Rechercher par nom, société ou téléphone...',
    th_name: 'Nom / Société', th_contact: 'Contact', th_phone: 'Téléphone',
    th_email: 'Email', th_address: 'Adresse', th_balance: 'Solde à payer', th_paid: 'Montant payé', th_actions: 'Actions',
    loading: 'Chargement...', none: 'Aucun fournisseur trouvé.',
    edit: 'Modifier', delete: 'Supprimer', pay: 'Payer',
    modal_edit: 'Modifier le fournisseur', modal_new: 'Nouveau fournisseur',
    pay_title: 'Payer le fournisseur',
    pay_current: 'Solde actuel à payer',
    pay_amount: 'Montant payé',
    pay_amount_ph: 'Ex : 30000',
    pay_remaining: 'Reste à payer après ce paiement',
    pay_full: 'Payer tout le solde',
    pay_error_over: 'Le montant payé est supérieur au solde !',
    pay_error_zero: 'Entre un montant supérieur à 0.',
    pay_session_expired: 'Session expirée, reconnecte-toi.',
    history_title: 'Historique des paiements',
    history_date: 'Date', history_amount: 'Montant payé', history_after: 'Reste après',
    history_none: 'Aucun paiement pour ce fournisseur.',
    history_total_paid: 'Total payé',
    click_name_hint: 'Clique sur le nom pour voir l’historique',
    f_name: 'Nom du fournisseur / société', f_name_ph: 'Ex : Société Import SARL',
    f_contact: 'Personne de contact', f_contact_ph: 'Ex : Ahmed Ould Mohamed',
    f_phone: 'Téléphone', f_phone_ph: 'Ex : 222 XX XX XX XX',
    f_email: 'Email', f_email_ph: 'Ex : contact@societe.com',
    f_address: 'Adresse', f_address_ph: 'Adresse complète...',
    f_balance: 'Solde initial à payer', f_balance_hint: 'Montant que vous devez à ce fournisseur (0 si aucun).',
    cancel: 'Annuler', save: 'Enregistrer', saving: 'Enregistrement...',
    delete_title: 'Supprimer ce fournisseur ?', delete_warn: 'Cette action est irréversible.',
    delete_confirm: 'Oui, supprimer', deleting: 'Suppression...',
    err_load: 'Impossible de charger les fournisseurs.', err_save: "Erreur lors de l'enregistrement.",
    err_delete: 'Erreur lors de la suppression.', close: 'Fermer', retry: 'Réessayer',
    reset: 'Réinitialiser', no_debt: 'Aucune dette',
    no_perm_add: 'Vous n’avez pas le droit d’ajouter un fournisseur.',
    no_perm_edit: 'Vous n’avez pas le droit de modifier un fournisseur.',
    no_perm_delete: 'Seul l’admin peut supprimer un fournisseur.',
  },
  ar: {
    dir: 'rtl', locale: 'ar-u-nu-latn', currency: 'أوقية',
    title: 'إدارة الموردين', subtitle: 'أدر مورديك، بياناتهم، والمبالغ المستحقة لهم.',
    add: 'مورد جديد',
    stat_total: 'إجمالي الموردين', records: (n) => `${n} مورد`,
    stat_payable: 'إجمالي المستحق', stat_payable_sub: 'مبالغ مستحقة للموردين',
    stat_with_debt: 'مستحقون للدفع', with_debt_sub: 'أرصدة غير صفرية',
    search_ph: 'ابحث بالاسم، الشركة أو الهاتف...',
    th_name: 'الاسم / الشركة', th_contact: 'جهة الاتصال', th_phone: 'الهاتف',
    th_email: 'البريد الإلكتروني', th_address: 'العنوان', th_balance: 'الرصيد المستحق', th_paid: 'المبلغ المدفوع', th_actions: 'إجراءات',
    loading: 'جارٍ التحميل...', none: 'لا يوجد موردون.',
    edit: 'تعديل', delete: 'حذف', pay: 'دفع',
    modal_edit: 'تعديل بيانات المورد', modal_new: 'مورد جديد',
    pay_title: 'دفع للمورد',
    pay_current: 'الرصيد الحالي المستحق',
    pay_amount: 'المبلغ المدفوع',
    pay_amount_ph: 'مثال: 30000',
    pay_remaining: 'الباقي بعد هذا الدفع',
    pay_full: 'دفع كامل المبلغ',
    pay_error_over: 'المبلغ المدفوع أكبر من الرصيد !',
    pay_error_zero: 'أدخل مبلغ أكبر من 0.',
    pay_session_expired: 'انتهت الجلسة، أعد تسجيل الدخول.',
    history_title: 'سجل المدفوعات',
    history_date: 'التاريخ', history_amount: 'المبلغ المدفوع', history_after: 'الباقي بعد الدفع',
    history_none: 'لا توجد مدفوعات لهذا المورد.',
    history_total_paid: 'إجمالي المدفوع',
    click_name_hint: 'اضغط على الاسم لعرض السجل',
    f_name: 'اسم المورد / الشركة', f_name_ph: 'مثال: شركة الاستيراد ذ.م.م',
    f_contact: 'الشخص المسؤول', f_contact_ph: 'مثال: أحمد ولد محمد',
    f_phone: 'الهاتف', f_phone_ph: 'مثال: 222 XX XX XX XX',
    f_email: 'البريد الإلكتروني', f_email_ph: 'مثال: contact@societe.com',
    f_address: 'العنوان', f_address_ph: 'العنوان الكامل...',
    f_balance: 'الرصيد الافتتاحي المستحق', f_balance_hint: 'المبلغ الذي تدين به لهذا المورد (0 إن لم يكن).',
    cancel: 'إلغاء', save: 'حفظ', saving: 'جارٍ الحفظ...',
    delete_title: 'حذف هذا المورد؟', delete_warn: 'لا يمكن التراجع عن هذا الإجراء.',
    delete_confirm: 'نعم، احذف', deleting: 'جارٍ الحذف...',
    err_load: 'تعذّر تحميل الموردين.', err_save: 'حدث خطأ أثناء الحفظ.',
    err_delete: 'حدث خطأ أثناء الحذف.', close: 'إغلاق', retry: 'إعادة المحاولة',
    reset: 'إعادة تعيين', no_debt: 'لا توجد مستحقات',
    no_perm_add: 'ليس لديك صلاحية إضافة مورد.',
    no_perm_edit: 'ليس لديك صلاحية تعديل مورد.',
    no_perm_delete: 'المسؤول فقط يمكنه حذف مورد.',
  },
};

const formatMoney = (value) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value) || 0);
const formatDateTime = (value, locale) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
};
const emptyForm = () => ({ name: '', contact: '', phone: '', email: '', address: '', balance: 0 });
const normalizeRole = (r) => String(r || '').trim().toLowerCase();
const isAdminRole = (r) => { const v = normalizeRole(r); return v === 'admin' || v === 'administrateur' || v === 'administrator'; };
const isJwtExpired = (err) => err?.code === 'PGRST303' || err?.status === 401 || String(err?.message || '').includes('JWT expired') || String(err?.message || '').includes('JWT');

const SuppliersPage = ({ user: userProp }) => {
  const { lang } = useLanguage();
  const t = I18N[lang];
// ✅ Cacher / Afficher les chiffres - même clé que Produits / Achats / Ventes / Dépenses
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

  const [loggedUser, setLoggedUser] = useState(userProp || null);
  const [userLoading, setUserLoading] = useState(!userProp?.role);

  useEffect(() => {
    if (userProp?.role) { setLoggedUser(userProp); setUserLoading(false); return; }
    let alive = true;
    const load = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) { if (alive) setUserLoading(false); return; }
        let role = normalizeRole(session.user.user_metadata?.role);
        let name = session.user.user_metadata?.name || session.user.email;
        try {
          const { data: profile } = await supabase.from('profiles').select('role, status, name').eq('id', session.user.id).maybeSingle();
          if (profile?.role) role = normalizeRole(profile.role);
          if (profile?.name) name = profile.name;
        } catch (e) { console.log('profiles non lisible', e); }
        if (!role && session.user.email === 'meddelile@gmail.com') role = 'admin';
        if (!role && session.user.email === 'sidati@gmail.com') role = 'manager';
        if (!alive) return;
        setLoggedUser({ id: session.user.id, email: session.user.email, name, role: role || 'cashier', status: 'active' });
      } catch (e) { console.log(e); }
      if (alive) setUserLoading(false);
    };
    load();
    return () => { alive = false; };
  }, [userProp]);

  const userRole = normalizeRole(loggedUser?.role);
  const isAdmin = isAdminRole(userRole);
  const canAdd = isAdmin || userRole === 'manager' || userRole === 'stock';
  const canEdit = isAdmin || userRole === 'manager' || userRole === 'stock';
  const canDelete = isAdmin;
  const canPay = canEdit;

  const [suppliers, setSuppliers] = useState([]);
  const [payments, setPayments] = useState([]); // tous les paiements
  const [loading, setLoading] = useState(true);
  const [errorKey, setErrorKey] = useState('');
  const [formErrorKey, setFormErrorKey] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historySupplier, setHistorySupplier] = useState(null);
  const [currentSupplier, setCurrentSupplier] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [payAmount, setPayAmount] = useState('');
  const [payError, setPayError] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const handleSessionExpired = useCallback(async () => {
    alert(t.pay_session_expired);
    try { await supabase.auth.signOut(); } catch (e) { console.log(e); }
    localStorage.clear(); sessionStorage.clear();
    window.location.href = '/login';
  }, [t]);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true); setErrorKey('');
    try {
      const res = await suppliersApi.getAll();
      const data = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : res?.data?.data || [];
      setSuppliers(data);
      // Charge l'historique des paiements
      try {
        const { data: pays, error } = await supabase.from('supplier_payments').select('*').order('created_at', { ascending: false });
        if (!error && pays) setPayments(pays);
      } catch (e) { console.log('payments non lisible', e); }
    } catch (err) {
      console.error('Erreur chargement fournisseurs:', err);
      if (isJwtExpired(err)) { handleSessionExpired(); return; }
      setErrorKey('err_load');
    } finally { setLoading(false); }
  }, [handleSessionExpired]);

  useEffect(() => { fetchSuppliers(); }, [fetchSuppliers]);

  const closeModals = useCallback(() => { setShowForm(false); setShowDeleteModal(false); setShowPayModal(false); setShowHistoryModal(false); setFormErrorKey(''); setPayError(''); setPayAmount(''); }, []);

  useEffect(() => {
    if (!showForm && !showDeleteModal && !showPayModal && !showHistoryModal) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeModals(); };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; };
  }, [showForm, showDeleteModal, showPayModal, showHistoryModal, closeModals]);

  // Total payé par fournisseur
  const paidBySupplier = useMemo(() => {
    const map = {};
    payments.forEach((p) => {
      const sid = String(p.supplier_id);
      map[sid] = (map[sid] || 0) + (Number(p.amount) || 0);
    });
    return map;
  }, [payments]);

  // Clique sur le nom -> ouvre historique
  const handleOpenHistory = (supplier) => {
    setHistorySupplier(supplier);
    setShowHistoryModal(true);
  };

  const historyForSupplier = useMemo(() => {
    if (!historySupplier) return [];
    return payments.filter((p) => String(p.supplier_id) === String(historySupplier.id)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [payments, historySupplier]);

  const handleOpenCreate = () => {
    if (!canAdd) { setFormErrorKey('no_perm_add'); return; }
    setCurrentSupplier(null); setFormData(emptyForm()); setFormErrorKey(''); setShowForm(true);
  };
  const handleOpenEdit = (supplier) => {
    if (!canEdit) { alert(t.no_perm_edit); return; }
    setCurrentSupplier(supplier);
    setFormData({ name: supplier.name || '', contact: supplier.contact || '', phone: supplier.phone || '', email: supplier.email || '', address: supplier.address || '', balance: supplier.balance || 0 });
    setFormErrorKey(''); setShowForm(true);
  };
  const handleDeleteClick = (supplier) => {
    if (!canDelete) { alert(t.no_perm_delete); return; }
    setCurrentSupplier(supplier); setFormErrorKey(''); setShowDeleteModal(true);
  };

  const handleOpenPay = (supplier) => {
    if (!canPay) { alert(t.no_perm_edit); return; }
    setCurrentSupplier(supplier);
    setPayAmount('');
    setPayError('');
    setShowPayModal(true);
  };

  const handlePayAll = () => {
    if (currentSupplier) setPayAmount(String(Number(currentSupplier.balance) || 0));
  };

  const remainingAfterPay = currentSupplier ? (Number(currentSupplier.balance) || 0) - (parseFloat(payAmount) || 0) : 0;

  const handlePayConfirm = async () => {
    const paid = parseFloat(payAmount) || 0;
    const currentBalance = Number(currentSupplier?.balance) || 0;

    if (paid <= 0) { setPayError(t.pay_error_zero); return; }
    if (paid > currentBalance) { setPayError(t.pay_error_over); return; }

    setSaving(true); setPayError('');
    try {
      const newBalance = currentBalance - paid;

      const payload = {
        name: currentSupplier.name,
        contact: currentSupplier.contact,
        phone: currentSupplier.phone,
        email: currentSupplier.email,
        address: currentSupplier.address,
        balance: newBalance,
      };

      await suppliersApi.update(currentSupplier.id, payload);

      // Enregistre le paiement dans l'historique avec la date
      try {
        await supabase.from('supplier_payments').insert([{
          supplier_id: currentSupplier.id,
          amount: paid,
          balance_after: newBalance,
        }]);
      } catch (e) { console.log('insert payment history failed', e); }

      closeModals();
      fetchSuppliers();
    } catch (err) {
      console.error('ERREUR PAY:', err);
      if (isJwtExpired(err)) { handleSessionExpired(); return; }
      setPayError(t.err_save);
    } finally { setSaving(false); }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (currentSupplier && !canEdit) { setFormErrorKey('no_perm_edit'); return; }
    if (!currentSupplier && !canAdd) { setFormErrorKey('no_perm_add'); return; }
    setSaving(true); setFormErrorKey('');
    try {
      const payload = {
        name: formData.name,
        contact: formData.contact,
        phone: formData.phone,
        email: formData.email,
        address: formData.address,
        balance: parseFloat(formData.balance) || 0,
      };
      if (currentSupplier) await suppliersApi.update(currentSupplier.id, payload);
      else await suppliersApi.create(payload);
      closeModals(); fetchSuppliers();
    } catch (err) {
      console.error(err);
      if (isJwtExpired(err)) { handleSessionExpired(); return; }
      setFormErrorKey('err_save');
    } finally { setSaving(false); }
  };

  const handleDeleteConfirm = async () => {
    if (!canDelete) { setFormErrorKey('no_perm_delete'); return; }
    if (!currentSupplier) return;
    setSaving(true); setFormErrorKey('');
    try { await suppliersApi.delete(currentSupplier.id); closeModals(); fetchSuppliers(); }
    catch (err) {
      console.error(err);
      if (isJwtExpired(err)) { handleSessionExpired(); return; }
      setFormErrorKey('err_delete');
    } finally { setSaving(false); }
  };

  const filteredSuppliers = useMemo(() => {
    const needle = search.toLowerCase();
    return suppliers.filter((s) => {
      if (!search) return true;
      return ((s.name || '').toLowerCase().includes(needle) || (s.company || '').toLowerCase().includes(needle) || (s.contact || '').toLowerCase().includes(needle) || (s.phone || '').includes(needle));
    }).sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }, [suppliers, search]);

  const stats = useMemo(() => {
    const total = suppliers.length;
    const totalPayable = suppliers.reduce((sum, s) => sum + (Number(s.balance) > 0 ? Number(s.balance) : 0), 0);
    const withDebt = suppliers.filter((s) => Number(s.balance) > 0).length;
    return { total, totalPayable, withDebt };
  }, [suppliers]);

  const hasFilters = Boolean(search);

  if (userLoading) {
    return (<div className="container-fluid py-4 text-center"><Spinner animation="border" variant="primary" /><p className="mt-3">Vérification des permissions...</p></div>);
  }

  return (
    <div className="container-fluid py-4 suppliers-compact" dir={t.dir} lang={lang}>
     {/* BOUTON CACHER / AFFICHER */}

<Row className="mb-4">
  <Col xs={4} md={4}>
    <Card className="bg-primary text-white shadow-sm">
      <Card.Body className="d-flex justify-content-between align-items-center">
        <div>
          <h6 className="mb-0">{t.stat_total}</h6>
          <h2 className="mb-0">{mask(stats.total)}</h2>
          <small className="d-block" style={{ fontSize: '0.65rem', opacity: 0.9 }}>{showStats ? t.records(stats.total) : ''}</small>
        </div>
        <FaTruck size={32} />
      </Card.Body>
    </Card>
  </Col>
  <Col xs={4} md={4}>
    <Card className="bg-warning text-dark shadow-sm">
      <Card.Body className="d-flex justify-content-between align-items-center">
        <div>
          <h6 className="mb-0">{t.stat_payable}</h6>
          <h2 className="mb-0">{showStats ? <>{formatMoney(stats.totalPayable)} <small>{t.currency}</small></> : '••••'}</h2>
          <small className="d-block" style={{ fontSize: '0.65rem' }}>{t.stat_payable_sub}</small>
        </div>
        <FaMoneyBillWave size={32} />
      </Card.Body>
    </Card>
  </Col>
  <Col xs={4} md={4}>
    <Card className="bg-info text-white shadow-sm">
      <Card.Body className="d-flex justify-content-between align-items-center">
        <div>
          <h6 className="mb-0">{t.stat_with_debt}</h6>
          <h2 className="mb-0">{mask(stats.withDebt)}</h2>
          <small className="d-block" style={{ fontSize: '0.65rem', opacity: 0.9 }}>{t.with_debt_sub}</small>
        </div>
        <FaExclamationTriangle size={32} />
      </Card.Body>
    </Card>
  </Col>
</Row>

      <Card className="shadow-sm">
        <Card.Header className="bg-primary text-white">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <h3 className="mb-0 d-flex align-items-center"><FaTruck className="me-2" />{t.title}</h3>
             <Button
    variant={showStats ? 'outline-secondary' : 'primary'}
    size="sm"
    onClick={toggleStats}
    title={showStats ? t.hide_stats : t.show_stats}
  >
    {showStats ? <FaEyeSlash className="me-1" /> : <FaEye className="me-1" />}
    {showStats ? t.hide_stats : t.show_stats}
  </Button>
            {canAdd && (<Button variant="success" onClick={handleOpenCreate}><FaPlus className="me-1" /> {t.add}</Button>)}
          </div>
        </Card.Header>

        <Card.Body>
          {errorKey && (<Alert variant="danger" className="mb-3"><FaExclamationTriangle className="me-2" />{t[errorKey]}<Button variant="outline-danger" size="sm" className="ms-2" onClick={fetchSuppliers}>{t.retry}</Button></Alert>)}

          <Row className="mb-3">
            <Col md={9}><Form.Group><Form.Label className="fw-bold"><FaSearch className="me-2" />Recherche</Form.Label><InputGroup><Form.Control type="search" placeholder={t.search_ph} value={search} onChange={(e) => setSearch(e.target.value)} />{search && (<Button variant="outline-secondary" onClick={() => setSearch('')}><FaTimes /></Button>)}</InputGroup></Form.Group></Col>
            <Col md={3} className="d-flex align-items-end">{hasFilters && (<Button variant="outline-secondary" className="w-100" onClick={() => setSearch('')}><FaTimes className="me-1" /> {t.reset}</Button>)}</Col>
          </Row>

          <div className="text-muted small mb-2">{t.records(filteredSuppliers.length)} - {t.click_name_hint}</div>

          <div className="table-responsive">
            <Table striped bordered hover className="mb-0">
              <thead className="table-dark"><tr><th>{t.th_name}</th><th>{t.th_phone}</th><th>{t.th_address}</th><th className="text-end">{t.th_balance}</th><th className="text-end">{t.th_paid}</th>{(canEdit || canDelete) && <th className="text-center">{t.th_actions}</th>}</tr></thead>
              <tbody>
                {loading ? (<tr><td colSpan="8" className="text-center py-5"><Spinner animation="border" variant="primary" /><p className="mt-2">{t.loading}</p></td></tr>)
                : filteredSuppliers.length === 0 ? (<tr><td colSpan="8" className="text-center py-5 text-muted"><FaTruck className="mb-3" size={40} /><h5>{t.none}</h5>{canAdd && (<Button variant="primary" onClick={handleOpenCreate} className="mt-2"><FaPlus className="me-2" />{t.add}</Button>)}</td></tr>)
                : filteredSuppliers.map((s) => {
                  const totalPaid = paidBySupplier[String(s.id)] || 0;
                  const displayName = s.name || s.company || s.contact || '—';
                  return (
                  <tr key={s.id}>
                    <td className="fw-bold">
                      <Button variant="link" className="p-0 fw-bold text-decoration-underline text-primary" style={{ fontSize: 'inherit' }} onClick={() => handleOpenHistory(s)} title={t.click_name_hint}>
                        {displayName} <FaHistory size={12} className="ms-1" />
                      </Button>
                    </td>
                   
                    <td dir="ltr" style={{ textAlign: t.dir === 'rtl' ? 'right' : 'left' }}>{s.phone || '—'}</td>
                  
                    <td style={{ maxWidth: 220, overflowWrap: 'anywhere' }}>{s.address || '—'}</td>
                    <td className="text-end"><Badge bg={Number(s.balance) > 0 ? 'danger' : 'success'}>{Number(s.balance) > 0 ? (<bdi>{formatMoney(s.balance)} {t.currency}</bdi>) : (t.no_debt)}</Badge></td>
                    <td className="text-end"><Badge bg={totalPaid > 0 ? 'success' : 'secondary'}><bdi>{formatMoney(totalPaid)} {t.currency}</bdi></Badge></td>
                    {(canEdit || canDelete) && (<td className="text-center"><div className="d-flex gap-1 justify-content-center">
                      {canPay && Number(s.balance) > 0 && (<Button variant="success" size="sm" onClick={() => handleOpenPay(s)} title={t.pay}><FaMoneyBillWave /> {t.pay}</Button>)}
                      {canEdit && (<Button variant="outline-primary" size="sm" onClick={() => handleOpenEdit(s)} title={t.edit}><FaEdit /></Button>)}
                      {canDelete && (<Button variant="outline-danger" size="sm" onClick={() => handleDeleteClick(s)} title={t.delete}><FaTrash /></Button>)}
                    </div></td>)}
                  </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      {/* MODAL HISTORIQUE - Click sur le nom */}
      <Modal show={showHistoryModal} onHide={closeModals} size="lg">
        <Modal.Header closeButton><Modal.Title><FaHistory className="me-2 text-primary" />{t.history_title} - {historySupplier?.name || historySupplier?.contact || ''}</Modal.Title></Modal.Header>
        <Modal.Body>
          <Alert variant="info" className="d-flex justify-content-between">
            <span>{t.history_total_paid} :</span>
            <strong><bdi>{formatMoney(paidBySupplier[String(historySupplier?.id)] || 0)} {t.currency}</bdi></strong>
          </Alert>
          <Alert variant="warning" className="d-flex justify-content-between mb-3">
            <span>{t.th_balance} :</span>
            <strong><bdi>{formatMoney(historySupplier?.balance)} {t.currency}</bdi></strong>
          </Alert>
          {historyForSupplier.length === 0 ? (
            <div className="text-center text-muted py-4">{t.history_none}</div>
          ) : (
            <div className="table-responsive">
              <Table striped bordered hover className="mb-0">
                <thead className="table-dark"><tr><th>{t.history_date}</th><th className="text-end">{t.history_amount}</th><th className="text-end">{t.history_after}</th></tr></thead>
                <tbody>
                  {historyForSupplier.map((p) => (
                    <tr key={p.id}>
                      <td><bdi>{formatDateTime(p.created_at, t.locale)}</bdi></td>
                      <td className="text-end fw-bold text-success"><bdi>+ {formatMoney(p.amount)} {t.currency}</bdi></td>
                      <td className="text-end fw-bold"><bdi>{formatMoney(p.balance_after)} {t.currency}</bdi></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={closeModals}>{t.close}</Button></Modal.Footer>
      </Modal>

      {/* MODAL PAYER */}
      <Modal show={showPayModal} onHide={closeModals}>
        <Modal.Header closeButton><Modal.Title><FaMoneyBillWave className="me-2 text-success" />{t.pay_title} - {currentSupplier?.name || currentSupplier?.contact || ''}</Modal.Title></Modal.Header>
        <Modal.Body>
          {payError && <Alert variant="danger">{payError}</Alert>}
          <Alert variant="info" className="d-flex justify-content-between">
            <span>{t.pay_current} :</span>
            <strong><bdi>{formatMoney(currentSupplier?.balance)} {t.currency}</bdi></strong>
          </Alert>
          <Form.Group className="mb-3">
            <Form.Label className="fw-bold">{t.pay_amount}</Form.Label>
            <Form.Control type="number" min="0" step="0.01" autoFocus placeholder={t.pay_amount_ph} value={payAmount} onChange={(e) => { setPayAmount(e.target.value); setPayError(''); }} dir="ltr" style={{ textAlign: t.dir === 'rtl' ? 'right' : 'left' }} />
          </Form.Group>
          <Button variant="outline-success" size="sm" className="w-100 mb-3" onClick={handlePayAll}>{t.pay_full} ({formatMoney(currentSupplier?.balance)} {t.currency})</Button>
          {payAmount && (
            <Alert variant={remainingAfterPay >= 0 ? 'success' : 'danger'} className="d-flex justify-content-between mb-0">
              <span>{t.pay_remaining} :</span>
              <strong><bdi>{formatMoney(remainingAfterPay)} {t.currency}</bdi></strong>
            </Alert>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={closeModals} disabled={saving}>{t.cancel}</Button>
          <Button variant="success" onClick={handlePayConfirm} disabled={saving || !payAmount}>
            {saving ? <Spinner size="sm" className="me-2" /> : <FaMoneyBillWave className="me-2" />}
            {t.pay} {payAmount ? `${formatMoney(payAmount)} ${t.currency}` : ''}
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showForm} onHide={closeModals}>
        <Modal.Header closeButton><Modal.Title><FaTruck className="me-2" />{currentSupplier ? t.modal_edit : t.modal_new}</Modal.Title></Modal.Header>
        <Modal.Body>
          {formErrorKey && <Alert variant="danger">{t[formErrorKey]}</Alert>}
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3"><Form.Label className="fw-bold">{t.f_name}</Form.Label><Form.Control type="text" placeholder={t.f_name_ph} required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} /></Form.Group>
            <Row>
             
              <Col md={6}><Form.Group className="mb-3"><Form.Label className="fw-bold">{t.f_phone}</Form.Label><Form.Control type="text" placeholder={t.f_phone_ph} value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} dir="ltr" style={{ textAlign: t.dir === 'rtl' ? 'right' : 'left' }} /></Form.Group></Col>
            </Row>
           
            <Form.Group className="mb-3"><Form.Label className="fw-bold">{t.f_address}</Form.Label><Form.Control as="textarea" rows={2} placeholder={t.f_address_ph} value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} /></Form.Group>
            <Form.Group className="mb-3"><Form.Label className="fw-bold">{t.f_balance}</Form.Label><Form.Control type="number" min="0" step="0.01" value={formData.balance} onChange={(e) => setFormData({ ...formData, balance: e.target.value })} dir="ltr" style={{ textAlign: t.dir === 'rtl' ? 'right' : 'left' }} /><Form.Text className="text-muted">{t.f_balance_hint}</Form.Text></Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={closeModals} disabled={saving}>{t.cancel}</Button><Button variant="primary" onClick={handleSubmit} disabled={saving}>{saving ? <Spinner size="sm" className="me-2" /> : <FaTruck className="me-2" />}{t.save}</Button></Modal.Footer>
      </Modal>

      {canDelete && (
        <Modal show={showDeleteModal} onHide={closeModals}>
          <Modal.Header closeButton><Modal.Title><FaTrash className="me-2 text-danger" />{t.delete_title}</Modal.Title></Modal.Header>
          <Modal.Body><p>{t.delete_warn}</p>{currentSupplier && (<Alert variant="warning"><strong>{currentSupplier.name}</strong></Alert>)}{formErrorKey && <Alert variant="danger">{t[formErrorKey]}</Alert>}</Modal.Body>
          <Modal.Footer><Button variant="secondary" onClick={closeModals} disabled={saving}>{t.cancel}</Button><Button variant="danger" onClick={handleDeleteConfirm} disabled={saving}>{saving ? <Spinner size="sm" className="me-2" /> : <FaTrash className="me-2" />}{t.delete_confirm}</Button></Modal.Footer>
        </Modal>
      )}

      <style>{`
        .suppliers-compact .card.bg-primary h6, .suppliers-compact .card.bg-warning h6, .suppliers-compact .card.bg-info h6 { font-size: 0.75rem !important; }
        .suppliers-compact .card.bg-primary h2, .suppliers-compact .card.bg-warning h2, .suppliers-compact .card.bg-info h2 { font-size: 1.25rem !important; }
        .suppliers-compact .card-header h3 { font-size: 1.1rem !important; }
        .suppliers-compact .form-label { font-size: 0.8rem !important; margin-bottom: 0.25rem !important; }
        .suppliers-compact .table th, .suppliers-compact .table td { font-size: 0.85rem !important; padding: 0.5rem 0.75rem !important; }
        .suppliers-compact .btn { font-size: 0.85rem !important; }
        .suppliers-compact .badge { font-size: 0.75rem !important; }
      `}</style>
    </div>
  );
};

export default SuppliersPage;