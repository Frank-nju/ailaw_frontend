/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 法律模板配色系统 — 深棕/金色沉稳调性
        law: {
          'darkest': '#1a1210',
          'dark':    '#392521',
          'brown':   '#5c3a2e',
          'mid':     '#87582f',
          'gold':    '#9d5711',
          'warm':    '#b87333',
          'light':   '#d4a76a',
          'bg':      '#faf8f5',
          'card':    '#f5f0ea',
          'border':  '#e8dfd3',
          'text':    '#323232',
          'muted':   '#5d5d5d',
        },
      },
      backgroundImage: {
        'law-gradient': 'linear-gradient(135deg, #1a1210 0%, #392521 40%, #5c3a2e 100%)',
        'law-warm': 'linear-gradient(135deg, #392521 0%, #87582f 50%, #9d5711 100%)',
        'law-hero': 'linear-gradient(180deg, #1a1210 0%, #392521 60%, #faf8f5 100%)',
        'law-card': 'linear-gradient(135deg, rgba(57,37,33,0.04) 0%, rgba(157,87,17,0.06) 100%)',
      },
      boxShadow: {
        'law': '0 2px 16px rgba(57,37,33,0.08)',
        'law-lg': '0 8px 32px rgba(57,37,33,0.12)',
      },
    },
  },
  plugins: [],
}
