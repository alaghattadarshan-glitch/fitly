export default function Loading() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#FAF8F5]">
      <div className="w-12 h-12 rounded-full border-2 border-[#E8E3D9] border-t-[#141413] animate-spin" />
      <span className="font-serif tracking-widest uppercase text-xs text-[#888279] mt-4 font-semibold">
        Loading FITLY Platform...
      </span>
    </div>
  );
}
