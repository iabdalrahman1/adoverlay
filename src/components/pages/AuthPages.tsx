import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { tr } from '../../i18n/translations';
import { BrandLogo } from '../common/BrandLogo';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { locale, setRoute, signInWithGoogle, completeOtpSession, notify } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const requestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setSuccess('');
    if (!email.trim() || !email.includes('@')) {
      setError(tr(locale, 'يرجى إدخال بريد إلكتروني صحيح.', 'Please enter a valid email address.'));
      return;
    }
    if (mode === 'register' && !name.trim()) {
      setError(tr(locale, 'يرجى إدخال الاسم الكامل.', 'Please enter your name.'));
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch('/api/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        error?: string;
        cooldownSec?: number;
        previewCode?: string;
      };
      if (!resp.ok) {
        setError(data.error || tr(locale, 'تعذر إرسال رمز التحقق.', 'Failed to send verification code.'));
        if (data.cooldownSec) setCooldown(data.cooldownSec);
      } else {
        setStep('otp');
        setCooldown(data.cooldownSec || 60);
        setPreviewCode(data.previewCode || null);
        setSuccess(
          data.previewCode
            ? tr(
                locale,
                'تم إنشاء رمز التحقق في وضع المعاينة (لا يوجد مزود SMTP مربوط).',
                'Verification code generated in preview mode (no SMTP provider configured).'
              )
            : tr(locale, 'تم إرسال رمز التحقق إلى بريدك الإلكتروني.', 'Verification code sent to your email.')
        );
        window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
      }
    } catch {
      setError(tr(locale, 'حدث خطأ أثناء الاتصال بالخادم.', 'Network error while contacting server.'));
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (clean && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const code = digits.join('');
    if (code.length !== 6) {
      setError(tr(locale, 'أدخل رمز التحقق المكون من 6 أرقام.', 'Please enter all 6 digits.'));
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code }),
      });
      const data = (await resp.json()) as { ok?: boolean; verified?: boolean; error?: string };
      if (!resp.ok || !data.verified) {
        setError(data.error || tr(locale, 'رمز التحقق غير صحيح.', 'Invalid verification code.'));
      } else {
        setSuccess(tr(locale, 'تم التحقق بنجاح! جارٍ فتح لوحة التحكم...', 'Verified! Opening dashboard...'));
        await completeOtpSession(email.trim(), name.trim() || undefined);
      }
    } catch {
      setError(tr(locale, 'تعذر التحقق من الرمز.', 'Failed to verify code.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50 dark:bg-[#08090D]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-7 sm:p-8 shadow-xl">
        <div className="text-center mb-6">
          <div className="inline-flex justify-center mb-3">
            <BrandLogo />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {mode === 'login' ? tr(locale, 'تسجيل الدخول', 'Sign In') : tr(locale, 'إنشاء حساب جديد', 'Create Account')}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {tr(
              locale,
              'سجّل عبر Google لحفظ إعداداتك سحابياً أو عبر رمز OTP.',
              'Continue with Google for cloud sync or verify via 6-digit email OTP.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={signInWithGoogle}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#171A24] text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {tr(locale, 'المتابعة باستخدام Google', 'Continue with Google')}
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span>{tr(locale, 'أو عبر البريد الإلكتروني', 'Or with email')}</span>
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {step === 'form' ? (
          <form onSubmit={requestOtp} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {tr(locale, 'الاسم الكامل', 'Full Name')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={tr(locale, 'أحمد العلي', 'Creator name')}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {tr(locale, 'البريد الإلكتروني', 'Email Address')}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                dir="ltr"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {tr(locale, 'كلمة المرور (اختيارية مع OTP)', 'Password (optional with OTP)')}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-bold hover:opacity-95 disabled:opacity-60 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              {loading ? tr(locale, 'جارٍ الإرسال...', 'Sending...') : tr(locale, 'إرسال رمز التحقق OTP', 'Send OTP Code')}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="space-y-4">
            {previewCode && (
              <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-center">
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  {tr(locale, 'رمز التحقق لوضع المعاينة:', 'Preview mode OTP code:')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDigits(previewCode.split(''));
                    notify('info', tr(locale, 'تمت تعبئة الرمز', 'Code filled'));
                  }}
                  className="mt-1 font-mono-num text-xl font-bold tracking-[0.25em] text-violet-600 dark:text-violet-300 cursor-pointer"
                >
                  {previewCode}
                </button>
              </div>
            )}

            <div className="grid grid-cols-6 gap-2" dir="ltr">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    inputRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !digits[i] && i > 0) {
                      inputRefs.current[i - 1]?.focus();
                    }
                  }}
                  className="h-12 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] text-center font-mono-num text-lg font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-bold hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {loading ? tr(locale, 'جارٍ التحقق...', 'Verifying...') : tr(locale, 'تحقق', 'Verify Code')}
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setDigits(['', '', '', '', '', '']);
                }}
                className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {tr(locale, 'تغيير البريد', 'Change email')}
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => requestOtp()}
                className="font-semibold text-violet-600 dark:text-violet-400 disabled:text-slate-400 cursor-pointer"
              >
                {cooldown > 0
                  ? tr(locale, `إعادة الإرسال خلال ${cooldown}ث`, `Resend in ${cooldown}s`)
                  : tr(locale, 'إعادة إرسال الرمز', 'Resend code')}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
          {mode === 'login' ? tr(locale, 'ليس لديك حساب؟', 'No account yet?') : tr(locale, 'لديك حساب بالفعل؟', 'Already have an account?')}{' '}
          <button
            type="button"
            onClick={() => setRoute(mode === 'login' ? 'register' : 'login')}
            className="font-bold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
          >
            {mode === 'login' ? tr(locale, 'إنشاء حساب', 'Create account') : tr(locale, 'تسجيل الدخول', 'Sign in')}
          </button>
        </p>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { locale, authReady, profile, updateProfile, logoutUser, setRoute, setSection } = useApp();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setUsername(profile.username || '');
      setPhotoURL(profile.photoURL || '');
    }
  }, [profile]);

  if (!authReady && !profile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 flex items-center justify-center">
        <div className="w-7 h-7 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {tr(locale, 'يرجى تسجيل الدخول لعرض ملفك الشخصي', 'Sign in to view your profile')}
        </h1>
        <button
          type="button"
          onClick={() => setRoute('login')}
          className="mt-5 px-6 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
        >
          {tr(locale, 'تسجيل الدخول', 'Sign In')}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {profile.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-brand-gradient text-white flex items-center justify-center text-2xl font-bold">
              {profile.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{profile.displayName}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              @{profile.username} · {profile.email}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {tr(locale, 'الباقة:', 'Plan:')} <span className="font-semibold text-violet-600 dark:text-violet-400">{profile.planId}</span> ·{' '}
              {tr(locale, 'تاريخ الإنشاء:', 'Joined:')}{' '}
              {new Date(profile.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={logoutUser}
          className="px-4 py-2 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/10 cursor-pointer"
        >
          {tr(locale, 'تسجيل الخروج', 'Sign Out')}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{tr(locale, 'تعديل البيانات', 'Edit Profile')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {tr(locale, 'الاسم', 'Display Name')}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {tr(locale, 'اسم المستخدم', 'Username')}
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {tr(locale, 'رابط صورة الحساب', 'Avatar URL')}
            </label>
            <input
              type="url"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              dir="ltr"
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => updateProfile({ displayName, username, photoURL })}
            className="px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
          >
            {tr(locale, 'حفظ التغييرات', 'Save Changes')}
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('account');
              setRoute('dashboard');
            }}
            className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {tr(locale, 'إدارة الاشتراك', 'Manage Subscription')}
          </button>
        </div>
      </div>
    </div>
  );
}
