export default function Slide3() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#183f32] text-[#f4f2e9]">
      <div className="absolute -right-[10vw] -top-[12vh] h-[50vh] w-[50vh] rounded-full border border-[#f4f2e9]/10" />
      <div className="absolute -right-[4vw] -top-[6vh] h-[38vh] w-[38vh] rounded-full border border-[#c7df63]/20" />
      <div className="relative z-10 px-[7vw] pt-[7vh]">
        <h1 className="font-display max-w-[70vw] text-[4.1vw] font-bold leading-[1.02] tracking-[-0.04em]">
          One loop from Hifdh to Muraja’ah
        </h1>
        <div className="mt-[8vh] grid grid-cols-[1fr_0.86fr] items-center gap-[5vw]">
          <div className="grid grid-cols-2 gap-x-[2vw] gap-y-[3vh]">
            <div className="border-t border-[#f4f2e9]/25 pt-[1.5vh]">
              <div className="font-display text-[4.8vw] font-bold leading-none text-[#c7df63]">01</div>
              <p className="mt-[1.2vh] text-[2vw] leading-[1.35]">Plan a passage and a realistic study rhythm.</p>
            </div>
            <div className="border-t border-[#f4f2e9]/25 pt-[1.5vh]">
              <div className="font-display text-[4.8vw] font-bold leading-none text-[#c7df63]">02</div>
              <p className="mt-[1.2vh] text-[2vw] leading-[1.35]">Mark the portion memorised when it is ready.</p>
            </div>
            <div className="border-t border-[#f4f2e9]/25 pt-[1.5vh]">
              <div className="font-display text-[4.8vw] font-bold leading-none text-[#c7df63]">03</div>
              <p className="mt-[1.2vh] text-[2vw] leading-[1.35]">Review it with Strong, Needs practice or Weak.</p>
            </div>
            <div className="border-t border-[#f4f2e9]/25 pt-[1.5vh]">
              <div className="font-display text-[4.8vw] font-bold leading-none text-[#c7df63]">04</div>
              <p className="mt-[1.2vh] text-[2vw] leading-[1.35]">Keep memorised status while bringing weak portions back sooner.</p>
            </div>
          </div>
          <div className="relative mx-auto flex h-[48vh] w-[48vh] items-center justify-center">
            <div className="absolute inset-[7%] rounded-full border-[0.35vw] border-dashed border-[#f4f2e9]/35" />
            <div className="absolute left-[40%] top-[1%] flex h-[13vh] w-[13vh] items-center justify-center rounded-full bg-[#c7df63] font-display text-[2vw] font-bold text-[#183f32]">Plan</div>
            <div className="absolute right-[0%] top-[38%] flex h-[13vh] w-[13vh] items-center justify-center rounded-full bg-[#f4f2e9] font-display text-[2vw] font-bold text-[#183f32]">Memorise</div>
            <div className="absolute bottom-[0%] left-[36%] flex h-[13vh] w-[13vh] items-center justify-center rounded-full bg-[#c7df63] font-display text-[2vw] font-bold text-[#183f32]">Review</div>
            <div className="absolute left-[0%] top-[38%] flex h-[13vh] w-[13vh] items-center justify-center rounded-full bg-[#f4f2e9] font-display text-[2vw] font-bold text-[#183f32]">Adapt</div>
            <div className="h-[16vh] w-[16vh] rounded-full border border-[#c7df63]/35 bg-[#102f26] shadow-[0_1.5vh_4vw_rgba(0,0,0,0.2)]" />
            <div className="absolute right-[17%] top-[21%] text-[3vw] text-[#c7df63]">↘</div>
            <div className="absolute right-[18%] bottom-[19%] text-[3vw] text-[#c7df63]">↙</div>
            <div className="absolute left-[17%] bottom-[19%] text-[3vw] text-[#c7df63]">↖</div>
            <div className="absolute left-[17%] top-[21%] text-[3vw] text-[#c7df63]">↗</div>
          </div>
        </div>
      </div>
    </div>
  );
}
