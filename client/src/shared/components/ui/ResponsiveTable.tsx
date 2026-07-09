import { Table, type TableProps } from 'antd';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';

export function ResponsiveTable<T extends object>(props: TableProps<T>) {
  const { isMobile } = useBreakpoint();

  const { scroll, size, className, pagination, ...rest } = props;

  const mergedScroll =
    scroll === undefined ? { x: 'max-content' as const } : { x: 'max-content' as const, ...scroll };

  const mergedPagination =
    pagination === false
      ? false
      : {
          showSizeChanger: !isMobile,
          responsive: true,
          ...pagination,
        };

  return (
    <div className="w-full overflow-x-auto">
      <Table<T>
        {...rest}
        size={size ?? (isMobile ? 'small' : 'middle')}
        scroll={mergedScroll}
        pagination={mergedPagination}
        className={className}
      />
    </div>
  );
}
