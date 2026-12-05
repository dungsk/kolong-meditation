# 코롱이 명상

코롱이랑 같이 숨 쉬는 짧은 명상 타이머. https://dungsk.github.io/kolong-meditation/
홈은 [코롱이 평원](https://dungsk.github.io/kolong/). 기록은 각자의 구글 드라이브 `코롱이 명상` 폴더에만 저장된다.

## 실행

```
cd C:/dev/korong-serve && py -m http.server 8773   # http://localhost:8773/kolong-meditation/
npm test
```

배포 전에 `sw.js`의 `CACHE` 버전을 올린다.

## 구조

```
js/config.js    드라이브 폴더, 컬렉션(sessions 월별 파일), 시간·소리 선택지
js/core.js      순수 로직: 호흡 패턴과 지금 크기, 시계, 통계, 뼈다귀 계산, 병합 규칙  <- tests/
js/audio.js     WebAudio로 즉석에서 만드는 종소리·빗소리·파도 (음원 파일 없음)
js/meditate.js  명상 화면: 고르기, 타이머, 호흡 원, 기록, 뼈다귀
js/app.js       시작 (shell.js에 화면을 끼운다)
js/shell.js  js/store.js  js/drive.js  js/ui.js  js/bones.js  css/base.css   공통 파일
```

## 규칙

- 시간은 틱을 세지 않고 `Date.now()`로 잰다. 폰이 화면을 꺼서 타이머가 느려져도 끝나는 시각은 맞다
  (단, 꺼진 동안은 종이 늦게 울릴 수 있다). 앉아 있는 동안 화면 꺼짐 방지(Wake Lock)를 요청한다.
- 1분 이상이면 기록한다. 중간에 그만둬도 앉은 만큼 기록한다.
- 평원 뼈다귀: 1분에 5개, 하루 100개까지.
