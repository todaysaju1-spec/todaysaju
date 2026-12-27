// The webhook returns one completed reading. The lantern is ambient, not a timer.
function PlumLantern() {
  return <div className="hk-lantern" aria-hidden="true">
    <svg viewBox="0 0 144 240" fill="none">
      <defs>
        <radialGradient id="lamp-light" cy=".56" r=".68">
          <stop stopColor="#fffde4"/><stop offset=".45" stopColor="#ffdf8c"/>
          <stop offset=".8" stopColor="#e68932"/><stop offset="1" stopColor="#9a3813"/>
        </radialGradient>
        <linearGradient id="lamp-wood" x2="0" y2="1">
          <stop stopColor="#281107"/><stop offset=".55" stopColor="#864124"/>
          <stop offset=".62" stopColor="#e19b47"/><stop offset="1" stopColor="#381305"/>
        </linearGradient>
        <g id="plum">
          <path fill="#ac311b" d="M0-2Q-5-8-3-2Q-10-2-4 2Q-5 8 0 4Q5 9 4 2Q10-2 3-2Q5-8 0-2"/>
          <circle r="1.5" fill="#ffce6c"/>
        </g>
      </defs>
      <g stroke="#d6964b" strokeWidth="1.4">
        <path d="M72 0V22m0 14v12M72 20l9 9-9 9-9-9z"/>
        <circle cx="72" cy="28.5" r="5" fill="#a82e13"/>
      </g>
      <path d="M16 75L40 65H104L128 75L121 155L101 166H43L23 155Z" fill="url(#lamp-light)"/>
      <path d="M17 76L40 80L44 165L23 154ZM127 76L104 80L100 165L121 154Z" fill="#a84116" opacity=".38"/>
      <g stroke="#7c4017" opacity=".18" strokeWidth=".7">
        {[87,98,109,120,131,142,153].map(y=><path key={y} d={`M22 ${y-4}l20 5h60l20-5`}/>)}
      </g>
      <g fill="#5b2817">
        <path d="M42 155Q44 141 52 132L64 124L73 109L85 101L96 91L87 102L75 110L67 126L57 133Q50 138 47 155Z"/>
        <path d="M49 140L53 119L49 106L55 119L55 128L63 112L55 132ZM62 126Q76 128 89 116Q80 129 62 129ZM76 109L76 95L78 106Z"/>
      </g>
      {[[59,116,1],[51,106,.66],[68,121,.6],[74,108,1.15],[78,95,.65],[86,102,.75],[88,117,.85],[57,136,.8],[93,92,.42],[87,139,.45]].map(([x,y,s]) =>
        <use key={x} href="#plum" transform={`translate(${x} ${y}) scale(${s})`}/>)}
      <g stroke="#57230e" strokeWidth="3">
        <path d="M16 72L23 155M40 78L44 164M128 72L121 155M104 78L100 164"/>
      </g>
      <g fill="url(#lamp-wood)" stroke="#df9e51" strokeWidth=".8" strokeLinejoin="round">
        <path d="M63 45H81L85 52Q112 69 137 60L128 74L105 81H39L16 74L7 60Q32 69 59 52Z"/>
        <path d="M17 151L44 158H100L127 151L122 162L97 171H47L22 162Z"/>
        <path d="M45 171H99L92 177H52Z"/>
      </g>
      <path stroke="#ffd17d" strokeWidth="1.4" d="M12 68L39 74H105L132 68M43 162H101"/>
      <g className="hk-tassel">
        <path stroke="#ffd17d" d="M72 178V194"/>
        <path d="M72 180L80 187L72 194L64 187ZM68 196Q67 218 62 232L71 235L73 215L74 235L82 232Q77 219 76 196Z" fill="#aa331a" stroke="#d8622c"/>
        <path d="M67 197H77M67 200H77M70 202L67 233M74 202L78 232" stroke="#ffbb60"/>
      </g>
    </svg>
  </div>;
}

export default function HanokLoading({ title, detailed }: {title: string; detailed: boolean}) {
  return <section className="hk-wait" role="status" aria-atomic="true">
    <div className="hk-petals" aria-hidden="true"><i/><i/><i/><i/><i/><i/></div>
    <PlumLantern/>
    <div className="hk-scroll">
      <strong>{title}<span aria-hidden="true">解</span></strong>
      <p>당신의 이야기를 한 자 한 자<br/>풀어 쓰고 있어요.</p>
    </div>
    <p>{detailed ? "긴 풀이에는 몇 분이 걸릴 수 있어요." : "보통 1~2분 정도 걸려요."}<br/>이 창을 열어 두시면 풀이가 펼쳐져요.</p>
  </section>;
}
