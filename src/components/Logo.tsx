const HALF = "<path d=\"M103 88 C122 72 150 52 178 30 L172 52 L182 52 L168 70 L178 74 L160 88 L168 94 L148 104 L154 112 L132 116 L136 124 L112 124 Z\"/>\n<path d=\"M101 92 C104 76 110 62 120 52 C120 44 128 36 138 37 C143 37 148 40 152 45 C147 46 143 48 141 51 C143 55 141 58 137 58 C133 58 130 57 128 61 C122 74 114 86 108 96 Z\"/>\n<path d=\"M100 74 C113 78 119 96 117 116 C115 132 109 146 100 158 L100 74 Z\"/>\n<path d=\"M100 148 L113 146 L124 176 L111 171 L106 188 L100 180 Z\"/>\n<path d=\"M110 132 L120 146 L124 158 M120 146 L130 152 M120 146 L118 160\" stroke=\"currentColor\" stroke-width=\"3.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>"

/**
 * Stand-in double-headed eagle. To use the real guild logo, drop it in
 * /public as ninth-legion-logo.svg (or .png) and swap this for an <img>.
 */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      aria-hidden="true"
      fill="currentColor"
    >
      <g dangerouslySetInnerHTML={{ __html: HALF }} />
      <g
        transform="translate(200 0) scale(-1 1)"
        dangerouslySetInnerHTML={{ __html: HALF }}
      />
    </svg>
  )
}
