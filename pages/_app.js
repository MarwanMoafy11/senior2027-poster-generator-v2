import '../styles/globals.css';

import { Orbitron, Rajdhani } from 'next/font/google';

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['700']
});

const rajdhani = Rajdhani({
  subsets: ['latin'],
  weight: ['500', '600', '700']
});

export default function App({ Component, pageProps }) {
  return (
    <main className={`${orbitron.className} ${rajdhani.className}`}>
      <Component {...pageProps} />
    </main>
  );
}