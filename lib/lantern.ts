/** A single 64 × 92 silhouette for the web and the printed book.
 * Each layer is a filled path so the PDF stays sharp at any zoom. */
const silk=[
  ["#97142c","#d92540","#ff7060","#ffb996"],
  ["#b5430d","#f26a16","#ffa338","#ffdb88"],
  ["#af7413","#eeb021","#ffdf57","#fff2aa"],
  ["#477527","#79b235","#b4de5f","#e0f69a"],
  ["#005846","#00987a","#37d8af","#acf4ce"],
];
export const glow=["#ff8587","#ffad57","#f8d364","#b7da68","#5ce6b3"];
const frame="#462315",brass="#c28a41",gold="#ffe3a0";
export function lanternPaths(level:number):[string,string][]{
  const [edge,side,face,core]=silk[level];
  return [
    [frame,"M29 1H35V15H29Z M28 66H36L39 72L35 76L39 89L32 91L25 89L29 76L25 72Z"],
    [edge,"M29 75H35L38 89L32 91L26 89Z"],
    [brass,"M31 1H33V12H31Z M32 67L37 72L32 77L27 72Z M31 77H33V91H31Z"],
    [frame,"M7 21H57L54 61L45 68H19L10 61Z"],
    [edge,"M10 23H54L51 59L43 64H21L13 59Z"],
    [side,"M11 27L18 29L20 60L14 57Z M53 27L46 29L44 60L50 57Z"],
    [face,"M20 26H44L42 61H22Z"],
    [core,"M32 31C43 38 41 53 32 57C23 53 21 38 32 31Z"],
    [frame,"M1 15Q14 20 27 8H37Q50 20 63 15L58 24L45 28H19L6 24Z M9 57L21 60H43L55 57V62L44 68H20L9 62Z"],
    [brass,"M1 15Q16 18 27 8H37Q48 18 63 15L60 19Q48 21 36 11H28Q16 21 4 19Z M7 22L19 24H45L57 22L45 26H19Z M12 60L22 63H42L52 60L43 65H21Z"],
    [gold,"M23 22L32 15L41 22Z M21 26H43V28H21Z M22 59H42V61H22Z M32 69L35 72L32 75L29 72Z"],
  ];
}
