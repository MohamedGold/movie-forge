import scrollbar from 'tailwind-scrollbar'
import type { Config } from 'tailwindcss'
import lineClamp from '@tailwindcss/line-clamp'

const config: Config = {
  // hover styles only on devices with a real pointer, so a tap on mobile doesn't leave the overlay stuck
  future: { hoverOnlyWhenSupported: true },
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/*.{js,ts,jsx,tsx}', // utilts.ts holds the genre chip classes
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1E1B29', //!main #100429 //#423F71
        header: '#141218', //!main #0B0205  //#292841
        body: '#0C0B10', //!main #000 //#1C1B29
      },
      screens: {
        // phones and tablets: the header is too tight for a search pill (listed first so mobile: wins over it)
        tab: {
          max: '1279px',
        },
        mobile: {
          max: '500px',
        },
        vs: {
          min: '501px',
          max: '640px',
        },
      },
      transitionProperty: {
        margin: 'margin',
        opacity: 'opacity',
        transform: 'transform',
      },
    },
  },
  plugins: [lineClamp, scrollbar],
}
export default config
