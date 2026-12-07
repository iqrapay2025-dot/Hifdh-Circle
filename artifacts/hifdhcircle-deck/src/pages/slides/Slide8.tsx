const base = import.meta.env.BASE_URL;

export default function Slide8() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#183f32] text-[#f4f2e9]">
      <div className="cover-grain absolute inset-0" />
      <div className="absolute right-[-6vw] top-[-16vh] h-[75vh] w-[75vh] rounded-full border border-[#f4f2e9]/12" />
      <div className="absolute right-[1vw] top-[-9vh] h-[60vh] w-[60vh] rounded-full border border-[#c7df63]/22" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-[8vw] text-center">
        <img
          src={`${base}logo-light.png`}
          crossOrigin="anonymous"
          alt="HifdhCircle calligraphy logo"
          className="mb-[3vh] h-[23vh] w-[23vh] object-contain mix-blend-screen"
        />
        <h1 className="font-display text-[5.2vw] font-bold leading-[1.02] tracking-[-0.04em]">
          Plan. Memorise. Return.
        </h1>
        <p className="mt-[3vh] max-w-[76vw] text-[2.35vw] leading-[1.35] text-[#f4f2e9]/90">
          HifdhCircle turns one memorised passage into a clear next review—without taking control away from the learner.
        </p>
        <p className="mt-[2.2vh] max-w-[67vw] text-[2vw] leading-[1.35] text-[#c7df63]">
          A focused companion for personal Hifdh and trusted, consent-based support.
        </p>
        <div className="mt-[5vh] flex items-center gap-[1.4vw] text-[1.7vw] font-semibold tracking-[0.1em] text-[#f4f2e9]/75">
          <span>Plan</span><span className="text-[#c7df63]">·</span><span>Memorise</span><span className="text-[#c7df63]">·</span><span>Return</span>
        </div>
      </div>
    </div>
  );
}
