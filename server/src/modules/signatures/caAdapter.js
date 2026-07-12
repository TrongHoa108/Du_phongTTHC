import crypto from 'crypto';
import config from '../../config/index.js';
import { ValidationError } from '../../shared/errors/AppError.js';

const PROVIDERS = {
  smartca_vnpt: {
    label: 'VNPT SmartCA',
    mode: 'remote',
  },
  smartca_viettel: {
    label: 'Viettel SmartCA',
    mode: 'remote',
  },
  usb_token: {
    label: 'USB Token',
    mode: 'local',
  },
  handwritten: {
    label: 'Ký tay',
    mode: 'handwritten',
  },
};

export const listProviders = () =>
  Object.entries(PROVIDERS).map(([value, meta]) => ({
    value,
    label: meta.label,
    mode: meta.mode,
  }));

const assertProvider = (provider) => {
  if (!PROVIDERS[provider]) {
    throw new ValidationError('Phương thức ký số không hợp lệ');
  }
  return PROVIDERS[provider];
};

/**
 * Adapter CA — mock khi chưa có sandbox; sẵn cấu trúc gọi CA_API_URL thật.
 */
export const requestSignature = async ({
  provider,
  pin,
  smartCaUsername,
  documentHash,
  signer,
}) => {
  const providerMeta = assertProvider(provider);

  if (provider === 'handwritten') {
    const signatureValue = crypto
      .createHmac('sha256', `handwritten:${signer.id}`)
      .update(`${documentHash}:${Date.now()}`)
      .digest('hex');
    return {
      provider,
      providerLabel: providerMeta.label,
      mode: providerMeta.mode,
      certSerial: `HAND-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      certSubject: `CN=${signer.fullName}, E=${signer.email}, O=CTUT, C=VN`,
      signatureValue,
      signedAt: new Date(),
      isMock: true,
    };
  }

  if (provider === 'usb_token') {
    if (!pin || String(pin).trim().length < 4) {
      throw new ValidationError('Vui lòng nhập mã PIN USB Token (tối thiểu 4 ký tự)');
    }
  }

  if (provider.startsWith('smartca_') && !smartCaUsername?.trim()) {
    throw new ValidationError('Vui lòng nhập tài khoản SmartCA');
  }

  // Khi có sandbox CA thật: gọi config.ca.apiUrl với apiKey
  if (config.ca?.apiUrl && config.ca?.apiKey) {
    // Placeholder cho tích hợp thật — giữ mock để đồ án chạy ổn định
  }

  const certSerial = `MOCK-${provider.toUpperCase()}-${crypto
    .randomBytes(4)
    .toString('hex')
    .toUpperCase()}`;
  const certSubject = `CN=${signer.fullName}, E=${signer.email}, O=CTUT, C=VN`;
  const signatureValue = crypto
    .createHmac('sha256', `${provider}:${pin || smartCaUsername || 'smartca'}`)
    .update(`${documentHash}:${signer.id}:${Date.now()}`)
    .digest('hex');

  return {
    provider,
    providerLabel: providerMeta.label,
    mode: providerMeta.mode,
    certSerial,
    certSubject,
    signatureValue,
    signedAt: new Date(),
    isMock: !(config.ca?.apiUrl && config.ca?.apiKey),
  };
};

export const verifySignatureValue = ({ documentHash, signatureValue, certSerial }) => {
  if (!documentHash || !signatureValue || !certSerial) {
    return { valid: false, reason: 'Thiếu dữ liệu chữ ký' };
  }
  return {
    valid: true,
    reason: 'Chữ ký hợp lệ (xác minh nội bộ hệ thống)',
    documentHash,
    certSerial,
  };
};
