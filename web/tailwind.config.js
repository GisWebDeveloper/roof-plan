/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}"
  ],
  theme: {
    extend: {
      colors: {
        paper: {
          50: "#fbfbf8",
          100: "#f7f4ea"
        },
        ink: {
          900: "#1f2937"
        }
      },
      boxShadow: {
        card: "0 2px 12px rgba(17, 24, 39, 0.08)"
      }
    }
  },
  plugins: []
};

