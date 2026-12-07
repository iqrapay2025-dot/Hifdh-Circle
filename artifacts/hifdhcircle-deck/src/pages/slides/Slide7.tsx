export default function Slide7() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#f4f2e9] text-[#183f32]">
      <div className="absolute left-0 top-0 h-full w-[2.1vw] bg-[#c7df63]" />
      <div className="relative z-10 px-[7vw] pt-[7vh]">
        <h1 className="font-display max-w-[63vw] text-[4.1vw] font-bold leading-[1.02] tracking-[-0.04em]">
          Trust is part of the product
        </h1>
        <div className="mt-[4vh] grid grid-cols-[1fr_0.9fr] gap-[5vw]">
          <div className="space-y-[1.6vh]">
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">Arabic and translation are retrieved from quran.ai; Surah metadata comes from QUL.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">Recitation audio streams from Quran.com, with the selected reciter credited.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">No AI grading, generated Qur’anic text, public rankings or invented retention scores.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">Review timing is transparent and adjustable by the learner.</p>
            <p className="border-l-[0.35vw] border-[#c7df63] pl-[1.3vw] text-[2vw] leading-[1.33]">Assessors draft from only passages the learner shares; drafts stay assessor-private. Learners see only published weekly reviews.</p>
          </div>
          <div className="relative flex flex-col gap-[1vh]">
            <div className="flex items-center justify-between gap-[1vw]">
              <div className="flex h-[11vh] w-[11vh] items-center justify-center rounded-full bg-[#183f32] text-center font-display text-[1.6vw] font-semibold text-[#f4f2e9]">Learner</div>
              <div className="h-[0.2vw] flex-1 bg-[#a3b18b]" />
              <div className="flex h-[11vh] w-[11vh] flex-col items-center justify-center rounded-[1vw] bg-[#dce5d4] text-center font-display text-[1.7vw] font-semibold">
                <span>Source</span><span>content</span>
              </div>
            </div>
            <div className="ml-[11vh] grid grid-cols-3 gap-[0.7vw] text-center text-[1.6vw]">
              <div className="border border-[#cbd4c7] bg-[#fffef8] px-[0.6vw] py-[0.5vh]"><div>quran.ai</div><div className="text-[1.5vw] text-[#68786b]">Arabic · translation</div></div>
              <div className="border border-[#cbd4c7] bg-[#fffef8] px-[0.6vw] py-[0.5vh]"><div>QUL</div><div className="text-[1.5vw] text-[#68786b]">Surah metadata</div></div>
              <div className="border border-[#cbd4c7] bg-[#fffef8] px-[0.6vw] py-[0.5vh]"><div>Quran.com</div><div className="text-[1.5vw] text-[#68786b]">Audio</div></div>
            </div>
            <div className="text-[1.5vw] font-bold uppercase tracking-[0.12em] text-[#68786b]">WEEKLY ASSESSOR REVIEW</div>
            <div className="grid grid-cols-3 gap-[0.7vw]">
              <div className="flex min-h-[6vh] items-center justify-center border border-[#cbd4c7] bg-[#fffef8] px-[0.8vw] text-center text-[2vw] leading-tight">Shared</div>
              <div className="flex min-h-[6vh] items-center justify-center border border-[#cbd4c7] bg-[#dce5d4] px-[0.8vw] text-center text-[2vw] leading-tight">Draft</div>
              <div className="flex min-h-[7vh] items-center justify-center border border-[#183f32] bg-[#183f32] px-[0.8vw] text-center text-[2vw] leading-tight text-[#f4f2e9]">Published</div>
            </div>
            <div className="border-l-[0.25vw] border-[#c7df63] pl-[0.8vw] text-[2vw] leading-tight">Published review: in-app notice · print or save as PDF</div>
            <div className="border-l-[0.25vw] border-[#a3b18b] pl-[0.8vw] text-[2vw] leading-tight">Assessor: in-app notices for submitted passage notes or recordings · no email</div>
            <div className="text-[2vw] font-semibold leading-tight text-[#183f32]">Private history stays with the learner.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
