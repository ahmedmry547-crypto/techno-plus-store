export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                base: 'rgb(var(--c-base) / <alpha-value>)',
                card: 'rgb(var(--c-card) / <alpha-value>)',
                panel: 'rgb(var(--c-panel) / <alpha-value>)',
                ink: 'rgb(var(--c-ink) / <alpha-value>)',
                mute: 'rgb(var(--c-mute) / <alpha-value>)',
                line: 'var(--c-line)',
                em: '#10B981',
                cy: '#06B6D4',
                vi: '#8B5CF6',
            },
            fontFamily: {
                sans: ['"IBM Plex Sans Arabic"', 'sans-serif'],
                num: ['"Space Grotesk"', '"IBM Plex Sans Arabic"', 'sans-serif'],
            },
        },
    },
};