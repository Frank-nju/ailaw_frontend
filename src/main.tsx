import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider locale={zhCN} theme={{
      token: {
        colorPrimary: '#9d5711',
        colorLink: '#87582f',
        colorSuccess: '#5c8a4a',
        colorWarning: '#b87333',
        colorError: '#c44a3f',
        colorInfo: '#87582f',
        borderRadius: 6,
        colorBgContainer: '#ffffff',
        colorBorder: '#e8dfd3',
        colorBorderSecondary: '#f0e8da',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
      },
    }}>
      <App />
    </ConfigProvider>
  </React.StrictMode>,
)
