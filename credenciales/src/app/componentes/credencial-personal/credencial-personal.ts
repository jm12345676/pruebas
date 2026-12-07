private crearPlantillaOficialVertical(): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 324 516">
      <defs>
        <linearGradient id="bgAzul" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#032b59"/>
          <stop offset="60%" stop-color="#0d4a8a"/>
          <stop offset="100%" stop-color="#063163"/>
        </linearGradient>
      </defs>

      <!-- Fondo blanco con franjas diagonales sutiles -->
      <rect width="324" height="516" fill="#ffffff"/>
      <polygon points="0,335 324,500 324,516 0,516" fill="#f1f5f9"/>
      <polygon points="0,265 324,430 324,475 0,310" fill="#f8fafc"/>
      <polygon points="60,220 324,355 324,400 20,245" fill="#f1f5f9" opacity="0.75"/>

      <!-- Cabecera azul marino ajustada al 47% (242px) -->
      <path d="M0,0 H324 V224 Q324,242 306,242 H18 Q0,242 0,224 Z" fill="url(#bgAzul)"/>

      <!-- Silueta arquitectónica sutil -->
      <g opacity="0.15" fill="#93c5fd">
        <polygon points="0,115 260,60 260,215 0,228"/>
        <rect x="24" y="125" width="36" height="72" rx="3" fill="#021d3d"/>
        <rect x="115" y="112" width="42" height="68" rx="3" fill="#021d3d"/>
        <rect x="188" y="98" width="46" height="72" rx="3" fill="#021d3d"/>
      </g>

      <!-- Logo IVES blanco más arriba -->
      <g transform="translate(110, 22) scale(0.48)">
        <path d="M98 16 H22 V66 C22 93 43 108 66 108 C76 108 85 105 92 100" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>
        <rect x="46" y="28" width="9" height="9" fill="#ffffff"/>
        <rect x="46" y="42" width="9" height="9" fill="#ffffff"/>
        <rect x="46" y="56" width="9" height="9" fill="#ffffff"/>
        <rect x="34" y="35" width="9" height="9" fill="#ffffff"/>
        <rect x="34" y="49" width="9" height="9" fill="#ffffff"/>
        <rect x="23" y="42" width="8" height="8" fill="#ffffff"/>
        <rect x="59" y="26" width="14" height="58" fill="#ffffff"/>
        <polygon points="76,36 90,36 99,66 111,36 125,36 105,84 92,84" fill="#ffffff"/>
        <polygon points="113,12 126,12 117,29 105,29" fill="#ffffff"/>
        <path d="M123 60 C123 44 134 35 148 35 C162 35 171 44 171 59 V64 H136 C137 71 142 75 149 75 C154 75 158 73 161 70 L170 77 C165 82 157 85 148 85 C133 85 123 75 123 60 Z M136 55 H158 C157 49 153 45 148 45 C142 45 137 49 136 55 Z" fill="#ffffff"/>
        <path d="M173 74 L182 66 C186 71 192 74 198 74 C203 74 206 72 206 69 C206 66 203 65 195 63 C182 60 175 56 175 47 C175 38 183 32 195 32 C204 32 211 35 216 40 L208 48 C204 44 199 42 194 42 C190 42 187 44 187 46 C187 49 190 50 198 52 C211 55 218 59 218 68 C218 78 210 85 197 85 C187 85 178 81 173 74 Z" fill="#ffffff"/>
      </g>

      <!-- Texto #SOMOS Linces despejado arriba de la foto -->
      <text x="162" y="102" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-style="italic" font-weight="900" font-size="25" fill="#f59e0b" letter-spacing="1">
        <tspan fill="#ffffff" font-size="19">#</tspan>SOMOS
      </text>
      <text x="162" y="121" text-anchor="middle" font-family="Georgia, cursive, serif" font-style="italic" font-weight="700" font-size="22" fill="#ffffff">
        Linces
      </text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }