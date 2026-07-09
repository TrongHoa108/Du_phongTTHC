import { Card } from 'antd';
import {
  FileTextOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  UserOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined
} from '@ant-design/icons';

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  colorClass: string;
  bgGlowClass: string;
  trend: {
    value: string;
    isUp: boolean;
    label: string;
  };
}

export function StatCard({ title, value, icon, colorClass, bgGlowClass, trend }: StatCardProps) {
  return (
    <Card className="relative overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all duration-300 rounded-xl bg-white dark:bg-slate-900 group">
      
      {/* Decorative background glow */}
      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full blur-2xl -mr-5 -mt-5 opacity-40 transition-opacity group-hover:opacity-60 duration-300 ${bgGlowClass}`}></div>
      
      <div className="flex justify-between items-start z-10 relative">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
            {title}
          </span>
          <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            {value.toLocaleString()}
          </h3>
        </div>
        
        {/* Rounded Icon badge */}
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shadow-sm ${colorClass}`}>
          {icon}
        </div>
      </div>

      {/* Trend indicator */}
      <div className="mt-4 flex items-center space-x-1.5 z-10 relative">
        <span className={`inline-flex items-center text-xs font-bold ${trend.isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
          {trend.isUp ? <ArrowUpOutlined className="mr-0.5" /> : <ArrowDownOutlined className="mr-0.5" />}
          {trend.value}
        </span>
        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
          {trend.label}
        </span>
      </div>

    </Card>
  );
}

export function DashboardStatsGrid() {
  const stats = [
    {
      title: 'Tổng số hồ sơ',
      value: 1248,
      icon: <FileTextOutlined className="text-blue-600 dark:text-blue-400" />,
      colorClass: 'bg-blue-50 dark:bg-blue-950/40',
      bgGlowClass: 'bg-blue-500',
      trend: { value: '+14.2%', isUp: true, label: 'so với tháng trước' }
    },
    {
      title: 'Hồ sơ chờ duyệt',
      value: 42,
      icon: <ClockCircleOutlined className="text-amber-500 dark:text-amber-400" />,
      colorClass: 'bg-amber-50 dark:bg-amber-950/40',
      bgGlowClass: 'bg-amber-500',
      trend: { value: '-2.4%', isUp: false, label: 'cần xử lý khẩn' }
    },
    {
      title: 'Hồ sơ đã duyệt',
      value: 1120,
      icon: <CheckCircleOutlined className="text-emerald-500 dark:text-emerald-400" />,
      colorClass: 'bg-emerald-50 dark:bg-emerald-950/40',
      bgGlowClass: 'bg-emerald-500',
      trend: { value: '+18.5%', isUp: true, label: 'hoàn thành ký số' }
    },
    {
      title: 'Hồ sơ bị từ chối',
      value: 86,
      icon: <CloseCircleOutlined className="text-rose-500 dark:text-rose-400" />,
      colorClass: 'bg-rose-50 dark:bg-rose-950/40',
      bgGlowClass: 'bg-rose-500',
      trend: { value: '+0.8%', isUp: true, label: 'thiếu thông tin' }
    },
    {
      title: 'Tổng người dùng',
      value: 8450,
      icon: <UserOutlined className="text-indigo-500 dark:text-indigo-400" />,
      colorClass: 'bg-indigo-50 dark:bg-indigo-950/40',
      bgGlowClass: 'bg-indigo-500',
      trend: { value: '+8.1%', isUp: true, label: 'tài khoản hoạt động' }
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 mb-6">
      {stats.map((stat, index) => (
        <StatCard key={index} {...stat} />
      ))}
    </div>
  );
}
