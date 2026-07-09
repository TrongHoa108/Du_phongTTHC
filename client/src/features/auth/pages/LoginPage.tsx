import { LoginForm } from '../components/LoginForm';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { SafetyCertificateOutlined } from '@ant-design/icons';

export function LoginPage() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 min-h-screen w-full bg-[#eef2f7] dark:bg-slate-950 transition-colors duration-300">
      
      {/* LEFT COLUMN: Branding */}
      <div className="hidden lg:flex lg:col-span-7 xl:col-span-8 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white flex-col justify-between p-12 relative overflow-hidden">
        
        <div className="absolute inset-0 z-0 opacity-30">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-sky-400 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-violet-400 rounded-full blur-[120px]"></div>
        </div>

        <div className="z-10 flex items-center space-x-3">
          <div className="w-10 h-10 bg-amber-400 rounded-xl flex items-center justify-center shadow-lg">
            <SafetyCertificateOutlined className="text-white text-xl" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-wider uppercase text-white">
              Trường Đại Học Công Nghệ
            </h3>
            <span className="text-[10px] tracking-widest uppercase text-blue-100 font-medium block">
              Hệ thống Dịch vụ Hành chính Số
            </span>
          </div>
        </div>

        <div className="z-10 flex flex-col items-center justify-center flex-grow py-8">
          <div className="text-center max-w-lg space-y-4">
            <h1 className="text-3xl font-black tracking-tight text-white uppercase">
              Chuyển Đổi Số Thủ Tục Hành Chính
            </h1>
            <p className="text-sm text-blue-100 font-medium leading-relaxed">
              Tích hợp chữ ký số USB Token & SmartCA. Rút ngắn thời gian xử lý, minh bạch hóa tiến trình giải quyết hồ sơ.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              {['Sinh viên', 'Cán bộ', 'Giảng viên', 'Quản trị'].map((tag) => (
                <span key={tag} className="px-3 py-1 rounded-full bg-white/15 text-xs font-semibold backdrop-blur-sm border border-white/20">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="z-10 border-t border-white/20 pt-6 flex flex-col sm:flex-row justify-between items-center text-[10px] text-blue-100 font-semibold gap-2">
          <span>HỆ THỐNG PHÁT TRIỂN THEO TIÊU CHUẨN ISO/IEC 27001</span>
          <span>Nghị định 130/2018/NĐ-CP Chữ ký số</span>
        </div>
      </div>

      {/* RIGHT COLUMN: Login Form */}
      <div className="col-span-1 lg:col-span-5 xl:col-span-4 flex items-center justify-center p-4 sm:p-8 bg-white dark:bg-slate-900 relative transition-colors duration-300">
        <div className="absolute top-4 right-4 z-20">
          <ThemeToggle />
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
