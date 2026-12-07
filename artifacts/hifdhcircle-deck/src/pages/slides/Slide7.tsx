export default function Slide7() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#f4f2e9] text-[#183f32]">
      <div className="absolute left-0 top-0 h-full w-[2.1vw] bg-[#c7df63]" />
      <div className="relative z-10 px-[7vw] pt-[7vh]">
        <h1 className="font-display max-w-[63vw] text-[4.1vw] font-bold leading-[1.02] tracking-[-0.04em]">
          Trust is part of the product
        </h1>
        <div className="mt-[5vh] grid grid-cols-[1fr_0.9fr] gap-[5vw]">
          <div className="space-y-[2vh]">
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">Arabic and translation are retrieved from quran.ai; Surah metadata comes from QUL.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">Recitation audio streams from Quran.com, with the selected reciter credited.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">No AI grading, generated Qur’anic text, public rankings or invented retention scores.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">Review timing is transparent and adjustable by the learner.</p>
          </div>
          <div className="relative flex min-h-[48vh] flex-col justify-center gap-[2vh]">
            <div className="flex items-center justify-between gap-[1vw]">
              <div className="flex h-[11vh] w-[11vh] items-center justify-center rounded-full bg-[#183f32] text-center font-display text-[1.8vw] font-semibold text-[#f4f2e9]">Learner</div>
              <div className="h-[0.2vw] flex-1 bg-[#a3b18b]" />
              <div className="flex h-[11vh] w-[11vh] flex-col items-center justify-center rounded-[1vw] bg-[#dce5d4] text-center font-display text-[1.7vw] font-semibold">
                <span>Source</span><span>content</span>
              </div>
            </div>
            <div className="ml-[13vh] grid grid-cols-3 gap-[0.7vw] text-center text-[1.6vw]">
              <div className="border border-[#cbd4c7] bg-[#fffef8] px-[0.6vw] py-[1.1vh]"><div>quran.ai</div><div className="text-[1.5vw] text-[#68786b]">Arabic · translation</div></div>
              <div className="border border-[#cbd4c7] bg-[#fffef8] px-[0.6vw] py-[1.1vh]"><div>QUL</div><div className="text-[1.5vw] text-[#68786b]">Surah metadata</div></div>
              <div className="border border-[#cbd4c7] bg-[#fffef8] px-[0.6vw] py-[1.1vh]"><div>Quran.com</div><div className="text-[1.5vw] text-[#68786b]">Audio</div></div>
            </div>
            <div className="flex items-center justify-between gap-[1vw]">
              <div className="flex h-[10vh] w-[10vh] flex-col items-center justify-center rounded-[1vw] bg-[#c7df63] text-center font-display text-[1.6vw] font-semibold">
                <span>Private</span><span>history</span>
              </div>
              <div className="h-[0.2vw] flex-1 bg-[#a3b18b]" />
              <div className="max-w-[13vw] text-center text-[1.7vw] leading-tight">
                <span className="block">Learner-controlled</span>
                <span className="block">review schedule</span>
              </div>
            </div>
            <div className="absolute left-[1vw] top-[45%] -rotate-90 text-[1.5vw] font-semibold uppercase tracking-[0.12em] text-[#68786b]">No generated text</div>
          </div>
        </div>
      </div>
    </div>
  );
}
