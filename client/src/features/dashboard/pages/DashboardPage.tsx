import { useState } from 'react';
import { Card, Button, Tag, List, Avatar, Steps } from 'antd';
import { 
  SafetyCertificateOutlined, 
  CheckCircleOutlined, 
  SyncOutlined, 
  CloseCircleOutlined, 
  ArrowUpOutlined, 
  HistoryOutlined, 
  InfoCircleOutlined, 
  DownloadOutlined,
  FileProtectOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import { DashboardStatsGrid } from '../components/StatCard';
import { useAppSelector } from '@/store/hooks';

// Mock data for charts
const MONTHLY_DATA = [
  { month: 'T1', requests: 120, approved: 100 },
  { month: 'T2', requests: 150, approved: 130 },
  { month: 'T3', requests: 180, approved: 165 },
  { month: 'T4', requests: 220, approved: 200 },
  { month: 'T5', requests: 270, approved: 240 },
  { month: 'T6', requests: 308, approved: 285 },
];

const REQUEST_TYPES = [
  { name: 'Cấp bảng điểm', value: 450, color: '#3b82f6', percentage: 36 },
  { name: 'Xác nhận sinh viên', value: 350, color: '#10b981', percentage: 28 },
  { name: 'Miễn giảm học phí', value: 248, color: '#f59e0b', percentage: 20 },
  { name: 'Nghỉ học tạm thời', value: 200, color: '#ef4444', percentage: 16 }
];

const RECENT_ACTIVITIES = [
  {
    id: 'REQ0092',
    studentName: 'Nguyễn Văn Minh',
    studentId: 'B2208941',
    formName: 'Đơn xin cấp bảng điểm học tập',
    status: 'approved',
    authType: 'SmartCA (VNPT)',
    time: '5 phút trước'
  },
  {
    id: 'REQ0091',
    studentName: 'Phạm Thị Thảo',
    studentId: 'B2104952',
    formName: 'Đơn đề nghị miễn giảm học phí',
    status: 'pending',
    authType: 'Đang đợi cố vấn duyệt',
    time: '20 phút trước'
  },
  {
    id: 'REQ0090',
    studentName: 'Lê Hoàng Khánh',
    studentId: 'B2209412',
    formName: 'Giấy xác nhận là sinh viên trường',
    status: 'approved',
    authType: 'USB Token (Viettel-CA)',
    time: '1 giờ trước'
  },
  {
    id: 'REQ0089',
    studentName: 'Trần Minh Tâm',
    studentId: 'B2003841',
    formName: 'Đơn xin tạm nghỉ học học kỳ 1',
    status: 'rejected',
    authType: 'Sai chữ ký số cá nhân',
    time: '3 giờ trước'
  },
  {
    id: 'REQ0088',
    studentName: 'Vũ Hoài Nam',
    studentId: 'B2207491',
    formName: 'Đăng ký nội trú ký túc xá',
    status: 'approved',
    authType: 'SmartCA (Viettel)',
    time: 'Yesterday'
  }
];

export function DashboardPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);

  // SVG Chart Geometry Constants
  const chartHeight = 220;
  const chartWidth = 500;
  const padding = 35;
  const graphHeight = chartHeight - 2 * padding;
  const graphWidth = chartWidth - 2 * padding;
  const maxVal = 320;

  // Donut SVG constants
  const radius = 65;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  const cx = 95;
  const cy = 95;

  // Calculate cumulative dashes for donut
  let cumulativePercentage = 0;

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner / Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 p-6 rounded-2xl text-white shadow-md relative overflow-hidden">
        
        {/* Dynamic decorative backdrop shapes */}
        <div className="absolute right-0 top-0 w-64 h-64 bg-blue-600 rounded-full blur-3xl opacity-20 -mr-16 -mt-16 pointer-events-none"></div>
        <div className="absolute left-1/3 bottom-0 w-32 h-32 bg-indigo-500 rounded-full blur-3xl opacity-25 -mb-8 pointer-events-none"></div>

        <div className="z-10 space-y-1">
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
            <span>Chào mừng trở lại,</span>
            <span className="text-amber-400 font-extrabold">{user?.fullName || 'Quản trị viên'}</span>
            <span className="text-lg">👋</span>
          </h1>
          <p className="text-xs text-blue-100 font-medium">
            Hệ thống Quản lý Thủ tục Hành chính Điện tử tích hợp Chữ ký số Quốc gia • {new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        <div className="z-10 flex gap-2">
          <Button 
            type="primary" 
            icon={<DownloadOutlined />} 
            className="bg-amber-500 hover:bg-amber-600 border-none font-bold text-xs h-9 shadow-md"
          >
            Xuất báo cáo tháng
          </Button>
          <Button 
            ghost 
            className="border-indigo-400 text-indigo-100 hover:text-white hover:border-white font-bold text-xs h-9"
          >
            Lịch sử hoạt động
          </Button>
        </div>
      </div>

      {/* Top Statistics Cards Component */}
      <DashboardStatsGrid />

      {/* CHARTS CONTAINER GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Monthly Request Statistics Line/Bar Chart (Left) */}
        <Card 
          title={
            <div className="flex justify-between items-center py-1">
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Thống kê yêu cầu hàng tháng
              </span>
              <div className="flex space-x-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
                <span className="flex items-center"><span className="w-2.5 h-2.5 rounded-full bg-blue-500 mr-1.5"></span>Tổng nhận</span>
                <span className="flex items-center"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 mr-1.5"></span>Đã duyệt</span>
              </div>
            </div>
          }
          className="lg:col-span-8 border border-slate-200 dark:border-slate-800 shadow-sm rounded-xl bg-white dark:bg-slate-900 transition-colors duration-300"
        >
          <div className="w-full overflow-x-auto py-2">
            
            {/* SVG Visual Chart */}
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full min-w-[450px] overflow-visible">
              {/* Y Axis Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                const y = padding + graphHeight * (1 - ratio);
                const labelVal = Math.round(maxVal * ratio);
                return (
                  <g key={index}>
                    <line 
                      x1={padding} 
                      y1={y} 
                      x2={chartWidth - padding} 
                      y2={y} 
                      stroke="#e2e8f0" 
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      className="dark:stroke-slate-800"
                    />
                    <text x={padding - 8} y={y + 4} fill="#94a3b8" fontSize="10" textAnchor="end" className="font-semibold">{labelVal}</text>
                  </g>
                );
              })}

              {/* X Axis line */}
              <line 
                x1={padding} 
                y1={chartHeight - padding} 
                x2={chartWidth - padding} 
                y2={chartHeight - padding} 
                stroke="#cbd5e1" 
                strokeWidth="1.5"
                className="dark:stroke-slate-800"
              />

              {/* Draw bars & curves */}
              {MONTHLY_DATA.map((item, index) => {
                const barWidth = 32;
                const gap = graphWidth / MONTHLY_DATA.length;
                const x = padding + gap * index + (gap - barWidth) / 2;
                
                // Height calculations
                const requestsHeight = (item.requests / maxVal) * graphHeight;
                const approvedHeight = (item.approved / maxVal) * graphHeight;
                
                const yReq = chartHeight - padding - requestsHeight;
                const yApp = chartHeight - padding - approvedHeight;

                const isHovered = hoveredBar === index;

                return (
                  <g key={index}>
                    {/* Background hover highlight card */}
                    <rect
                      x={padding + gap * index}
                      y={padding - 5}
                      width={gap}
                      height={graphHeight + 10}
                      fill={isHovered ? '#3b82f6' : 'transparent'}
                      fillOpacity="0.04"
                      onMouseEnter={() => setHoveredBar(index)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className="cursor-pointer transition-all duration-200"
                    />

                    {/* Total requests bar */}
                    <rect
                      x={x}
                      y={yReq}
                      width={barWidth}
                      height={requestsHeight}
                      rx="4"
                      fill={isHovered ? '#2563eb' : '#3b82f6'}
                      fillOpacity={isHovered ? '0.95' : '0.8'}
                      className="transition-all duration-300"
                    />

                    {/* Approved requests overlay line bar */}
                    <rect
                      x={x + 6}
                      y={yApp}
                      width={barWidth - 12}
                      height={approvedHeight}
                      rx="3"
                      fill="#34d399"
                      fillOpacity="0.9"
                      className="transition-all duration-300"
                    />

                    {/* Tooltip value label on hover */}
                    {isHovered && (
                      <g>
                        <rect x={x - 20} y={yReq - 32} width={72} height={26} rx="6" fill="#0f172a" />
                        <text x={x + 16} y={yReq - 15} fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="middle">
                          {item.requests} hồ sơ
                        </text>
                      </g>
                    )}

                    {/* X Axis Label */}
                    <text 
                      x={padding + gap * index + gap / 2} 
                      y={chartHeight - padding + 18} 
                      fill="#64748b" 
                      fontSize="10" 
                      fontWeight="bold" 
                      textAnchor="middle"
                    >
                      {item.month}
                    </text>
                  </g>
                );
              })}
            </svg>

          </div>

          <div className="mt-4 flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <InfoCircleOutlined /> 
              <span>Số lượng hồ sơ tăng trưởng 28.5% trong tháng này nhờ tích hợp chữ ký số SmartCA.</span>
            </span>
            <span className="text-[10px] text-slate-400">Cập nhật: 1 phút trước</span>
          </div>

        </Card>

        {/* Request Types Distribution Donut Chart (Right) */}
        <Card 
          title={
            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider block py-1">
              Phân loại thủ tục hành chính
            </span>
          }
          className="lg:col-span-4 border border-slate-200 dark:border-slate-800 shadow-sm rounded-xl bg-white dark:bg-slate-900 transition-colors duration-300"
        >
          <div className="flex flex-col sm:flex-row lg:flex-col items-center justify-around py-2 gap-4">
            
            {/* SVG Donut Illustration */}
            <div className="relative w-[190px] h-[190px]">
              <svg width="190" height="190" viewBox="0 0 190 190">
                {/* Background base circle */}
                <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={strokeWidth} className="dark:stroke-slate-800" />
                
                {REQUEST_TYPES.map((type, index) => {
                  const dashStroke = (type.percentage / 100) * circumference;
                  const strokeOffset = circumference - (cumulativePercentage / 100) * circumference;
                  cumulativePercentage += type.percentage;
                  
                  const isHovered = hoveredSlice === index;
                  const currentStrokeWidth = isHovered ? strokeWidth + 4 : strokeWidth;

                  return (
                    <circle
                      key={index}
                      cx={cx}
                      cy={cy}
                      r={radius}
                      fill="none"
                      stroke={type.color}
                      strokeWidth={currentStrokeWidth}
                      strokeDasharray={`${dashStroke} ${circumference}`}
                      strokeDashoffset={strokeOffset}
                      transform={`rotate(-90 ${cx} ${cy})`}
                      onMouseEnter={() => setHoveredSlice(index)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className="cursor-pointer transition-all duration-300"
                    />
                  );
                })}
              </svg>

              {/* Centered Donut text label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Tổng nhận</span>
                <span className="text-2xl font-black text-slate-800 dark:text-white">1,248</span>
                <span className="text-[9px] text-emerald-500 font-extrabold flex items-center">
                  <ArrowUpOutlined className="mr-0.5" /> +12.4%
                </span>
              </div>
            </div>

            {/* List Legend items */}
            <div className="w-full space-y-2.5">
              {REQUEST_TYPES.map((type, index) => {
                const isHovered = hoveredSlice === index;
                return (
                  <div 
                    key={index} 
                    className={`flex items-center justify-between p-2 rounded-lg transition-colors ${
                      isHovered ? 'bg-slate-50 dark:bg-slate-800' : 'bg-transparent'
                    }`}
                    onMouseEnter={() => setHoveredSlice(index)}
                    onMouseLeave={() => setHoveredSlice(null)}
                  >
                    <div className="flex items-center space-x-2.5 truncate">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: type.color }}></span>
                      <span className={`text-xs font-bold truncate transition-colors ${
                        isHovered ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-300'
                      }`}>
                        {type.name}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                      <span>{type.value}</span>
                      <span className="text-[10px] text-slate-400">({type.percentage}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        </Card>

      </div>

      {/* LOWER SECTION: Workflow Progress Pipeline & Recent Signed Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Workflow Status Overview Pipeline (Left) */}
        <Card 
          title={
            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider block py-1">
              Quy trình kiểm soát & phê duyệt hồ sơ
            </span>
          }
          className="lg:col-span-7 border border-slate-200 dark:border-slate-800 shadow-sm rounded-xl bg-white dark:bg-slate-900 transition-colors duration-300"
        >
          <div className="py-2">
            <Steps
              direction="vertical"
              size="small"
              current={2}
              items={[
                {
                  title: <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">Bước 1: Tiếp nhận đơn đề xuất</span>,
                  description: <span className="text-xs text-slate-400 dark:text-slate-500">Tự động kiểm tra biểu mẫu và tính pháp lý của hồ sơ ban đầu. Hệ thống ghi nhận 100% hồ sơ hoàn tất.</span>,
                  status: 'finish',
                  icon: <FileProtectOutlined className="text-emerald-500" />
                },
                {
                  title: <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">Bước 2: Cố vấn học tập phản hồi</span>,
                  description: <span className="text-xs text-slate-400 dark:text-slate-500">Xem xét kết quả học tập và thông tin sinh viên đề xuất. Hiệu suất xử lý trung bình: 1.2 ngày.</span>,
                  status: 'finish',
                  icon: <CheckCircleOutlined className="text-emerald-500" />
                },
                {
                  title: <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">Bước 3: Trợ lý & Ban chủ nhiệm khoa kiểm tra</span>,
                  description: <span className="text-xs text-slate-400 dark:text-slate-500">Trực tiếp xem xét và thực hiện ký số thẩm quyền khoa qua USB Token. <strong className="text-amber-500">Đang có 12 hồ sơ chờ xử lý.</strong></span>,
                  status: 'process',
                  icon: <SyncOutlined spin className="text-blue-500" />
                },
                {
                  title: <span className="font-bold text-slate-400 dark:text-slate-600 text-sm">Bước 4: Ban giám hiệu duyệt & Ký số ban hành</span>,
                  description: <span className="text-xs text-slate-400 dark:text-slate-600">Phê duyệt và ban hành quyết định hành chính chính thức bằng SmartCA nhà trường.</span>,
                  status: 'wait',
                  icon: <ClockCircleOutlined className="text-slate-300 dark:text-slate-700" />
                }
              ]}
            />
          </div>
        </Card>

        {/* Recent Signed Requests Log (Right) */}
        <Card 
          title={
            <div className="flex justify-between items-center py-1">
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Nhật ký ký số & Phê duyệt gần đây
              </span>
              <Button type="link" size="small" icon={<HistoryOutlined />} className="text-xs font-bold">
                Xem tất cả
              </Button>
            </div>
          }
          className="lg:col-span-5 border border-slate-200 dark:border-slate-800 shadow-sm rounded-xl bg-white dark:bg-slate-900 transition-colors duration-300"
        >
          <List
            itemLayout="horizontal"
            dataSource={RECENT_ACTIVITIES}
            renderItem={(item) => (
              <List.Item className="px-0 py-3 dark:border-slate-800/80">
                <List.Item.Meta
                  avatar={
                    <Avatar 
                      className={
                        item.status === 'approved' 
                          ? 'bg-emerald-50 text-emerald-500 dark:bg-emerald-950/30 dark:text-emerald-400' 
                          : item.status === 'rejected'
                          ? 'bg-rose-50 text-rose-500 dark:bg-rose-950/30 dark:text-rose-400'
                          : 'bg-amber-50 text-amber-500 dark:bg-amber-950/30 dark:text-amber-400'
                      }
                      icon={
                        item.status === 'approved' 
                          ? <SafetyCertificateOutlined /> 
                          : item.status === 'rejected'
                          ? <CloseCircleOutlined />
                          : <SyncOutlined spin />
                      }
                    />
                  }
                  title={
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {item.studentName} <span className="text-[10px] text-slate-400 font-semibold">({item.studentId})</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">{item.time}</span>
                    </div>
                  }
                  description={
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate max-w-[280px]">
                        {item.formName}
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <Tag 
                          color={
                            item.status === 'approved' 
                              ? 'success' 
                              : item.status === 'rejected' 
                              ? 'error' 
                              : 'warning'
                          }
                          className="text-[9px] px-1.5 py-0 rounded border-none font-bold uppercase tracking-wider"
                        >
                          {item.status === 'approved' ? 'Đã duyệt' : item.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
                        </Tag>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold italic">
                          {item.authType}
                        </span>
                      </div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        </Card>

      </div>

    </div>
  );
}
