export default function Slide2() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#f4f2e9] text-[#183f32]">
      <div className="absolute right-0 top-0 h-[22vh] w-[30vw] rounded-bl-[12vw] bg-[#dce5d4]" />
      <div className="relative z-10 px-[7vw] pt-[7vh]">
        <h1 className="font-display max-w-[72vw] text-[4.1vw] font-bold leading-[1.02] tracking-[-0.04em]">
          Memorisation needs a next step
        </h1>
        <div className="mt-[5vh] grid grid-cols-[1.02fr_0.98fr] gap-[5vw]">
          <div className="space-y-[2.2vh] pt-[1vh]">
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.4vw] text-[2vw] leading-[1.38]">
              New portions, review queues and accountability can become separate routines.
            </p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.4vw] text-[2vw] leading-[1.38]">
              Learners need to know what to memorise, what to revisit, and what needs more practice.
            </p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.4vw] text-[2vw] leading-[1.38]">
              HifdhCircle connects those moments in one personal workflow.
            </p>
          </div>
          <div className="relative flex min-h-[52vh] items-center justify-center">
            <div className="absolute left-[2vw] top-[5vh] w-[15vw] -rotate-6 border border-[#d3d9ca] bg-[#fffef8] px-[1.4vw] py-[1.7vh] shadow-[0_1.4vh_2.5vw_rgba(24,63,50,0.08)]">
              <div className="text-[1.5vw] font-bold uppercase tracking-[0.1em] text-[#68786b]">PLAN</div>
              <div className="mt-[1.4vh] h-[0.8vh] w-[8vw] rounded-full bg-[#dce5d4]" />
              <div className="mt-[0.8vh] h-[0.8vh] w-[11vw] rounded-full bg-[#dce5d4]" />
            </div>
            <div className="absolute right-[1vw] top-[8vh] w-[15vw] rotate-6 border border-[#d3d9ca] bg-[#fffef8] px-[1.4vw] py-[1.7vh] shadow-[0_1.4vh_2.5vw_rgba(24,63,50,0.08)]">
              <div className="text-[1.5vw] font-bold uppercase tracking-[0.1em] text-[#68786b]">REVIEW</div>
              <div className="mt-[1.4vh] flex gap-[0.5vw]">
                <span className="h-[1.2vh] w-[4vw] rounded-full bg-[#c7df63]" />
                <span className="h-[1.2vh] w-[4vw] rounded-full bg-[#dce5d4]" />
              </div>
              <div className="mt-[0.8vh] h-[0.8vh] w-[10vw] rounded-full bg-[#dce5d4]" />
            </div>
            <div className="absolute bottom-[4vh] left-[3vw] w-[15vw] rotate-3 border border-[#d3d9ca] bg-[#fffef8] px-[1.4vw] py-[1.7vh] shadow-[0_1.4vh_2.5vw_rgba(24,63,50,0.08)]">
              <div className="text-[1.5vw] font-bold uppercase tracking-[0.1em] text-[#68786b]">CIRCLE</div>
              <div className="mt-[1.2vh] flex items-center gap-[0.6vw]">
                <span className="h-[2.2vw] w-[2.2vw] rounded-full bg-[#dce5d4]" />
                <span className="h-[2.2vw] w-[2.2vw] rounded-full bg-[#c7df63]" />
                <span className="h-[2.2vw] w-[2.2vw] rounded-full bg-[#183f32]" />
              </div>
            </div>
            <div className="relative mt-[2vh] flex h-[23vh] w-[23vh] flex-col items-center justify-center rounded-full bg-[#183f32] text-center text-[#f4f2e9] shadow-[0_2vh_3vw_rgba(24,63,50,0.2)]">
              <span className="font-display text-[2vw] font-semibold leading-tight">One clear</span>
              <span className="font-display text-[2vw] font-semibold leading-tight text-[#c7df63]">next step</span>
            </div>
            <div className="absolute left-[22%] top-[26%] h-[0.18vw] w-[11vw] rotate-[28deg] bg-[#a3b18b]" />
            <div className="absolute right-[22%] top-[28%] h-[0.18vw] w-[11vw] -rotate-[25deg] bg-[#a3b18b]" />
            <div className="absolute bottom-[27%] left-[22%] h-[0.18vw] w-[11vw] -rotate-[14deg] bg-[#a3b18b]" />
          </div>
        </div>
      </div>
    </div>
  );
}
