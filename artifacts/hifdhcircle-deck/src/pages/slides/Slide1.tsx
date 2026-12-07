const base = import.meta.env.BASE_URL;

export default function Slide1() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#183f32] text-[#f4f2e9]">
      <div className="cover-grain absolute inset-0" />
      <div className="absolute right-0 top-0 h-full w-[48vw] overflow-hidden">
        <img
          src={`${base}images/hero-study.jpg`}
          crossOrigin="anonymous"
          alt="A Muslim learner wearing a hijab studying beside a window"
          className="h-full w-full object-cover object-[58%_center] opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#183f32] via-[#183f32]/45 to-transparent" />
      </div>
      <div className="relative z-10 flex h-full flex-col justify-between px-[7vw] py-[7vh]">
        <div className="flex items-center gap-[1.2vw]">
          <img
            src={`${base}logo-light.png`}
            crossOrigin="anonymous"
            alt="HifdhCircle calligraphy logo"
            className="h-[15vh] w-[15vh] object-contain mix-blend-screen"
          />
          <span className="font-display text-[1.6vw] font-semibold tracking-[0.08em] text-[#c7df63]">
            HIFDHCIRCLE
          </span>
        </div>
        <div className="max-w-[59vw] pb-[2vh]">
          <h1 className="font-display text-[6vw] font-bold leading-[0.98] tracking-[-0.045em] text-[#f4f2e9]">
            HifdhCircle
          </h1>
          <p className="mt-[2.4vh] max-w-[52vw] font-display text-[3.1vw] font-semibold leading-[1.1] text-[#c7df63]">
            Memorise with purpose. Return with a rhythm.
          </p>
          <p className="mt-[2.8vh] max-w-[43vw] text-[2vw] leading-[1.45] text-[#f4f2e9]/85">
            A personal Qur’an memorisation planner for learners and trusted circles.
          </p>
        </div>
        <div className="h-[0.8vh] w-[6vw] rounded-full bg-[#c7df63]" />
      </div>
    </div>
  );
}
