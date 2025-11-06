/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
    	extend: {
    		colors: {
    			'mf-blue': '#0077C8',
    			'mf-black': '#000000',
    			'mf-white': '#ffffff',
    			sidebar: {
    				DEFAULT: 'hsl(var(--sidebar-background))',
    				foreground: 'hsl(var(--sidebar-foreground))',
    				primary: 'hsl(var(--sidebar-primary))',
    				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
    				accent: 'hsl(var(--sidebar-accent))',
    				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
    				border: 'hsl(var(--sidebar-border))',
    				ring: 'hsl(var(--sidebar-ring))'
    			}
    		},
    		spacing: {
    			header: '4rem'
    		},
    		fontSize: {
    			xs: [
    				'0.75rem',
    				'1rem'
    			],
    			sm: [
    				'0.875rem',
    				'1.25rem'
    			],
    			base: [
    				'0.875rem',
    				'1.5rem'
    			],
    			lg: [
    				'1rem',
    				'1.5rem'
    			],
    			xl: [
    				'1.125rem',
    				'1.75rem'
    			],
    			'2xl': [
    				'1.5rem',
    				'2rem'
    			]
    		}
    	}
    },
    plugins: [],
}
