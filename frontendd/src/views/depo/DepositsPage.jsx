// src/pages/DepositsPage.jsx
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Table, Button, Card, Spinner, Badge, Form, Modal, Alert, Row, Col, InputGroup } from 'react-bootstrap';
import { supabase } from '../../supabaseClient';
import { useLanguage } from '../../context/LanguageContext';

const I18N = {
  fr: {
    dir: 'ltr', currency: 'UM',
    title: 'Depots / Wadiaa', subtitle: 'Marchandises et montants laisses au magasin.',
    add: 'Nouvelle wadiaa', refresh: 'Actualiser',
    stat_total: 'Total wadiaa', stat_active: 'En cours', stat_returned: 'Retournee', stat_amount: 'Montant total',
    search: 'Recherche', search_ph: 'Nom, telephone, produit...',
    status: 'Statut', all_status: 'Tous', active: 'En cours', returned: 'Retournee', cancelled: 'Annulee',
    customer: 'Client', phone: 'Telephone', product: 'Produit / Objet', qty: 'Quantite',
    amount: 'Montant depose', taken: 'Montant pris', remaining: 'Reste',
    deposit_date: 'Date depot', return_date: 'Date retour',
    notes: 'Remarques', actions: 'Actions',
    modal_new: 'Nouvelle wadiaa', modal_edit: 'Modifier la wadiaa',
    save: 'Enregistrer', cancel: 'Annuler', edit: 'Modifier', delete: 'Supprimer', return: 'Retourner',
    take: 'Prendre', take_title: 'Prendre une somme',
    take_current: 'Montant restant dans la wadiaa',
    take_amount: 'Montant a prendre',
    take_amount_ph: 'Ex : 10000',
    take_remaining: 'Reste apres cette prise',
    take_all: 'Prendre tout le reste',
    take_error_over: 'Le montant est superieur au reste !',
    take_error_zero: 'Entre un montant superieur a 0.',
    history_title: 'Historique des prises',
    history_date: 'Date', history_amount: 'Montant pris', history_after: 'Reste apres',
    history_none: 'Aucune prise pour cette wadiaa.',
    history_total_taken: 'Total pris',
    click_name_hint: 'Clique sur le nom pour voir l historique',
    delete_title: 'Supprimer cette wadiaa ?', delete_confirm: 'Supprimer',
    empty: 'Aucune wadiaa trouvee.', loading: 'Chargement...',
    ok_save: 'Wadiaa enregistree.', ok_delete: 'Wadiaa supprimee.', ok_return: 'Wadiaa retournee.', ok_take: 'Prise enregistree.',
    no_perm: 'Vous n avez pas le droit.',
  },
  ar: {
    dir: 'rtl', currency: 'أوقية',
    title: 'الوديعة', subtitle: 'البضاعة والمبالغ الموضوعة عند المحل.',
    add: 'وديعة جديدة', refresh: 'تحديث',
    stat_total: 'إجمالي الودائع', stat_active: 'عند المحل', stat_returned: 'تم إرجاعها', stat_amount: 'إجمالي المبالغ',
    search: 'بحث', search_ph: 'الاسم، الهاتف، المنتج...',
    status: 'الحالة', all_status: 'الكل', active: 'عند المحل', returned: 'تم إرجاعها', cancelled: 'ملغاة',
    customer: 'الزبون', phone: 'الهاتف', product: 'المنتج / الشيء', qty: 'الكمية',
    amount: 'المبلغ المودع', taken: 'المبلغ المأخوذ', remaining: 'الباقي',
    deposit_date: 'تاريخ الوضع', return_date: 'تاريخ الإرجاع',
    notes: 'ملاحظات', actions: 'إجراءات',
    modal_new: 'وديعة جديدة', modal_edit: 'تعديل الوديعة',
    save: 'حفظ', cancel: 'إلغاء', edit: 'تعديل', delete: 'حذف', return: 'إرجاع',
    take: 'سحب', take_title: 'سحب مبلغ',
    take_current: 'المبلغ المتبقي في الوديعة',
    take_amount: 'المبلغ المراد سحبه',
    take_amount_ph: 'مثال: 10000',
    take_remaining: 'الباقي بعد هذا السحب',
    take_all: 'سحب كل الباقي',
    take_error_over: 'المبلغ أكبر من الباقي !',
    take_error_zero: 'أدخل مبلغ أكبر من 0.',
    history_title: 'سجل السحوبات',
    history_date: 'التاريخ', history_amount: 'المبلغ المسحوب', history_after: 'الباقي بعد السحب',
    history_none: 'لا توجد سحوبات لهذه الوديعة.',
    history_total_taken: 'إجمالي المسحوب',
    click_name_hint: 'اضغط على الاسم لعرض السجل',
    delete_title: 'حذف هذه الوديعة؟', delete_confirm: 'حذف',
    empty: 'لا توجد ودائع.', loading: 'جارٍ التحميل...',
    ok_save: 'تم حفظ الوديعة.', ok_delete: 'تم حذف الوديعة.', ok_return: 'تم إرجاع الوديعة.', ok_take: 'تم تسجيل السحب.',
    no_perm: 'ليس لديك صلاحية.',
  },
};

const emptyForm = () => ({
  customer_name: '', phone: '', product_name: '', quantity: 1,
  amount: '', deposit_date: new Date().toISOString().slice(0, 10),
  return_date: '', status: 'active', notes: '',
});

const money = (v) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(v) || 0);
const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
};

const DepositsPage = ({ user: userProp }) => {
  const { lang } = useLanguage();
  const t = I18N[lang] || I18N.fr;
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
const maskMoney = (value) => showStats ? `${money(value)} ${t.currency}` : '••••';
  const [rows, setRows] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showTakeModal, setShowTakeModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyDeposit, setHistoryDeposit] = useState(null);
  const [selected, setSelected] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [formData, setFormData] = useState(emptyForm());
  const [takeAmount, setTakeAmount] = useState('');
  const [takeError, setTakeError] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [currentUser, setCurrentUser] = useState(userProp || null);

  useEffect(() => {
    if (userProp) { setCurrentUser(userProp); return; }
    const loadUser = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const sessionUser = data?.session?.user;
        if (sessionUser) {
          const { data: profile } = await supabase.from('profiles').select('*').eq('id', sessionUser.id).single();
          setCurrentUser({ ...sessionUser, role: profile?.role || sessionUser.user_metadata?.role || 'admin' });
          return;
        }
      } catch {}
      try {
        const saved = JSON.parse(localStorage.getItem('user') || localStorage.getItem('gestistock_user') || 'null');
        if (saved) setCurrentUser(saved);
      } catch {}
    };
    loadUser();
  }, [userProp]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('deposits').select('*').order('created_at', { ascending: false });
    if (!error) setRows(data || []);
    try {
      const { data: w, error: wErr } = await supabase.from('deposit_withdrawals').select('*').order('created_at', { ascending: false });
      if (!wErr && w) setWithdrawals(w);
    } catch (e) { console.log('withdrawals non lisible', e); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const takenByDeposit = useMemo(() => {
    const map = {};
    withdrawals.forEach((w) => {
      const did = String(w.deposit_id);
      map[did] = (map[did] || 0) + (Number(w.amount) || 0);
    });
    return map;
  }, [withdrawals]);

  const remainingFor = (r) => (Number(r.amount) || 0) - (takenByDeposit[String(r.id)] || 0);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return rows.filter((r) => {
      const okStatus = filterStatus === 'all' || r.status === filterStatus;
      const okSearch = !q || String(r.customer_name || '').toLowerCase().includes(q) || String(r.phone || '').includes(q) || String(r.product_name || '').toLowerCase().includes(q);
      return okStatus && okSearch;
    });
  }, [rows, search, filterStatus]);

  const stats = useMemo(() => ({
    total: rows.length,
    active: rows.filter((r) => r.status === 'active').length,
    returned: rows.filter((r) => r.status === 'returned').length,
    amount: rows.filter((r) => r.status === 'active').reduce((s, r) => s + remainingFor(r), 0),
  }), [rows, takenByDeposit]);

  const openCreate = () => { setSelected(null); setFormData(emptyForm()); setShowForm(true); };

  const openEdit = (r) => {
    setSelected(r);
    setFormData({
      customer_name: r.customer_name || '',
      phone: r.phone || '',
      product_name: r.product_name || '',
      quantity: r.quantity ?? 1,
      amount: r.amount ?? '',
      deposit_date: r.deposit_date ? r.deposit_date.slice(0, 10) : '',
      return_date: r.return_date ? r.return_date.slice(0, 10) : '',
      status: r.status || 'active',
      notes: r.notes || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      customer_name: (formData.customer_name || '').trim(),
      phone: (formData.phone || '').trim() || null,
      product_name: (formData.product_name || '').trim(),
      quantity: Number(formData.quantity) || 1,
      amount: Number(formData.amount) || 0,
      deposit_date: formData.deposit_date || null,
      return_date: formData.return_date || null,
      status: formData.status || 'active',
      notes: (formData.notes || '').trim() || null,
    };
    let err;
    if (selected) { const res = await supabase.from('deposits').update(payload).eq('id', selected.id); err = res.error; }
    else { const res = await supabase.from('deposits').insert([payload]); err = res.error; }
    setSaving(false);
    if (err) { alert(err.message); return; }
    setShowForm(false); setMsg(t.ok_save); fetchData();
  };

  const handleReturn = async (r) => {
    const { error } = await supabase.from('deposits').update({ status: 'returned', return_date: new Date().toISOString().slice(0, 10) }).eq('id', r.id);
    if (!error) { setMsg(t.ok_return); fetchData(); }
  };

  const handleDelete = async () => {
    const { error } = await supabase.from('deposits').delete().eq('id', toDelete.id);
    if (!error) { setShowDelete(false); setMsg(t.ok_delete); fetchData(); }
    else alert(error.message);
  };

  const openTake = (r) => {
    setSelected(r);
    setTakeAmount('');
    setTakeError('');
    setShowTakeModal(true);
  };

  const handleTakeAll = () => {
    if (selected) setTakeAmount(String(remainingFor(selected)));
  };

  const remainingAfterTake = selected ? remainingFor(selected) - (parseFloat(takeAmount) || 0) : 0;

  const handleTakeConfirm = async () => {
    const take = parseFloat(takeAmount) || 0;
    const remain = selected ? remainingFor(selected) : 0;
    if (take <= 0) { setTakeError(t.take_error_zero); return; }
    if (take > remain) { setTakeError(t.take_error_over); return; }
    setSaving(true); setTakeError('');
    try {
      const newRemaining = remain - take;
      const { error } = await supabase.from('deposit_withdrawals').insert([{
        deposit_id: selected.id,
        amount: take,
        balance_after: newRemaining,
      }]);
      if (error) throw error;
      if (newRemaining <= 0) {
        await supabase.from('deposits').update({ status: 'returned', return_date: new Date().toISOString().slice(0, 10) }).eq('id', selected.id);
      }
      setShowTakeModal(false); setMsg(t.ok_take); fetchData();
    } catch (e) {
      console.error(e);
      setTakeError(e.message);
    } finally { setSaving(false); }
  };

  const openHistory = (r) => {
    setHistoryDeposit(r);
    setShowHistoryModal(true);
  };

  const historyForDeposit = useMemo(() => {
    if (!historyDeposit) return [];
    return withdrawals.filter((w) => String(w.deposit_id) === String(historyDeposit.id)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [withdrawals, historyDeposit]);

  const badge = (status) => status === 'active' ? 'warning' : status === 'returned' ? 'success' : 'danger';
  const closeModals = () => { setShowForm(false); setShowDelete(false); setShowTakeModal(false); setShowHistoryModal(false); setTakeError(''); setTakeAmount(''); };

  return (
    <div className="container-fluid py-4" dir={t.dir}>
    {/* BOUTON CACHER / AFFICHER */}

<Row className="mb-4">
  <Col xs={3}>
    <Card className="bg-primary text-white">
      <Card.Body>
        <h6 className="mb-0">{t.stat_total}</h6>
        <h2 className="mb-0">{mask(stats.total)}</h2>
      </Card.Body>
    </Card>
  </Col>
  <Col xs={3}>
    <Card className="bg-warning text-dark">
      <Card.Body>
        <h6 className="mb-0">{t.stat_active}</h6>
        <h2 className="mb-0">{mask(stats.active)}</h2>
      </Card.Body>
    </Card>
  </Col>
  <Col xs={3}>
    <Card className="bg-success text-white">
      <Card.Body>
        <h6 className="mb-0">{t.stat_returned}</h6>
        <h2 className="mb-0">{mask(stats.returned)}</h2>
      </Card.Body>
    </Card>
  </Col>
  <Col xs={3}>
    <Card className="bg-info text-white">
      <Card.Body>
        <h6 className="mb-0">{t.stat_amount}</h6>
        <h2 className="mb-0">{maskMoney(stats.amount)}</h2>
      </Card.Body>
    </Card>
  </Col>
</Row>
      <Card className="shadow-sm">
        <Card.Header className="bg-primary text-white d-flex justify-content-between align-items-center">
          <h3 className="mb-0">{t.title}</h3>
            <Button
    variant={showStats ? 'outline-secondary' : 'primary'}
    size="sm"
    onClick={toggleStats}
    title={showStats ? t.hide_stats : t.show_stats}
  >
    {showStats ? '🙈' : '👁️'} {showStats ? t.hide_stats : t.show_stats}
  </Button>
          <div className="d-flex gap-2">
            <Button variant="light" onClick={fetchData}>{t.refresh}</Button>
            <Button variant="success" onClick={openCreate}>+ {t.add}</Button>
          </div>
        </Card.Header>
        <Card.Body>
          <p className="text-muted">{t.subtitle}</p>
          {msg && <Alert variant="success" onClose={() => setMsg('')} dismissible>{msg}</Alert>}
          <Row className="mb-3">
            <Col md={6}>
              <InputGroup>
                <Form.Control placeholder={t.search_ph} value={search} onChange={(e) => setSearch(e.target.value)} />
                <Button variant="outline-secondary" onClick={() => setSearch('')}>x</Button>
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">{t.all_status}</option>
                <option value="active">{t.active}</option>
                <option value="returned">{t.returned}</option>
                <option value="cancelled">{t.cancelled}</option>
              </Form.Select>
            </Col>
          </Row>

          <div className="text-muted small mb-2">{t.click_name_hint}</div>

          <div className="table-responsive">
            <Table striped bordered hover>
              <thead className="table-dark">
                <tr>
                  <th>{t.customer}</th><th>{t.phone}</th><th>{t.product}</th>
                  <th className="text-center">{t.qty}</th><th className="text-end">{t.amount}</th><th className="text-end">{t.taken}</th><th className="text-end">{t.remaining}</th>
                  <th>{t.deposit_date}</th><th>{t.return_date}</th><th>{t.status}</th><th>{t.notes}</th>
                  <th className="text-center" style={{ minWidth: '260px' }}>{t.actions}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? <tr><td colSpan="12" className="text-center py-4"><Spinner /></td></tr>
                : filtered.length === 0 ? <tr><td colSpan="12" className="text-center py-4 text-muted">{t.empty}</td></tr>
                : filtered.map((r) => {
                  const taken = takenByDeposit[String(r.id)] || 0;
                  const remain = remainingFor(r);
                  return (
                  <tr key={r.id}>
                    <td className="fw-bold">
                      <Button variant="link" className="p-0 fw-bold text-decoration-underline text-primary" style={{ fontSize: 'inherit' }} onClick={() => openHistory(r)} title={t.click_name_hint}>
                        {r.customer_name}
                      </Button>
                    </td>
                    <td><bdi dir="ltr">{r.phone || '—'}</bdi></td>
                    <td>{r.product_name}</td>
                    <td className="text-center">{r.quantity}</td>
                    <td className="text-end fw-bold">{money(r.amount)} {t.currency}</td>
                    <td className="text-end"><Badge bg={taken > 0 ? 'success' : 'secondary'}>{money(taken)} {t.currency}</Badge></td>
                    <td className="text-end"><Badge bg={remain > 0 ? 'warning' : 'success'}>{money(remain)} {t.currency}</Badge></td>
                    <td>{r.deposit_date || '—'}</td>
                    <td>{r.return_date || '—'}</td>
                    <td><Badge bg={badge(r.status)}>{t[r.status] || r.status}</Badge></td>
                    <td>{r.notes || '—'}</td>
                    <td className="text-center">
                      <div className="d-flex gap-1 justify-content-center flex-wrap">
                        {r.status === 'active' && remain > 0 && (
                          <Button size="sm" variant="warning" onClick={() => openTake(r)}>{t.take}</Button>
                        )}
                        {r.status === 'active' && (
                          <Button size="sm" variant="success" onClick={() => handleReturn(r)}>{t.return}</Button>
                        )}
                        <Button size="sm" variant="primary" onClick={() => openEdit(r)}>{t.edit}</Button>
                        <Button size="sm" variant="danger" onClick={() => { setToDelete(r); setShowDelete(true); }}>{t.delete}</Button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      <Modal show={showTakeModal} onHide={closeModals}>
        <Modal.Header closeButton><Modal.Title>{t.take_title} - {selected?.customer_name}</Modal.Title></Modal.Header>
        <Modal.Body>
          {takeError && <Alert variant="danger">{takeError}</Alert>}
          <Alert variant="info" className="d-flex justify-content-between">
            <span>{t.take_current} :</span>
            <strong><bdi>{money(selected ? remainingFor(selected) : 0)} {t.currency}</bdi></strong>
          </Alert>
          <Form.Group className="mb-3">
            <Form.Label className="fw-bold">{t.take_amount}</Form.Label>
            <Form.Control type="number" min="0" step="0.01" autoFocus placeholder={t.take_amount_ph} value={takeAmount} onChange={(e) => { setTakeAmount(e.target.value); setTakeError(''); }} />
          </Form.Group>
          <Button variant="outline-warning" size="sm" className="w-100 mb-3" onClick={handleTakeAll}>{t.take_all} ({money(selected ? remainingFor(selected) : 0)} {t.currency})</Button>
          {takeAmount && (
            <Alert variant={remainingAfterTake >= 0 ? 'success' : 'danger'} className="d-flex justify-content-between mb-0">
              <span>{t.take_remaining} :</span>
              <strong><bdi>{money(remainingAfterTake)} {t.currency}</bdi></strong>
            </Alert>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={closeModals} disabled={saving}>{t.cancel}</Button>
          <Button variant="warning" onClick={handleTakeConfirm} disabled={saving || !takeAmount}>
            {saving ? '...' : `${t.take} ${takeAmount ? `${money(takeAmount)} ${t.currency}` : ''}`}
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showHistoryModal} onHide={closeModals} size="lg">
        <Modal.Header closeButton><Modal.Title>{t.history_title} - {historyDeposit?.customer_name}</Modal.Title></Modal.Header>
        <Modal.Body>
          <Alert variant="info" className="d-flex justify-content-between">
            <span>{t.history_total_taken} :</span>
            <strong><bdi>{money(takenByDeposit[String(historyDeposit?.id)] || 0)} {t.currency}</bdi></strong>
          </Alert>
          <Alert variant="warning" className="d-flex justify-content-between mb-3">
            <span>{t.remaining} :</span>
            <strong><bdi>{money(historyDeposit ? remainingFor(historyDeposit) : 0)} {t.currency}</bdi></strong>
          </Alert>
          {historyForDeposit.length === 0 ? (
            <div className="text-center text-muted py-4">{t.history_none}</div>
          ) : (
            <div className="table-responsive">
              <Table striped bordered hover className="mb-0">
                <thead className="table-dark"><tr><th>{t.history_date}</th><th className="text-end">{t.history_amount}</th><th className="text-end">{t.history_after}</th></tr></thead>
                <tbody>
                  {historyForDeposit.map((w) => (
                    <tr key={w.id}>
                      <td><bdi>{formatDateTime(w.created_at)}</bdi></td>
                      <td className="text-end fw-bold text-danger"><bdi>- {money(w.amount)} {t.currency}</bdi></td>
                      <td className="text-end fw-bold"><bdi>{money(w.balance_after)} {t.currency}</bdi></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={closeModals}>{t.cancel}</Button></Modal.Footer>
      </Modal>

      <Modal show={showForm} onHide={() => setShowForm(false)} size="lg">
        <Modal.Header closeButton><Modal.Title>{selected ? t.modal_edit : t.modal_new}</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Row>
              <Col md={6}><Form.Group className="mb-3"><Form.Label>{t.customer} *</Form.Label><Form.Control required value={formData.customer_name || ''} onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })} /></Form.Group></Col>
              <Col md={6}><Form.Group className="mb-3"><Form.Label>{t.phone}</Form.Label><Form.Control value={formData.phone || ''} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="48614463" /></Form.Group></Col>
            </Row>
            <Row>
              <Col md={8}><Form.Group className="mb-3"><Form.Label>{t.product} *</Form.Label><Form.Control required value={formData.product_name || ''} onChange={(e) => setFormData({ ...formData, product_name: e.target.value })} placeholder="Ex: Telephone A13, Or, etc." /></Form.Group></Col>
              <Col md={4}><Form.Group className="mb-3"><Form.Label>{t.qty}</Form.Label><Form.Control type="number" min="1" value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} /></Form.Group></Col>
            </Row>
            <Row>
              <Col md={4}><Form.Group className="mb-3"><Form.Label>{t.amount}</Form.Label><Form.Control type="number" min="0" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} /></Form.Group></Col>
              <Col md={4}><Form.Group className="mb-3"><Form.Label>{t.deposit_date}</Form.Label><Form.Control type="date" value={formData.deposit_date || ''} onChange={(e) => setFormData({ ...formData, deposit_date: e.target.value })} /></Form.Group></Col>
              <Col md={4}><Form.Group className="mb-3"><Form.Label>{t.status}</Form.Label><Form.Select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}><option value="active">{t.active}</option><option value="returned">{t.returned}</option><option value="cancelled">{t.cancelled}</option></Form.Select></Form.Group></Col>
            </Row>
            <Form.Group className="mb-3"><Form.Label>{t.notes}</Form.Label><Form.Control as="textarea" rows={2} value={formData.notes || ''} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} /></Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowForm(false)}>{t.cancel}</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={saving}>{saving ? '...' : t.save}</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showDelete} onHide={() => setShowDelete(false)}>
        <Modal.Header closeButton><Modal.Title>{t.delete_title}</Modal.Title></Modal.Header>
        <Modal.Body>{toDelete?.customer_name} - {toDelete?.product_name}</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDelete(false)}>{t.cancel}</Button>
          <Button variant="danger" onClick={handleDelete}>{t.delete_confirm}</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default DepositsPage;