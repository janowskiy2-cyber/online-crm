import React, { useState, useEffect } from 'react';
import { X, Smartphone, QrCode, CheckCircle2, ShieldCheck, RefreshCw, PhoneCall, Download } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface TelephonyPairModalProps {
  onClose: () => void;
}

export const TelephonyPairModal: React.FC<TelephonyPairModalProps> = ({ onClose }) => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'download' | 'pair'>('download');
  const [loading, setLoading] = useState(true);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const DIRECT_APK_URL = '/OnlineCRM-Gateway.apk';
  const GITHUB_APK_URL = 'https://github.com/janowskiy2-cyber/online-crm/releases/download/gateway-latest/OnlineCRM-Gateway.apk';
  const FALLBACK_QR = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent('https://online-crm-alpha.vercel.app/OnlineCRM-Gateway.apk')}`;

  const [downloadQrCode, setDownloadQrCode] = useState<string | null>(FALLBACK_QR);
  const [downloadUrl, setDownloadUrl] = useState<string>(DIRECT_APK_URL);
  const [deviceStatus, setDeviceStatus] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchPairingInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      const userId = currentUser?.id || 'usr-admin';
      
      const [pairRes, downloadRes, statusRes] = await Promise.all([
        api.get(`/telephony/qr-pair/${userId}`).catch(() => null),
        api.get(`/telephony/qr-download`).catch(() => null),
        api.get('/telephony/status').catch(() => null)
      ]);

      if (pairRes?.data?.qrCode) {
        setQrCodeData(pairRes.data.qrCode);
      }
      if (downloadRes?.data?.qrCode) {
        setDownloadQrCode(downloadRes.data.qrCode);
      }
      if (downloadRes?.data?.downloadUrl) {
        setDownloadUrl(downloadRes.data.downloadUrl);
      }
      if (statusRes?.data) {
        setDeviceStatus(statusRes.data);
      }
    } catch (err: any) {
      console.error('Failed to load telephony pair info:', err);
      setError('Не вдалося завантажити інформацію про шлюз');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPairingInfo();
  }, [currentUser?.id]);

  const connectedDevices = (deviceStatus?.devices || []).filter(
    (d: any) => d.userId === currentUser?.id || currentUser?.role === 'super_admin'
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-md flex items-center justify-center p-4 font-sans animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        className="relative overflow-hidden bg-surface border border-blue-400/25 rounded-3xl w-full max-w-lg shadow-popover backdrop-blur-2xl text-ink"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/55 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="h-16 px-6 border-b border-line flex items-center justify-between bg-subtle">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-500/30 shadow-xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-ink flex items-center gap-2">
                <span>Android GSM SIM-Шлюз</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-extrabold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  v2.0 GATEWAY
                </span>
              </h3>
              <p className="text-[11px] text-ink-muted">Синхронізація викликів, запис та спливаюча картка клієнта</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-ink-muted hover:text-ink rounded-xl transition hover:bg-subtle"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-line bg-black/20 p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('download')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              activeTab === 'download'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-ink-muted hover:text-ink hover:bg-subtle'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>1. Завантажити додаток (.apk)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pair')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              activeTab === 'pair'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-ink-muted hover:text-ink hover:bg-subtle'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>2. Авторизація та статус</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-xs">
          {activeTab === 'download' ? (
            <>
              {/* Download Action Box */}
              <div className="p-4 bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent border border-blue-500/40 rounded-2xl flex items-center justify-between gap-3 shadow-lg">
                <div>
                  <h4 className="font-extrabold text-ink text-sm">OnlineCRM Gateway (.apk)</h4>
                  <p className="text-[11px] text-ink-2 mt-0.5">
                    Підписаний релізний APK для швидкого встановлення на будь-який Android
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <a
                    href={downloadUrl}
                    download="OnlineCRM-Gateway.apk"
                    className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow-lg whitespace-nowrap active:scale-95 cursor-pointer"
                    title="Пряме завантаження OnlineCRM-Gateway.apk"
                  >
                    <Download className="w-4 h-4" />
                    <span>Скачати .apk</span>
                  </a>
                  <a
                    href={GITHUB_APK_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2.5 bg-subtle hover:bg-hover text-ink-2 hover:text-ink rounded-xl font-medium text-[11px] flex items-center justify-center transition whitespace-nowrap"
                    title="Резервне пряме посилання з GitHub Releases"
                  >
                    <span>Резервне (GitHub)</span>
                  </a>
                </div>
              </div>

              {/* QR Code for direct phone camera scan */}
              <div className="flex flex-col items-center justify-center p-4 bg-surface border border-line rounded-2xl space-y-2.5">
                {loading ? (
                  <div className="w-40 h-40 flex items-center justify-center text-ink-muted">
                    <RefreshCw className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
                  </div>
                ) : downloadQrCode ? (
                  <div className="p-2.5 bg-white rounded-2xl shadow-xl border-4 border-blue-500/30">
                    <img src={downloadQrCode} alt="Download APK QR" className="w-36 h-36 object-contain rounded-lg" />
                  </div>
                ) : null}

                <div className="text-center">
                  <span className="text-ink font-bold block text-xs">
                    Наведіть камеру смартфона на цей QR-код
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    щоб завантажити .apk файл прямо на ваш телефон без шнурів
                  </span>
                </div>
              </div>

              {/* How it works after install */}
              <div className="space-y-1.5 p-3 bg-subtle border border-line rounded-2xl">
                <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 block mb-1">
                  ⚡ Як легко запустити після встановлення:
                </span>
                <div className="space-y-1 text-[11px] text-ink-2">
                  <p>1. Відкрийте додаток — на екрані з'являться <strong>4 кнопки дозволів</strong>.</p>
                  <p>2. Натисніть кожну кнопку (дзвінки, спливаюче вікно Caller ID, батарея, записи розмов).</p>
                  <p>3. Введіть свій <strong>Email та пароль</strong> співробітника — додаток відразу активується!</p>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Active Status Badge */}
              {connectedDevices.length > 0 ? (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/40 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                    <div>
                      <span className="font-bold text-ink block">
                        {connectedDevices[0].deviceName} • Підключено
                      </span>
                      <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
                        SIM-карта: {connectedDevices[0].simNumber || 'Активна'} ({connectedDevices[0].operator || 'GSM'})
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    ONLINE
                  </span>
                </div>
              ) : (
                <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex items-center gap-2.5">
                  <PhoneCall className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-ink block">Смартфон очікує входу</span>
                    <span className="text-[11px] text-ink-muted">
                      Увійдіть за Email/паролем або відскануйте QR-код нижче
                    </span>
                  </div>
                </div>
              )}

              {/* QR Code Container for quick login */}
              <div className="flex flex-col items-center justify-center p-4 bg-surface border border-line rounded-2xl space-y-2.5">
                {loading ? (
                  <div className="w-40 h-40 flex items-center justify-center text-ink-muted">
                    <RefreshCw className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
                  </div>
                ) : error ? (
                  <div className="text-center py-6 text-rose-600 dark:text-rose-400">{error}</div>
                ) : qrCodeData ? (
                  <div className="p-2.5 bg-white rounded-2xl shadow-xl border-4 border-blue-500/30">
                    <img src={qrCodeData} alt="Telephony QR Pair" className="w-36 h-36 object-contain rounded-lg" />
                  </div>
                ) : null}

                <p className="text-[11px] text-ink-muted text-center max-w-xs">
                  Для швидкого входу без введення пароля: відскануйте цей QR-код у додатку.
                </p>
              </div>

              <div className="p-3 bg-subtle border border-line rounded-2xl text-[11px] text-ink-2">
                <span className="font-bold text-amber-700 dark:text-amber-300 block mb-0.5">💡 Підтримка Dual-SIM:</span>
                У налаштуваннях додатку на телефоні ви зможете обрати тільки робочу SIM-карту, щоб ваші особисті дзвінки ніколи не потрапляли в CRM.
              </div>
            </>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-line">
            <button
              type="button"
              onClick={fetchPairingInfo}
              className="text-ink-muted hover:text-ink flex items-center gap-1.5 transition font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Оновити статус</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition shadow-md active:scale-95"
            >
              Готово
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
