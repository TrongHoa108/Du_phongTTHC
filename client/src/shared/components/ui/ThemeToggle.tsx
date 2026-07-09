import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import { useTheme } from '@/app/providers/ThemeProvider';

interface ThemeToggleProps {
  className?: string;
  size?: 'sm' | 'md';
}

export function ThemeToggle({ className = '', size = 'md' }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const dim = size === 'sm' ? 'w-9 h-9' : 'w-10 h-10';

  return (
    <Tooltip title={isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Bật chế độ sáng' : 'Bật chế độ tối'}
        className={`${dim} rounded-full flex items-center justify-center border transition-all hover:scale-105 active:scale-95 shadow-sm
          bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600
          text-slate-600 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-700 ${className}`}
      >
        {isDark ? (
          <SunOutlined className="text-amber-400 text-base" />
        ) : (
          <MoonOutlined className="text-indigo-500 text-base" />
        )}
      </button>
    </Tooltip>
  );
}
