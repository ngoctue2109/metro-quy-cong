import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Train,
  Ticket,
  MapPin,
  ShieldCheck,
  LogOut,
  User,
  CreditCard,
  QrCode,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BarChart3,
  Plus,
  Search,
  RefreshCw,
  Building2,
  ArrowRight,
  X,
  Lock,
  Mail,
  Sparkles,
  FileText,
  ScanLine,
  SlidersHorizontal,
  GraduationCap,
  Tag,
  Bell
} from 'lucide-react';
import DemoPayment from './DemoPayment.jsx';
import AdminCustomer, { AdminTicketActions, DemoClockInfo } from './AdminCustomer.jsx';
import { QRCodeSVG } from 'qrcode.react';
import { api, tokenOf, clearToken, startSession } from './db.js';

const DAY_MS = 86400000;
const TICKET_TYPES = [
  { label: 'Vé lượt', sub: '1 lần đi theo chặng' },
  { label: 'Vé ngày', sub: 'Không giới hạn 24h' },
  { label: 'Vé tháng', sub: '30 ngày liên tiếp' }
];

const PAYMENT_METHODS = ['Ví điện tử', 'QR Banking', 'Thẻ nội địa'];

const UNIVERSITIES = [
  'Trường Đại học Thăng Long',
  'Đại học Bách khoa Hà Nội',
  'Đại học Quốc gia Hà Nội',
  'Trường Đại học Kinh tế Quốc dân',
  'Trường Đại học Xây dựng Hà Nội',
  'Trường Đại học Giao thông Vận tải',
  'Trường Đại học Công nghiệp Hà Nội',
  'Học viện Công nghệ Bưu chính Viễn thông',
  'Trường Đại học Thương mại',
  'Trường Đại học Mở Hà Nội'
];

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

/**
 * QR chuẩn, chứa mã vé ngẫu nhiên do backend phát hành.
 */
function TicketQRCode({ code, size = 140 }) {
  return <QRCodeSVG value={code} size={size} marginSize={2} level="M" className="bg-white rounded-xl border border-slate-200" />;
}

function LandingPage({ onLogin, onRegister }) {
  const features = [
    {
      icon: Ticket,
      title: 'Đặt vé trực tuyến',
      text: 'Chọn ga đi, ga đến và loại vé, hệ thống tự tính giá và áp mã giảm giá.'
    },
    {
      icon: QrCode,
      title: 'Vé điện tử có mã QR',
      text: 'Vé nằm sẵn trong mục "Vé của tôi", có mã QR để quét khi qua cổng ga.'
    },
    {
      icon: RefreshCw,
      title: 'Hoàn vé theo quy định',
      text: 'Hoàn vé ngay trên web, có đếm ngược thời gian còn lại được hoàn.'
    }
  ];
  const tickets = [
    { name: 'Vé lượt', refund: 'Hoàn trong 15 phút kể từ lúc mua', note: 'Đi một chuyến giữa hai ga' },
    { name: 'Vé ngày', refund: 'Hoàn trong 24 giờ kể từ lúc mua', note: 'Đi không giới hạn trong ngày' },
    {
      name: 'Vé tháng',
      refund: 'Hoàn trong 3 ngày kể từ lúc mua',
      note: '200.000đ; sinh viên chỉ 100.000đ'
    }
  ];
  const steps = [
    'Đăng ký hoặc đăng nhập tài khoản',
    'Chọn ga đi, ga đến, loại vé và nhập mã giảm giá',
    'Thanh toán và nhận vé QR trong "Vé của tôi"'
  ];
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <header className="bg-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-teal-500 flex items-center justify-center">
              <Train className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold tracking-tight">
              Metro <span className="text-teal-400">Quý Công</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogin}
              className="px-4 py-2 rounded-xl text-sm font-bold text-white hover:bg-white/10 transition-all"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={onRegister}
              className="px-4 py-2 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white transition-all"
            >
              Đăng ký
            </button>
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
        <div className="max-w-5xl mx-auto px-4 py-16 sm:py-24 text-center">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Mua vé tàu điện Metro
            <br />
            <span className="text-teal-400">nhanh, gọn, ngay trên web</span>
          </h1>
          <p className="mt-5 text-slate-300 text-sm sm:text-base max-w-2xl mx-auto">
            Chọn ga, chọn loại vé, nhận vé QR và hoàn vé khi cần. Không phải xếp hàng tại quầy.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRegister}
              className="px-6 py-3 rounded-2xl bg-teal-500 hover:bg-teal-600 text-slate-900 font-extrabold text-sm shadow-lg flex items-center gap-2 transition-all"
            >
              Đặt vé ngay <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="px-6 py-3 rounded-2xl border border-white/30 hover:bg-white/10 font-bold text-sm transition-all"
            >
              Tôi đã có tài khoản
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="text-xl sm:text-2xl font-extrabold text-center">Tính năng chính</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="mt-3 font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border-y border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-12">
          <h2 className="text-xl sm:text-2xl font-extrabold text-center">Các loại vé và chính sách hoàn vé</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {tickets.map((t) => (
              <div key={t.name} className="rounded-2xl border border-slate-200 p-5">
                <h3 className="font-extrabold text-blue-700">{t.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{t.note}</p>
                <p className="mt-3 text-xs font-semibold text-teal-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> {t.refund}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500 text-center">
            Vé chỉ được hoàn khi chưa quét qua cổng ga.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="text-xl sm:text-2xl font-extrabold text-center">Cách mua vé</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {steps.map((text, i) => (
            <li key={text} className="bg-white rounded-2xl border border-slate-200 p-5 flex gap-3">
              <span className="w-8 h-8 shrink-0 rounded-full bg-slate-900 text-white font-extrabold text-sm flex items-center justify-center">
                {i + 1}
              </span>
              <span className="text-sm text-slate-700">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="bg-slate-900 text-slate-400 text-xs">
        <div className="max-w-5xl mx-auto px-4 py-6 text-center">
          Dự án học phần "Xây dựng hệ thống bán vé tàu điện Metro" • Bản mô phỏng, chưa có thanh toán thật.
        </div>
      </footer>
    </div>
  );
}


export default function App({ mode = 'customer' }) {
  const isAdminSite = mode === 'admin';
  const [currentUser, setCurrentUser] = useState(null);
  // --- Auth Form State ---
  const [showLanding, setShowLanding] = useState(true);
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [authError, setAuthError] = useState('');

  // Không lưu nghiệp vụ trong LocalStorage. Tất cả lấy từ API.
  const [stations, setStations] = useState([]);
  const [baseFarePerStation, setBaseFarePerStation] = useState(2000);
  const [fares, setFares] = useState([]);
  const [orders, setOrders] = useState([]);
  const [promoCodes, setPromoCodes] = useState([]);
  const [savedPromos, setSavedPromos] = useState([]);

  // --- Navigation State ---
  const [customerTab, setCustomerTab] = useState('book'); // 'book' | 'tickets' | 'routes'
  const [adminTab, setAdminTab] = useState('dashboard'); // 'dashboard' | 'stations' | 'orders'
  const [showNotifications, setShowNotifications] = useState(false);

  // --- Booking Form State ---
  const [fromStation, setFromStation] = useState('');
  const [toStation, setToStation] = useState('');
  const [ticketType, setTicketType] = useState('Vé lượt');
  const [quantity, setQuantity] = useState(1);
  const [isStudentDiscount, setIsStudentDiscount] = useState(false);
  const [studentUniversity, setStudentUniversity] = useState('');
  const [studentIdCode, setStudentIdCode] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [checkout, setCheckout] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('QR Banking');
  const [agreeNoRefund, setAgreeNoRefund] = useState(false);
  const [generatedTicket, setGeneratedTicket] = useState(null);
  const [inspectedTicket, setInspectedTicket] = useState(null);
  const [addTripTicket, setAddTripTicket] = useState(null);
  const [nowTick, setNowTick] = useState(Date.now());

  // --- Admin Station, Promo & Fare State ---
  const [newStationName, setNewStationName] = useState('');
  const [newStationHours, setNewStationHours] = useState('05:00 - 23:30');
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState('percent');
  const [newPromoValue, setNewPromoValue] = useState('15');
  const [newPromoDesc, setNewPromoDesc] = useState('');
  const [fareInput, setFareInput] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [accountSearch, setAccountSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [editingStation, setEditingStation] = useState(null); // { id, name, hours }
  const [editingPromo, setEditingPromo] = useState(null); // { code, type, value, description }
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // --- Toast Notification State ---
  const [toast, setToast] = useState(null);

  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const epoch = useRef(0);
  const requestId = useRef(null);
  const requestKey = useRef('');
  const refreshSeq = useRef(0);

  const clearPrivate = () => {
    epoch.current++;
    clearToken(mode);
    setCurrentUser(null);
    setOrders([]);
    setAccounts([]);
    setCheckout(null);
    setCheckoutError('');
    setSelectedAccountId(null);
    setFareInput('');
    setStudentIdCode('');
    setStudentUniversity('');
    setSavedPromos([]);
    setStations([]);
    setPromoCodes([]);
    setGeneratedTicket(null);
    setInspectedTicket(null);
    setAddTripTicket(null);
    setAppliedPromo(null);
    setAgreeNoRefund(false);
    setCustomerTab('book');
    setAdminTab('dashboard');
    setShowNotifications(false);
    setPromoInput('');
    setLoginPassword('');
    setDbError('');
    requestId.current = null;
  };
  const refreshRemote = async (resetFare = false) => {
    const version = epoch.current;
    const seq = ++refreshSeq.current;
    const d = await api(mode, '/state');
    if (version !== epoch.current || seq !== refreshSeq.current) return;
    setStations(d.stations);
    setPromoCodes(d.promoCodes);
    setOrders(d.orders);
    setAccounts(d.accounts || []);
    setSavedPromos(d.savedPromos);
    setBaseFarePerStation(d.baseFarePerStation);
    setFares(d.fares || []);
    // Không ghi đè ô giá đang được admin nhập khi polling.
    setFareInput(old => resetFare || old === '' ? String(d.baseFarePerStation) : old);
    setDbReady(true);
    setDbError('');
  };
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (tokenOf(mode)) {
          const user = await api(mode, '/auth/me');
          if (user.role !== mode) throw new Error('Sai cổng đăng nhập.');
          if (alive) {
            await refreshRemote(true);
            if (alive) setCurrentUser(user);
          }
        }
      } catch (err) {
        if (alive) { clearPrivate(); setAuthError(err.message); }
      } finally { if (alive) setDbReady(true); }
    })();
    return () => { alive = false; epoch.current++; };
  }, [mode]);

  useEffect(() => {
    if (!currentUser) return;
    const timer = setInterval(async () => {
      if (busyRef.current || document.hidden) return;
      try { await refreshRemote(); }
      catch (err) {
        if (!tokenOf(mode) || busyRef.current) return;
        if (err.status === 401) { clearPrivate(); setAuthError(err.message); }
        else setDbError(err.message);
      }
    }, 8000);
    return () => clearInterval(timer);
  }, [currentUser, mode]);

  // Chỉ báo thành công sau khi API xác nhận; không ghi dữ liệu giả khi mất mạng.
  const mutate = async (path, method, body, message, after, onError) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    refreshSeq.current++;
    const version = epoch.current;
    try {
      const result = await api(mode, path, method, body);
      if (version !== epoch.current) return;
      if (result?.id && result?.usageStatus) {
        setOrders(prev => [result, ...prev.filter(o => o.id !== result.id)].sort((a,b)=>b.createdTimestamp-a.createdTimestamp));
      }
      if (after) after(result);
      showToast(typeof message === 'function' ? message(result) : message);
      try { await refreshRemote(); } catch (err) { setDbError('Thao tác đã lưu, nhưng tải lại dữ liệu thất bại: ' + err.message); }
    } catch (err) {
      if (onError) onError(err);
      if (err.status === 401) { clearPrivate(); setAuthError(err.message); }
      else { showToast(err.message, 'error'); if (err.status === 409) { try { await refreshRemote(); } catch {} } }
    } finally { busyRef.current = false; setBusy(false); }
  };

  const portal = mode;

  // Nếu ga đang chọn bị đổi tên / xóa / chuyển sang bảo trì thì tự chọn ga hoạt động khác
  useEffect(() => {
    const active = stations.filter((s) => s.status === 'Hoạt động');
    if (active.length === 0) return;
    if (!active.some((s) => s.name === fromStation)) {
      setFromStation(active[0].name);
    }
    if (!active.some((s) => s.name === toStation) || toStation === fromStation) {
      const alt = active.find((s) => s.name !== (active.some(s => s.name === fromStation) ? fromStation : active[0].name)) || active[0];
      setToStation(alt.name);
    }
  }, [stations, fromStation, toStation]);

  // 1-second timer for live refund countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Keep inspected ticket in sync if its usage status changes
  useEffect(() => {
    if (!inspectedTicket) return;
    const latest = orders.find((o) => o.id === inspectedTicket.id);
    if (!latest || latest.revokedAt) setInspectedTicket(null);
    else if (latest !== inspectedTicket) setInspectedTicket(latest);
  }, [orders, inspectedTicket]);
  useEffect(() => {
    if (!generatedTicket) return;
    const latest = orders.find(o => o.id === generatedTicket.id);
    if (!latest || latest.revokedAt) setGeneratedTicket(null);
    else if (latest !== generatedTicket) setGeneratedTicket(latest);
  }, [orders, generatedTicket]);
  useEffect(() => {
    if (appliedPromo) {
      const latest = promoCodes.find(p => p.code === appliedPromo.code && p.active);
      if (!latest) setAppliedPromo(null);
      else if (latest.value !== appliedPromo.value || latest.type !== appliedPromo.type) setAppliedPromo(latest);
    }
  }, [promoCodes, appliedPromo]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  // --- Auth Handlers ---
  const authenticateForm = async (path, body) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setAuthError('');
    try {
      const user = await startSession(mode, path, body);
      if (user.role !== mode) throw new Error('Vui lòng chọn đúng cổng đăng nhập.');
      await refreshRemote(true);
      setCurrentUser(user);
      setLoginPassword(''); setRegPassword(''); setRegConfirm('');
      showToast(`Chào mừng ${user.name} đến với Metro Quý Công!`);
    } catch (err) { clearPrivate(); setAuthError(err.message); }
    finally { busyRef.current = false; setBusy(false); }
  };
  const handleLogin = e => {
    e.preventDefault();
    return authenticateForm('/auth/login', { email: loginEmail, password: loginPassword, mode });
  };
  const handleRegister = e => {
    e.preventDefault();
    if (isAdminSite) return;
    return authenticateForm('/auth/register', { name: regName, email: regEmail, password: regPassword, confirm: regConfirm });
  };
  const handleLogout = async () => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    let revoked = false;
    try { await api(mode, '/auth/logout', 'POST'); revoked = true; } catch {}
    finally {
      clearPrivate(); busyRef.current = false; setBusy(false);
      setAuthError(revoked ? '' : 'Đã xóa phiên trên trình duyệt, nhưng máy chủ chưa xác nhận thu hồi token.');
    }
  };

  // --- Fare Calculation ---
  const calculatedFare = useMemo(() => {
    const fromIdx = stations.findIndex((s) => s.name === fromStation);
    const toIdx = stations.findIndex((s) => s.name === toStation);
    const distance = Math.max(1, Math.abs((fromIdx === -1 ? 0 : fromIdx) - (toIdx === -1 ? 1 : toIdx)));
    const safeFareStep = Math.max(500, Number(baseFarePerStation) || 2000);

    const f = fares.find(x => x.ticket_type === ticketType);
    let unitPrice = (f?.base_price ?? 8000) + distance * safeFareStep;
    if (ticketType === 'Vé lượt') {
      unitPrice = (f?.base_price ?? 8000) + distance * safeFareStep;
    } else if (ticketType === 'Vé ngày') {
      unitPrice = f?.base_price ?? 30000;
    } else if (ticketType === 'Vé tháng') {
      unitPrice = isStudentDiscount ? (f?.student_price ?? 100000) : (f?.base_price ?? 200000);
    }

    const subtotal = unitPrice * Math.max(1, quantity);
    let promoDiscount = 0;
    if (appliedPromo && appliedPromo.active) {
      if (appliedPromo.type === 'percent') {
        promoDiscount = Math.round((subtotal * appliedPromo.value) / 100);
      } else {
        promoDiscount = Math.min(subtotal, appliedPromo.value);
      }
    }

    return {
      distance,
      unitPrice,
      subtotal,
      promoDiscount,
      total: Math.max(0, subtotal - promoDiscount)
    };
  }, [fromStation, toStation, ticketType, quantity, isStudentDiscount, appliedPromo, stations, baseFarePerStation, fares]);

  // --- Promo Code Handler ---
  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo(null);
      showToast('Vui lòng nhập mã giảm giá!', 'error');
      return;
    }
    const found = promoCodes.find((p) => p.code === code && p.active);
    if (!found) {
      setAppliedPromo(null);
      showToast('Mã giảm giá không hợp lệ hoặc đã ngừng áp dụng!', 'error');
      return;
    }
    setAppliedPromo(found);
    showToast(`Đã áp dụng mã ${found.code} (${found.description})!`);
  };

  const handleSavePromo = code => {
    if (savedPromos.includes(code)) return;
    return mutate('/saved-promos', 'POST', {code}, `Đã lưu mã ${code} vào ví ưu đãi!`);
  };

  const handleUseSavedPromo = (promo) => {
    setPromoInput(promo.code);
    setAppliedPromo(promo);
    showToast(`Đã áp dụng mã ${promo.code} (${promo.description})!`);
  };

  // --- Booking Handler ---
  const openCheckout = e => {
    e.preventDefault();
    if (!agreeNoRefund || !dbReady || busyRef.current || checkout) return;
    const body = { fromStation, toStation, ticketType, quantity, isStudent: ticketType === 'Vé tháng' && isStudentDiscount,
      studentUniversity, studentIdCode, promoCode: appliedPromo?.code || null, paymentMethod, agreeNoRefund,
      expectedTotal: calculatedFare.total };
    const key = JSON.stringify(body);
    if (!requestId.current || requestKey.current !== key) {
      requestId.current = crypto.randomUUID(); requestKey.current = key;
    }
    // Bước 1: chỉ mở hộp thoại, tuyệt đối chưa gọi POST /orders.
    setCheckoutError('');
    setCheckout({...body, requestId: requestId.current});
  };
  const confirmCheckout = outcome => {
    if (!checkout || busyRef.current) return;
    // Bước 2: chỉ gọi API khi người dùng đã chọn một kịch bản hợp lệ.
    if (outcome !== 'success' && outcome !== 'failure') return;
    setCheckoutError('');
    return mutate('/orders', 'POST', {...checkout, paymentOutcome: outcome}, 'Thanh toán mô phỏng thành công! Vé QR đã sẵn sàng.', order => {
      setGeneratedTicket(order); setAgreeNoRefund(false); requestId.current = null;
      setCheckout(null);
    }, err => {
      setCheckoutError(err.message);
    });
  };

  // --- Refund Helper & Handler ---
  // Vé lượt: hoàn tiền trong 15 phút. Vé ngày: trong 1 ngày (24 giờ). Vé tháng: trong 3 ngày.
  const SINGLE_REFUND_WINDOW_MS = 15 * 60 * 1000;
  const DAY_REFUND_WINDOW_MS = 24 * 60 * 60 * 1000;
  const MONTHLY_REFUND_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
  const getRefundWindowMs = (order) => {
    if (order && order.ticketType === 'Vé lượt') return SINGLE_REFUND_WINDOW_MS;
    if (order && order.ticketType === 'Vé ngày') return DAY_REFUND_WINDOW_MS;
    return MONTHLY_REFUND_WINDOW_MS;
  };
  const getRefundWindowLabel = (type) => {
    if (type === 'Vé lượt') return '15 phút';
    if (type === 'Vé ngày') return '1 ngày';
    return '3 ngày';
  };

  const getRefundRemainingMs = (order) => {
    if (!order || order.isRefunded) return 0;
    if (order.usageStatus !== 'Còn hiệu lực') return 0;
    if (order.scanCount > 0) return 0; // Đã quét ít nhất một lần
    const createdTs = order.createdTimestamp || 0;
    return Math.max(0, createdTs + getRefundWindowMs(order) - nowTick - (order.demoOffsetMs || 0));
  };

  const formatCountdown = (ms) => {
    const DAY = 24 * 60 * 60 * 1000;
    const HOUR = 60 * 60 * 1000;
    const days = Math.floor(ms / DAY);
    const hours = Math.floor((ms % DAY) / HOUR);
    const mins = Math.floor((ms % HOUR) / (60 * 1000));
    const secs = Math.floor((ms % (60 * 1000)) / 1000);
    if (days > 0) return `${days} ngày ${hours} giờ`;
    if (hours > 0) return `${hours} giờ ${mins} phút`;
    return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
  };

  const handleRefundTicket = id => {
    if (!window.confirm('Xác nhận hoàn tiền mô phỏng 100%? Vé sẽ bị vô hiệu.')) return;
    return mutate(`/orders/${encodeURIComponent(id)}/refund`, 'POST', {}, 'Đã hoàn tiền mô phỏng thành công.');
  };
  const getExtraTripPrice = order => order.unitPrice;
  const handleConfirmAddTrip = id => mutate(`/orders/${encodeURIComponent(id)}/extra-trip`, 'POST', {}, 'Đã thêm một chuyến.', () => setAddTripTicket(null));
  const handleToggleGateScan = id => mutate(`/orders/${encodeURIComponent(id)}/scan`, 'POST', {}, 'Đã mô phỏng quét vé qua cổng thành công.');
  const handleDeleteAccount = account => {
    if (!window.confirm(`Xóa vĩnh viễn ${account.email} và toàn bộ đơn, vé, giao dịch? Chỉ dùng cho dữ liệu demo.`)) return;
    return mutate(`/admin/accounts/${encodeURIComponent(account.id)}`, 'DELETE', undefined, 'Đã xóa tài khoản khách hàng.');
  };

  const handleManageTicket = (order, action) => {
    const labels = {revoke:'Thu hồi vé này? Khách hàng không thể sử dụng nữa. Không hoàn tiền.', 'advance-24h':'Tua thêm 24 giờ cho riêng vé này?', 'advance-30d':'Tua thêm 30 ngày cho riêng vé này?', 'reset-clock':'Đặt lại thời gian mô phỏng cho vé này?'};
    if (!window.confirm(labels[action])) return;
    return mutate(`/admin/tickets/${encodeURIComponent(order.id)}/${action}`, 'POST', {}, result => `Đã cập nhật vé: ${result.usageStatus}.`);
  };

  // --- Admin Handlers ---
  const toggleStationStatus = id => {
    const st = stations.find(s => s.id === id);
    if (st) return mutate(`/admin/stations/${encodeURIComponent(id)}`, 'PATCH', {status: st.status === 'Hoạt động' ? 'Bảo trì' : 'Hoạt động'}, 'Đã cập nhật trạng thái nhà ga.');
  };
  const handleSaveStation = e => {
    e.preventDefault();
    return mutate(`/admin/stations/${encodeURIComponent(editingStation.id)}`, 'PATCH', {name: editingStation.name, hours: editingStation.hours}, 'Đã cập nhật nhà ga.', () => setEditingStation(null));
  };
  const handleDeleteStation = st => {
    if (!window.confirm(`Xóa ${st.name} khỏi tuyến?`)) return;
    return mutate(`/admin/stations/${encodeURIComponent(st.id)}`, 'DELETE', undefined, `Đã xóa ${st.name}.`);
  };
  const handleSaveEditedPromo = e => {
    e.preventDefault();
    return mutate(`/admin/promos/${encodeURIComponent(editingPromo.code)}`, 'PATCH', {type: editingPromo.type, value: Number(editingPromo.value), description: editingPromo.description}, 'Đã cập nhật mã giảm giá.', () => setEditingPromo(null));
  };
  const handleDeletePromo = code => {
    if (!window.confirm(`Xóa mã giảm giá ${code}?`)) return;
    return mutate(`/admin/promos/${encodeURIComponent(code)}`, 'DELETE', undefined, `Đã xóa mã ${code}.`);
  };
  const handleAddStation = e => {
    e.preventDefault();
    return mutate('/admin/stations', 'POST', {name: newStationName, hours: newStationHours}, 'Đã thêm nhà ga.', () => setNewStationName(''));
  };
  const handleUpdateBaseFare = e => {
    e.preventDefault();
    return mutate('/admin/fare', 'PATCH', {value: Number(fareInput)}, 'Đã cập nhật giá mỗi chặng.');
  };
  const handleAddPromoCode = e => {
    e.preventDefault();
    const value = Number(newPromoValue);
    return mutate('/admin/promos', 'POST', {code: newPromoCode.trim().toUpperCase(), type: newPromoType, value,
      description: newPromoDesc.trim() || `Giảm ${value}${newPromoType === 'percent' ? '%' : 'đ'}`, active: true}, 'Đã thêm mã giảm giá.', () => {setNewPromoCode('');setNewPromoDesc('');});
  };
  const togglePromoStatus = code => {
    const p = promoCodes.find(x => x.code === code);
    if (p) return mutate(`/admin/promos/${encodeURIComponent(code)}`, 'PATCH', {active: !p.active}, 'Đã cập nhật trạng thái mã.');
  };

  // --- Derived Metrics ---
  const myTickets = useMemo(() => {
    if (!currentUser) return [];
    return orders.filter((o) => o.userId === currentUser.id && !o.revokedAt);
  }, [orders, currentUser]);

  const totalRevenue = useMemo(
    () => orders.filter((o) => !o.isRefunded).reduce((sum, o) => sum + o.totalPrice, 0),
    [orders]
  );

  const activeStationsCount = useMemo(
    () => stations.filter((s) => s.status === 'Hoạt động').length,
    [stations]
  );

  const paidOrders = useMemo(() => orders.filter((o) => !o.isRefunded), [orders]);
  const refundedCount = orders.length - paidOrders.length;
  const ticketsSold = useMemo(() => paidOrders.reduce((sum, o) => sum + (o.quantity || 0), 0), [paidOrders]);

  // Số lượt quét = số chuyến đã mua - số chuyến còn lại (không tính vé đã hoàn)
  const gateScansCount = useMemo(
    () =>
      paidOrders.reduce(
        (sum, o) => sum + (o.scanCount || 0),
        0
      ),
    [paidOrders]
  );

  // Doanh thu 7 ngày gần nhất tính trực tiếp từ đơn hàng (không tính vé đã hoàn)
  const revenue7Days = useMemo(() => {
    const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const start = new Date(nowTick);
    start.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, i) => {
      const dayStart = start.getTime() - (6 - i) * DAY_MS;
      const d = new Date(dayStart);
      const value = paidOrders
        .filter((o) => o.createdTimestamp >= dayStart && o.createdTimestamp < dayStart + DAY_MS)
        .reduce((sum, o) => sum + o.totalPrice, 0);
      return {
        key: dayStart,
        day: i === 6 ? 'Hôm nay' : `${WEEKDAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`,
        value,
        label: value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : `${Math.round(value / 1000)}K`
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paidOrders, Math.floor(nowTick / 60000)]);
  const revenueMax = Math.max(1, ...revenue7Days.map((d) => d.value));

  const studentTicketRatio = useMemo(() => {
    if (paidOrders.length === 0) return 0;
    const studentCount = paidOrders.filter((o) => o.isStudent).length;
    return Math.round((studentCount / paidOrders.length) * 100);
  }, [paidOrders]);

  const filteredStations = useMemo(() => {
    if (!searchQuery.trim()) return stations;
    return stations.filter((s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [stations, searchQuery]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && (o.usageStatus || 'Còn hiệu lực') !== orderStatusFilter) return false;
      if (!q) return true;
      return [o.id, o.customerName, o.fromStation, o.toStation].some((f) => (f || '').toLowerCase().includes(q));
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const activePromoNotifications = useMemo(
    () => promoCodes.filter((p) => p.active),
    [promoCodes]
  );

  const unsavedPromoCount = useMemo(
    () => activePromoNotifications.filter((p) => !savedPromos.includes(p.code)).length,
    [activePromoNotifications, savedPromos]
  );

  const savedPromoObjects = useMemo(
    () => promoCodes.filter((p) => p.active && savedPromos.includes(p.code)),
    [promoCodes, savedPromos]
  );

  // ============================================================================
  // RENDER: AUTH GATE (MANDATORY LOGIN / REGISTER)
  // ============================================================================
  if (!currentUser && !dbReady) {
    return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-300">Đang tải Metro Quý Công...</div>;
  }
  if (!currentUser && !isAdminSite && showLanding) {
    return <LandingPage onLogin={() => { setAuthTab('login'); setAuthError(''); setShowLanding(false); }}
      onRegister={() => { setAuthTab('register'); setAuthError(''); setShowLanding(false); }} />;
  }
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
          {/* Header */}
          <div className="bg-slate-900 text-white p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-teal-500 flex items-center justify-center mx-auto mb-3 shadow-lg">
              <Train className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Metro <span className="text-teal-400">Quý Công</span>
              {isAdminSite && <span className="text-amber-400"> • Admin</span>}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              {isAdminSite
                ? 'Cổng quản trị hệ thống bán vé • Chỉ dành cho quản trị viên'
                : 'Hệ thống bán vé tàu điện Metro Quý Công • Vui lòng đăng nhập'}
            </p>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setAuthError('');
              }}
              className={`flex-1 py-3.5 text-sm font-bold transition-all ${
                authTab === 'login'
                  ? 'text-blue-700 border-b-2 border-blue-700 bg-white'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Đăng nhập
            </button>
            {!isAdminSite && (
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setAuthError('');
              }}
              className={`flex-1 py-3.5 text-sm font-bold transition-all ${
                authTab === 'register'
                  ? 'text-blue-700 border-b-2 border-blue-700 bg-white'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Đăng ký
            </button>
            )}
          </div>

          <div className="p-6 sm:p-8">
            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authTab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Email tài khoản
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder={isAdminSite ? 'admin@metroquycong.vn' : 'khachhang@metroquycong.vn'}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy || !dbReady}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-700 to-teal-600 text-white font-bold text-sm shadow-lg hover:opacity-95 transition-all"
                >
                  Đăng nhập Metro Quý Công
                </button>

              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Vũ Quý Công"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="quycong@metroquycong.vn"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Mật khẩu
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Xác nhận mật khẩu
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || !dbReady}
                  className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm shadow-lg transition-all"
                >
                  Đăng ký Metro Quý Công
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: MAIN APPLICATION (CUSTOMER & ADMIN PORTALS)
  // ============================================================================
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      {/* Trạng thái kết nối máy chủ Express */}
      {!dbReady && !dbError && (
        <div className="fixed inset-0 z-[60] bg-white/90 flex items-center justify-center text-sm font-semibold text-slate-600">
          Đang tải dữ liệu từ máy chủ Metro Quý Công...
        </div>
      )}
      {dbError && (
        <div className="bg-rose-600 text-white text-sm font-semibold px-4 py-2 flex items-center justify-between gap-3">
          <span>{dbError}</span>
          <button type="button" className="underline" onClick={() => refreshRemote().catch(err => setDbError(err.message))}>
            Thử lại
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 text-sm font-semibold transition-all ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-500'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-200" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-teal-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {checkout && <DemoPayment booking={checkout} busy={busy} error={checkoutError} onClose={()=>{setCheckout(null);setCheckoutError('');}} onConfirm={confirmCheckout}/>}

      {/* Ticket QR Inspection Modal */}
      {inspectedTicket && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                Metro Quý Công • Vé QR
              </span>
              <button
                type="button"
                onClick={() => setInspectedTicket(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <TicketQRCode code={inspectedTicket.qrCode} size={172} />
              <p className="text-base font-extrabold text-slate-900 mt-3">{inspectedTicket.id}</p>
              <span
                className={`mt-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  (inspectedTicket.usageStatus || 'Còn hiệu lực') === 'Còn hiệu lực'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {inspectedTicket.usageStatus || 'Còn hiệu lực'}
              </span>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3.5 text-xs space-y-2 border border-slate-100">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Hành khách:</span>
                <span className="font-bold text-slate-900">{inspectedTicket.customerName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Hành trình:</span>
                <span className="font-bold text-slate-900 text-right">
                  {inspectedTicket.fromStation} → {inspectedTicket.toStation}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Loại vé:</span>
                <span className="font-bold text-blue-700">
                  {inspectedTicket.ticketType} (x{inspectedTicket.quantity})
                  {inspectedTicket.isStudent ? ' • Sinh viên' : ''}
                </span>
              </div>
              {inspectedTicket.isStudent && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Trường / MSSV:</span>
                  <span className="font-bold text-indigo-700 text-right">
                    {inspectedTicket.studentUniversity} ({inspectedTicket.studentIdCode})
                  </span>
                </div>
              )}
              {inspectedTicket.promoCode && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Mã giảm giá:</span>
                  <span className="font-bold text-emerald-700">
                    {inspectedTicket.promoCode} (-{inspectedTicket.promoDiscount?.toLocaleString('vi-VN')}đ)
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Thanh toán:</span>
                <span className="font-bold text-slate-900">
                  {inspectedTicket.totalPrice.toLocaleString('vi-VN')}đ ({inspectedTicket.paymentMethod})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Ngày mua:</span>
                <span className="font-semibold text-slate-700">{inspectedTicket.createdAt}</span>
              </div>
            </div>

            <DemoClockInfo order={inspectedTicket}/>
            <div className="bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-[11px] font-bold text-rose-700 text-center">
              {inspectedTicket.usageStatus === 'Đã hoàn tiền'
                ? 'Vé đã hoàn tiền • Không còn hiệu lực'
                : `Hỗ trợ hoàn tiền trong vòng ${getRefundWindowLabel(inspectedTicket.ticketType)} nếu chưa quét qua cổng`}
            </div>

            <button
              type="button"
              disabled={busy || inspectedTicket.usageStatus !== 'Còn hiệu lực'}
              onClick={() => handleToggleGateScan(inspectedTicket.id)}
              className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                inspectedTicket.isRefunded
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              <ScanLine className="w-4 h-4 text-teal-400" />
              Mô phỏng quét QR qua cổng ga
            </button>
          </div>
        </div>
      )}

      {/* Add Extra Trip Confirmation Modal */}
      {addTripTicket && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                Thêm chuyến • {addTripTicket.id}
              </span>
              <button
                type="button"
                onClick={() => setAddTripTicket(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-extrabold text-slate-900">
                Mua bổ sung thêm 1 chuyến đi
              </h3>
              <p className="text-xs text-slate-600">
                Hành trình: <span className="font-bold text-slate-900">{addTripTicket.fromStation} → {addTripTicket.toStation}</span>
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">Số chuyến còn lại hiện tại:</span>
                  <span className="font-bold text-slate-900">{addTripTicket.remainingTrips ?? addTripTicket.quantity} chuyến</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Số tiền cần trả thêm:</span>
                  <span className="font-extrabold text-blue-700">+{getExtraTripPrice(addTripTicket).toLocaleString('vi-VN')}đ</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setAddTripTicket(null)}
                className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => handleConfirmAddTrip(addTripTicket.id)}
                className="py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow"
              >
                Xác nhận (+{getExtraTripPrice(addTripTicket).toLocaleString('vi-VN')}đ)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Station Modal (Admin) */}
      {editingStation && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveStation} className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                Sửa nhà ga • {editingStation.id}
              </span>
              <button type="button" onClick={() => setEditingStation(null)} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Tên nhà ga</label>
              <input
                type="text"
                required
                value={editingStation.name}
                onChange={(e) => setEditingStation((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Giờ hoạt động</label>
              <input
                type="text"
                value={editingStation.hours}
                onChange={(e) => setEditingStation((prev) => ({ ...prev, hours: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setEditingStation(null)} className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">
                Hủy
              </button>
              <button type="submit" className="py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow">
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Promo Modal (Admin) */}
      {editingPromo && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditedPromo} className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg">
                Sửa mã • {editingPromo.code}
              </span>
              <button type="button" onClick={() => setEditingPromo(null)} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Loại giảm</label>
                <select
                  value={editingPromo.type}
                  onChange={(e) => setEditingPromo((prev) => ({ ...prev, type: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="percent">Phần trăm (%)</option>
                  <option value="fixed">Số tiền (VNĐ)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Giá trị</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editingPromo.value}
                  onChange={(e) => setEditingPromo((prev) => ({ ...prev, value: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Mô tả</label>
              <input
                type="text"
                value={editingPromo.description}
                onChange={(e) => setEditingPromo((prev) => ({ ...prev, description: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setEditingPromo(null)} className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">
                Hủy
              </button>
              <button type="submit" className="py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow">
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-700 to-teal-500 flex items-center justify-center text-white shadow shrink-0">
              <Train className="w-6 h-6" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate">
                  Metro <span className="text-teal-600">Quý Công</span>
                </span>
                <span className="hidden md:inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {currentUser.role === 'admin' ? 'Quản trị viên' : 'Khách hàng'}
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-500 truncate">
                Hệ thống bán vé tàu điện Metro Quý Công
              </p>
            </div>
          </div>

          {/* User Info + Logout */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">

            <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl">
              <User className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="text-xs font-bold text-slate-700 max-w-[120px] truncate">
                {currentUser.name}
              </span>
            </div>

            {portal === 'customer' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifications((prev) => !prev)}
                  className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all"
                  title="Thông báo ưu đãi & Mã giảm giá"
                >
                  <Bell className="w-4 h-4" />
                  {unsavedPromoCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                      {unsavedPromoCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-teal-400" />
                        <span className="text-xs font-extrabold uppercase tracking-wider">
                          Ưu đãi Metro Quý Công
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowNotifications(false)}
                        className="text-slate-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {activePromoNotifications.length === 0 ? (
                        <div className="p-5 text-center text-xs text-slate-500">
                          Hiện chưa có thông báo ưu đãi mới.
                        </div>
                      ) : (
                        activePromoNotifications.map((promo) => {
                          const isSaved = savedPromos.includes(promo.code);
                          return (
                            <div
                              key={promo.code}
                              className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                                    {promo.code}
                                  </span>
                                  <span className="text-[10px] font-bold text-teal-700">
                                    Ưu đãi mới
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 mt-1 truncate">
                                  {promo.description}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={isSaved}
                                onClick={() => handleSavePromo(promo.code)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                                  isSaved
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                                }`}
                              >
                                {isSaved ? 'Đã lưu' : 'Lưu mã'}
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold flex items-center gap-1.5 transition-all"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>

      </header>

      {/* ====================================================================
          CUSTOMER PORTAL
      ==================================================================== */}
      {portal === 'customer' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Customer Sub-navigation */}
          <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
            <button
              type="button"
              onClick={() => setCustomerTab('book')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                customerTab === 'book'
                  ? 'bg-blue-700 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Ticket className="w-4 h-4" />
              Đặt vé & Thanh toán
            </button>
            <button
              type="button"
              onClick={() => setCustomerTab('tickets')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                customerTab === 'tickets'
                  ? 'bg-blue-700 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <QrCode className="w-4 h-4" />
              Vé của tôi (QR) ({myTickets.length})
            </button>
            <button
              type="button"
              onClick={() => setCustomerTab('routes')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                customerTab === 'routes'
                  ? 'bg-blue-700 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-4 h-4" />
              Tra cứu tuyến & Nhà ga
            </button>
          </div>

          {/* TAB 1: BOOK TICKET */}
          {customerTab === 'book' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={openCheckout}
                className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
              >
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Đặt vé & Thanh toán Metro Quý Công
                  </h2>
                  <p className="text-xs text-teal-700 font-semibold mt-1">Thanh toán 2 bước: mở hộp thoại, sau đó chọn kịch bản.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Hệ thống bán vé tàu điện Metro Quý Công • Giá cơ bản {baseFarePerStation.toLocaleString('vi-VN')}đ/chặng
                  </p>
                </div>

                {/* Stations Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                      Ga đi
                    </label>
                    <select
                      value={fromStation}
                      onChange={(e) => setFromStation(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {stations.map((s) => (
                        <option key={s.id} value={s.name} disabled={s.status !== 'Hoạt động'}>
                          {s.name} ({s.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                      Ga đến
                    </label>
                    <select
                      value={toStation}
                      onChange={(e) => setToStation(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {stations.map((s) => (
                        <option key={s.id} value={s.name} disabled={s.status !== 'Hoạt động'}>
                          {s.name} ({s.status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Ticket Type & Quantity */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                      Loại vé
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {TICKET_TYPES.map((t) => (
                        <button
                          key={t.label}
                          type="button"
                          onClick={() => {
                            setTicketType(t.label);
                            if (t.label !== 'Vé lượt') setQuantity(1);
                            if (t.label !== 'Vé tháng') {
                              setIsStudentDiscount(false);
                            }
                          }}
                          className={`p-2.5 rounded-xl border text-center transition-all ${
                            ticketType === t.label
                              ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <p className="text-xs font-extrabold">{t.label}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">{t.sub}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                      {ticketType === 'Vé lượt' ? 'Số chuyến' : 'Số vé (1/lần mua)'}
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={ticketType !== 'Vé lượt'}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-8 h-11 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 font-extrabold text-slate-700 shrink-0"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        disabled={ticketType !== 'Vé lượt'}
                        value={quantity}
                        onChange={(e) => setQuantity(Math.min(20, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                        className="w-full min-w-0 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <button
                        type="button"
                        disabled={ticketType !== 'Vé lượt'}
                        onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                        title="Thêm chuyến (+ tiền)"
                        className="w-8 h-11 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-extrabold shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Student Discount Option (Only for Vé tháng) */}
                {ticketType === 'Vé tháng' && (
                  <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer select-none">
                      <div className="flex items-center gap-2.5">
                        <GraduationCap className="w-5 h-5 text-indigo-700" />
                        <div>
                          <span className="text-sm font-extrabold text-indigo-950 block">
                            Ưu đãi Sinh viên (Giảm 50% Vé tháng)
                          </span>
                          <span className="text-[11px] text-indigo-700">
                            Chỉ còn 100.000đ/tháng • Mô phỏng khai báo thông tin sinh viên
                          </span>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isStudentDiscount}
                        onChange={(e) => setIsStudentDiscount(e.target.checked)}
                        className="w-5 h-5 rounded text-indigo-700 focus:ring-indigo-600 border-indigo-300"
                      />
                    </label>

                    {isStudentDiscount && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-indigo-200/70">
                        <div>
                          <label className="block text-[11px] font-bold text-indigo-900 uppercase mb-1">
                            Tên trường Đại học *
                          </label>
                          <select
                            required
                            value={studentUniversity}
                            onChange={(e) => setStudentUniversity(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          >
                            <option value="">-- Chọn trường Đại học --</option>
                            {UNIVERSITIES.map((uni) => (
                              <option key={uni} value={uni}>
                                {uni}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-indigo-900 uppercase mb-1">
                            Mã số sinh viên (MSSV) *
                          </label>
                          <input
                            type="text"
                            required
                            value={studentIdCode}
                            onChange={(e) => setStudentIdCode(e.target.value)}
                            placeholder="VD: A41234"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-xs font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Promo Code Input (Applies to ALL ticket types) */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase">
                    <Tag className="w-3.5 h-3.5 text-teal-600" />
                    Mã giảm giá (Áp dụng cho tất cả loại vé)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Nhập mã: METRO10, QUYCONG20, FREE5K..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shrink-0"
                    >
                      Áp dụng
                    </button>
                  </div>
                  {appliedPromo && (
                    <div className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-800 px-3 py-2 rounded-xl border border-emerald-200">
                      <span className="font-bold">
                        ✓ Đã áp dụng {appliedPromo.code}: -{calculatedFare.promoDiscount.toLocaleString('vi-VN')}đ
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(null);
                          setPromoInput('');
                        }}
                        className="text-rose-600 font-bold hover:underline"
                      >
                        Bỏ chọn
                      </button>
                    </div>
                  )}

                  {/* Saved Promo Codes Quick-Apply */}
                  {savedPromoObjects.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80 space-y-2">
                      <p className="text-[11px] font-bold text-slate-500 uppercase">
                        Mã giảm giá đã lưu ({savedPromoObjects.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {savedPromoObjects.map((promo) => {
                          const isUsing = appliedPromo?.code === promo.code;
                          return (
                            <div
                              key={promo.code}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                                isUsing
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              <div>
                                <span className="font-extrabold text-blue-700">{promo.code}</span>
                                <span className="text-[11px] text-slate-500 ml-1.5">
                                  ({promo.description})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  isUsing
                                    ? (setAppliedPromo(null), setPromoInput(''))
                                    : handleUseSavedPromo(promo)
                                }
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                                  isUsing
                                    ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                }`}
                              >
                                {isUsing ? 'Bỏ chọn' : 'Sử dụng'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                    Phương thức thanh toán
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {PAYMENT_METHODS.map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          paymentMethod === method
                            ? 'border-blue-700 bg-blue-50 text-blue-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mandatory Limited-Time Refund Warning Banner */}
                <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm font-bold text-amber-950 leading-relaxed">
                      Chính sách vé Metro Quý Công: {ticketType} chỉ được hoàn tiền trong vòng {getRefundWindowLabel(ticketType)} kể từ lúc mua nếu chưa quét qua cổng.
                    </p>
                  </div>
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreeNoRefund}
                      onChange={(e) => setAgreeNoRefund(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-blue-700 focus:ring-blue-600 border-amber-400"
                    />
                    <span className="text-xs font-bold text-slate-800">
                      Tôi đồng ý với chính sách: {ticketType} chỉ được hoàn tiền trong vòng {getRefundWindowLabel(ticketType)} kể từ lúc mua nếu chưa quét qua cổng.
                    </span>
                  </label>
                </div>

                {/* Price & Submit */}
                <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 font-semibold">
                      Khoảng cách: {calculatedFare.distance} ga • Tạm tính:{' '}
                      {calculatedFare.subtotal.toLocaleString('vi-VN')}đ
                      {calculatedFare.promoDiscount > 0 && (
                        <span className="text-emerald-600 font-bold">
                          {' '}
                          • Giảm: -{calculatedFare.promoDiscount.toLocaleString('vi-VN')}đ
                        </span>
                      )}
                    </p>
                    <p className="text-2xl font-extrabold text-blue-700">
                      {calculatedFare.total.toLocaleString('vi-VN')}đ
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={!agreeNoRefund || busy || !dbReady || Boolean(checkout)}
                    className={`px-8 py-3.5 rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 ${
                      agreeNoRefund
                        ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white hover:opacity-95 cursor-pointer'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    Thanh toán mô phỏng
                  </button>
                </div>
              </form>

              {/* Right Column: Generated QR Ticket Preview */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col items-center justify-center text-center">
                {generatedTicket ? (
                  <div className="w-full space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4" />
                      Đã xuất vé Metro Quý Công
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Vé điện tử QR
                    </h3>
                    <div className="flex justify-center">
                      <TicketQRCode code={generatedTicket.qrCode} size={160} />
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-4 text-left space-y-2 text-xs border border-slate-100">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Mã vé:</span>
                        <span className="font-bold text-slate-900">{generatedTicket.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Hành trình:</span>
                        <span className="font-bold text-slate-900 text-right">
                          {generatedTicket.fromStation} → {generatedTicket.toStation}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Loại vé:</span>
                        <span className="font-bold text-blue-700">
                          {generatedTicket.ticketType} (x{generatedTicket.quantity})
                          {generatedTicket.isStudent ? ' • Sinh viên' : ''}
                        </span>
                      </div>
                      {generatedTicket.isStudent && (
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Trường / MSSV:</span>
                          <span className="font-bold text-indigo-700 text-right">
                            {generatedTicket.studentUniversity} ({generatedTicket.studentIdCode})
                          </span>
                        </div>
                      )}
                      {generatedTicket.promoCode && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Mã giảm giá:</span>
                          <span className="font-bold text-emerald-700">
                            {generatedTicket.promoCode} (-{generatedTicket.promoDiscount?.toLocaleString('vi-VN')}đ)
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-slate-500">Tổng tiền:</span>
                        <span className="font-bold text-slate-900">
                          {generatedTicket.totalPrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy || generatedTicket.usageStatus !== 'Còn hiệu lực'}
                      onClick={() => handleToggleGateScan(generatedTicket.id)}
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all"
                    >
                      <ScanLine className="w-4 h-4 text-teal-400" />
                      Mô phỏng quét QR qua cổng ga
                    </button>
                    <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold border border-amber-200">
                      Hoàn tiền trong {getRefundWindowLabel(generatedTicket.ticketType)}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3 py-10">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <QrCode className="w-8 h-8" />
                    </div>
                    <h3 className="text-base font-bold text-slate-700">
                      Chưa có vé vừa tạo
                    </h3>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto">
                      Chọn ga đi, ga đến, đồng ý chính sách hoàn tiền và thanh toán để nhận mã vé QR Metro Quý Công.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MY TICKETS */}
          {customerTab === 'tickets' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-slate-900">
                  Vé của tôi (QR) ({myTickets.length})
                </h2>
                <span className="text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                  Chính sách hoàn tiền (nếu chưa quét qua cổng): vé lượt 15 phút, vé ngày 1 ngày, vé tháng 3 ngày
                </span>
              </div>

              {myTickets.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                  <Ticket className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-600">
                    Bạn chưa có vé Metro Quý Công nào. Hãy đặt vé ngay!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {myTickets.map((ticket) => {
                    const currentUsage = ticket.usageStatus || 'Còn hiệu lực';
                    const isRefunded = currentUsage === 'Đã hoàn tiền';
                    const isScanned = ticket.scanCount > 0 || currentUsage === 'Đã sử dụng';
                    const tripsLeft = ticket.remainingTrips ?? ticket.quantity ?? 1;
                    const extraPrice = getExtraTripPrice(ticket);
                    const refundMs = getRefundRemainingMs(ticket);
                    const canRefund = !isRefunded && !isScanned && refundMs > 0;

                    return (
                      <div
                        key={ticket.id}
                        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                                {ticket.ticketType} • {ticket.ticketType === 'Vé lượt' ? `Còn ${tripsLeft} chuyến` : ticket.usageStatus === 'Còn hiệu lực' ? 'Không giới hạn' : ticket.usageStatus}
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                                  ticket.isRefunded
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : currentUsage === 'Còn hiệu lực'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}
                              >
                                {currentUsage}
                              </span>
                            </div>
                            <h3 className="text-sm font-extrabold text-slate-900 mt-2.5 flex items-center gap-1.5 flex-wrap">
                              <span>{ticket.fromStation}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-teal-600" />
                              <span>{ticket.toStation}</span>
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              Mã vé: <span className="font-bold text-slate-700">{ticket.id}</span>
                            </p>
                            {ticket.isStudent && (
                              <p className="text-[11px] font-bold text-indigo-700 mt-1">
                                🎓 {ticket.studentUniversity} • {ticket.studentIdCode}
                              </p>
                            )}
                            {ticket.promoCode && (
                              <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                                🏷️ Mã {ticket.promoCode} (-{ticket.promoDiscount?.toLocaleString('vi-VN')}đ)
                              </p>
                            )}
                            <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {ticket.createdAt}
                            </p>
                            <DemoClockInfo order={ticket}/>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectedTicket(ticket)}
                            title="Xem chi tiết QR"
                            className="shrink-0 hover:scale-105 transition-transform"
                          >
                            <TicketQRCode code={ticket.qrCode} size={84} />
                          </button>
                        </div>

                        <div className="pt-3 border-t border-slate-100 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-slate-900">
                              {ticket.totalPrice.toLocaleString('vi-VN')}đ
                            </span>
                            {ticket.isRefunded ? (
                              <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold border border-rose-200">
                                Đã hoàn tiền
                              </span>
                            ) : canRefund ? (
                              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200">
                                Còn {formatCountdown(refundMs)} để hoàn tiền
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-[11px] font-bold border border-slate-200">
                                {isScanned ? 'Không thể hoàn tiền' : 'Hết hạn hoàn tiền'}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setInspectedTicket(ticket)}
                              className="py-2 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              Xem vé QR
                            </button>
                            <button
                              type="button"
                              disabled={busy || ticket.usageStatus !== 'Còn hiệu lực'}
                              onClick={() => handleToggleGateScan(ticket.id)}
                              className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                                ticket.isRefunded
                                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                              }`}
                            >
                              <ScanLine className="w-3.5 h-3.5 text-teal-600" />
                              Mô phỏng quét QR
                            </button>
                          </div>

                          {!ticket.isRefunded && (
                            <div className="flex gap-2">
                              {ticket.ticketType === 'Vé lượt' && ticket.quantity < 20 && <button
                                type="button"
                                onClick={() => setAddTripTicket(ticket)}
                                className="flex-1 py-2 px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-all"
                              >
                                + Thêm chuyến (+{extraPrice.toLocaleString('vi-VN')}đ)
                              </button>}
                              {canRefund && (
                                <button
                                  type="button"
                                  onClick={() => handleRefundTicket(ticket.id)}
                                  className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shrink-0"
                                >
                                  Hoàn tiền
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ROUTE & STATIONS */}
          {customerTab === 'routes' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Tra cứu tuyến & Nhà ga Metro Quý Công
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Tuyến Metro Quý Công 01: Ga Quý Công Trung Tâm ↔ Ga Bến Xe Suối Tiên • Tần suất: 5 - 10 phút/chuyến • Giờ chạy: 05:00 - 23:30
                  </p>
                </div>
                <div className="relative w-full lg:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên nhà ga..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredStations.map((st) => (
                  <div
                    key={st.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-[11px] font-bold text-blue-700">{st.id} • {st.line}</p>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5">{st.name}</h3>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {st.hours} • 5-10 phút/chuyến
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                        st.status === 'Hoạt động'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {st.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      )}

      {/* ====================================================================
          ADMIN PORTAL
      ==================================================================== */}
      {portal === 'admin' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Admin Sub-navigation */}
          <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
            <button
              type="button"
              onClick={() => setAdminTab('dashboard')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                adminTab === 'dashboard'
                  ? 'bg-slate-900 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Tổng quan & Doanh thu
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('stations')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                adminTab === 'stations'
                  ? 'bg-slate-900 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Building2 className="w-4 h-4" />
              Quản lý Nhà ga & Giá vé ({stations.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('orders')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                adminTab === 'orders'
                  ? 'bg-slate-900 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-4 h-4" />
              Quản lý Đơn hàng & Vé ({orders.length})
            </button>
            <button type="button" onClick={() => setAdminTab('accounts')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 ${adminTab === 'accounts' ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}>
              <User className="w-4 h-4" /> Tài khoản ({accounts.length})
            </button>
          </div>

          {adminTab === 'accounts' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              <h3 className="font-extrabold text-slate-900">Quản lý tài khoản</h3>
              <p className="text-xs text-rose-700">Chỉ xóa tài khoản thử nghiệm: thao tác xóa cả vé, đơn hàng và giao dịch.</p>
              <input value={accountSearch} onChange={e => setAccountSearch(e.target.value)} placeholder="Tìm tên, email..." className="w-full rounded-xl border border-slate-200 p-2 text-sm" />
              <div className="overflow-x-auto"><table className="w-full text-left text-sm">
                <thead className="bg-slate-50"><tr>{['Tên', 'Email', 'Vai trò', 'Đơn hàng', 'Thao tác'].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead>
                <tbody>{accounts.filter(a => `${a.name} ${a.email}`.toLowerCase().includes(accountSearch.toLowerCase())).map(a => <tr key={a.id} className="border-t border-slate-100">
                  <td className="p-3">{a.name}</td><td className="p-3">{a.email}</td><td className="p-3">{a.role === 'admin' ? 'Admin' : 'Khách hàng'}</td>
                  <td className="p-3">{a.order_count}</td><td className="p-3"><div className="flex gap-2 flex-wrap">{a.role === 'customer' && <button type="button" onClick={()=>setSelectedAccountId(a.id)} className="rounded-lg bg-blue-50 text-blue-700 font-bold px-3 py-1.5">Xem chi tiết</button>}{a.role === 'customer' && <button disabled={busy} type="button" onClick={() => handleDeleteAccount(a)} className="rounded-lg bg-rose-600 text-white font-bold px-3 py-1.5">Xóa</button>}</div></td>
                </tr>)}</tbody>
              </table></div>
              {accounts.find(a=>a.id===selectedAccountId) && <AdminCustomer account={accounts.find(a=>a.id===selectedAccountId)} orders={orders} busy={busy} onAction={handleManageTicket} onInspect={setInspectedTicket} onClose={()=>setSelectedAccountId(null)}/>}
            </section>
          )}

          {/* ADMIN TAB 1: DASHBOARD */}
          {adminTab === 'dashboard' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-xs font-bold text-slate-500 uppercase">Tổng doanh thu</p>
                  <h3 className="text-2xl font-extrabold text-blue-700 mt-1.5">
                    {totalRevenue.toLocaleString('vi-VN')}đ
                  </h3>
                  <p className="text-xs text-emerald-600 font-semibold mt-2">
                    Metro Quý Công • Cập nhật realtime
                  </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-xs font-bold text-slate-500 uppercase">Vé đã bán</p>
                  <h3 className="text-2xl font-extrabold text-slate-900 mt-1.5">
                    {ticketsSold} vé
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold mt-2">
                    {paidOrders.length} đơn đã thanh toán • {refundedCount} đơn đã hoàn
                  </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-xs font-bold text-slate-500 uppercase">Lượt qua cổng</p>
                  <h3 className="text-2xl font-extrabold text-teal-600 mt-1.5">
                    {gateScansCount} lượt
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold mt-2">
                    Nhà ga hoạt động: {activeStationsCount} / {stations.length}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-indigo-200 shadow-sm">
                  <p className="text-xs font-bold text-slate-500 uppercase">Tỷ lệ vé sinh viên</p>
                  <h3 className="text-2xl font-extrabold text-indigo-700 mt-1.5">
                    {studentTicketRatio}%
                  </h3>
                  <p className="text-xs text-amber-700 font-semibold mt-2">
                    Hoàn tiền: lượt 15 phút, ngày 1 ngày, tháng 3 ngày (chưa quét)
                  </p>
                </div>
              </div>

              {/* 7-Day Revenue Bar Chart */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Biểu đồ doanh thu 7 ngày - Metro Quý Công
                    </h3>
                    <p className="text-xs text-slate-500">Tính từ đơn hàng thực tế (không gồm vé đã hoàn) • Đơn vị: VNĐ</p>
                  </div>
                </div>
                <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6">
                  {revenue7Days.map((item) => {
                    const heightPct = Math.round((item.value / revenueMax) * 100);
                    return (
                      <div key={item.key} title={`${item.value.toLocaleString('vi-VN')}đ`} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <span className="text-[11px] font-bold text-slate-600">{item.label}</span>
                        <div className="w-full max-w-[48px] bg-slate-100 rounded-t-xl h-full flex items-end overflow-hidden">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className="w-full bg-gradient-to-t from-blue-700 to-teal-500 rounded-t-xl transition-all duration-500"
                          />
                        </div>
                        <span className="text-[10px] sm:text-xs font-bold text-slate-700 text-center whitespace-nowrap">{item.day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ADMIN TAB 2: STATION & FARE MANAGEMENT */}
          {adminTab === 'stations' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Add Station Form */}
                <form
                  onSubmit={handleAddStation}
                  className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-end"
                >
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                      Tên nhà ga mới
                    </label>
                    <input
                      type="text"
                      required
                      value={newStationName}
                      onChange={(e) => setNewStationName(e.target.value)}
                      placeholder="VD: Ga Quý Công Đông"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div className="w-full sm:w-44">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                      Giờ hoạt động
                    </label>
                    <input
                      type="text"
                      value={newStationHours}
                      onChange={(e) => setNewStationHours(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-all shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm nhà ga
                  </button>
                </form>

                {/* Base Fare Configuration Form */}
                <form
                  onSubmit={handleUpdateBaseFare}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase mb-1">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-blue-700" />
                      Giá cơ bản mỗi chặng (VNĐ)
                    </label>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      required
                      value={fareInput}
                      onChange={(e) => setFareInput(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                  >
                    Lưu bảng giá ({baseFarePerStation.toLocaleString('vi-VN')}đ/chặng)
                  </button>
                </form>
              </div>

              {/* Promo Code Management */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-teal-600" />
                    Quản lý Mã giảm giá ({promoCodes.length})
                  </h3>
                </div>
                <form onSubmit={handleAddPromoCode} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Mã Code</label>
                    <input
                      type="text"
                      required
                      value={newPromoCode}
                      onChange={(e) => setNewPromoCode(e.target.value)}
                      placeholder="VD: SINHVIEN15"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Loại giảm</label>
                    <select
                      value={newPromoType}
                      onChange={(e) => setNewPromoType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                    >
                      <option value="percent">Phần trăm (%)</option>
                      <option value="fixed">Số tiền (VNĐ)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Giá trị</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={newPromoValue}
                      onChange={(e) => setNewPromoValue(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Mô tả</label>
                    <input
                      type="text"
                      value={newPromoDesc}
                      onChange={(e) => setNewPromoDesc(e.target.value)}
                      placeholder="Giảm 15%..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all"
                  >
                    + Thêm mã
                  </button>
                </form>

                <div className="flex flex-wrap gap-2 pt-2">
                  {promoCodes.map((p) => (
                    <div
                      key={p.code}
                      className={`pl-3 pr-1 py-1 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                        p.active
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-slate-100 border-slate-200 text-slate-400'
                      }`}
                    >
                      <span className={p.active ? '' : 'line-through'}>{p.code}</span>
                      <span className="text-[10px] font-normal">({p.description})</span>
                      <button
                        type="button"
                        onClick={() => togglePromoStatus(p.code)}
                        className="px-2 py-0.5 rounded-lg bg-white/80 hover:bg-white border border-slate-200 text-[10px] text-slate-700"
                      >
                        {p.active ? 'Tắt' : 'Bật'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPromo({ code: p.code, type: p.type, value: String(p.value), description: p.description })}
                        className="px-2 py-0.5 rounded-lg bg-white/80 hover:bg-white border border-slate-200 text-[10px] text-blue-700"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePromo(p.code)}
                        className="px-2 py-0.5 rounded-lg bg-white/80 hover:bg-rose-50 border border-slate-200 text-[10px] text-rose-600"
                      >
                        Xóa
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stations Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                        <th className="py-3.5 px-4">Mã ga</th>
                        <th className="py-3.5 px-4">Tên nhà ga</th>
                        <th className="py-3.5 px-4">Giờ hoạt động</th>
                        <th className="py-3.5 px-4">Trạng thái</th>
                        <th className="py-3.5 px-4 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {stations.map((st) => (
                        <tr key={st.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-4 font-bold text-slate-600">{st.id}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">{st.name}</td>
                          <td className="py-3.5 px-4 text-slate-600">{st.hours}</td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                st.status === 'Hoạt động'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {st.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => toggleStationStatus(st.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Đổi trạng thái
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingStation({ id: st.id, name: st.name, hours: st.hours })}
                                className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all"
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStation(st)}
                                className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition-all"
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ADMIN TAB 3: ORDER MANAGEMENT */}
          {adminTab === 'orders' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Quản lý Đơn hàng & Vé Metro Quý Công ({filteredOrders.length})
                  </h3>
                  <p className="text-xs text-rose-700 font-semibold mt-0.5">
                    Hoàn tiền 100% nếu chưa quét qua cổng: vé lượt 15 phút, vé ngày 1 ngày, vé tháng 3 ngày
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-56">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Tìm mã vé, khách hàng, ga..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  {['all', 'Còn hiệu lực', 'Đã sử dụng', 'Hết hạn', 'Đã hoàn tiền', 'Đã thu hồi'].map((statusKey) => (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => setOrderStatusFilter(statusKey)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        orderStatusFilter === statusKey
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {statusKey === 'all' ? 'Tất cả vé' : statusKey}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="py-3.5 px-4">Mã vé</th>
                      <th className="py-3.5 px-4">Khách hàng</th>
                      <th className="py-3.5 px-4">Hành trình</th>
                      <th className="py-3.5 px-4">Loại vé</th>
                      <th className="py-3.5 px-4">Số tiền</th>
                      <th className="py-3.5 px-4">Tình trạng vé</th>
                      <th className="py-3.5 px-4">Chính sách hoàn tiền</th>
                      <th className="py-3.5 px-4 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                          Không tìm thấy đơn hàng phù hợp.
                        </td>
                      </tr>
                    )}
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-4 font-bold text-blue-700 whitespace-nowrap">
                          {order.id}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {order.customerName}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {order.fromStation} → {order.toStation}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                          <div>{order.ticketType} (x{order.quantity})</div>
                          {order.isStudent && (
                            <div className="text-[11px] font-bold text-indigo-700">
                              🎓 {order.studentUniversity} ({order.studentIdCode})
                            </div>
                          )}
                          {order.promoCode && (
                            <div className="text-[11px] font-bold text-emerald-700">
                              🏷️ {order.promoCode} (-{order.promoDiscount?.toLocaleString('vi-VN')}đ)
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {order.totalPrice.toLocaleString('vi-VN')}đ
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                              order.isRefunded
                                ? 'bg-rose-50 text-rose-700'
                                : (order.usageStatus || 'Còn hiệu lực') === 'Còn hiệu lực'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {order.usageStatus || 'Còn hiệu lực'}
                            {!order.isRefunded && !order.revokedAt && order.ticketType === 'Vé lượt' && ` • còn ${order.remainingTrips ?? order.quantity} chuyến`}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {order.revokedAt ? <span className="text-xs font-bold text-rose-700">Đã thu hồi • Không hoàn tiền</span> : order.isRefunded ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200">
                              Đã hoàn tiền 100%
                            </span>
                          ) : getRefundRemainingMs(order) > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                              <Clock className="w-3 h-3" />
                              Còn {formatCountdown(getRefundRemainingMs(order))} để hoàn
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-bold border border-slate-200">
                              <Lock className="w-3 h-3" />
                              Hết hạn hoàn tiền
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <AdminTicketActions order={order} busy={busy} onAction={handleManageTicket} onInspect={setInspectedTicket}/>
                          <DemoClockInfo order={order}/>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}