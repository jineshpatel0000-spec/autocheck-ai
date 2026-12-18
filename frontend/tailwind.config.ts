import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'], theme: { extend: { colors: { navy: '#101c35', ink: '#17233b', muted: '#718096', line: '#e8edf4', blue: '#2864e8' }, boxShadow: { soft: '0 8px 28px rgba(23,35,59,.06)' } } }, plugins: [] };
export default config;
