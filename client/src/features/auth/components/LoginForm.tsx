import { useState, useEffect } from 'react';
import { Form, Input, Button, Card, Checkbox, Tabs, Select, Alert, Steps, Spin, Badge, Divider, message } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import {
  UserOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  MailOutlined,
  KeyOutlined,
  MobileOutlined,
  LoadingOutlined,
  UsbOutlined,
  GoogleOutlined,
  EyeOutlined,
  EyeInvisibleOutlined
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { login, loginWithGoogle, setUser } from '../store/authSlice';
import { ROLES, ROLE_LABELS, type Role } from '@/shared/constants/roles';
import { tokenStorage } from '@/services/storage/tokenStorage';
import { standardEmailRule } from '@/shared/utils/ctutEmail';
import { getErrorMessage } from '@/shared/utils/errorHandler';
import { stripAllWhitespace } from '@/shared/utils/formInput';
import { FORGOT_PASSWORD_EMAIL_KEY } from '../constants/authStorage';
import { AUTH_INPUT_MAX_LENGTH, authInputMaxLengthRule } from '../constants/authValidation';

// Demo credentials for quick login
const DEMO_ACCOUNTS = [
  {
    role: ROLES.STUDENT,
    label: 'Sinh viên',
    email: 'sinhvien@student.ctuet.edu.vn',
    password: 'Student@123',
    fullName: 'Nguyễn Văn An',
    studentId: 'SV20260001',
    faculty: 'Khoa Công nghệ Thông tin',
    badgeColor: 'blue'
  },
  {
    role: ROLES.ACADEMIC_ADVISOR,
    label: 'Cố vấn học tập',
    email: 'nthoahttt2211016@student.ctuet.edu.vn',
    password: 'Advisor@123',
    fullName: 'ThS. Trần Quốc Bình',
    department: 'Bộ môn Khoa học Máy tính',
    badgeColor: 'cyan'
  },
  {
    role: ROLES.DEPARTMENT_CHAIR,
    label: 'Trưởng bộ môn',
    email: 'assistant@student.ctuet.edu.vn',
    password: 'Assistant@123',
    fullName: 'Lê Thanh Hương',
    faculty: 'Khoa Điện tử Viễn thông',
    badgeColor: 'purple'
  },
  {
    role: ROLES.FACULTY_MANAGER,
    label: 'Trưởng khoa',
    email: 'manager@student.ctuet.edu.vn',
    password: 'Manager@123',
    fullName: 'PGS. TS. Nguyễn Văn Hùng',
    faculty: 'Khoa Công nghệ Thông tin',
    badgeColor: 'geekblue'
  },
  {
    role: ROLES.STUDENT_AFFAIRS,
    label: 'Phòng CTSV',
    email: 'ctsv@student.ctuet.edu.vn',
    password: 'Ctsv@123',
    fullName: 'Đỗ Thị Kim Oanh',
    department: 'Phòng Công tác Học sinh Sinh viên',
    badgeColor: 'orange'
  },
  {
    role: ROLES.PRINCIPAL,
    label: 'Hiệu trưởng',
    email: 'principal@student.ctuet.edu.vn',
    password: 'Principal@123',
    fullName: 'GS. TS. Phạm Hoàng Hải',
    badgeColor: 'gold'
  },
  {
    role: ROLES.OFFICE_STAFF,
    label: 'Nhân viên văn phòng',
    email: 'staff@student.ctuet.edu.vn',
    password: 'Staff@123',
    fullName: 'Nguyễn Minh Châu',
    department: 'Văn phòng Trường',
    badgeColor: 'magenta'
  },
  {
    role: ROLES.ADMIN,
    label: 'Quản trị viên',
    email: 'admin@student.ctuet.edu.vn',
    password: 'Admin@123',
    fullName: 'Quản trị viên Hệ thống',
    badgeColor: 'red'
  }
];

export function LoginForm() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, error, isAuthenticated, isInitializing } = useAppSelector((state) => state.auth);

  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState<'credentials' | 'digital_signature'>('credentials');
  const [sigType, setSigType] = useState<'usb' | 'smartca'>('usb');

  // Custom states for login and simulation flow
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [simStep, setSimStep] = useState<number>(-1);
  const [simulating, setSimulating] = useState<boolean>(false);
  const [smartCACountdown, setSmartCACountdown] = useState<number>(120);
  const [smartCAPending, setSmartCAPending] = useState<boolean>(false);

  // Digital Signature fields
  const [selectedTokenCert, setSelectedTokenCert] = useState<string>('cert1');
  const [tokenPin, setTokenPin] = useState<string>('');
  const [smartCAUsername, setSmartCAUsername] = useState<string>('');
  const [smartCAProvider, setSmartCAProvider] = useState<string>('vnpt');
  const googleLoginEnabled = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  // Redirect if already logged in
  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, isInitializing, navigate]);

  // Sync state errors with redux state errors
  useEffect(() => {
    if (error) {
      setErrorMessage(error);
    } else {
      setErrorMessage(null);
    }
  }, [error]);

  useEffect(() => {
    const message = (location.state as { message?: string } | null)?.message;
    if (message) {
      setErrorMessage(message);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  // Countdown timer for SmartCA verification
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (smartCAPending && smartCACountdown > 0) {
      timer = setInterval(() => {
        setSmartCACountdown((prev) => prev - 1);
      }, 1000);
    } else if (smartCACountdown === 0) {
      setSmartCAPending(false);
      setErrorMessage('Hết thời gian xác nhận trên ứng dụng SmartCA. Vui lòng thử lại.');
    }
    return () => clearInterval(timer);
  }, [smartCAPending, smartCACountdown]);

  const handleForgotPasswordClick = async () => {
    setErrorMessage(null);
    try {
      await form.validateFields(['email']);
      const email = String(form.getFieldValue('email')).trim();
      sessionStorage.setItem(FORGOT_PASSWORD_EMAIL_KEY, email);
      navigate('/auth/forgot-password', { state: { email } });
    } catch {
      setErrorMessage('Vui lòng nhập địa chỉ email ở form đăng nhập trước khi quên mật khẩu.');
    }
  };

  // Login handler
  const handleLoginSubmit = async (values: { email: string; password: string; remember?: boolean }) => {
    setErrorMessage(null);
    try {
      await dispatch(login({
        email: stripAllWhitespace(values.email) as string,
        password: stripAllWhitespace(values.password) as string,
        rememberMe: values.remember ?? false,
      })).unwrap();
      navigate('/dashboard');
    } catch (err: unknown) {
      setErrorMessage(typeof err === 'string' ? err : getErrorMessage(err));
    }
  };

  const handleGoogleLogin = async (credentialResponse: CredentialResponse) => {
    setErrorMessage(null);
    if (!credentialResponse.credential) {
      setErrorMessage('Không nhận được xác thực Google. Vui lòng thử lại.');
      return;
    }

    try {
      const authData = await dispatch(loginWithGoogle({
        idToken: credentialResponse.credential,
        rememberMe: form.getFieldValue('remember') ?? false,
      })).unwrap();
      message.success(
        authData.linkedGoogleNow
          ? 'Đã liên kết tài khoản với Google và đăng nhập thành công'
          : 'Đăng nhập Google thành công',
      );
      navigate('/dashboard');
    } catch (err: unknown) {
      setErrorMessage(typeof err === 'string' ? err : getErrorMessage(err));
    }
  };

  // Quick Login Trigger
  const handleQuickLogin = (account: typeof DEMO_ACCOUNTS[0]) => {
    form.setFieldsValue({
      email: account.email,
      password: account.password
    });
    setActiveTab('credentials');

    // Auto submit form with a visual delay
    setSimulating(true);
    setTimeout(() => {
      setSimulating(false);
      handleLoginSubmit({ email: account.email, password: account.password });
    }, 800);
  };

  // USB Token Login Flow Simulation
  const handleUSBLogin = () => {
    if (!tokenPin) {
      setErrorMessage('Vui lòng nhập mã PIN của USB Token');
      return;
    }
    setErrorMessage(null);
    setSimulating(true);
    setSimStep(0);

    const steps = [
      'Đang kết nối USB Token...',
      'Đọc thông tin chứng thư số...',
      'Kiểm tra hiệu lực chữ ký điện tử...',
      'Ký số thử thách (Challenge Signature)...',
      'Đang hoàn tất xác thực đăng nhập...'
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep++;
      if (currentStep < steps.length) {
        setSimStep(currentStep);
      } else {
        clearInterval(interval);
        setSimulating(false);
        setSimStep(-1);

        // Log in the selected cert user
        let userRole: Role = ROLES.STUDENT;
        let selectedAcc = DEMO_ACCOUNTS[0];

        if (selectedTokenCert === 'cert2') {
          userRole = ROLES.FACULTY_MANAGER;
          selectedAcc = DEMO_ACCOUNTS.find(a => a.role === ROLES.FACULTY_MANAGER) || DEMO_ACCOUNTS[0];
        } else if (selectedTokenCert === 'cert3') {
          userRole = ROLES.PRINCIPAL;
          selectedAcc = DEMO_ACCOUNTS.find(a => a.role === ROLES.PRINCIPAL) || DEMO_ACCOUNTS[0];
        }

        const mockUserObj = {
          _id: `mock_sig_${userRole}`,
          email: selectedAcc.email,
          fullName: selectedAcc.fullName,
          role: userRole,
          faculty: (selectedAcc as any).faculty,
          department: (selectedAcc as any).department,
        };

        tokenStorage.setAccessToken('mock_sig_access_token');
        tokenStorage.setRefreshToken('mock_sig_refresh_token');
        dispatch(setUser(mockUserObj));
        navigate('/dashboard');
      }
    }, 700);
  };

  // SmartCA login request trigger
  const handleSmartCARequest = () => {
    if (!smartCAUsername) {
      setErrorMessage('Vui lòng nhập Số định danh (CCCD/SĐT hoặc Email)');
      return;
    }
    setErrorMessage(null);
    setSmartCAPending(true);
    setSmartCACountdown(120);
  };

  // Simulate remote approval action
  const handleSimulateSmartCAApprove = () => {
    setSmartCAPending(false);
    setSimulating(true);
    setSimStep(3); // jump to signing

    setTimeout(() => {
      setSimulating(false);
      setSimStep(-1);

      // SmartCA Mock User - Default to Faculty Manager or Student depending on username info
      const isManager = smartCAUsername.includes('admin') || smartCAUsername.includes('manager');
      const targetAcc = DEMO_ACCOUNTS.find(a => a.role === (isManager ? ROLES.FACULTY_MANAGER : ROLES.STUDENT)) || DEMO_ACCOUNTS[0];

      const mockUserObj = {
        _id: `mock_smartca_${targetAcc.role}`,
        email: targetAcc.email,
        fullName: targetAcc.fullName,
        role: targetAcc.role,
        faculty: (targetAcc as any).faculty,
        department: (targetAcc as any).department,
      };

      tokenStorage.setAccessToken('mock_smartca_access_token');
      tokenStorage.setRefreshToken('mock_smartca_refresh_token');
      dispatch(setUser(mockUserObj));
      navigate('/dashboard');
    }, 1000);
  };

  return (
    <div className="w-full max-w-lg px-4 md:px-8 py-6">

      {/* Dynamic Header on mobile */}
      <div className="text-center mb-8 lg:hidden">
        <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-2xl shadow-lg mb-3">
          <SafetyCertificateOutlined className="text-white text-3xl animate-pulse" />
        </div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white uppercase tracking-wide">
          Hệ Thống Thủ Tục Hành Chính
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ - Tích hợp Chữ ký số
        </p>
      </div>

      <Card className="border border-slate-200 dark:border-slate-700 shadow-xl rounded-2xl bg-white dark:bg-slate-800/80 backdrop-blur transition-colors duration-300">

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Đăng nhập</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Đăng nhập bằng tài khoản được cấp từ hệ thống</p>
        </div>

        {errorMessage && (
          <Alert
            message={errorMessage}
            type="error"
            showIcon
            closable
            className="mb-4 text-xs font-medium rounded-lg"
            onClose={() => setErrorMessage(null)}
          />
        )}

        <Tabs
          activeKey={activeTab}
          onChange={(key: any) => {
            setActiveTab(key);
            setErrorMessage(null);
          }}
          className="border-b dark:border-slate-800"
          items={[
            {
              key: 'credentials',
              label: (
                <span className="flex items-center space-x-2 text-sm font-semibold dark:text-slate-200">
                  <UserOutlined />
                  <span>Tài khoản</span>
                </span>
              ),
              children: (
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleLoginSubmit}
                  requiredMark={false}
                  className="pt-4"
                >
                  <Form.Item
                    name="email"
                    label={<span className="text-slate-600 dark:text-slate-300 font-medium">Địa chỉ Email</span>}
                    normalize={stripAllWhitespace}
                    rules={[
                      { required: true, message: 'Vui lòng nhập Email' },
                      { type: 'email', message: 'Email không đúng định dạng' },
                      standardEmailRule,
                      authInputMaxLengthRule,
                    ]}
                  >
                    <Input
                      prefix={<MailOutlined className="text-slate-400 mr-2" />}
                      placeholder="vidu@gmail.com"
                      maxLength={AUTH_INPUT_MAX_LENGTH}
                      className="h-11 rounded-lg border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </Form.Item>

                  <Form.Item
                    name="password"
                    label={<span className="text-slate-600 dark:text-slate-300 font-medium">Mật khẩu</span>}
                    normalize={stripAllWhitespace}
                    rules={[
                      { required: true, message: 'Vui lòng nhập mật khẩu' },
                      { min: 6, message: 'Mật khẩu phải chứa ít nhất 6 ký tự' },
                      authInputMaxLengthRule,
                    ]}
                  >
                    <Input.Password
                      prefix={<LockOutlined className="text-slate-400 mr-2" />}
                      placeholder="••••••••"
                      maxLength={AUTH_INPUT_MAX_LENGTH}
                      iconRender={(visible) => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)}
                      className="h-11 rounded-lg border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    />
                  </Form.Item>

                  <div className="flex justify-between items-center mb-6">
                    <Form.Item name="remember" valuePropName="checked" noStyle>
                      <Checkbox className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        Duy trì đăng nhập
                      </Checkbox>
                    </Form.Item>
                    <button
                      type="button"
                      onClick={handleForgotPasswordClick}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 bg-transparent border-0 p-0 cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>

                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={isLoading || simulating}
                    block
                    className="h-11 rounded-lg font-bold text-sm bg-gradient-to-r from-blue-600 to-indigo-600 border-none shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all duration-200"
                  >
                    {simulating ? 'Đang đăng nhập...' : 'Đăng Nhập'}
                  </Button>

                  <Divider className="my-4">hoặc</Divider>

                  {googleLoginEnabled ? (
                    <div className="flex justify-center">
                      <GoogleLogin
                        onSuccess={handleGoogleLogin}
                        onError={() => setErrorMessage('Đăng nhập Google thất bại. Vui lòng thử lại.')}
                        shape="pill"
                        text="signin_with"
                      />
                    </div>
                  ) : (
                    <Alert
                      className="mt-3"
                      type="info"
                      showIcon
                      icon={<GoogleOutlined />}
                      message="Đăng nhập Google chưa được cấu hình"
                      description="Cần khai báo VITE_GOOGLE_CLIENT_ID để bật nút đăng nhập Google."
                    />
                  )}
                </Form>
              )
            },
            {
              key: 'digital_signature',
              label: (
                <span className="flex items-center space-x-2 text-sm font-semibold dark:text-slate-200">
                  <SafetyCertificateOutlined className="text-amber-500 animate-pulse" />
                  <span>Chữ ký số</span>
                </span>
              ),
              children: (
                <div className="pt-4">
                  {/* Select Signature Type */}
                  <div className="grid grid-cols-2 gap-3 mb-5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    <button
                      type="button"
                      onClick={() => { setSigType('usb'); setErrorMessage(null); }}
                      className={`flex items-center justify-center py-2.5 rounded-lg text-xs font-bold transition-all ${sigType === 'usb'
                        ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                      <UsbOutlined className="mr-1.5 text-sm" />
                      USB Token Chữ Ký Số
                    </button>
                    <button
                      type="button"
                      onClick={() => { setSigType('smartca'); setErrorMessage(null); }}
                      className={`flex items-center justify-center py-2.5 rounded-lg text-xs font-bold transition-all ${sigType === 'smartca'
                        ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                      <MobileOutlined className="mr-1.5 text-sm" />
                      SmartCA Từ Xa
                    </button>
                  </div>

                  {simulating && simStep >= 0 ? (
                    <div className="py-8 text-center bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl mb-4">
                      <Spin indicator={<LoadingOutlined style={{ fontSize: 36 }} spin />} />
                      <div className="mt-5 font-semibold text-slate-700 dark:text-slate-200 text-sm">
                        {simStep === 0 && 'Đang kết nối USB Token...'}
                        {simStep === 1 && 'Đọc chứng thư số định danh...'}
                        {simStep === 2 && 'Xác minh chữ ký số chính phủ...'}
                        {simStep === 3 && 'Đang gửi bản ký xác thực (Token)...'}
                        {simStep === 4 && 'Hoàn tất thủ tục đăng nhập hệ thống...'}
                      </div>
                      <div className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-mono">
                        Security status: Processing HSM challenge...
                      </div>
                      <Steps
                        size="small"
                        current={simStep}
                        className="mt-6 px-4"
                        items={[
                          { title: 'Kết nối' },
                          { title: 'Đọc Cert' },
                          { title: 'Ký số' },
                          { title: 'Xác thực' }
                        ]}
                      />
                    </div>
                  ) : smartCAPending ? (
                    <div className="py-6 px-4 border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 rounded-2xl mb-4 text-center">
                      <Spin size="large" className="mb-4" />
                      <h4 className="font-bold text-slate-800 dark:text-white text-base">Xác nhận trên Điện thoại</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                        Chúng tôi đã gửi yêu cầu ký số đến ứng dụng <strong className="text-blue-600 dark:text-blue-400">{smartCAProvider.toUpperCase()} SmartCA</strong> của bạn. Vui lòng mở app để phê duyệt.
                      </p>

                      <div className="text-2xl font-mono font-bold text-amber-500 dark:text-amber-400 my-4 tracking-widest">
                        {Math.floor(smartCACountdown / 60).toString().padStart(2, '0')}:{(smartCACountdown % 60).toString().padStart(2, '0')}
                      </div>

                      <div className="flex flex-col gap-2 mt-4 max-w-xs mx-auto">
                        <Button
                          type="primary"
                          onClick={handleSimulateSmartCAApprove}
                          className="bg-emerald-600 hover:bg-emerald-700 border-none font-bold text-xs"
                        >
                          Mô phỏng Duyệt trên App SmartCA
                        </Button>
                        <Button
                          type="text"
                          danger
                          onClick={() => setSmartCAPending(false)}
                          className="text-xs font-semibold"
                        >
                          Hủy yêu cầu
                        </Button>
                      </div>
                    </div>
                  ) : sigType === 'usb' ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-slate-600 dark:text-slate-300 font-medium text-xs mb-1.5">Chọn Chứng Thư Số</label>
                        <Select
                          value={selectedTokenCert}
                          onChange={(val) => setSelectedTokenCert(val)}
                          className="w-full h-11 dark:text-white"
                          popupClassName="dark:bg-slate-800"
                          options={[
                            { value: 'cert1', label: 'Nguyễn Văn An - Sinh viên - Token #10294' },
                            { value: 'cert2', label: 'PGS. TS. Nguyễn Văn Hùng - Quản lý Khoa - Token #20491' },
                            { value: 'cert3', label: 'GS. TS. Phạm Hoàng Hải - Ban Giám Hiệu - Token #30948' }
                          ]}
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 dark:text-slate-300 font-medium text-xs mb-1.5">Mã PIN USB Token</label>
                        <Input.Password
                          prefix={<KeyOutlined className="text-slate-400 mr-2" />}
                          placeholder="Nhập mã PIN Token (thường là 8 ký tự)"
                          value={tokenPin}
                          onChange={(e) => setTokenPin(e.target.value)}
                          className="h-11 rounded-lg border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                        />
                      </div>

                      <Button
                        type="primary"
                        icon={<SafetyCertificateOutlined />}
                        onClick={handleUSBLogin}
                        block
                        className="h-11 rounded-lg font-bold text-sm bg-gradient-to-r from-amber-500 to-amber-600 border-none shadow-lg hover:shadow-xl hover:scale-[1.01] transition-all"
                      >
                        Đăng Nhập Bằng USB Token
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-slate-600 dark:text-slate-300 font-medium text-xs mb-1.5">Nhà Cung Cấp SmartCA</label>
                        <Select
                          value={smartCAProvider}
                          onChange={(val) => setSmartCAProvider(val)}
                          className="w-full h-11"
                          options={[
                            { value: 'vnpt', label: 'VNPT SmartCA (Khuyên dùng)' },
                            { value: 'viettel', label: 'Viettel-CA Smart' },
                            { value: 'bkav', label: 'BKAV SmartCA' },
                            { value: 'misa', label: 'MISA eSign Smart' }
                          ]}
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 dark:text-slate-300 font-medium text-xs mb-1.5">Số Định Danh Tài Khoản CA</label>
                        <Input
                          prefix={<UserOutlined className="text-slate-400 mr-2" />}
                          placeholder="Nhập số CCCD / SĐT đăng ký SmartCA"
                          value={smartCAUsername}
                          onChange={(e) => setSmartCAUsername(e.target.value)}
                          className="h-11 rounded-lg border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                        />
                      </div>

                      <Button
                        type="primary"
                        icon={<MobileOutlined />}
                        onClick={handleSmartCARequest}
                        block
                        className="h-11 rounded-lg font-bold text-sm bg-gradient-to-r from-blue-600 to-cyan-600 border-none shadow-lg hover:shadow-xl hover:scale-[1.01] transition-all"
                      >
                        Yêu Cầu Xác Thực Từ Xa
                      </Button>
                    </div>
                  )}
                </div>
              )
            }
          ]}
        />

        {/* Quick Test Demo Account Panel */}
        <Divider className="my-6 border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
            Đăng Nhập Nhanh Hệ Thống
          </span>
        </Divider>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <Badge key={acc.role} dot={acc.role === ROLES.ADMIN} status="processing">
              <button
                type="button"
                onClick={() => handleQuickLogin(acc)}
                className="w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 bg-slate-50/50 hover:bg-blue-50/20 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 transition-all cursor-pointer group"
              >
                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
                  {ROLE_LABELS[acc.role]}
                </div>
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                  {acc.fullName.split(' ').pop()}
                </div>
              </button>
            </Badge>
          ))}
        </div>

      </Card>

      {/* Help Info links */}
      <div className="text-center mt-6 flex justify-center space-x-6 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <a href="#guide" className="hover:text-blue-600 dark:hover:text-blue-400">Hướng dẫn cài đặt USB Token</a>
        <span>•</span>
        <a href="#support" className="hover:text-blue-600 dark:hover:text-blue-400">Hỗ trợ kỹ thuật (24/7)</a>
      </div>

    </div>
  );
}
