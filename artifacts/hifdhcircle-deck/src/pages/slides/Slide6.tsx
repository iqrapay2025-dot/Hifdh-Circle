const base = import.meta.env.BASE_URL;

export default function Slide6() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#183f32] text-[#f4f2e9]">
      <div className="absolute left-0 top-0 h-full w-[37vw] overflow-hidden">
        <img
          src={`${base}images/circle-together.jpg`}
          crossOrigin="anonymous"
          alt="Two Muslim women in hijab and a Muslim man studying together"
          className="h-full w-full object-cover object-[45%_center] opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#183f32]/25 to-[#183f32]" />
      </div>
      <div className="relative z-10 ml-[35vw] px-[4vw] pt-[7vh]">
        <h1 className="font-display max-w-[58vw] text-[4.1vw] font-bold leading-[1.02] tracking-[-0.04em]">
          Accountability with boundaries
        </h1>
        <div className="mt-[4vh] max-w-[57vw] space-y-[1.7vh]">
          <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.2vw] text-[2vw] leading-[1.3]">Private circles add small-group encouragement.</p>
          <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.2vw] text-[2vw] leading-[1.3]">Progress summaries stay hidden until each member opts in.</p>
          <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.2vw] text-[2vw] leading-[1.3]">Invite one trusted reviewer to comment on one selected passage.</p>
          <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.2vw] text-[2vw] leading-[1.3]">Notes on a shared passage are visible to the learner and accepted assessor. Private revision notes and full learning history stay private.</p>
        </div>
        <div className="mt-[4vh] grid grid-cols-[1fr_1fr] gap-[1.5vw]">
          <div className="border border-[#f4f2e9]/25 bg-[#102f26]/65 p-[1.5vw]">
            <div className="text-[1.5vw] font-bold uppercase tracking-[0.12em] text-[#c7df63]">CIRCLE · OPT IN</div>
            <div className="mt-[1.4vh] flex items-center gap-[0.8vw]">
              <span className="flex h-[4.1vw] w-[4.1vw] items-center justify-center rounded-full bg-[#c7df63] text-[1.8vw] font-bold text-[#183f32]">A</span>
              <span className="flex h-[4.1vw] w-[4.1vw] items-center justify-center rounded-full border border-[#f4f2e9]/45 text-[1.8vw]">B</span>
              <span className="flex h-[4.1vw] w-[4.1vw] items-center justify-center rounded-full border border-[#f4f2e9]/45 text-[1.8vw]">C</span>
            </div>
            <div className="mt-[1.2vh] text-[2vw] leading-tight">Progress is private until shared.</div>
          </div>
          <div className="border border-[#f4f2e9]/25 bg-[#102f26]/65 p-[1.5vw]">
            <div className="text-[1.5vw] font-bold uppercase tracking-[0.12em] text-[#c7df63]">ONE PASSAGE</div>
            <div className="mt-[1.4vh] flex items-center gap-[1vw]">
              <div className="flex h-[5vw] w-[7vw] items-center justify-center border border-[#c7df63]/50 text-[1.7vw]">Ayah 1–5</div>
              <span className="text-[2.4vw] text-[#c7df63]">→</span>
              <div className="w-[8vw] text-center">
                <img
                  src={`${base}images/teacher-listening.jpg`}
                  crossOrigin="anonymous"
                  alt="A Muslim male teacher listening to an adult learner in hijab"
                  className="h-[5vw] w-[8vw] rounded-full object-cover object-[38%_42%]"
                />
                <div className="mt-[0.5vh] text-[1.5vw]">Reviewer</div>
              </div>
            </div>
            <div className="mt-[1.2vh] flex items-center justify-between text-[2vw]">
              <span>Access can be revoked</span>
              <span className="text-[#c7df63]">×</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
