import { theme } from 'antd';
import type { ThemeConfig } from 'antd';

export type ThemeMode = 'light' | 'dark';

const fontFamily = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;

const shared = {
  borderRadius: 10,
  fontFamily,
  colorPrimary: '#3b82f6',
  colorInfo: '#0ea5e9',
  colorSuccess: '#10b981',
  colorWarning: '#f59e0b',
  colorError: '#ef4444',
};

export const lightAntdTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    ...shared,
    colorBgLayout: '#eef2f7',
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorText: '#0f172a',
    colorTextSecondary: '#475569',
    colorTextTertiary: '#94a3b8',
    colorBorder: '#e2e8f0',
    colorBorderSecondary: '#f1f5f9',
    colorLink: '#2563eb',
    colorLinkHover: '#1d4ed8',
  },
  components: {
    Layout: { bodyBg: '#eef2f7', headerBg: '#ffffff', siderBg: '#ffffff' },
    Menu: {
      itemBg: 'transparent',
      itemColor: '#475569',
      itemSelectedBg: '#dbeafe',
      itemSelectedColor: '#1d4ed8',
      itemHoverBg: '#f1f5f9',
      itemHoverColor: '#0f172a',
      activeBarBorderWidth: 3,
    },
    Table: {
      headerBg: '#f8fafc',
      headerColor: '#475569',
      rowHoverBg: '#f1f5f9',
      borderColor: '#e2e8f0',
    },
    Card: { colorBgContainer: '#ffffff' },
    Input: {
      colorBgContainer: '#ffffff',
      colorBorder: '#cbd5e1',
      activeBorderColor: '#3b82f6',
      hoverBorderColor: '#60a5fa',
    },
    Modal: { contentBg: '#ffffff', headerBg: '#ffffff' },
    Button: { primaryShadow: '0 2px 0 rgba(37, 99, 235, 0.15)' },
  },
};

export const darkAntdTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    ...shared,
    colorPrimary: '#60a5fa',
    colorBgLayout: '#0f172a',
    colorBgContainer: '#1e293b',
    colorBgElevated: '#1e293b',
    colorText: '#f1f5f9',
    colorTextSecondary: '#cbd5e1',
    colorTextTertiary: '#94a3b8',
    colorBorder: '#334155',
    colorBorderSecondary: '#1e293b',
    colorLink: '#60a5fa',
    colorLinkHover: '#93c5fd',
  },
  components: {
    Layout: { bodyBg: '#0f172a', headerBg: '#1e293b', siderBg: '#1e293b' },
    Menu: {
      darkItemBg: 'transparent',
      darkItemColor: '#cbd5e1',
      darkItemSelectedBg: '#1e3a5f',
      darkItemSelectedColor: '#93c5fd',
      darkItemHoverBg: '#334155',
      darkItemHoverColor: '#f8fafc',
    },
    Table: {
      headerBg: '#1e293b',
      headerColor: '#cbd5e1',
      rowHoverBg: '#334155',
      borderColor: '#334155',
    },
    Card: { colorBgContainer: '#1e293b' },
    Input: {
      colorBgContainer: '#0f172a',
      colorBorder: '#475569',
      activeBorderColor: '#60a5fa',
      hoverBorderColor: '#3b82f6',
    },
    Modal: { contentBg: '#1e293b', headerBg: '#1e293b' },
  },
};

export function getAntdTheme(mode: ThemeMode): ThemeConfig {
  return mode === 'dark' ? darkAntdTheme : lightAntdTheme;
}
