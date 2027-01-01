/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        fotovya: {
          navy: '#062044',   // Azul tecnológico escuro (textos, cabeçalho e rodapé)
          blue: '#0B4DA2',   // Azul painel solar (botões primários e ícones)
          sky: '#1E6FD9',    // Azul destaque (hover e gráficos)
          solar: '#FFA000',  // Amarelo/laranja solar (CTAs, destaques e "vya")
          amber: '#FFB703',  // Variação clara do solar
        },
        solar: {
          50: '#fffbeb',
          100: '#fef3c7',
          400: '#fbbf24',
          500: '#FFA000',
          600: '#d97706',
        },
      },
    },
  },
  plugins: [],
};
