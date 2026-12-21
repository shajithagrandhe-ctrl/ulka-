"use client";

import { ColourWash, type WashSlide } from "@/components/ui/colour-wash";

const slides: WashSlide[] = [
  { src: "https://cdn.21st.dev/assets/mirror/3b/3bb078492f3e6b7b2e411adcb66efb67de1d868a71023567df7e49770caf2759.webp", alt: "A person in red sunglasses and a green jacket against orange", title: "Citrus", caption: "Editorial, spring issue", word: "Zest", colour: "#f2933a", ink: "#5b2a0c" },
  { src: "https://cdn.21st.dev/assets/mirror/3c/3cbe946fb0d67e3ea99ee0c861b1f9a4257f181200234bd461298577e3902b20.webp", alt: "A person in a pink blazer against pink", title: "Pink Hour", caption: "Editorial, colour stories", word: "Blush", colour: "#d9a6b6", ink: "#6c2c44" },
  { src: "https://cdn.21st.dev/assets/mirror/3e/3e9a39eb7c2d9ec200ae5c009a2556580e4447f25212ee08985792e6626ecb59.webp", alt: "A person in a yellow and black jacket in a yellow room", title: "Yellow", caption: "Editorial, menswear", word: "Sunny", colour: "#e8d37f", ink: "#5e4b0c" },
  { src: "https://cdn.21st.dev/assets/mirror/b2/b20736eb1c9511339d0a6dd78b1688b28479e964e741044a08c3dfa5aa7a7cb9.webp", alt: "A person in a blue suit sitting on white sheets against teal", title: "Blue Note", caption: "Editorial, tailoring", word: "Deep", colour: "#1e7680", ink: "#eefaf9" },
  { src: "https://cdn.21st.dev/assets/mirror/5e/5eea8fe53aa88dd9aba2e1cbcce10d5cb3b74462d4bc28d75f714c265cafbabf.webp", alt: "A person peering through yellow-painted fingers against magenta", title: "Peekaboo", caption: "Editorial, colour stories", word: "Plum", colour: "#8a3d9b", ink: "#f2cdf5" },
];

export default function Demo({ interval = 5, duration = 1.1 }: { interval?: number; duration?: number }) {
  return <div className="min-h-svh w-full" style={{ background: "#f2933a" }}>
    <ColourWash slides={slides} interval={interval} duration={duration} />
  </div>;
}
