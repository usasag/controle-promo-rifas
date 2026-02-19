/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        udv: {
          primary: '#1a5f2a',
          secondary: '#2d8f47',
          accent: '#ffd700',
          dark: '#0d3318',
          light: '#e8f5e9',
        },
        team: {
          desapego: '#8B5CF6',
          justica: '#3B82F6',
          bondade: '#10B981',
          amor: '#EC4899',
          sabedoria: '#F59E0B',
          verdade: '#6366F1',
        },
        muted: {
          DEFAULT: '#f4f4f5',
          foreground: '#71717a',
        },
        destructive: {
          DEFAULT: '#ef4444',
          foreground: '#ffffff',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
