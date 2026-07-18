import { useId } from "react";

/** Theme-aware Slate marks — fill/stroke follow `currentColor`. */
export function SlateIconMark({
  className,
  variant = "badge",
}: {
  className?: string;
  /**
   * badge = knockout rounded app icon
   * legend = badge glyphs only (no plate)
   * keycap = primary lockup container + ⌘|S (no wordmark) — matches sting
   */
  variant?: "badge" | "legend" | "keycap";
}) {
  const rawId = useId().replace(/:/g, "");
  const maskId = `slate-icon-knockout-${rawId}`;

  if (variant === "keycap") {
    return (
      <svg
        className={className}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 780.35 480"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <rect
          x="12.28"
          y="12.28"
          width="755.79"
          height="455.44"
          rx="65.72"
          stroke="currentColor"
          strokeWidth="24.56"
        />
        <path
          d="M 187.32 181.52 L 187.32 298.48 A 29.24 29.24 0 1 1 158.08 269.24 L 275.04 269.24 A 29.24 29.24 0 1 1 245.8 298.48 L 245.8 181.52 A 29.24 29.24 0 1 1 275.04 210.76 L 158.08 210.76 A 29.24 29.24 0 1 1 187.32 181.52 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="24.56"
        />
        <rect
          x="408.56"
          y="100"
          width="14.4"
          height="280"
          rx="7.2"
          fill="currentColor"
        />
        <path
          d="M631.95 192.54L661.06 192.54C660.18 160.51 631.86 137.27 591.23 137.27C551.09 137.27 520.33 160.21 520.33 194.69C520.33 222.52 540.25 238.83 572.38 247.52L596.02 253.96C617.40 259.63 633.91 266.66 633.91 284.43C633.91 303.96 615.25 316.86 589.57 316.86C566.33 316.86 546.99 306.50 545.23 284.73L514.96 284.73C516.91 320.96 544.94 343.32 589.77 343.32C636.74 343.32 663.79 318.61 663.79 284.73C663.79 248.69 631.66 234.73 606.27 228.48L586.74 223.40C571.11 219.39 550.31 212.07 550.41 192.93C550.41 175.94 565.94 163.34 590.55 163.34C613.50 163.34 629.81 174.08 631.95 192.54"
          fill="currentColor"
        />
      </svg>
    );
  }

  const symbol = (
    <g fill="currentColor" stroke="currentColor">
      <path
        d="M 127.15 271.52 L 127.15 388.48 A 29.24 29.24 0 1 1 97.91 359.24 L 214.87 359.24 A 29.24 29.24 0 1 1 185.63 388.48 L 185.63 271.52 A 29.24 29.24 0 1 1 214.87 300.76 L 97.91 300.76 A 29.24 29.24 0 1 1 127.15 271.52 Z"
        fill="none"
        strokeWidth="24.56"
      />
      <rect x="348.39" y="190" width="14.4" height="280" rx="7.2" stroke="none" />
      <path
        d="M571.78 282.54L600.88 282.54C600 250.51 571.68 227.27 531.06 227.27C490.92 227.27 460.16 250.21 460.16 284.69C460.16 312.52 480.08 328.83 512.21 337.52L535.84 343.96C557.23 349.63 573.73 356.66 573.73 374.43C573.73 393.96 555.08 406.86 529.40 406.86C506.15 406.86 486.82 396.50 485.06 374.73L454.79 374.73C456.74 410.96 484.77 433.32 529.59 433.32C576.56 433.32 603.61 408.61 603.61 374.73C603.61 338.69 571.49 324.73 546.09 318.48L526.56 313.40C510.94 309.39 490.14 302.07 490.24 282.93C490.24 265.94 505.76 253.34 530.37 253.34C553.32 253.34 569.63 264.08 571.78 282.54"
        stroke="none"
      />
    </g>
  );

  if (variant === "legend") {
    return (
      <svg
        className={className}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 660 660"
        aria-hidden="true"
        focusable="false"
      >
        {symbol}
      </svg>
    );
  }

  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 660 660"
      aria-hidden="true"
      focusable="false"
    >
      <mask id={maskId}>
        <rect width="660" height="660" fill="#fff" />
        <g>
          <path
            d="M 127.15 271.52 L 127.15 388.48 A 29.24 29.24 0 1 1 97.91 359.24 L 214.87 359.24 A 29.24 29.24 0 1 1 185.63 388.48 L 185.63 271.52 A 29.24 29.24 0 1 1 214.87 300.76 L 97.91 300.76 A 29.24 29.24 0 1 1 127.15 271.52 Z"
            fill="none"
            stroke="#000"
            strokeWidth="24.56"
          />
          <rect x="348.39" y="190" width="14.4" height="280" rx="7.2" fill="#000" />
          <path
            d="M571.78 282.54L600.88 282.54C600 250.51 571.68 227.27 531.06 227.27C490.92 227.27 460.16 250.21 460.16 284.69C460.16 312.52 480.08 328.83 512.21 337.52L535.84 343.96C557.23 349.63 573.73 356.66 573.73 374.43C573.73 393.96 555.08 406.86 529.40 406.86C506.15 406.86 486.82 396.50 485.06 374.73L454.79 374.73C456.74 410.96 484.77 433.32 529.59 433.32C576.56 433.32 603.61 408.61 603.61 374.73C603.61 338.69 571.49 324.73 546.09 318.48L526.56 313.40C510.94 309.39 490.14 302.07 490.24 282.93C490.24 265.94 505.76 253.34 530.37 253.34C553.32 253.34 569.63 264.08 571.78 282.54"
            fill="#000"
          />
        </g>
      </mask>
      <rect
        width="660"
        height="660"
        rx="104.28"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}
