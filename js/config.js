// Settings. The client id is public by design (Google OAuth web client, no secret).
export const CLIENT_ID = '181624984633-ljorra3q0duqk2j3elm2jnh64ve88ql0.apps.googleusercontent.com';
export const SCOPE = 'https://www.googleapis.com/auth/drive.file'; // only files Korong apps created
export const DB = 'kolong-meditation';  // IndexedDB on this device
export const FOLDER = '코롱이 명상';      // Drive folder

// sessions: {date, sec, pattern} by id, one Drive file per month
export const COLLECTIONS = [
  { name: 'sessions', re: /^sessions-\d{4}-\d{2}$/, fileOf: (k, v) => v.date ? 'sessions-' + v.date.slice(0, 7) : null },
];
export const DURATIONS = [1, 3, 5, 10, 15, 20]; // minutes
export const SOUNDS = [['none', '조용히'], ['rain', '빗소리'], ['wave', '파도']];
export const MIN_SEC = 60; // shorter sittings are not logged

const SPRITES = ['lying', 'main-hearts', 'front', 'main', 'love', 'default'];
export const SP = Object.fromEntries(SPRITES.map(n => [n, `sprites/${n}.webp`]));
