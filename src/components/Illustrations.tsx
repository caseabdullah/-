/**
 * Original theme-aware inline SVG illustrations and hand-drawn style doodles.
 * All fills and strokes reference CSS custom properties so they automatically
 * adapt between Dark mode (charcoal + lime + off-white) and Light mode
 * (warm cream + coral + orange + sunny yellow).
 */

export function SamjhaoLogo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Rounded ink badge backing */}
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="9"
        fill="var(--accent-primary)"
        stroke="var(--accent-primary-lip)"
        strokeWidth="2"
      />
      {/* Hand-drawn fountain/ink pen nib pointing down-left like writing */}
      <g transform="rotate(-135 18 18)">
        {/* Nib body */}
        <path
          d="M18 6.5L24.5 16.5L22.5 24.5H13.5L11.5 16.5L18 6.5Z"
          fill="var(--accent-primary-ink)"
          stroke="var(--accent-primary-ink)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Nib center slit */}
        <path
          d="M18 7.5V16.5"
          stroke="var(--accent-primary)"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Nib breather hole */}
        <circle cx="18" cy="18.2" r="2" fill="var(--accent-primary)" />
        {/* Pen collar band */}
        <rect
          x="12.5"
          y="25.2"
          width="11"
          height="3.2"
          rx="1.2"
          fill="var(--accent-primary-ink)"
        />
      </g>
      {/* Crisp ink dot & tiny writing stroke right at the nib tip */}
      <path
        d="M9.5 27.5C12.5 28.5 15.5 27.5 18.5 28.2"
        stroke="var(--accent-primary-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StudentWithBooksIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 230"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustration of a student holding a stack of books"
      className={className}
    >
      {/* Soft organic backdrop blob */}
      <path
        d="M52 144C34 106 58 46 118 32C184 16 246 56 248 118C250 172 204 202 146 204C94 206 68 178 52 144Z"
        fill="var(--illu-muted)"
      />

      {/* Hand-drawn background sparkles & doodles */}
      <path
        d="M36 58L39.5 67.5L49 71L39.5 74.5L36 84L32.5 74.5L23 71L32.5 67.5L36 58Z"
        fill="var(--illu-sun)"
        stroke="var(--illu-ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
        className="animate-twinkle"
      />
      <path
        d="M236 42L238.5 48.5L245 51L238.5 53.5L236 60L233.5 53.5L227 51L233.5 48.5L236 42Z"
        fill="var(--illu-primary)"
        stroke="var(--illu-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="252" cy="86" r="4" fill="var(--illu-secondary)" stroke="var(--illu-ink)" strokeWidth="2" />
      <circle cx="48" cy="184" r="5" fill="var(--illu-primary)" stroke="var(--illu-ink)" strokeWidth="2" />

      {/* Ground line */}
      <path
        d="M32 205C96 201 182 201 250 205"
        stroke="var(--illu-ink)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />

      {/* Student torso / cozy sweater */}
      <path
        d="M92 202C94 156 108 134 140 134C172 134 186 156 188 202H92Z"
        fill="var(--illu-primary)"
        stroke="var(--illu-ink)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Sweater collar */}
      <path
        d="M122 135C126 149 154 149 158 135"
        fill="var(--illu-surface)"
        stroke="var(--illu-ink)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Neck */}
      <rect
        x="129"
        y="112"
        width="22"
        height="26"
        rx="8"
        fill="var(--illu-skin)"
        stroke="var(--illu-ink)"
        strokeWidth="3"
      />

      {/* Hair back */}
      <path
        d="M99 88C98 54 117 42 141 42C166 42 183 56 182 88L178 106C170 100 112 100 103 106L99 88Z"
        fill="var(--illu-hair)"
        stroke="var(--illu-ink)"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Ears */}
      <circle cx="101" cy="87" r="9" fill="var(--illu-skin)" stroke="var(--illu-ink)" strokeWidth="3" />
      <circle cx="179" cy="87" r="9" fill="var(--illu-skin)" stroke="var(--illu-ink)" strokeWidth="3" />

      {/* Face */}
      <path
        d="M104 78C104 60 120 52 140 52C160 52 176 60 176 78V92C176 112 160 124 140 124C120 124 104 112 104 92V78Z"
        fill="var(--illu-skin)"
        stroke="var(--illu-ink)"
        strokeWidth="3"
      />

      {/* Hair fringe sweep */}
      <path
        d="M103 77C109 56 130 48 153 52C164 54 173 61 177 73C165 65 152 63 139 66C125 69 114 71 103 77Z"
        fill="var(--illu-hair)"
        stroke="var(--illu-ink)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Glasses */}
      <rect x="113" y="79" width="21" height="16" rx="6" fill="var(--illu-surface)" fillOpacity="0.45" stroke="var(--illu-ink)" strokeWidth="2.8" />
      <rect x="146" y="79" width="21" height="16" rx="6" fill="var(--illu-surface)" fillOpacity="0.45" stroke="var(--illu-ink)" strokeWidth="2.8" />
      <path d="M134 86H146" stroke="var(--illu-ink)" strokeWidth="2.8" strokeLinecap="round" />

      {/* Eyes */}
      <circle cx="123.5" cy="87" r="2.7" fill="#1F1A17" />
      <circle cx="156.5" cy="87" r="2.7" fill="#1F1A17" />

      {/* Friendly smile */}
      <path
        d="M130 105C134 111 146 111 150 105"
        stroke="#2B211C"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Cheek warmth */}
      <ellipse cx="115" cy="100" rx="5.5" ry="3" fill="var(--illu-secondary)" fillOpacity="0.35" />
      <ellipse cx="165" cy="100" rx="5.5" ry="3" fill="var(--illu-secondary)" fillOpacity="0.35" />

      {/* Left hand tucked near books */}
      <circle cx="100" cy="176" r="10.5" fill="var(--illu-skin)" stroke="var(--illu-ink)" strokeWidth="3" />

      {/* Stack of 3 chunky textbooks held in front */}
      {/* Bottom book */}
      <g transform="rotate(-3 140 186)">
        <rect x="86" y="175" width="110" height="22" rx="5" fill="var(--illu-secondary)" stroke="var(--illu-ink)" strokeWidth="3" />
        <path d="M100 175V197" stroke="var(--illu-ink)" strokeWidth="2.4" />
        <rect x="110" y="182" width="66" height="8" rx="3" fill="var(--illu-surface)" stroke="var(--illu-ink)" strokeWidth="2" />
      </g>

      {/* Middle book */}
      <g transform="rotate(2 142 165)">
        <rect x="92" y="156" width="102" height="21" rx="5" fill="var(--illu-sun)" stroke="var(--illu-ink)" strokeWidth="3" />
        <path d="M106 156V177" stroke="var(--illu-ink)" strokeWidth="2.4" />
        <path d="M122 166.5H174" stroke="#251E19" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Top book */}
      <g transform="rotate(-1.5 144 146)">
        <rect x="102" y="139" width="84" height="19" rx="5" fill="var(--illu-surface)" stroke="var(--illu-ink)" strokeWidth="3" />
        <path d="M114 139V158" stroke="var(--illu-ink)" strokeWidth="2.4" />
        {/* Tiny yellow/lime bookmark ribbon */}
        <path d="M168 158V172L173 168L178 172V158" fill="var(--illu-primary)" stroke="var(--illu-ink)" strokeWidth="2" strokeLinejoin="round" />
      </g>

      {/* Right hand gripping books */}
      <circle cx="184" cy="169" r="10.5" fill="var(--illu-skin)" stroke="var(--illu-ink)" strokeWidth="3" />

      {/* Pencil floating near top-right corner */}
      <g transform="translate(206 106) rotate(-32)">
        <rect x="0" y="0" width="44" height="12" rx="3" fill="var(--illu-sun)" stroke="var(--illu-ink)" strokeWidth="2.5" />
        <path d="M44 0L56 6L44 12V0Z" fill="var(--illu-skin)" stroke="var(--illu-ink)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M52 4L56 6L52 8V4Z" fill="var(--illu-ink)" />
        <path d="M8 0V12" stroke="var(--illu-ink)" strokeWidth="2.2" />
      </g>
    </svg>
  );
}

export function ThinkingCharacterIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustration of a thinking student character with a lightbulb idea"
      className={className}
    >
      {/* Background cloud blob */}
      <path
        d="M36 126C24 94 46 46 102 42C154 38 196 68 192 118C188 156 154 172 108 172C66 172 46 154 36 126Z"
        fill="var(--illu-muted)"
      />

      {/* Glowing lightbulb bobbing above */}
      <g className="animate-gentle-bob">
        {/* Rays */}
        <path d="M168 16V24" stroke="var(--illu-doodle)" strokeWidth="3" strokeLinecap="round" />
        <path d="M196 29L190 34" stroke="var(--illu-doodle)" strokeWidth="3" strokeLinecap="round" />
        <path d="M140 29L146 34" stroke="var(--illu-doodle)" strokeWidth="3" strokeLinecap="round" />
        <path d="M204 52H196" stroke="var(--illu-doodle)" strokeWidth="3" strokeLinecap="round" />

        {/* Bulb glass */}
        <path
          d="M150 51C150 40 158 32 168 32C178 32 186 40 186 51C186 58 182 63 177 67V72H159V67C154 63 150 58 150 51Z"
          fill="var(--illu-sun)"
          stroke="var(--illu-ink)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Filament smile */}
        <path d="M163 54C165 59 171 59 173 54" stroke="#251E19" strokeWidth="2.4" strokeLinecap="round" />
        {/* Bulb base */}
        <rect x="159" y="72" width="18" height="9" rx="3" fill="var(--illu-surface)" stroke="var(--illu-ink)" strokeWidth="2.6" />
      </g>

      {/* Tiny thought bubbles */}
      <circle cx="136" cy="84" r="5" fill="var(--illu-surface)" stroke="var(--illu-ink)" strokeWidth="2.5" />
      <circle cx="147" cy="73" r="3.5" fill="var(--illu-surface)" stroke="var(--illu-ink)" strokeWidth="2.2" />

      {/* Question mark doodle */}
      <path
        d="M36 74C36 66 42 62 49 62C56 62 61 66 61 72C61 78 52 80 51 87"
        stroke="var(--illu-primary)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="51" cy="96" r="2.8" fill="var(--illu-primary)" />

      {/* Character body */}
      <path
        d="M54 172C58 136 72 122 98 122C124 122 138 136 142 172H54Z"
        fill="var(--illu-primary)"
        stroke="var(--illu-ink)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M84 123C88 134 108 134 112 123" fill="var(--illu-surface)" stroke="var(--illu-ink)" strokeWidth="2.6" />

      {/* Hair */}
      <path
        d="M64 82C63 54 78 44 98 44C118 44 134 55 133 82L129 98H68L64 82Z"
        fill="var(--illu-hair)"
        stroke="var(--illu-ink)"
        strokeWidth="3"
      />

      {/* Head */}
      <path
        d="M68 78C68 62 82 54 98 54C114 54 128 62 128 78V92C128 109 114 119 98 119C82 119 68 109 68 92V78Z"
        fill="var(--illu-skin)"
        stroke="var(--illu-ink)"
        strokeWidth="3"
      />
      {/* Fringe */}
      <path
        d="M68 76C74 59 90 52 108 55C117 57 124 62 128 72C118 65 106 64 95 67C84 69 75 72 68 76Z"
        fill="var(--illu-hair)"
        stroke="var(--illu-ink)"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />

      {/* Curious eyes looking slightly up toward the bulb */}
      <circle cx="88" cy="83" r="3" fill="#1F1A17" />
      <circle cx="111" cy="83" r="3" fill="#1F1A17" />
      {/* Raised eyebrow */}
      <path d="M104 74C108 71 114 71 118 74" stroke="#1F1A17" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M81 76H93" stroke="#1F1A17" strokeWidth="2.5" strokeLinecap="round" />

      {/* Thinking mouth */}
      <path d="M94 102C99 100 104 101 107 103" stroke="#2B211C" strokeWidth="2.8" strokeLinecap="round" />

      {/* Hand resting thoughtfully on chin */}
      <path
        d="M114 150L106 116"
        stroke="var(--illu-ink)"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M114 150L106 116"
        stroke="var(--illu-primary)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="104" cy="114" r="9.5" fill="var(--illu-skin)" stroke="var(--illu-ink)" strokeWidth="3" />
    </svg>
  );
}

export function CelebrationIllustration({
  highScore,
  className = '',
}: {
  highScore: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 240 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={highScore ? 'Celebration illustration for a great score' : 'Encouraging study illustration'}
      className={className}
    >
      {/* Warm celebratory backdrop */}
      <path
        d="M32 116C20 74 58 28 118 28C184 28 214 68 208 116C202 158 166 174 118 174C68 174 44 154 32 116Z"
        fill="var(--illu-muted)"
      />

      {/* Confetti shapes & stars */}
      <g className="animate-confetti">
        <path
          d="M42 48L45 55L52 58L45 61L42 68L39 61L32 58L39 55L42 48Z"
          fill="var(--illu-sun)"
          stroke="var(--illu-ink)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M196 42L199 49L206 52L199 55L196 62L193 55L186 52L193 49L196 42Z"
          fill="var(--illu-primary)"
          stroke="var(--illu-ink)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="64" y="24" width="12" height="6" rx="2" transform="rotate(-24 64 24)" fill="var(--illu-secondary)" stroke="var(--illu-ink)" strokeWidth="2" />
        <rect x="162" y="26" width="12" height="6" rx="2" transform="rotate(28 162 26)" fill="var(--illu-sun)" stroke="var(--illu-ink)" strokeWidth="2" />
        <path d="M28 96C34 90 42 96 48 90" stroke="var(--illu-primary)" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M192 98C198 92 206 98 212 92" stroke="var(--illu-secondary)" strokeWidth="3.2" strokeLinecap="round" />
      </g>

      {/* Center hero object: trophy cup for high score, open glowing notebook for review score */}
      {highScore ? (
        <g>
          {/* Trophy handles */}
          <path d="M84 68H68C64 68 62 72 63 78C65 90 74 96 86 96" stroke="var(--illu-ink)" strokeWidth="8" strokeLinecap="round" />
          <path d="M84 68H68C64 68 62 72 63 78C65 90 74 96 86 96" stroke="var(--illu-sun)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M156 68H172C176 68 178 72 177 78C175 90 166 96 154 96" stroke="var(--illu-ink)" strokeWidth="8" strokeLinecap="round" />
          <path d="M156 68H172C176 68 178 72 177 78C175 90 166 96 154 96" stroke="var(--illu-sun)" strokeWidth="3.5" strokeLinecap="round" />

          {/* Trophy cup body */}
          <path
            d="M82 56H158V84C158 109 141 124 120 124C99 124 82 109 82 84V56Z"
            fill="var(--illu-sun)"
            stroke="var(--illu-ink)"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Trophy center star */}
          <path
            d="M120 71L124.5 81L135 82.2L127 89.5L129.2 100L120 94.8L110.8 100L113 89.5L105 82.2L115.5 81L120 71Z"
            fill="var(--illu-primary)"
            stroke="var(--illu-ink)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Stem & base */}
          <rect x="110" y="124" width="20" height="22" fill="var(--illu-secondary)" stroke="var(--illu-ink)" strokeWidth="3.2" />
          <rect x="90" y="144" width="60" height="18" rx="6" fill="var(--illu-primary)" stroke="var(--illu-ink)" strokeWidth="3.5" />
          <path d="M104 153H136" stroke="var(--illu-surface)" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          {/* Open study notebook */}
          <path
            d="M52 74C76 66 102 68 120 82C138 68 164 66 188 74V146C164 138 138 140 120 154C102 140 76 138 52 146V74Z"
            fill="var(--illu-surface)"
            stroke="var(--illu-ink)"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M120 82V154" stroke="var(--illu-ink)" strokeWidth="3" />
          {/* Left page lines */}
          <path d="M68 94H102" stroke="var(--illu-primary)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M68 108H106" stroke="var(--illu-ink)" strokeOpacity="0.45" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M68 122H98" stroke="var(--illu-ink)" strokeOpacity="0.45" strokeWidth="2.6" strokeLinecap="round" />
          {/* Right page highlight + lines */}
          <rect x="134" y="90" width="38" height="10" rx="3" fill="var(--illu-sun)" />
          <path d="M134 110H170" stroke="var(--illu-ink)" strokeOpacity="0.45" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M134 124H164" stroke="var(--illu-ink)" strokeOpacity="0.45" strokeWidth="2.6" strokeLinecap="round" />
          {/* Floating check badge */}
          <circle cx="120" cy="54" r="18" fill="var(--illu-primary)" stroke="var(--illu-ink)" strokeWidth="3.2" />
          <path d="M111 54L117 60L130 47" stroke="var(--illu-surface)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

/* Hand-drawn style mini doodles (purely decorative, aria-hidden) */

export function DoodleStar({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 2L14.6 9.1L22 12L14.6 14.9L12 22L9.4 14.9L2 12L9.4 9.1L12 2Z"
        fill="var(--illu-sun)"
        stroke="var(--illu-ink)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DoodlePencil({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <g transform="rotate(-38 14 14)">
        <rect x="4" y="10" width="16" height="8" rx="2" fill="var(--illu-secondary)" stroke="var(--illu-ink)" strokeWidth="1.8" />
        <path d="M20 10L26 14L20 18V10Z" fill="var(--illu-skin)" stroke="var(--illu-ink)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M8 10V18" stroke="var(--illu-ink)" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

export function DoodleLightbulb({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <path
        d="M9 12C9 8.5 11.2 6 14 6C16.8 6 19 8.5 19 12C19 14.4 17.6 16.2 16 17.5V20H12V17.5C10.4 16.2 9 14.4 9 12Z"
        fill="var(--illu-sun)"
        stroke="var(--illu-ink)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 23H16" stroke="var(--illu-ink)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 2V3.8M22 6L20.6 7.4M6 6L7.4 7.4" stroke="var(--illu-doodle)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function DoodleBooks({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <rect x="4" y="16" width="20" height="7" rx="2" fill="var(--illu-primary)" stroke="var(--illu-ink)" strokeWidth="1.8" />
      <rect x="6" y="9" width="17" height="7" rx="2" fill="var(--illu-sun)" stroke="var(--illu-ink)" strokeWidth="1.8" />
      <path d="M9 16V23M10 9V16" stroke="var(--illu-ink)" strokeWidth="1.6" />
    </svg>
  );
}
