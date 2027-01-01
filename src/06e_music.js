/* ================= 06e music · 배경 음악 =================
   모두 이 게임을 위해 새로 지은 곡이고, 피리·현·하프·오르골·금관·북을 그때그때 합성한다(음원 파일 없음).
   곡 하나: bpm 빠르기 · spb 한 마디의 여덟분음표 수 · ch 마디마다의 화음 · mel 선율 · harp 반주 꼴 · lead 선율 악기 · perc 타악 · pad 현 · vol 세기(값 하나, 또는 [처음, 끝, 초]) */
const NOTE = { C: 48, 'C#': 49, Db: 49, D: 50, 'D#': 51, Eb: 51, E: 52, F: 53, 'F#': 54, G: 55, 'G#': 56, Ab: 56, A: 57, 'A#': 58, Bb: 58, B: 59 };
const CHORD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7] };
function chordOf(n) { const [c, b] = n.split('/'), m = c.match(/^([A-G][#b]?)(.*)$/); return { r: NOTE[m[1]], q: CHORD[m[2]], b: NOTE[b || m[1]] }; }      // 'Am7/G' → 으뜸음, 쌓는 음, 맨 아래 음
const H = -1;      // 앞 음을 이어서 끈다
const tune = s => s.trim().split(/[\s|]+/).map(x => x === '-' ? H : x === '.' ? 0 : 12 * (+x.slice(-1) + 1) + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[x[0]] + (x[1] === '#' ? 1 : x.length > 2 ? -1 : 0));      // 'c5' 한 음 · '-' 이어 끌기 · '.' 쉼. 여덟분음표 하나가 한 칸
const bars = s => s.trim().split(/\s+/);
const TRACKS = {
  town: {      // 해오름 마을 · 바장조 3박 왈츠
    bpm: 104, spb: 6, harp: 'waltz', ch: ['F', 'F', 'Dm', 'Dm', 'Bb', 'C', 'F', 'C', 'F', 'Am', 'Bb', 'F', 'Gm', 'C', 'F', 'F'],
    mel: [69, H, 72, H, 77, H, 77, H, H, 76, 74, H, 74, H, 77, H, 74, H, 72, H, H, H, 69, H, 70, H, 74, H, 77, H, 76, H, H, 74, 72, H, 72, H, 69, H, 72, H, 67, H, H, H, 0, 0,
      69, H, 72, H, 77, H, 76, H, H, 77, 76, H, 74, H, 70, H, 74, H, 72, H, H, H, 69, H, 70, H, 74, H, 79, H, 76, H, H, 74, 72, H, 77, H, H, H, H, H, 0, 0, 0, 0, 72, H]
  },
  field: {      // 사냥터 · 라장조, 가볍게 걷는 4박
    bpm: 112, spb: 8, pad: 1, harp: 'arp', perc: 'light', ch: ['D', 'D', 'G', 'A', 'Bm', 'G', 'D', 'A', 'D', 'D', 'G', 'A', 'Bm', 'G', 'A', 'D'],
    mel: [74, H, 78, H, 81, H, H, 78, 79, H, 78, H, 76, H, 74, H, 71, H, 74, H, 79, H, H, H, 76, H, H, 73, 76, H, H, H, 78, H, 78, 76, 74, H, 71, H, 74, H, H, 71, 67, H, H, H, 69, H, 74, H, 78, H, 76, 74, 76, H, H, H, H, H, 0, 0,
      74, H, 78, H, 81, H, H, 83, 81, H, 78, H, 74, H, 78, H, 79, H, H, 78, 79, H, 83, H, 81, H, H, H, 76, H, 78, 79, 78, H, 74, H, 71, H, 74, H, 79, H, 78, H, 76, H, 74, H, 73, H, 76, H, 81, H, 79, 76, 74, H, H, H, H, H, 0, 0]
  },
  dark: {      // 폐광·습지·성채 · 가단조, 느리고 비어 있게
    bpm: 76, spb: 8, pad: 1, harp: 'sparkle', ch: ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E'],
    mel: [69, H, H, H, 72, H, 76, H, 74, H, H, H, H, H, 72, 71, 72, H, H, H, 69, H, H, H, 0, 0, 65, H, 69, H, 72, H, 74, H, H, H, 77, H, 76, 74, 72, H, H, H, H, H, 0, 0, 71, H, H, H, 76, H, H, H, 80, H, H, H, H, H, 76, H]
  },
  boss: {      // 보스전 · 라단조, 몰아치는 4박
    bpm: 148, spb: 8, harp: 'stab', perc: 'drive', lead: 'brass', ch: ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'A', 'Gm', 'Gm', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A'],
    mel: [74, H, 74, 77, 81, H, 79, 77, 76, H, 74, H, 69, H, H, H, 70, H, 74, H, 77, H, 82, H, 79, H, 76, H, 72, H, 76, H, 74, H, 74, 77, 81, H, 84, H, 86, H, H, 84, 81, H, 77, H, 82, H, 81, 79, 77, H, 74, H, 73, H, 76, H, 81, H, H, H,
      79, H, 79, 82, 86, H, 82, 79, 77, H, 79, H, 82, H, H, H, 81, H, 77, H, 74, H, 77, H, 81, H, H, H, 74, H, H, H, 82, H, 82, 81, 79, H, 77, H, 76, H, 79, H, 84, H, 79, H, 81, H, H, 85, 88, H, 85, 81, 81, H, H, H, 0, 0, 69, 73]
  },
  /* 이야기의 곡 */
  home: {      // 주인공의 방, 엄마의 밥 · 바장조 오르골
    bpm: 70, spb: 8, pad: 1, harp: 'arp', lead: 'box', ch: bars('F C/E Dm7 Am Bb F/A Gm7 C7 F C/E Dm7 Am Bb F/A C7 F'), mel: tune(`
      a4 - - - c5 - f5 - | e5 - - - c5 - - - | d5 - - - f5 - c5 - | a4 - - - - - . . | bb4 - - c5 d5 - f5 - | c5 - - - a4 - - - | bb4 - - a4 g4 - bb4 - | c5 - - - - - . . |
      a4 - - - c5 - f5 - | g5 - - - e5 - c5 - | f5 - - e5 d5 - c5 - | e5 - - - - - . . | d5 - - - bb4 - d5 - | c5 - - - f5 - a5 - | g5 - - f5 e5 - g5 - | f5 - - - - - . .`)
  },
  wonder: {      // 화면 속의 소녀, 하늘을 나는 책 · 반짝이는 하프
    bpm: 84, spb: 8, pad: 1, harp: 'glim', lead: 'box', ch: bars('Cmaj7 D Em7 Bm7 Cmaj7 D G B7'), mel: tune(`
      b5 - - - g5 - - - | a5 - - - f#5 - d5 - | g5 - - - b5 - e6 - | d6 - - - - - b5 - | c6 - - b5 g5 - e5 - | f#5 - - g5 a5 - - - | b5 - - - d6 - g6 - | f#6 - - - d#6 - - -`)
  },
  fun: {      // 소동 · 다장조, 톡톡 뜯는 두 박
    bpm: 132, spb: 8, harp: 'pizz', lead: 'pluck', ch: bars('C C F G C A7 Dm G7 C C F Fm C G7 C C'), mel: tune(`
      g4 . c5 . e5 . c5 . | g5 - e5 . c5 . . . | a5 . f5 . c5 . f5 . | b4 - d5 . g4 . . . | g4 . c5 . e5 . g5 . | c#5 - e5 . a4 . . . | d5 . f5 . a5 . f5 . | g5 - f5 . d5 . b4 . |
      c5 . e5 . g5 . e5 . | c6 - g5 . e5 . . . | a5 . c6 . a5 . f5 . | ab5 - f5 . c5 . . . | e5 . g5 . c5 . e5 . | d5 . f5 . b4 . d5 . | c5 - . g4 c5 - . . | c5 . g4 . c4 - . .`)
  },
  shrine: {      // 신전 · 라장조, 느리고 맑게
    bpm: 66, spb: 8, pad: 1, harp: 'sparkle', ch: bars('D A/C# Bm7 F#m G D/F# Em7 A7'), mel: tune(`
      f#5 - - - - - e5 d5 | e5 - - - - - a4 - | d5 - - - f#5 - - - | a5 - - - - - f#5 - | b5 - - - a5 - g5 - | f#5 - - - - - d5 - | g5 - - - e5 - f#5 - | e5 - - - - - . .`)
  },
  myth: {      // 벽화의 옛이야기 · 라단조
    bpm: 74, spb: 8, pad: 1, harp: 'slow', ch: bars('Dm C Bb C Dm F Gm A Dm C Bb C Dm F Gm A'), mel: tune(`
      d5 - - e5 f5 - d5 - | e5 - - - c5 - - - | d5 - - c5 bb4 - f4 - | g4 - - - - - . . | a4 - - - d5 - f5 - | a5 - - g5 f5 - c5 - | bb4 - - - d5 - g5 - | e5 - - - c#5 - - - |
      d5 - - e5 f5 - a5 - | g5 - - - e5 - c5 - | f5 - - d5 bb4 - d5 - | c5 - - - e5 - - - | f5 - - - e5 - d5 - | c5 - - - a4 - c5 - | bb4 - - - g4 - bb4 - | a4 - - - - - . .`)
  },
  memory: {      // 지난날 · 사장조 3박, 오르골
    bpm: 88, spb: 6, harp: 'waltz', lead: 'box', ch: bars('G Em C D G Em Am D C D Bm Em C A7 D G'), mel: tune(`
      b5 - d6 - b5 - | g5 - - - b5 - | a5 - g5 - e5 - | f#5 - - - d5 - | g5 - b5 - d6 - | e6 - - - d6 - | c6 - b5 - a5 - | a5 - - - - . |
      e5 - g5 - c6 - | b5 - a5 - f#5 - | d6 - - - b5 - | g5 - - - - - | c6 - b5 - a5 - | g5 - a5 - c#6 - | d6 - - - f#5 - | g5 - - - - .`)
  },
  friend: {      // 새 동료 · 사장조, 따뜻하게 걷는 4박
    bpm: 96, spb: 8, pad: 1, harp: 'arp', perc: 'light', ch: bars('G D/F# Em C G/B C Am7 D G D/F# Em C G/B C D G'), mel: tune(`
      d5 - g5 - b5 - a5 g5 | a5 - - - f#5 - d5 - | g5 - - f#5 e5 - b4 - | c5 - e5 - g5 - - - | d5 - - - b5 - a5 g5 | e5 - g5 - c6 - b5 - | a5 - - - c6 - a5 - | b5 - a5 - f#5 - . . |
      d5 - g5 - b5 - a5 g5 | a5 - - - d6 - a5 - | b5 - - - g5 - e5 - | c6 - - b5 g5 - e5 - | d5 - - - b5 - g5 - | e5 - g5 - c6 - e6 - | d6 - c6 - a5 - f#5 - | g5 - - - - - . .`)
  },
  rise1: {      // 작은 용기 · 라장조. 뒤에 올 '한 번 더'(rise)와 같은 세 음으로 시작한다
    bpm: 100, spb: 8, pad: 1, harp: 'arp', perc: 'light', ch: bars('D A/C# Bm G D A G A Bm G D A G A D D'), mel: tune(`
      a4 - b4 - d5 - - - | d5 c#5 b4 - a4 - - - | b4 - d5 - f#5 - - - | e5 d5 b4 - g4 - - - | a4 - d5 - f#5 - - - | e5 - - f#5 e5 - c#5 - | d5 - b4 - g4 - b4 - | a4 - - - - - . . |
      b4 - d5 - f#5 - - - | g5 - f#5 - d5 - b4 - | a5 - - - f#5 - d5 - | e5 - - - c#5 - a4 - | b4 - d5 - g5 - - - | a5 - g5 - e5 - c#5 - | d5 - - - f#5 - a5 - | d6 - - - - - . .`)
  },
  march: {      // 정벌군 · 내림나장조 행진
    bpm: 116, spb: 8, harp: 'arp', perc: 'march', lead: 'brass', ch: bars('Bb Bb Eb F Bb Gm Cm F Bb Bb Eb F Gm Eb F Bb'), mel: tune(`
      f4 - bb4 bb4 d5 - bb4 - | f5 - - d5 f5 - - - | g5 - eb5 - bb4 - eb5 - | f5 - - - c5 - . . | f4 - bb4 bb4 d5 - f5 - | bb5 - - a5 g5 - d5 - | eb5 - g5 - eb5 - c5 - | f5 - - - - - . . |
      bb5 - bb5 a5 bb5 - f5 - | d5 - f5 - bb5 - - - | g5 - g5 f5 g5 - eb5 - | c5 - f5 - a5 - - - | bb5 - - a5 g5 - d5 - | eb5 - - f5 g5 - bb5 - | a5 - g5 - f5 - c5 - | bb4 - - - bb4 - . .`)
  },
  camp: {      // 모닥불 · 마단조에서 사장조로
    bpm: 84, spb: 8, harp: 'arp', ch: bars('Em C G D Em C D B7 Em C G D C D G G'), mel: tune(`
      b4 - - - e5 - g5 - | e5 - - - - - c5 - | d5 - - - g5 - b5 - | a5 - - - - - f#5 - | g5 - - f#5 e5 - b4 - | c5 - e5 - g5 - - - | f#5 - - e5 d5 - f#5 - | b5 - - - d#5 - - - |
      e5 - - - g5 - b5 - | c6 - - - b5 - g5 - | d5 - - - b5 - a5 g5 | a5 - - - f#5 - d5 - | e5 - g5 - c6 - - - | b5 - a5 - f#5 - a5 - | g5 - - - - - - - | . . . . . . b4 -`)
  },
  mine: {      // 폐광 · 가단조, 물방울
    bpm: 80, spb: 8, pad: 1, harp: 'sparkle', perc: 'drip', ch: bars('Am F Dm E7 Am F G Am'), mel: tune(`
      a4 - - - - - c5 b4 | a4 - - - f4 - - - | d5 - - - f5 - e5 d5 | e5 - - - g#4 - - - | a4 - - - e5 - - - | f5 - - e5 c5 - - - | b4 - - - d5 - g4 - | a4 - - - - - . .`)
  },
  tense: {      // 위험 · 다단조, 낮게 뛰는 박
    bpm: 124, spb: 8, harp: 'pulse', perc: 'heart', lead: 'strings', ch: bars('Cm Cm Ab G Cm Fm Ab G7'), mel: tune(`
      g4 - - - - - ab4 - | g4 - - - eb4 - - - | c5 - - - - - eb5 - | d5 - - - b4 - - - | c5 - - - g5 - - - | f5 - - - ab5 - f5 - | eb5 - - - c5 - ab4 - | b4 - - - d5 - - -`)
  },
  elegy: {      // 슬픔 · 나단조
    bpm: 62, spb: 8, pad: 1, harp: 'slow', ch: bars('Bm G D A Bm Em F#7 Bm G A D Bm Em F#7 Bm Bm'), mel: tune(`
      f#5 - - - - - e5 d5 | d5 - - - b4 - - - | a4 - - - d5 - f#5 - | e5 - - - - - c#5 - | d5 - - - f#5 - b5 - | b5 - - a5 g5 - e5 - | f#5 - - - e5 - a#4 - | b4 - - - - - . . |
      b4 - - - d5 - g5 - | a5 - - - - - e5 - | f#5 - - - d5 - a5 - | b5 - - - f#5 - d5 - | g5 - - f#5 e5 - b4 - | c#5 - - - e5 - a#4 - | b4 - - - - - - - | . . . . . . . .`)
  },
  swamp: {      // 안개 늪 · 마 선법
    bpm: 76, spb: 8, pad: 1, harp: 'sparkle', perc: 'drip', ch: bars('Em F Em Dm Am F B7 Em'), mel: tune(`
      b4 - - - c5 - b4 - | a4 - - - c5 - f5 - | e5 - - - - - b4 - | d5 - - c5 a4 - f4 - | a4 - - - c5 - e5 - | f5 - - - e5 - c5 - | d#5 - - - b4 - f#5 - | e5 - - - - - . .`)
  },
  rain: {      // 비 · 라단조, 떨어지는 하프
    bpm: 86, spb: 8, pad: 1, harp: 'rain', ch: bars('Dm Bb F C Dm Bb Gm A7'), mel: tune(`
      a4 - - - d5 - e5 - | f5 - - - d5 - - - | c5 - - - a4 - f5 - | e5 - - - - - . . | d5 - - e5 f5 - a5 - | bb5 - - a5 f5 - d5 - | g5 - - - bb4 - d5 - | c#5 - - - e5 - a4 -`)
  },
  stars: {      // 별 밤의 호숫가 · 사장조 오르골
    bpm: 72, spb: 8, pad: 1, harp: 'arp', lead: 'box', ch: bars('Gmaj7 Cmaj7 Gmaj7 Cmaj7 Am7 D7 Bm7 Em7 Cmaj7 D7 Bm7 Em7 Am7 D7 G G'), mel: tune(`
      d5 - - - b5 - - a5 | g5 - - - e5 - - - | d5 - - - b5 - - d6 | c6 - - - - - b5 g5 | a5 - - - e5 - g5 - | f#5 - - - c6 - a5 - | b5 - - - d6 - a5 - | g5 - - - - - . . |
      e5 - g5 - b5 - - - | a5 - - g5 f#5 - d5 - | d6 - - - b5 - f#5 - | g5 - - - e6 - d6 - | c6 - - b5 a5 - e5 - | f#5 - a5 - c6 - - - | b5 - - - g5 - d5 - | g5 - - - - - . .`)
  },
  love: {      // 이름을 부르는 밤 · 바장조
    bpm: 74, spb: 8, pad: 1, harp: 'arp', ch: bars('F C/E Dm7 Bb F/A Bb Gm7 C7 F C/E Dm7 Bb Gm7 C7 F F'), mel: tune(`
      c5 - f5 - a5 - - g5 | g5 - - - e5 - c5 - | f5 - - - a5 - c6 - | d6 - - c6 bb5 - f5 - | c6 - - - a5 - f5 - | bb5 - - a5 g5 - f5 - | g5 - - - d5 - bb5 - | a5 - g5 - - - . . |
      c5 - f5 - a5 - - g5 | c6 - - - g5 - e5 - | f5 - a5 - d6 - c6 - | bb5 - - - d6 - f6 - | d6 - - c6 bb5 - g5 - | c6 - bb5 - a5 - g5 - | f5 - - - - - a5 - | f5 - - - - - . .`)
  },
  royal: {      // 왕도 해마루 · 다장조, 금관
    bpm: 108, spb: 8, pad: 1, harp: 'arp', perc: 'timp', lead: 'brass', ch: bars('C G/B Am Em F C/E Dm G C G/B Am Em F G7 C C'), mel: tune(`
      c5 - - e5 g5 - c6 - | b5 - - a5 g5 - d5 - | e5 - - a5 c6 - b5 a5 | g5 - - - - - e5 - | f5 - - a5 c6 - f6 - | e6 - - d6 c6 - g5 - | a5 - - - d6 - c6 a5 | b5 - - - g5 - . . |
      c5 - - e5 g5 - c6 - | d6 - - b5 g5 - d6 - | e6 - - d6 c6 - a5 - | b5 - - - g5 - e5 - | f5 - a5 - c6 - a5 - | d6 - - c6 b5 - g5 - | c6 - - - g5 - e5 - | c6 - - - - - . .`)
  },
  king: {      // 늙은 왕 · 라단조, 현
    bpm: 66, spb: 8, pad: 1, harp: 'slow', lead: 'strings', ch: bars('Dm Bb F C Dm Bb C F Bb C Am Dm Gm A7 Dm Dm'), mel: tune(`
      d5 - - - a5 - - - | bb5 - - a5 f5 - d5 - | c5 - - - f5 - a5 - | g5 - - - - - e5 - | f5 - - - d5 - a4 - | bb4 - - - d5 - f5 - | e5 - - - g5 - c5 - | f5 - - - - - . . |
      d5 - - - f5 - bb5 - | c6 - - - g5 - - - | a5 - - - e5 - c5 - | f5 - - e5 d5 - - - | bb5 - - a5 g5 - d5 - | e5 - - - c#5 - a4 - | d5 - - - - - - - | . . . . . . . .`)
  },
  fort: {      // 검은 성채 · 다단조
    bpm: 80, spb: 8, pad: 1, harp: 'pulse', perc: 'heart', lead: 'brass', ch: bars('Cm Cm Ab Bb Cm Eb Fm G7'), mel: tune(`
      c5 - - - g4 - c5 - | eb5 - - d5 c5 - - - | ab4 - - - c5 - eb5 - | f5 - - eb5 d5 - - - | g5 - - - eb5 - c5 - | bb4 - - - g5 - eb5 - | f5 - - - ab5 - f5 - | g5 - - - b4 - - -`)
  },
  dawn: {      // 새벽 · 마장조, 천천히 밝아 온다
    vol: [.7, 1.1, 24], bpm: 78, spb: 8, pad: 1, harp: 'arp', lead: 'strings', ch: bars('E B/D# C#m A E/G# A F#m7 B E B/D# C#m A F#m7 B E E'), mel: tune(`
      b4 - e5 - g#5 - - - | f#5 - - e5 d#5 - b4 - | e5 - - - g#5 - c#6 - | b5 - - a5 e5 - - - | b5 - - - g#5 - e5 - | a5 - - g#5 e5 - c#5 - | f#5 - - - a5 - c#6 - | b5 - - - - - . . |
      b4 - e5 - g#5 - b5 - | d#6 - - c#6 b5 - f#5 - | e6 - - - c#6 - g#5 - | a5 - - b5 c#6 - e6 - | c#6 - - b5 a5 - f#5 - | b5 - - a5 g#5 - f#5 - | e5 - - - g#5 - b5 - | e6 - - - - - . .`)
  },
  abyss: {      // 심연 · 바단조
    bpm: 62, spb: 8, pad: 1, harp: 'sparkle', lead: 'strings', ch: bars('Fm Db Fm C Fm Db Bbm C'), mel: tune(`
      c5 - - - - - ab4 - | db5 - - - - - - - | c5 - - - f5 - - - | e5 - - - - - . . | ab5 - - - - - g5 f5 | f5 - - - db5 - - - | bb4 - - - db5 - f5 - | e5 - - - c5 - - -`)
  },
  farewell: {      // 그동안, 고마웠다 · 사단조에서 내림나장조로
    bpm: 62, spb: 8, pad: 1, harp: 'slow', ch: bars('Gm Eb Bb F/A Gm Cm7 Bb/D F Eb F Dm Gm Cm7 F7 Bb D7'), mel: tune(`
      bb4 - - - d5 - g5 - | g5 - - f5 eb5 - bb4 - | f5 - - - d5 - bb4 - | c5 - - - - - a4 - | bb4 - - - d5 - bb5 - | g5 - - - eb5 - c5 - | d5 - - - f5 - bb5 - | a5 - - - f5 - c5 - |
      g5 - - - bb5 - eb6 - | d6 - - c6 a5 - f5 - | f5 - - - a5 - d6 - | d6 - - - bb5 - g5 - | eb5 - - g5 bb5 - g5 - | a5 - - g5 f5 - eb5 - | d5 - - - - - f5 - | f#5 - - - a5 - - -`)
  },
  friend2: {      // 벗들의 대답 · 바장조. 아래 rise 와 같은 가락이 밝은 쪽으로 풀린다
    vol: [.65, 1.15, 40], bpm: 92, spb: 8, pad: 1, harp: 'arp', perc: 'light', ch: bars('Dm Bb F C Dm Bb Gm C F C/E Dm Bb Gm C F F'), mel: tune(`
      a4 - c5 - d5 - - - | d5 c5 bb4 - f4 - - - | a4 - c5 - f5 - - - | e5 d5 c5 - g4 - - - | a4 - d5 - a5 - - - | bb5 - a5 - f5 - d5 - | g5 - f5 - d5 - bb4 - | c5 - - - e5 - - - |
      c5 - f5 - a5 - - - | g5 - - a5 g5 - c5 - | f5 - a5 - d6 - - - | c6 - bb5 - f5 - d5 - | g5 - - - bb5 - d6 - | c6 - - bb5 a5 - g5 - | f5 - - - - - a5 - | f5 - - - - - . .`)
  },
  crown: {      // 대관식 · 내림나장조, 큰북과 금관
    bpm: 84, spb: 8, pad: 1, harp: 'arp', perc: 'timp', lead: 'brass', ch: bars('Bb F/A Gm Dm Eb Bb/D Cm F Bb F/A Gm Dm Eb F Bb Bb'), mel: tune(`
      bb4 - - c5 d5 - f5 - | f5 - - eb5 c5 - - - | d5 - - eb5 f5 - bb5 - | a5 - - g5 f5 - - - | g5 - - a5 bb5 - eb6 - | d6 - - c6 bb5 - f5 - | g5 - - - eb5 - c5 - | f5 - - - - - . . |
      bb4 - - c5 d5 - f5 - | c6 - - bb5 a5 - f5 - | bb5 - - c6 d6 - - - | f6 - - eb6 d6 - a5 - | eb6 - - d6 c6 - g5 - | a5 - - bb5 c6 - f5 - | bb5 - - - d6 - f6 - | bb5 - - - - - . .`)
  },
  wed: {      // 결혼식 · 다장조, 느리고 따뜻한 4박. 입맞춤 뒤에는 같은 선율이 북과 금관을 만나 커진다(wed2)
    bpm: 86, spb: 8, pad: 1, harp: 'arp', ch: bars('C G Am Em F C Dm G C G Am Em F G C C'), mel: tune(`
      e5 - - d5 c5 - g4 - | d5 - - e5 d5 - b4 - | c5 - - b4 a4 - e5 - | g5 - - - e5 - - - | f5 - - e5 f5 - a5 - | g5 - - e5 c5 - e5 - | f5 - e5 - d5 - a4 - | d5 - - - - - . g4 |
      e5 - - f5 g5 - c6 - | b5 - - a5 g5 - d5 - | c6 - - b5 a5 - e5 - | g5 - - - b5 - - - | a5 - - g5 f5 - c6 - | b5 - a5 - g5 - f5 - | e5 - - - d5 - e5 - | c5 - - - - - . .`)
  },
  /* 마지막 싸움의 고비(mid_s5) · 라단조. 심장 소리만 남은 바닥(low) → 하프로 조용히(once) → 큰북과 금관으로(rise).
     once 와 rise 는 같은 선율이다: '한-번-더' 세 음이 올라갔다 떨어지기를 되풀이할 때마다 조금씩 높아지고, 마지막에는 떨어지지 않는다 */
  low: { vol: .5, bpm: 60, spb: 8, pad: 1, perc: 'heart', ch: bars('Dm Dm Bb Bb Gm Gm A A'), mel: tune(`
      d5 - - - - - c5 bb4 | a4 - - - - - . . | bb4 - - - - - a4 g4 | f4 - - - . . . . | g4 - - - - - f4 e4 | d4 - - - . . . . | c#4 - - - e4 - - - | a4 - - - - - . .`) },
  rise: {
    vol: 1.2, bpm: 150, spb: 8, pad: 1, harp: 'stab', perc: 'war', lead: 'brass', ch: bars('Dm Bb F C Dm Bb Gm A Dm Bb F C Gm Bb C D'), mel: tune(`
      a4 - c5 - d5 - - - | d5 c5 bb4 - f4 - - - | a4 - c5 - f5 - - - | e5 d5 c5 - g4 - - - | a4 - d5 - a5 - - - | bb5 - a5 - f5 - d5 - | g5 - f5 - d5 - bb4 - | c#5 - - - e5 - - - |
      a5 - c6 - d6 - - - | d6 c6 bb5 - f5 - bb5 - | a5 - c6 - a5 - f5 - | g5 - - - e5 - g5 - | g5 - bb5 - a5 - g5 - | bb5 - c6 - d6 - - - | c6 - d6 - e6 - - - | d6 - - - - - . .`)
  }
};
TRACKS.wed2 = Object.assign({}, TRACKS.wed, { bpm: 104, perc: 'light', lead: 'brass' });
TRACKS.once = Object.assign({}, TRACKS.rise, { vol: [.5, 1, 45], bpm: 72, harp: 'sparkle', perc: '', lead: '' });
function vEnv(g, t, vol, att, dur, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + Math.max(att + .01, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel); }
function vFlute(f, t, dur, vol, brass) {      // 선율: 사인 + 옅은 배음, 느린 어택과 떨림. brass 면 걸러낸 톱니파를 겹친다
  const a = AU.ctx, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(), end = t + dur + .3;
  o.type = 'sine'; o.frequency.value = f; o2.type = brass ? 'sawtooth' : 'triangle'; o2.frequency.value = brass ? f : f * 2; g2.gain.value = brass ? .3 : .13;
  lfo.frequency.value = 5.3; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .006, t + Math.min(.3, dur * .7)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  vEnv(g, t, vol, brass ? .02 : .05, dur * .92, .16);
  if (brass) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; o2.connect(lp); lp.connect(g2); } else o2.connect(g2);
  o.connect(g); g2.connect(g); g.connect(AU.bgmG);
  for (const n of [o, o2, lfo]) { n.start(t); n.stop(end); }
}
function vHarp(f, t, vol, len, type) {      // 뜯는 현: 빠르게 울리고 길게 잦아든다
  const a = AU.ctx, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain();
  o.type = type || 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.005; g2.gain.value = .22;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(AU.bgmG); o.start(t); o2.start(t); o.stop(t + len + .05); o2.stop(t + len + .05);
}
function vPad(fs, t, dur, vol) {      // 현악 화음: 살짝 어긋난 톱니파를 어둡게 걸러 깐다
  const a = AU.ctx, lp = a.createBiquadFilter(), g = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1000; lp.Q.value = .4;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .25); g.gain.setValueAtTime(vol, t + Math.max(.3, dur - .15)); g.gain.linearRampToValueAtTime(0.0001, t + dur + .3);
  for (const f of fs) for (const det of [-6, 6]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + .35); }
  lp.connect(g); g.connect(AU.bgmG);
}
function vBass(f, t, dur, vol) {
  const a = AU.ctx, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain();
  o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2; g2.gain.value = .3;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(AU.bgmG); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
}
function vBox(f, t, vol, len) {      // 오르골: 맑은 배음 셋이 함께 울린다
  const a = AU.ctx, g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(AU.bgmG);
  for (const [k, v] of [[1, 1], [2, .32], [5.4, .07]]) { const o = a.createOscillator(), q = a.createGain(); o.type = 'sine'; o.frequency.value = f * k; q.gain.value = v; o.connect(q); q.connect(g); o.start(t); o.stop(t + len + .05); }
}
function vString(f, t, dur, vol) {      // 선율을 맡은 현: 천천히 부풀고 여리게 떨린다
  const a = AU.ctx, lp = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(), end = t + dur + .4; lp.type = 'lowpass'; lp.frequency.value = 2100; lp.Q.value = .5; lfo.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .005, t + .4); lfo.connect(lg);
  vEnv(g, t, vol, Math.min(.16, dur * .4), dur * .95, .3); for (const d of [-7, 0, 7]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; lg.connect(o.frequency); o.connect(lp); o.start(t); o.stop(end); } lp.connect(g); g.connect(AU.bgmG); lfo.start(t); lfo.stop(end);
}
function vKick(t, vol) { const a = AU.ctx, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .2); o.connect(g); g.connect(AU.bgmG); o.start(t); o.stop(t + .25); }
function vDrum(t, vol) { const a = AU.ctx, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(98, t); o.frequency.exponentialRampToValueAtTime(41, t + .22); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .5); o.connect(g); g.connect(AU.bgmG); o.start(t); o.stop(t + .55); noise(.12, vol * .5, 240, t, AU.bgmG, .7); }      // 큰북: 낮고 길게 울린다
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function bgmStop() { if (AU.timer) clearInterval(AU.timer); AU.timer = 0; AU.cur = null; if (!AU.ctx) return; const g = AU.bgmG.gain, t = AU.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .5); }      // 이미 걸어 둔 음과 울림도 함께 잦아든다
function bgmVol(tr, t) { const g = AU.bgmG.gain, [a, b, d] = [].concat(tr.vol || 1); g.cancelScheduledValues(t); g.setValueAtTime(.15 * a, t); if (b) g.linearRampToValueAtTime(.15 * b, t + d); }
function bgmPlay(name) {
  AU.want = name || null; if (!AU.ctx) return;
  if (!name || (G.s && !G.s.opt.bgm)) { bgmStop(); return; }
  if (AU.cur === name && AU.timer) return;
  bgmStop(); AU.cur = name; AU.step = 0; AU.next = AU.ctx.currentTime + 0.12; if (TRACKS[name]) bgmVol(TRACKS[name], AU.ctx.currentTime); AU.timer = setInterval(bgmTick, 60);
}
function bgmTick() {
  const a = AU.ctx, tr = TRACKS[AU.cur]; if (!a || !tr || a.state !== 'running') return;
  const sd = 60 / tr.bpm / 2;
  if (AU.next < a.currentTime - 0.3) AU.next = a.currentTime + 0.05;
  while (AU.next < a.currentTime + 0.25) { bgmStep(tr, AU.step, AU.next); AU.step++; AU.next += sd; }
}
function bgmStep(tr, step, t) {      // 여덟분음표 한 칸에 울릴 소리를 모두 예약한다
  const sd = 60 / tr.bpm / 2, spb = tr.spb, nb = tr.ch.length, i = step % (nb * spb), bar = Math.floor(i / spb), s = i % spb, c = chordOf(tr.ch[bar]), root = c.r, third = c.q[1], r4 = root + 12, up = c.q[3] || 12, D = AU.bgmG;
  if (s === 0) {
    if (tr.pad) vPad(c.q.map(q => mtof(r4 + q)), t, spb * sd, c.q[3] ? .04 : .05);
    vBass(mtof(c.b - 12), t, sd * (spb === 6 ? 2.8 : 3.4), .5);
  } else if (spb === 8 && s === 4 && !/stab|pulse|pizz/.test(tr.harp)) vBass(mtof(root - 5), t, sd * 3, .34);
  const hp = tr.harp;
  if (hp === 'waltz') { if (s === 2 || s === 4) { vHarp(mtof(r4 + third), t, .15, 1.1); vHarp(mtof(r4 + 7), t, .13, 1.1); } }
  else if (hp === 'arp') vHarp(mtof([r4, r4 + 7, r4 + 12, r4 + 7, r4 + 12 + third, r4 + 7, r4 + up, r4 + 7][s]), t, s % 2 ? .07 : .1, .8);
  else if (hp === 'slow') { if (s % 2 === 0) vHarp(mtof([r4, r4 + 7, r4 + 12 + third, r4 + up][s / 2]), t, .11, 1.9); }
  else if (hp === 'glim') { vHarp(mtof(r4 + [12, 19, 24, 24 + third, 31, 24 + third, 24, 19][s]), t, s % 4 ? .05 : .08, 1.3, 'sine'); }
  else if (hp === 'rain') { vHarp(mtof(r4 + [24, 19, 12 + third, 12, 7, third, 7, 12][s]), t, .075, 1); }
  else if (hp === 'pizz') { if (s % 4 === 0) vHarp(mtof(s ? root - 5 : c.b), t, .26, .22); else if (s % 2 === 0) { vHarp(mtof(r4 + third), t, .1, .16); vHarp(mtof(r4 + 7), t, .1, .16); } }
  else if (hp === 'pulse') { vHarp(mtof(root - 12), t, s % 4 ? .12 : .22, .22, 'sawtooth'); if (s === 6 && bar % 2) vHarp(mtof(root - 12 + third), t, .14, .22, 'sawtooth'); }
  else if (hp === 'sparkle') { if (bar % 2 === 0 && (s === 4 || s === 6)) vHarp(mtof(r4 + 24 + (s === 4 ? third : 7)), t, .1, 2); }
  else if (hp === 'stab') { vHarp(mtof(root + (s % 2 ? 0 : -12)), t, .3, .2, 'sawtooth'); if (s % 2 === 0) { vHarp(mtof(r4 + third), t, .07, .16, 'sawtooth'); vHarp(mtof(r4 + 7), t, .07, .16, 'sawtooth'); } }
  const pc = tr.perc;
  if (pc === 'light') { if (s === 2 || s === 6) noise(0.06, 0.09, 2600, t, D, 1.1); }
  else if (pc === 'drive') { if (s === 0 || s === 4 || (s === 3 && bar % 2)) vKick(t, .55); if (s === 2 || s === 6) noise(0.09, 0.2, 1900, t, D, .9); noise(0.025, 0.05, 7000, t, D, 1.5); }
  else if (pc === 'heart') { if (s === 0 || s === 4) { vKick(t, .5); vKick(t + sd * .55, .3); } }
  else if (pc === 'march') { if (s === 0 || s === 4) vKick(t, .42); if (s !== 1 && s !== 5) noise(.05, s % 4 === 2 ? .15 : .07, 2300, t, D, .9); if (s === 7) noise(.05, .08, 2300, t + sd / 2, D, .9); }
  else if (pc === 'timp') { if (s === 0) vDrum(t, .42); if (bar % 4 === 3 && s > 3) vDrum(t, .16 + s * .03); }
  else if (pc === 'drip') { if (bar % 2 === 0 && s === 3 || bar % 4 === 3 && s === 6) { const o = mtof(r4 + 31); tone(o, .09, 'sine', .1, .7, t, D); tone(o * .75, .08, 'sine', .05, .7, t + .19, D); } }
  else if (pc === 'war') { if (s === 0 || s === 3 || s === 4 || (s === 7 && bar % 2)) vDrum(t, s % 4 ? .5 : .8); if (s === 2 || s === 6) noise(.12, .2, 1500, t, D, .7); if (bar % 4 === 3 && s > 3) { vDrum(t, .34 + s * .05); vDrum(t + sd / 2, .3 + s * .05); } }      // 네 마디마다 몰아치는 북
  const m = tr.mel[i]; if (!(m > 0)) return; let n = 1; while (n < 16 && i + n < nb * spb && tr.mel[i + n] === H) n++; const f = mtof(m), len = n * sd, ld = tr.lead;
  if (ld === 'box') vBox(f, t, .26, len + 1); else if (ld === 'pluck') vHarp(f, t, .3, .28); else if (ld === 'strings') vString(f, t, len, .11); else vFlute(f, t, len * .96, ld === 'brass' ? .26 : .3, ld === 'brass');
}
