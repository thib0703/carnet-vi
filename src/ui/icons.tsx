// Icônes originales (traits simples), aucune ressource du jeu.
const P = (d: string) => (props: { className?: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d={d} />
  </svg>
);
export const IHome = P('M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5');
export const IList = P('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01');
export const IBag = P('M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2');
export const IMap = P('M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4Zm0 0v13.5m6-11V20');
export const IChart = P('M4 20V10m6 10V4m6 16v-7m4 7H3');
export const IBack = P('M15 5 8 12l7 7');
export const INext = P('M9 5l7 7-7 7');
export const IPin = P('M12 17v5M7 4h10l-1.5 6 3 3H5.5l3-3L7 4Z');
export const ICheck = P('M5 12.5 10 17 19 7');
export const IChev = P('M6 9l6 6 6-6');
export const IUp = P('M6 15l6-6 6 6');
export const IDown = P('M6 9l6 6 6-6');
export const ISearch = P('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4');
export const IPlay = P('M8 5v14l11-7L8 5Z');
export const ICopy = P('M8 8h11v11H8zM5 16V5h11');
export const IEye = P('M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z');
export const IFlag = P('M5 21V4m0 0h11l-2 4 2 4H5');
export const IPlus = P('M12 5v14M5 12h14');
export const IMapPin = P('M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-8.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z');
export const IUser = P('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0');
export const ICoin = P('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3-12.5c-.6-.9-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.3 0-2.4-.6-3-1.5M12 5.5v13');
export const IAlert = P('M12 3 2 20h20L12 3Zm0 6v5m0 3h.01');
export const IGear = P('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.3 7.3 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.3 7.3 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z');
export const ITarget = P('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-13v4m0 10v4M3 12h4m10 0h4');
export const ICar = P('M5 16h14M6 16l1.5-5h9L18 16M4 16v3h3v-3m10 0v3h3v-3M8 13.5h.01M16 13.5h.01');
