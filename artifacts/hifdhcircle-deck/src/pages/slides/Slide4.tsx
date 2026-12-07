export default function Slide4() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#f4f2e9] text-[#183f32]">
      <div className="absolute right-0 top-0 h-full w-[33vw] bg-[#dce5d4]" />
      <div className="relative z-10 px-[7vw] pt-[7vh]">
        <h1 className="font-display max-w-[67vw] text-[4.1vw] font-bold leading-[1.02] tracking-[-0.04em]">
          A reader built for focused practice
        </h1>
        <div className="mt-[5vh] grid grid-cols-[0.92fr_1.08fr] items-center gap-[4vw]">
          <div className="space-y-[1.8vh]">
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.32]">Choose a Surah and type the Ayah range you want to read.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.32]">Listen to a chosen Quran.com reciter.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.32]">Repeat each Ayah once, twice, three times or until paused.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.32]">Read source-provided Arabic; HifdhCircle does not generate or edit Qur’anic text.</p>
          </div>
          <div className="relative mx-auto w-[42vw] rotate-[1deg] border border-[#cbd4c7] bg-[#fffef8] p-[2.1vw] shadow-[0_2vh_3vw_rgba(24,63,50,0.12)]">
            <div className="flex items-center justify-between border-b border-[#d3d9ca] pb-[1.3vh]">
              <div className="font-display text-[2.2vw] font-bold">Focused reader</div>
              <span className="rounded-full bg-[#dce5d4] px-[1vw] py-[0.6vh] text-[1.5vw] font-semibold">PASSAGE</span>
            </div>
            <div className="mt-[2vh] grid grid-cols-2 gap-[1.1vw]">
              <div className="border border-[#d3d9ca] bg-[#f4f2e9] px-[1.2vw] py-[1.2vh]">
                <div className="text-[1.5vw] font-semibold text-[#68786b]">SURAH</div>
                <div className="mt-[0.6vh] text-[2vw] font-semibold">Al-Mulk</div>
              </div>
              <div className="border border-[#d3d9ca] bg-[#f4f2e9] px-[1.2vw] py-[1.2vh]">
                <div className="text-[1.5vw] font-semibold text-[#68786b]">AYAH RANGE</div>
                <div className="mt-[0.6vh] text-[2vw] font-semibold">1 — 5</div>
              </div>
            </div>
            <div className="mt-[2vh] rounded-[1.2vw] bg-[#183f32] px-[1.4vw] py-[2.2vh]">
              <div className="ml-auto flex w-[66%] flex-col items-end gap-[1.2vh]">
                <span className="h-[0.8vh] w-[86%] rounded-full bg-[#f4f2e9]/80" />
                <span className="h-[0.8vh] w-[72%] rounded-full bg-[#f4f2e9]/55" />
                <span className="h-[0.8vh] w-[92%] rounded-full bg-[#f4f2e9]/75" />
              </div>
            </div>
            <div className="mt-[1.6vh] flex items-center justify-between gap-[1vw]">
              <div className="min-w-0 flex-1 border border-[#d3d9ca] px-[1vw] py-[1vh]">
                <div className="text-[1.5vw] font-semibold text-[#68786b]">RECITER</div>
                <div className="mt-[0.4vh] text-[1.8vw] font-semibold">Quran.com · Selected</div>
              </div>
              <div className="border border-[#d3d9ca] px-[1vw] py-[1vh]">
                <div className="text-[1.5vw] font-semibold text-[#68786b]">REPEAT</div>
                <div className="mt-[0.4vh] text-[1.8vw] font-semibold">1×　2×　3×　∞</div>
              </div>
            </div>
            <div className="mt-[1.5vh] h-[0.8vh] rounded-full bg-[#dce5d4]">
              <div className="h-full w-[37%] rounded-full bg-[#c7df63]" />
            </div>
            <div className="mt-[0.8vh] flex justify-between text-[1.5vw] text-[#68786b]">
              <span>Ayah playback</span><span>Play / pause</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
