const BRAND_BLUE = "#1668d6";

/** Pool-themed loader: a water drop with ripple rings spreading out (SVG/SMIL only). */
const SpinLoader = () => {
  return (
    <div className="flex h-full w-full justify-center items-center">
      <svg
        viewBox="0 0 100 100"
        width="100%"
        height="auto"
        preserveAspectRatio="xMidYMid meet"
        className="max-w-[72px] sm:max-w-[96px]"
        role="img"
        aria-label="Loading"
      >
        {[0, 0.9].map((begin) => (
          <circle key={begin} cx="50" cy="68" r="8" fill="none" stroke={BRAND_BLUE} strokeWidth="2.5">
            <animate attributeName="r" values="8;40" dur="1.8s" begin={`${begin}s`} repeatCount="indefinite" />
            <animate
              attributeName="opacity"
              values="0.7;0"
              dur="1.8s"
              begin={`${begin}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
        <path d="M50 14 C50 14 32 36 32 49 a18 18 0 0 0 36 0 C68 36 50 14 50 14 Z" fill={BRAND_BLUE}>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0;0 -3;0 0"
            dur="1.8s"
            repeatCount="indefinite"
          />
        </path>
        <path d="M42 50 a8 8 0 0 0 5 8" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      </svg>
    </div>
  );
};

export default SpinLoader;
