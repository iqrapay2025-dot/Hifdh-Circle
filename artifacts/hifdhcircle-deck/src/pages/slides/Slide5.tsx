const base = import.meta.env.BASE_URL;

export default function Slide5() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#f4f2e9] text-[#183f32]">
      <div className="absolute right-0 top-0 h-full w-[32vw] overflow-hidden">
        <img
          src={`${base}images/revision-hands.jpg`}
          crossOrigin="anonymous"
          alt="A woman wearing a khimar planning her memorisation beside a closed green book"
          className="h-full w-full object-cover object-[52%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#f4f2e9] via-[#f4f2e9]/35 to-transparent" />
      </div>
      <div className="relative z-10 px-[7vw] pt-[7vh]">
        <h1 className="font-display max-w-[67vw] text-[4.1vw] font-bold leading-[1.02] tracking-[-0.04em]">
          Revision rules learners can understand
        </h1>
        <div className="mt-[4vh] max-w-[61vw] space-y-[1.35vh]">
          <p className="text-[2vw] leading-[1.28]">Set study days, a daily target and review intervals.</p>
          <p className="text-[2vw] leading-[1.28]">Strong advances the review cycle.</p>
          <p className="text-[2vw] leading-[1.28]">Needs practice and Weak return sooner; Weak receives priority.</p>
          <p className="max-w-[57vw] text-[2vw] leading-[1.28]">Outcomes are learner self-assessments, not an objective memory score or religious ruling.</p>
        </div>
        <div className="relative mt-[5vh] max-w-[66vw]">
          <div className="flex items-end justify-between border-b-[0.22vw] border-[#aebba8] pb-[1vh]">
            <div className="text-[1.6vw] font-semibold text-[#68786b]">NEXT REVIEW · ADJUSTABLE</div>
            <div className="text-[1.6vw] font-semibold text-[#68786b]">TIME</div>
          </div>
          <div className="absolute left-[5%] right-[4%] top-[5.4vh] h-[0.2vw] bg-[#c7df63]" />
          <div className="relative mt-[2.2vh] grid grid-cols-4 gap-[1.4vw]">
            <div className="relative pt-[1.3vh]">
              <div className="absolute -top-[0.1vh] h-[1.2vw] w-[1.2vw] rounded-full bg-[#183f32] ring-[0.35vw] ring-[#c7df63]" />
              <div className="mt-[1.8vh] font-display text-[2vw] font-bold">Memorised</div>
              <div className="mt-[0.8vh] text-[1.6vw] text-[#68786b]">Day 0</div>
            </div>
            <div className="relative pt-[1.3vh]">
              <div className="absolute -top-[0.1vh] h-[1.2vw] w-[1.2vw] rounded-full bg-[#c7df63] ring-[0.35vw] ring-[#f4f2e9]" />
              <div className="mt-[1.8vh] font-display text-[2vw] font-bold">Strong</div>
              <div className="mt-[0.8vh] text-[1.6vw] text-[#68786b]">Advances cycle</div>
            </div>
            <div className="relative pt-[1.3vh]">
              <div className="absolute -top-[0.1vh] h-[1.2vw] w-[1.2vw] rounded-full bg-[#9fb49b] ring-[0.35vw] ring-[#f4f2e9]" />
              <div className="mt-[1.8vh] font-display text-[2vw] font-bold">Needs practice</div>
              <div className="mt-[0.8vh] text-[1.6vw] text-[#68786b]">Returns sooner</div>
            </div>
            <div className="relative pt-[1.3vh]">
              <div className="absolute -top-[0.1vh] h-[1.2vw] w-[1.2vw] rounded-full bg-[#d17b59] ring-[0.35vw] ring-[#f4f2e9]" />
              <div className="mt-[1.8vh] font-display text-[2vw] font-bold">Weak</div>
              <div className="mt-[0.8vh] text-[1.6vw] text-[#68786b]">Priority · sooner</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
